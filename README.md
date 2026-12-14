# Kirby Traffic

Cookie-free page-view and UTM reports in the Kirby 6 Panel. Independent of any SEO
plugin or analytics service. MIT licensed; PHP 8.4+, PDO SQLite, Kirby 6.0.2+.
Use v0.3.0 for Kirby 5.
The Panel area is called **Verkeer** and currently uses Dutch labels.

## Install

Add this VCS repository to your project's `composer.json`:

```json
{
  "repositories": [
    {"type": "vcs", "url": "https://github.com/timfeskens/kirby-traffic"}
  ],
  "require": {"timfeskens/kirby-traffic": "^0.4"}
}
```

Run `composer update timfeskens/kirby-traffic`. Composer installs the plugin into
`site/plugins/timfeskens-traffic`. No asset build step, credentials, external
endpoint, tracking script or service is required. For manual installation, copy
the release into that directory (Kirby and PDO SQLite must already be installed).

Configure an explicit production host allowlist in `site/config/config.php`:

```php
return [
    'timfeskens.traffic' => [
        'enabled' => true,
        'hosts' => ['example.com', 'www.example.com'],
        'timezone' => 'Europe/Amsterdam',
    ],
];
```

The allowlist is **empty by default**: installing does not start collection.
Use hostnames without schemes/paths; include a port only when needed. Do not add
local development hosts unless you intentionally want to count those requests.
Set `enabled` to `false` to stop collection without deleting reports.

Open **Verkeer** as an administrator. Choose 7, 30 or 90 days and use
**Vernieuwen** to load fresh totals. Menu visibility and the report action both
enforce administrator access. No public reporting API is exposed.

### Campaign URL generator

Use Kirby's native **Bestemming** link field to select a published page or enter an
HTTP(S) URL. The homepage is the default. `utm_source`, `utm_medium` and
`utm_campaign` are independently optional; examples explain each field. With all
tags empty, the result is an ordinary link. Paste an existing campaign URL to edit
its tags; clearing a field removes that tag. Copy the generated URL when ready.
The generator keeps unrelated query parameters and fragments and replaces existing
values for these three tags. Tags follow the tracking label rules; never include
personal data. Clipboard failures leave the URL available for manual copying.
Page references resolve through an administrator-only endpoint that rejects drafts,
error pages and unreadable pages. No page content is changed or saved.

**Bronnen & media** summarizes attribution. **Verwijzende websites** is collapsed
because ordinary referral traffic overlaps; it remains useful when the browser's
referrer differs from a UTM source. Referral hosts with and without `www.` merge
before ranking, including historical rows. Other subdomains, explicit UTM labels
and the production collection allowlist remain distinct.

## Attribution and privacy

Example: `https://example.com/?utm_source=newsletter&utm_medium=email&utm_campaign=autumn`.
Reports show visits by source/medium, campaign and path, referring hostname,
path and day. Use short non-personal slug labels: letters, numbers,
dots, underscores and hyphens, up to 80 characters. Unknown query parameters are
ignored. Referrers retain only a hostname, never a path or query string.

- Page views and explicitly tracked redirect clicks, **not unique visitors or
  sessions**; reloads count again.
- No cookies, browser storage, IP addresses, stored user agents or visitor IDs.
- UTMs apply only to the opened URL, not later navigation. Internal referrals
  show `(intern)` and missing sources show `(direct)`.
- Logged-in editors, non-GET requests, known bots, Do Not Track and Global
  Privacy Control requests are excluded. The page-render hook only tracks
  successful HTML pages.
- To test your own link, use a private browser without a Panel session and with
  DNT/GPC off. The report is a snapshot, not a real-time feed.
- Server/CDN full-page caches that bypass Kirby rendering also bypass tracking.
  Spoofed bots and privacy tools mean counts remain indicative.
- 180-day retention, at most 2,000 new dimension combinations per day. At capacity
  existing counters still increment; new combinations are dropped. Tables show
  up to 100 groups; daily reports show the whole selected period.

To count a redirect click, call `Traffic::recordRequest($kirby, '/download')`
in your redirect route before returning its response. Pass a fixed, configured
path. Return a temporary redirect with `Cache-Control: no-store` so repeat
requests can reach Kirby. Tracking errors do not interrupt the redirect.

## Storage, deployment and migration

Data stays in `kirby()->root('logs') . '/traffic/views.sqlite'`, usually
`site/logs/traffic/views.sqlite`. Keep logs private, blocked by your web server,
ignored by Git, included in private backups and persisted across deployments.
Storage failures never break public HTML; the Panel shows an error for an
unreadable or invalid database. Missing databases show an empty report without
creating one. No data is imported, fabricated or deleted during installation.

When migrating the former `timfs/traffic` plugin, remove its code to avoid
duplicate counting, replace `timfs.traffic.*` config keys with
`timfeskens.traffic.*`, and retain the existing logs mount. The database path and
schema are unchanged; existing totals remain available without a migration.
The Panel area is **Verkeer** at `/panel/traffic`. The former
`/panel/traffic-deprecated` route redirects there. Do not install the former
site-specific plugin alongside this one: its collection code is already included.

In multi-stage Docker builds, copy the Composer-installed plugin from the
dependencies stage into the runtime image. Do not rely on an ignored local copy:

```dockerfile
COPY --from=dependencies /app/site/plugins/timfeskens-traffic ./site/plugins/timfeskens-traffic
```

Changing the timezone affects day boundaries for new views; stored day labels
are not rewritten. There is no built-in purge endpoint; deletion is a separate,
explicit operation with a backup, never part of a release.

## Development

```sh
composer install
composer lint
composer test
npm ci
npx playwright install chromium
npm test
```

Tests use fictional records and isolated temporary storage, not production data.
Browser tests exercise the real Kirby Panel at desktop and phone widths.
CI runs PHP 8.4 and 8.5. Published versions use semantic version tags.
## Search Console and global SEO settings

Google Search Console charts and the global SEO sidebar editor are provided by
[`timfeskens/kirby-seo`](https://github.com/timfeskens/kirby-seo), not this plugin.
Use SEO plugin v0.3.0+ alongside Traffic v0.2.0+: its Google dashboard moves to
`/panel/search-console`, while this plugin owns `/panel/traffic`. Upgrade both
together to avoid a Panel route conflict. Both plugins work independently.
