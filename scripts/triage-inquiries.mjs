#!/usr/bin/env node
/**
 * Read-only diagnosis & status-update helper for Korea Clinic Map inquiries.
 * Uses SUPABASE_SERVICE_ROLE_KEY from .env.local (never exposed to browser/Vercel anon).
 * Zero external npm dependencies (uses Node 18+ built-in fetch).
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
  const opts = { status: 'new', json: false, help: false, synced: false };
  for (let i = 0; i < argv.length; i++) {
    const arg = argv[i];
    if (arg === '--help' || arg === '-h') opts.help = true;
    else if (arg === '--json') opts.json = true;
    else if (arg === '--synced') opts.synced = true;
    else if (arg === '--status') opts.status = argv[++i] || 'new';
    else if (arg === '--mark-diagnosed') opts.markDiagnosed = argv[++i];
    else if (arg === '--summary') opts.summary = argv[++i];
    else if (arg === '--draft-id') opts.draftId = argv[++i];
    else if (arg === '--note') opts.note = argv[++i];
    else throw new Error(`Unknown option: ${arg}`);
  }
  return opts;
}

function printHelp() {
  console.log(`Usage:
  node scripts/triage-inquiries.mjs [--status new,diagnosed] [--json]
  node scripts/triage-inquiries.mjs --mark-diagnosed <id> --summary "..." [--draft-id "..."] [--synced] [--note "..."]

Environment (.env.local):
  NEXT_PUBLIC_SUPABASE_URL
  SUPABASE_SERVICE_ROLE_KEY`);
}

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
      ...(method === 'PATCH' ? { Prefer: 'return=representation' } : {}),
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
    const code = data && typeof data === 'object' ? data.code : '';
    const message = data && typeof data === 'object' ? data.message : String(data);
    if (res.status === 404 || code === 'PGRST205' || /clinic_inquiries/i.test(message) && /does not exist|schema cache/i.test(message)) {
      throw new Error(
        'Table clinic_inquiries does not exist in Supabase yet. Run db/clinic-inquiries.sql once in the Supabase SQL Editor first.'
      );
    }
    throw new Error(`Supabase REST error (${res.status} ${code}): ${message}`);
  }
  return data;
}

const CLINIC_SELECT =
  'id,hira_code,name_ko,name_en,address_ko,address_en,telephone,latitude,longitude,is_premium,departments,department_source,has_specialist,category_id,location_id,categories(slug,name_en),locations(slug,name_ko,name_en)';

const UUID_RE = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

function sanitizeIlike(input) {
  return String(input || '').replace(/[%_,()*]/g, ' ').trim().slice(0, 100);
}

async function lookupClinics(cfg, inquiry) {
  if (inquiry.clinic_id) {
    const col = UUID_RE.test(inquiry.clinic_id) ? 'id' : 'hira_code';
    const rows = await restRequest(
      cfg,
      `clinics?select=${encodeURIComponent(CLINIC_SELECT)}&${col}=eq.${encodeURIComponent(inquiry.clinic_id)}&limit=5`
    );
    if (Array.isArray(rows) && rows.length > 0) return { matchedBy: col, rows };
  }

  const term = sanitizeIlike(inquiry.clinic_name);
  if (term) {
    const orFilter = `or=(name_ko.ilike.*${term}*,name_en.ilike.*${term}*)`;
    const rows = await restRequest(
      cfg,
      `clinics?select=${encodeURIComponent(CLINIC_SELECT)}&${encodeURIComponent(orFilter).replace(/%3D/g, '=').replace(/%28/g, '(').replace(/%29/g, ')').replace(/%2C/g, ',')}&limit=5`
    );
    if (Array.isArray(rows) && rows.length > 0) return { matchedBy: 'name_search', rows };
  }

  return { matchedBy: 'none', rows: [] };
}

function diagnoseInquiry(inquiry, lookup) {
  const notes = [];
  const primary = lookup.rows[0] || null;

  if (!primary) {
    notes.push('DB에서 매칭되는 병원을 찾지 못했습니다. (HIRA 원본 누락, 폐업/신규개원, 또는 병원명 표기 차이 가능성)');
    return { matched: false, matched_by: lookup.matchedBy, candidates: [], summary: notes.join(' / ') };
  }

  const depts = Array.isArray(primary.departments) ? primary.departments : [];
  const deptSlugs = depts.map((d) => d && d.slug).filter(Boolean);
  const loc = primary.locations || {};
  const hasCoords =
    typeof primary.latitude === 'number' &&
    typeof primary.longitude === 'number' &&
    primary.latitude !== 0 &&
    primary.longitude !== 0;

  if (inquiry.inquiry_type === 'missing_listing') {
    const reqDept = (inquiry.department_slug || '').trim().toLowerCase();
    const reqArea = (inquiry.area_text || '').trim().toLowerCase();

    if (reqDept) {
      if (deptSlugs.includes(reqDept)) {
        notes.push(`진료과(${reqDept}) 매핑 정상`);
      } else {
        notes.push(
          `진료과(${reqDept}) 미포함 — 현재 DB 진료과: [${deptSlugs.join(', ') || '없음'}] (대표 카테고리: ${primary.categories?.slug || '없음'})`
        );
      }
    } else {
      notes.push(`현재 DB 진료과: [${deptSlugs.join(', ') || '없음'}]`);
    }

    if (reqArea) {
      const haystack = `${primary.address_ko || ''} ${primary.address_en || ''} ${loc.name_ko || ''} ${loc.name_en || ''} ${loc.slug || ''}`.toLowerCase();
      if (haystack.includes(reqArea)) {
        notes.push(`지역(${inquiry.area_text}) 주소/지역명 일치 확인`);
      } else {
        notes.push(
          `지역(${inquiry.area_text}) 불일치 — 현재 주소: ${primary.address_ko || '없음'} / location: ${loc.name_ko || loc.slug || '없음'}`
        );
      }
    }

    if (!hasCoords) {
      notes.push('좌표(lat/lng) 누락 또는 0으로 역 주변 반경 검색 미노출 가능');
    }

    if (!primary.is_premium) {
      notes.push('비프리미엄(일반) 병원으로 페이지당 정렬 순서상 뒤 페이지에 위치할 수 있음');
    }
  } else if (inquiry.inquiry_type === 'correction') {
    notes.push(
      `현재 DB 정보 — 영문명: ${primary.name_en || '-'} / 국문명: ${primary.name_ko || '-'} / 주소: ${primary.address_ko || '-'} / 전화: ${primary.telephone || '-'} / 좌표: ${hasCoords ? `${primary.latitude},${primary.longitude}` : '없음'}`
    );
    if (primary.is_premium) {
      notes.push('주의: 프리미엄/파트너 병원(is_premium=true) — 수정 시 수동 승인 및 브랜드 정보 확인 필수');
    }
  } else if (inquiry.inquiry_type === 'partnership') {
    notes.push(`해외환자 유치/프리미엄 제휴 문의 (마케팅 수신 동의: ${inquiry.marketing_consent ? '동의' : '미동의'})`);
  } else {
    notes.push('기능 제안/일반 문의');
  }

  return {
    matched: true,
    matched_by: lookup.matchedBy,
    primary_clinic: {
      id: primary.id,
      hira_code: primary.hira_code,
      name_ko: primary.name_ko,
      name_en: primary.name_en,
      address_ko: primary.address_ko,
      address_en: primary.address_en,
      telephone: primary.telephone,
      latitude: primary.latitude,
      longitude: primary.longitude,
      is_premium: primary.is_premium,
      departments: deptSlugs,
      department_source: primary.department_source,
      location: loc,
    },
    candidates: lookup.rows.map((r) => ({ id: r.id, hira_code: r.hira_code, name_ko: r.name_ko, address_ko: r.address_ko })),
    summary: notes.join(' | '),
  };
}

async function main() {
  const opts = parseArgs(process.argv.slice(2));
  if (opts.help) {
    printHelp();
    return;
  }
  const cfg = getConfig();

  if (opts.markDiagnosed) {
    if (!UUID_RE.test(opts.markDiagnosed)) {
      throw new Error('--mark-diagnosed requires a valid inquiry UUID.');
    }
    const patch = {
      status: 'diagnosed',
      updated_at: new Date().toISOString(),
    };
    if (opts.summary) patch.diagnosis_summary = opts.summary;
    if (opts.draftId) patch.gmail_draft_id = opts.draftId;
    if (opts.note) patch.handled_note = opts.note;
    if (opts.synced) patch.sheet_row_synced_at = new Date().toISOString();

    const updated = await restRequest(
      cfg,
      `clinic_inquiries?id=eq.${encodeURIComponent(opts.markDiagnosed)}`,
      { method: 'PATCH', body: patch }
    );
    console.log(JSON.stringify({ ok: true, updated }, null, 2));
    return;
  }

  const statuses = opts.status
    .split(',')
    .map((s) => s.trim())
    .filter(Boolean);
  const statusFilter = statuses.length === 1
    ? `status=eq.${encodeURIComponent(statuses[0])}`
    : `status=in.(${statuses.map((s) => encodeURIComponent(s)).join(',')})`;

  const inquiries = await restRequest(
    cfg,
    `clinic_inquiries?select=*&${statusFilter}&order=created_at.asc&limit=100`
  );

  const results = [];
  for (const inquiry of inquiries) {
    const lookup = await lookupClinics(cfg, inquiry);
    const diagnosis = diagnoseInquiry(inquiry, lookup);
    results.push({ inquiry, diagnosis });
  }

  if (opts.json) {
    console.log(JSON.stringify({ count: results.length, items: results }, null, 2));
    return;
  }

  console.log(`Found ${results.length} inquiry record(s) with status [${statuses.join(', ')}].`);
  for (const { inquiry, diagnosis } of results) {
    console.log('---');
    console.log(`[${inquiry.status}] ${inquiry.id} | ${inquiry.inquiry_type} | ${inquiry.created_at}`);
    console.log(`Clinic: ${inquiry.clinic_name || '-'} (${inquiry.clinic_id || '-'})`);
    console.log(`Contact: ${inquiry.contact_name || '-'} <${inquiry.contact_email}> ${inquiry.contact_phone || ''} | NC consent: ${inquiry.marketing_consent ? 'YES' : 'NO'}`);
    console.log(`Message: ${inquiry.message}`);
    console.log(`Diagnosis (${diagnosis.matched_by}): ${diagnosis.summary}`);
  }
}

main().catch((err) => {
  console.error(err.message || err);
  process.exit(1);
});
