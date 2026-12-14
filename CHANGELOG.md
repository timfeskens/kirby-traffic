# Changelog

## 0.4.0 — Unreleased

- Require Kirby 6.0.2 or newer and port the Traffic Panel view to Vue 3.
- Keep the existing SQLite database, reporting routes and campaign links.

## 0.3.0 — 2026-12-12

- Share request tracking with explicitly configured redirect routes.
- Report page views and tracked redirect clicks as visits without changing stored counters.

## 0.2.1 — 2026-12-12

- Use Kirby's native Page/URL link field for one campaign destination.
- Make all UTM tags optional and explain each with examples; preserve pasted tags for editing.
- Merge www/non-www referral websites, including historical reports, without changing stored counters or explicit UTM labels.
- Put periods and refresh in one wrapping toolbar; collapse referral details and remove repetitive empty states.

## 0.2.0 — 2026-12-12

- Restore **Verkeer** at `/panel/traffic` without a deprecated label; redirect the former route.
- Add a campaign URL generator with published-page selection, editable base URL and clipboard copying.
- Preserve existing SQLite counters, privacy filters, host allowlist and retention.
- Use alongside SEO v0.3.0+, which moves Search Console to its own route.

## 0.1.1 — 2026-10-29

- Move the legacy page-view/UTM report to its own **Verkeer (deprecated)**
  sidebar area at `/panel/traffic-deprecated`, freeing `/panel/traffic` for the
  SEO plugin's Search Console dashboard.
- Preserve existing tracking settings, database path, schema and stored counts.
- Clarify plugin ownership and migration in the README; test the new routes.

## 0.1.0

- Extract the administrator-only Verkeer Panel area into an independent MIT plugin.
- Cookie-free daily page-view counters, sources, media, UTM campaigns, referrers and pages.
- Preserve the existing SQLite schema, storage location, privacy filters and retention.
- Explicit host allowlist (empty by default) and configurable reporting timezone.
- PHP regression tests, real Panel browser checks and PHP 8.4/8.5 CI.
