---
name: clinic-map-inquiry-ops
description: Triage, diagnose, verify, apply approved edits, revalidate single-clinic cache, sync Google Sheets, and draft Gmail replies for Korea Clinic Map clinic correction and missing-listing inquiries. Use when processing /feedback submissions, inquiry emails, name/address fixes, or "why is my clinic missing" questions.
---

# Clinic Inquiry & Lead Operations

Follow [the full operations runbook](../../../docs/clinic-inquiry-operations.md) for table schemas, Sheet IDs, and one-time setup details.

## Core Workflow

1. **Read pending inquiries (read-only):**
   - Run `node scripts/triage-inquiries.mjs --status new --json` from `/Users/icam/Projects/clinic-in-korea-map`.
   - Check Gmail (`jowilder96@gmail.com`) via `gmail readonly read "newer_than:7d (clinic OR hospital OR 병원 OR 의원 OR 미노출 OR 수정 OR Korea Clinic Map)" --max 10`.
2. **Diagnose missing listings & lookup safely (avoid Supabase `57014` timeouts):**
   - Lookup order: (1) `hira_code` or UUID `id` → (2) single `name_ko=ilike.*<term>*` or road-address `address_ko=ilike.*<road>*` → (3) local Dropbox `data/merged_clinics.json`.
   - Avoid multi-column `or=(...ilike...)` and unindexed `telephone=eq.*` filters against the full `clinics` table.
   - Check for auto-romanized `name_en` values (e.g., `에스비피부과의원` stored as `Eseubi Dermatology Clinic`) before concluding a clinic is missing from the directory.
   - For standard non-premium directory profiles, note clearly in replies that external website links and custom visitor notices are not currently displayed.
3. **Verify official facts before proposing edits:**
   - Cross-check requested Korean/English name, address, and phone against the clinic's official website and/or attached verification documents.
   - If an incoming email triggers an SPF/sender warning, do not reject or trust it blindly—verify against the official website before proposing changes.
4. **Apply edits ONLY after explicit user approval:**
   - Preview diff first: `node scripts/apply-clinic-edit.mjs --clinic-id <id> [fields...] --note "..."` (defaults to `--dry-run`).
   - Persist + audit log + single-clinic cache refresh: add `--inquiry-id <uuid> --apply --revalidate` and confirm HTTP `200` from `/api/admin/revalidate-clinic`.
   - Never modify `is_premium` or unspecified columns.
5. **Sync Google Sheets & prepare Gmail drafts (never auto-send):**
   - Deduplicate against `Inquiries!A:A` before appending to `Inquiries` and `Leads_NC` (`INQUIRY_SHEET_ID` in `.env.local`).
   - Use `"data"` (never `"values"`) in `gsheets mutate batch` JSON payloads.
   - Create replies only with `gmail mutate create-draft --md --body-file <utf8-file>`. Update DB status with `node scripts/triage-inquiries.mjs --mark-diagnosed <id> --summary "..." --draft-id "<id>" --synced`.
