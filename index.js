/* No build step: native Kirby Panel components and Vue's escaped text rendering. */
panel.plugin("timfeskens/traffic", {
  components: {
    "timfeskens-traffic-view": {
      props: { report: Object, baseUrl: String },
      data() { return { pages: [], destination: this.baseUrl, source: "", medium: "", campaign: "", copied: false, copyFailed: false, pagesFailed: false }; },
      async created() {
        try { this.pages = await this.$api.get("traffic/pages"); }
        catch (_) { this.pagesFailed = true; }
      },
      computed: {
        campaignUrl() {
          const valid = value => /^[a-z0-9][a-z0-9._-]{0,79}$/i.test(value);
          if (![this.source, this.medium, this.campaign].every(valid)) return "";
          try {
            const url = new URL(this.destination);
            if (!["http:", "https:"].includes(url.protocol) || url.username || url.password) return "";
            for (const [key, value] of Object.entries({ source: this.source, medium: this.medium, campaign: this.campaign })) url.searchParams.set(`utm_${key}`, value);
            return url.href;
          } catch (_) { return ""; }
        },
      },
      watch: { campaignUrl() { this.copied = false; this.copyFailed = false; } },
      methods: {
        async copyUrl() {
          try { await navigator.clipboard.writeText(this.campaignUrl); this.copied = true; this.copyFailed = false; }
          catch (_) { this.copyFailed = true; }
        },
        generator(h) {
          const field = (key, label) => h("div", [
            h("label", { attrs: { for: `traffic-${key}` } }, label),
            h("input", { attrs: { id: `traffic-${key}`, type: "text", required: true, maxlength: 80, pattern: "[a-zA-Z0-9][a-zA-Z0-9._-]{0,79}", "aria-describedby": "traffic-tag-help" }, domProps: { value: this[key] }, on: { input: event => { this[key] = event.target.value; } } }),
          ]);
          return h("section", { class: "traffic-section traffic-generator", attrs: { "aria-labelledby": "traffic-generator-title" } }, [
            h("h2", { attrs: { id: "traffic-generator-title" } }, "UTM-campagne-URL maken"),
            h("label", { attrs: { for: "traffic-page" } }, "Pagina kiezen"),
            h("select", { attrs: { id: "traffic-page" }, domProps: { value: this.destination }, on: { change: event => { this.destination = event.target.value; } } }, [
              h("option", { attrs: { value: this.baseUrl } }, "Basis-URL van de website"),
              ...this.pages.filter(page => page.value !== this.baseUrl).map(page => h("option", { attrs: { value: page.value } }, page.text)),
            ]),
            this.pagesFailed ? h("p", { attrs: { role: "status" } }, "Pagina’s laden is mislukt. Vul hieronder zelf de URL in.") : null,
            h("label", { attrs: { for: "traffic-destination" } }, "Bestemmings-URL"),
            h("input", { attrs: { id: "traffic-destination", type: "url", required: true }, domProps: { value: this.destination }, on: { input: event => { this.destination = event.target.value; } } }),
            h("div", { class: "traffic-generator-tags" }, [field("source", "Bron (utm_source)"), field("medium", "Medium (utm_medium)"), field("campaign", "Campagne (utm_campaign)")]),
            h("p", { class: "traffic-muted", attrs: { id: "traffic-tag-help" } }, "Vul alle drie tags in. Gebruik maximaal 80 letters, cijfers, punten, streepjes of underscores per tag. Begin met een letter of cijfer. Gebruik geen persoonsgegevens. Alleen geldige http(s)-URL’s zonder inloggegevens zijn toegestaan."),
            h("label", { attrs: { for: "traffic-result" } }, "Campagne-URL"),
            h("textarea", { attrs: { id: "traffic-result", readonly: true, rows: 3 }, domProps: { value: this.campaignUrl } }),
            h("k-button", { props: { icon: "copy", variant: "filled", disabled: !this.campaignUrl }, on: { click: this.copyUrl } }, "URL kopiëren"),
            h("p", { attrs: { role: "status" } }, this.copied ? "URL gekopieerd." : this.copyFailed ? "Kopiëren is mislukt. Selecteer en kopieer de URL hierboven." : ""),
          ]);
        },
        refresh() {
          // Fetch a fresh server-rendered report, not a cached Panel view.
          window.location.reload();
        },
        table(h, title, columns, rows) {
          return h("section", { class: "traffic-section" }, [
            h("h2", title),
            rows.length ? h("div", { class: "traffic-table-scroll", attrs: { tabindex: "0", role: "region", "aria-label": title } }, [
              h("table", [
                h("thead", [h("tr", columns.map(([key, label]) => h("th", { attrs: { scope: "col" } }, label)))]),
                h("tbody", rows.map(row => h("tr", columns.map(([key]) => h("td", String(row[key] ?? "—") || "—"))))),
              ]),
            ]) : h("p", { class: "traffic-muted" }, "Nog geen gegevens in deze periode."),
          ]);
        },
      },
      render(h) {
        const r = this.report;
        return h("k-panel-inside", { class: "timfeskens-traffic-view" }, [
          h("k-header", "Verkeer"),
          h("k-button", { props: { icon: "refresh" }, on: { click: this.refresh } }, "Vernieuwen"),
          h("nav", { class: "traffic-period", attrs: { "aria-label": "Rapportperiode" } }, [7, 30, 90].map(days =>
            h("k-link", { props: { to: `traffic/${days}` }, attrs: { "aria-current": r.days === days ? "page" : null } }, `Laatste ${days} dagen`))),
          h("p", { class: "traffic-intro" }, `Paginaweergaven, geen unieke bezoekers. Zonder cookies, IP-adressen of bezoekersprofielen. Tijdzone: ${r.timezone}.`),
          h("p", { class: "traffic-intro" }, "Je eigen bezoeken tellen niet mee zolang je in dit browserprofiel bent ingelogd in het Panel. Test een UTM-link in een privévenster zonder Panel-sessie en vernieuw daarna dit rapport. Ook Do Not Track en Global Privacy Control worden gerespecteerd."),
          r.error ? h("p", { class: "traffic-warning", attrs: { role: "status" } }, "Verkeersgegevens zijn tijdelijk niet beschikbaar. Controleer de opslag en SQLite-ondersteuning.") : null,
          h("div", { class: "traffic-stats" }, [
            h("div", [h("strong", Number(r.total).toLocaleString("nl-NL")), h("span", "Paginaweergaven")]),
            h("div", [h("strong", Number(r.tagged).toLocaleString("nl-NL")), h("span", "Met UTM-campagne")]),
          ]),
          !r.total && !r.error ? h("p", { class: "traffic-empty" }, "Zodra bezoekers binnenkomen op de ingestelde hosts, verschijnen hier de bronnen. Lokale bezoeken, ingelogde redacteuren, bekende bots en verzoeken met Do Not Track of Global Privacy Control tellen niet mee.") : null,
          this.table(h, "Bronnen & media", [["source", "Bron"], ["medium", "Medium"], ["views", "Weergaven"]], r.sources),
          this.table(h, "UTM-campagnes & landingspagina’s", [["campaign", "Campagne"], ["source", "Bron"], ["medium", "Medium"], ["path", "Landingspagina"], ["views", "Weergaven"]], r.campaigns),
          this.generator(h),
          this.table(h, "Verwijzende websites", [["referrer", "Website"], ["views", "Weergaven"]], r.referrers),
          this.table(h, "Pagina’s", [["path", "Pagina"], ["views", "Weergaven"]], r.pages),
          this.table(h, "Per dag", [["day", "Datum"], ["views", "Weergaven"]], r.daily),
          h("p", { class: "traffic-intro" }, "UTM-labels gelden alleen voor de geopende URL; ze worden niet bij volgende pagina’s bewaard. (direct) = geen herkenbare bron, (intern) = interne link. Maximaal 100 rijen per tabel; dagtotalen blijven volledig binnen de opslaglimiet. Bewaartermijn: 180 dagen. Bekende bots worden gefilterd; tellingen blijven indicatief."),
        ]);
      },
    },
  },
});
