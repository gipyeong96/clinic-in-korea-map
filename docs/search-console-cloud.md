# Clinic Map cloud search-performance read

`Clinic Map Search Console` runs on weekdays at 05:00 Asia/Seoul, starting
2026-11-10. GitHub may delay scheduled jobs. Manual dispatch is for validation.
The existing 09:00 development workflow and 10:00 review schedule are unchanged.

Read the latest successful run for `.github/workflows/clinic-search-console.yml`.
Its summary and `clinic-map-gsc-<run-id>` artifact contain report.md/report.json:
recent finalized seven days, previous seven days and a 28-day reference window,
with clicks, impressions, CTR and mean position. Report dates use Pacific time.
Check checkedAt and period dates; do not treat stale or missing reports as current.

Only https://map.clinicinkorea.com/ is queried. No query text, clinic-level page
paths, conversion data, other properties or indexing actions are collected.
An empty response is 'no_rows', not fabricated zero performance. Index/noindex
verification still requires a separate approved URL Inspection read.

Existing repository secrets: CLINIC_MAP_GSC_CLIENT_ID,
CLINIC_MAP_GSC_CLIENT_SECRET, CLINIC_MAP_GSC_REFRESH_TOKEN. Secrets are available
only to the read step, never to AI development or patch-validation jobs. No
OpenAI API request, app deployment, DB change or automatic retry occurs here.
The original tasks.json, development switch, budget and schedules are preserved.

An authentication failure produces an incomplete report and a failed GSC run;
do not disable or fail unrelated development. External/testing OAuth refresh
tokens expire after seven days. Reauthorization requires the user's involvement;
publishing the shared Google app or changing its existing branding is not
authorized by this workflow. Do not overwrite secrets automatically.

References:
- https://developers.google.com/webmaster-tools/v1/searchanalytics/query
- https://developers.google.com/identity/protocols/oauth2#expiration

## Reauthorization & manual validation procedure

On 2026-12-28, `Clinic Map Search Console` failed with `REAUTH_REQUIRED`
because the external OAuth app is in `Testing` mode (refresh tokens expire
after 7 days). Keep the shared Google app unpublished and keep its branding
unchanged; do not overwrite GitHub secrets automatically.

1. **Issue a fresh read-only refresh token** using account `jowilder96@gmail.com`
   for the existing `CLINIC_MAP_GSC_CLIENT_ID` and `CLINIC_MAP_GSC_CLIENT_SECRET`:
   - Required scope (exact single scope — extra scopes trigger `READ_ONLY_SCOPE_NOT_CONFIRMED`):
     `https://www.googleapis.com/auth/webmasters.readonly`
   - Use offline consent (`access_type=offline`, `prompt=consent`), e.g. in
     Google OAuth 2.0 Playground with "Use your own OAuth credentials" enabled.
2. **Update the GitHub Actions secret** manually:
   - Open `https://github.com/gipyeong96/clinic-in-korea-map/settings/secrets/actions`
   - Replace `CLINIC_MAP_GSC_REFRESH_TOKEN` with the newly issued token.
3. **Run manual validation (`workflow_dispatch`)**:
   - Open `https://github.com/gipyeong96/clinic-in-korea-map/actions/workflows/clinic-search-console.yml`
   - Click **Run workflow** on `main` and confirm:
     - `Status: success`
     - `checkedAt` and finalized `recent7` / `previous7` / `recent28` dates
     - `clinic-map-gsc-<run_id>` artifact (`report.md` / `report.json`) uploaded.
   - To eliminate recurring 7-day reauthorization in the future without touching
     the shared OAuth app, consider a dedicated read-only GCP Service Account
     granted Search Console access on `https://map.clinicinkorea.com/` (separate
     approved change).
