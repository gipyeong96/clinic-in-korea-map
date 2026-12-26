#!/usr/bin/env node
/**
 * Safe single-clinic updater with mandatory approval gate (--dry-run by default).
 * Never alters is_premium or untouched columns. Writes audit log to clinic_manual_edits.
 * Optionally calls /api/admin/revalidate-clinic to refresh ONLY this clinic's cache.
 */
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const repoRoot = path.resolve(__dirname, '..');

function loadEnvLocal() {
  const envPath = path.join(repoRoot, '.env.local');
  if (!fs.existsSync(envPath)) return;
  for (const line of fs.readFileSync(envPath, 'utf8').split(/\r?\n/)) {
    const trimmed = line.trim();
    if (!trimmed || trimmed.startsWith('#')) continue;
    const eq = trimmed.indexOf('=');
    if (eq === -1) continue;
    const key = trimmed.slice(0, eq).trim();
    let value = trimmed.slice(eq + 1).trim();
    if ((value.startsWith('"') && value.endsWith('"')) || (value.startsWith("'") && value.endsWith("'"))) {
      value = value.slice(1, -1);
    }
    if (!process.env[key]) process.env[key] = value;
  }
}

function parseArgs(argv) {
  const opts = { apply: false, revalidate: false, help: false, fields: {} };
  for (let i = 0; i < argv.length; i++) {
    const arg = argv[i];
    if (arg === '--help' || arg === '-h') opts.help = true;
    else if (arg === '--apply') opts.apply = true;
    else if (arg === '--dry-run') opts.apply = false;
    else if (arg === '--revalidate') opts.revalidate = true;
    else if (arg === '--clinic-id') opts.clinicId = argv[++i];
    else if (arg === '--inquiry-id') opts.inquiryId = argv[++i];
    else if (arg === '--note') opts.note = argv[++i];
    else if (arg === '--name-en') opts.fields.name_en = argv[++i];
    else if (arg === '--name-ko') opts.fields.name_ko = argv[++i];
    else if (arg === '--address-ko') opts.fields.address_ko = argv[++i];
    else if (arg === '--address-en') opts.fields.address_en = argv[++i];
    else if (arg === '--telephone') opts.fields.telephone = argv[++i];
    else if (arg === '--lat') opts.fields.latitude = Number(argv[++i]);
    else if (arg === '--lng') opts.fields.longitude = Number(argv[++i]);
    else throw new Error(`Unknown option: ${arg}`);
  }
  return opts;
}

function printHelp() {
  console.log(`Usage:
  node scripts/apply-clinic-edit.mjs --clinic-id <uuid-or-hira> [fields...] [--inquiry-id <uuid>] [--note "..."] [--dry-run | --apply] [--revalidate]

Updatable fields (only supplied fields are modified; is_premium is never touched):
  --name-en "..."      English clinic name
  --name-ko "..."      Korean clinic name
  --address-ko "..."   Korean address
  --address-en "..."   English address
  --telephone "..."    Phone number
  --lat <number>       Latitude (-90..90)
  --lng <number>       Longitude (-180..180)

Defaults to --dry-run. Pass --apply only after explicit human approval.`);
}

const UUID_RE = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

function getConfig() {
  loadEnvLocal();
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const serviceKey = process.env.SUPABASE_SERVICE_ROLE_KEY;
  if (!url || !serviceKey) {
    throw new Error('Missing NEXT_PUBLIC_SUPABASE_URL or SUPABASE_SERVICE_ROLE_KEY in .env.local');
  }
  return { url: url.replace(/\/$/, ''), serviceKey };
}

async function restRequest(cfg, endpoint, { method = 'GET', body } = {}) {
  const res = await fetch(`${cfg.url}/rest/v1/${endpoint}`, {
    method,
    headers: {
      apikey: cfg.serviceKey,
      Authorization: `Bearer ${cfg.serviceKey}`,
      'Content-Type': 'application/json',
      ...(method === 'PATCH' || method === 'POST' ? { Prefer: 'return=representation' } : {}),
    },
    body: body ? JSON.stringify(body) : undefined,
    signal: AbortSignal.timeout(15_000),
  });
  const text = await res.text();
  let data = null;
  try {
    data = text ? JSON.parse(text) : null;
  } catch {
    data = text;
  }
  if (!res.ok) {
    throw new Error(`Supabase REST error (${res.status}): ${JSON.stringify(data)}`);
  }
  return data;
}

async function main() {
  const opts = parseArgs(process.argv.slice(2));
  if (opts.help) {
    printHelp();
    return;
  }
  if (!opts.clinicId) throw new Error('--clinic-id is required.');
  if (Object.keys(opts.fields).length === 0) {
    throw new Error('Specify at least one field to update (e.g. --name-en, --address-ko, --telephone).');
  }
  if (opts.fields.latitude !== undefined && (!Number.isFinite(opts.fields.latitude) || Math.abs(opts.fields.latitude) > 90)) {
    throw new Error('Invalid --lat value.');
  }
  if (opts.fields.longitude !== undefined && (!Number.isFinite(opts.fields.longitude) || Math.abs(opts.fields.longitude) > 180)) {
    throw new Error('Invalid --lng value.');
  }

  const cfg = getConfig();
  const col = UUID_RE.test(opts.clinicId) ? 'id' : 'hira_code';
  const rows = await restRequest(
    cfg,
    `clinics?select=id,hira_code,name_ko,name_en,address_ko,address_en,telephone,latitude,longitude,is_premium&${col}=eq.${encodeURIComponent(opts.clinicId)}&limit=2`
  );
  if (!Array.isArray(rows) || rows.length !== 1) {
    throw new Error(`Expected exactly 1 clinic matching ${col}=${opts.clinicId}, found ${rows?.length || 0}.`);
  }

  const current = rows[0];
  const beforeData = {};
  const afterData = {};
  for (const [key, val] of Object.entries(opts.fields)) {
    beforeData[key] = current[key];
    afterData[key] = val;
  }

  console.log(JSON.stringify({
    mode: opts.apply ? 'APPLY' : 'DRY_RUN',
    clinic: { id: current.id, hira_code: current.hira_code, is_premium: current.is_premium },
    before: beforeData,
    after: afterData,
    inquiry_id: opts.inquiryId || null,
    note: opts.note || null,
  }, null, 2));

  if (!opts.apply) {
    console.log('\nDry run complete. Re-run with --apply after explicit approval to persist changes.');
    return;
  }

  await restRequest(cfg, `clinics?id=eq.${encodeURIComponent(current.id)}`, {
    method: 'PATCH',
    body: { ...afterData, updated_at: new Date().toISOString() },
  });

  await restRequest(cfg, 'clinic_manual_edits', {
    method: 'POST',
    body: {
      clinic_id: current.id,
      hira_code: current.hira_code,
      inquiry_id: opts.inquiryId || null,
      before_data: beforeData,
      after_data: afterData,
      note: opts.note || null,
      applied_by: 'elphaba-approved',
    },
  });

  if (opts.inquiryId) {
    await restRequest(cfg, `clinic_inquiries?id=eq.${encodeURIComponent(opts.inquiryId)}`, {
      method: 'PATCH',
      body: {
        status: 'applied',
        handled_note: opts.note || 'Approved clinic edit applied.',
        updated_at: new Date().toISOString(),
      },
    });
  }

  if (opts.revalidate) {
    const revUrl = process.env.REVALIDATE_URL || 'https://map.clinicinkorea.com/api/admin/revalidate-clinic';
    const revSecret = process.env.REVALIDATE_SECRET;
    if (!revSecret) {
      console.log('Skipped cache revalidation: REVALIDATE_SECRET not set in .env.local.');
      return;
    }
    const res = await fetch(revUrl, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'x-revalidate-secret': revSecret,
      },
      body: JSON.stringify({ id: current.id, hiraCode: current.hira_code }),
      signal: AbortSignal.timeout(15_000),
    });
    const revText = await res.text();
    console.log(`Revalidate response (${res.status}): ${revText}`);
  }
}

main().catch((err) => {
  console.error(err.message || err);
  process.exit(1);
});
