/* No build step: native Kirby Panel components and Vue's escaped text rendering. */
import { h, resolveComponent } from "vue";

panel.plugin("timfeskens/traffic", {
  components: {
    "timfeskens-traffic-view": {
      props: { report: Object, baseUrl: String },
      data() { return { destination: this.baseUrl, resolvedUrl: this.baseUrl, source: "", medium: "", campaign: "", copied: false, copyFailed: false, destinationFailed: false }; },
      computed: {
        campaignUrl() {
          const valid = value => value === "" || /^[a-z0-9][a-z0-9._-]{0,79}$/i.test(value);
          if (![this.source, this.medium, this.campaign].every(valid)) return "";
          try {
            const url = new URL(this.resolvedUrl);
            if (!["http:", "https:"].includes(url.protocol) || url.username || url.password) return "";
            for (const [key, value] of Object.entries({ source: this.source, medium: this.medium, campaign: this.campaign })) {
              url.searchParams.delete(`utm_${key}`);
              if (value) url.searchParams.set(`utm_${key}`, value);
            }
            return url.href;
          } catch (_) { return ""; }
        },
      },
      watch: { campaignUrl() { this.copied = false; this.copyFailed = false; } },
      methods: {
        async setDestination(value) {
          this.destination = value;
          this.resolvedUrl = "";
          this.destinationFailed = false;
          if (value.startsWith("page://")) {
            try {
              const result = await this.$api.post("traffic/destination", { value });
              if (this.destination === value) this.resolvedUrl = result.url;
            } catch (_) { if (this.destination === value) this.destinationFailed = true; }
            return;
          }
          this.resolvedUrl = value;
          try {
            const url = new URL(value);
            const keys = ["source", "medium", "campaign"];
            if (keys.some(key => url.searchParams.has(`utm_${key}`))) {
              for (const key of keys) this[key] = url.searchParams.get(`utm_${key}`) || "";
            }
          } catch (_) { /* Invalid URLs keep the copy button disabled. */ }
        },
        async copyUrl() {
          try { await navigator.clipboard.writeText(this.campaignUrl); this.copied = true; this.copyFailed = false; }
          catch (_) { this.copyFailed = true; }
        },
        generator() {
          const field = (key, label, help) => h("div", [
            h("label", { for: `traffic-${key}` }, label),
            h("input", {
              id: `traffic-${key}`,
              type: "text",
              maxlength: 80,
              pattern: "[a-zA-Z0-9][a-zA-Z0-9._\\-]{0,79}",
              "aria-describedby": `traffic-${key}-help traffic-tag-help`,
              "aria-invalid": this[key] !== "" && !/^[a-z0-9][a-z0-9._-]{0,79}$/i.test(this[key]) ? "true" : null,
              value: this[key],
              onInput: event => { this[key] = event.target.value; },
            }),
            h("p", { class: "traffic-muted", id: `traffic-${key}-help` }, help),
          ]);
          return h("section", { class: "traffic-section traffic-generator", "aria-labelledby": "traffic-generator-title" }, [
            h("h2", { id: "traffic-generator-title" }, "Campagnelink maken"),
            h(resolveComponent("k-link-field"), {
              name: "destination",
              label: "Bestemming",
              required: true,
              options: ["url", "page"],
              value: this.destination,
              help: "Kies een gepubliceerde pagina of plak een URL. Standaard gebruik je de homepage.",
              onInput: this.setDestination,
            }),
            this.destinationFailed ? h("p", { role: "alert" }, "Kies een gepubliceerde pagina die je mag bekijken.") : null,
            h("div", { class: "traffic-generator-tags" }, [
              field("source", "Bron (utm_source)", "Optioneel. Waar komt de bezoeker vandaan? Bijvoorbeeld nieuwsbrief, instagram of google."),
              field("medium", "Medium (utm_medium)", "Optioneel. Via welk kanaal komt de bezoeker? Bijvoorbeeld email, social of cpc (betaalde klik)."),
              field("campaign", "Campagne (utm_campaign)", "Optioneel. Welke actie wil je meten? Bijvoorbeeld portfolio-lancering of winteractie-2026. Gebruik dezelfde campagnenaam op verschillende kanalen."),
            ]),
            h("p", { class: "traffic-muted", id: "traffic-tag-help" }, "Lege velden voegen geen tag toe. Zonder tags krijg je een gewone link. Gebruik maximaal 80 letters, cijfers, punten, streepjes of underscores per tag. Begin met een letter of cijfer. Gebruik geen persoonsgegevens. Kies een geldige http(s)-URL zonder inloggegevens om te kunnen kopiëren."),
            h("label", { for: "traffic-result" }, "Campagne-URL"),
            h("textarea", { id: "traffic-result", readonly: true, rows: 3, value: this.campaignUrl }),
            h(resolveComponent("k-button"), { icon: "copy", variant: "filled", disabled: !this.campaignUrl, onClick: this.copyUrl }, () => "URL kopiëren"),
            h("p", { role: "status" }, this.copied ? "URL gekopieerd." : this.copyFailed ? "Kopiëren is mislukt. Selecteer en kopieer de URL hierboven." : ""),
          ]);
        },
        refresh() {
          // Fetch a fresh server-rendered report, not a cached Panel view.
          window.location.reload();
        },
        table(title, columns, rows) {
          return h("section", { class: "traffic-section" }, [
            h("h2", title),
            rows.length ? h("div", { class: "traffic-table-scroll", tabindex: "0", role: "region", "aria-label": title }, [
              h("table", [
                h("thead", [h("tr", columns.map(([, label]) => h("th", { scope: "col" }, label)))]),
                h("tbody", rows.map(row => h("tr", columns.map(([key]) => h("td", String(row[key] ?? "—") || "—"))))),
              ]),
            ]) : null,
          ]);
        },
      },
      render() {
        const r = this.report;
        return h(resolveComponent("k-panel-inside"), { class: "timfeskens-traffic-view" }, () => [
          h(resolveComponent("k-header"), null, () => "Verkeer"),
          h("nav", { class: "traffic-period", "aria-label": "Rapportperiode" }, [
            ...[7, 30, 90].map(days => h(resolveComponent("k-link"), { to: `traffic/${days}`, "aria-current": r.days === days ? "page" : null }, () => `Laatste ${days} dagen`)),
            h(resolveComponent("k-button"), { icon: "refresh", onClick: this.refresh }, () => "Vernieuwen"),
          ]),
          h("p", { class: "traffic-intro" }, `Bezoeken tellen paginaweergaven en gemeten doorkliks, geen unieke bezoekers. Cookievrij; eigen Panel-bezoeken, bekende bots, Do Not Track en Global Privacy Control tellen niet mee. Tijdzone: ${r.timezone}.`),
          r.error ? h("p", { class: "traffic-warning", role: "status" }, "Verkeersgegevens zijn tijdelijk niet beschikbaar. Controleer de opslag en SQLite-ondersteuning.") : null,
          h("div", { class: "traffic-stats" }, [
            h("div", [h("strong", Number(r.total).toLocaleString("nl-NL")), h("span", "Bezoeken")]),
            h("div", [h("strong", Number(r.tagged).toLocaleString("nl-NL")), h("span", "Met UTM-campagne")]),
          ]),
          !r.total && !r.error ? h("p", { class: "traffic-empty" }, "Zodra bezoekers binnenkomen op de ingestelde hosts, verschijnen hier de bronnen. Lokale bezoeken, ingelogde redacteuren, bekende bots en verzoeken met Do Not Track of Global Privacy Control tellen niet mee.") : null,
          r.sources.length ? this.table("Bronnen & media", [["source", "Bron"], ["medium", "Medium"], ["views", "Bezoeken"]], r.sources) : null,
          r.campaigns.length ? this.table("Campagnes en bestemmingen", [["campaign", "Campagne"], ["source", "Bron"], ["medium", "Medium"], ["path", "Pad"], ["views", "Bezoeken"]], r.campaigns) : r.total ? h("p", { class: "traffic-muted" }, "Geen benoemde campagnes in deze periode. Bezoeken met alleen bron of medium staan bij Bronnen & media.") : null,
          this.generator(),
          r.referrers.length ? h("details", { class: "traffic-section" }, [h("summary", "Verwijzende websites"), h("p", { class: "traffic-muted" }, "De website die de browser doorgaf. Dit kan afwijken van de UTM-bron, bijvoorbeeld nieuwsbrief via mail.google.com."), this.table("Verwijzende websites", [["referrer", "Website"], ["views", "Bezoeken"]], r.referrers)]) : null,
          r.pages.length ? this.table("Pagina’s en doorkliks", [["path", "Pad"], ["views", "Bezoeken"]], r.pages) : null,
          r.daily.length ? this.table("Per dag", [["day", "Datum"], ["views", "Bezoeken"]], r.daily) : null,
          h("p", { class: "traffic-intro" }, "UTM-labels gelden alleen voor de geopende URL; ze worden niet bij volgende pagina’s bewaard. (direct) = geen herkenbare bron, (intern) = interne link. Maximaal 100 rijen per tabel; dagtotalen blijven volledig binnen de opslaglimiet. Bewaartermijn: 180 dagen. Bekende bots worden gefilterd; tellingen blijven indicatief."),
        ]);
      },
    },
  },
});
