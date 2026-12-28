## Homepage usability preference — 2026-10-26

- Improve usability alongside organic discovery and speed. The user finds the homepage text-heavy and visually undifferentiated.
- Use clinics.seoul.kr and koreaclinicgo.com as design references for clear search hierarchy, visual care categories and progressive disclosure, not as sources of copied content or provider eligibility claims.
- Prefer short labels, restrained icons/emoji paired with text, and accessible click/tap/keyboard disclosures for supplementary explanations. Do not rely on hover-only tooltips. Keep essential scope, consent and data limitations visible where needed.
- Keep the homepage free of added disease menus. Preserve crawlable navigation and content, and avoid heavy UI dependencies for simple disclosures.

# Care guide and blog editorial preferences

- For articles about consulting clients, consult the hospital's official English website before drafting. Use relevant condition, examination, treatment, equipment and branch pages to make the article specific and useful.
- Distinguish services described by the hospital from independently sourced general medical information. Verify the latter with authoritative clinical sources.
- Explain practical selection criteria, relevant questions for a consultation and what to confirm at the branch. Avoid generic copy, unsupported superiority claims, guaranteed outcomes or invented branch-specific capabilities.
- Link directly to relevant official condition/service pages and record the source and check date. Disclose the consulting relationship.
- Do not infer English-speaking clinicians or interpretation availability from international-patient registration.
- Research is read-only unless the user also asks to change hospital records or publish an article.

## Growth measurement

- As of 2026-10-26, prioritize organic SEO, answer usefulness and AI search discoverability (AEO/GEO). Paid Meta experiments and additional reel production are lower priority unless the user requests them. Do not equate ordinary organic traffic with verified AI citations or referrals.

- Assess acquisition, search visibility, site usability and Meta experiments together. Verify the jowilder96@gmail.com account, Search Console map.clinicinkorea.com property and GA4 property 559263056 / G-0TP3EDEP3R before reporting.
- Keep measurement at coarse page/action levels. Do not transmit search terms, GPS, hospital identifiers or condition-specific paths. Do not treat phone/directions clicks as confirmed appointments or visits.
- Existing analytics history and IDs must be preserved. Exclude internal browsers through /measurement before future QA; do not activate irreversible GA data filters without a tested review.

## Patient discovery, operating cost, and revenue — 2026-11-22

- Prioritize real patients finding the right clinic. For SEO, AEO and GEO, improve pages that answer practical specialty, location and visit questions with verified information. Keep search, maps, opening hours, contact and directions easy to use on mobile. Avoid bulk expansion of thin pages.
- Review Search Console clicks and impressions for meaningful queries and landing pages. Use aggregated searches, directions and phone clicks as signs of usefulness. Log verified AI citations or referrals separately. Investigate sudden low-engagement traffic spikes against server logs before counting them as growth.
- Preserve legitimate search, AI search, review and link-preview crawlers. Target confirmed high-volume training crawlers and abnormal request signatures with narrow rules. Check that legitimate landing pages and crawlers still work after changes.
- Keep total monthly operating costs attributable to this project at or below KRW 30,000, including Vercel, Google API, and Supabase charges. Include the project's attributable share of shared fees, distinguish estimates from verified charges, and flag projected overruns. Prefer the free map embed and load it when users need a location. Review this project's Vercel usage, shared Supabase egress and limits, and map usage separately. Reduce unnecessary fields and duplicate reads, cache public data where appropriate, and compare requests and bytes before and after deployment. Verify search, map and profile flows before shipping cost changes.
- Grow revenue gradually after AdSense approval. Start with one manually placed unit below a substantive article or guide. Keep automatic ads off and keep ads away from search, maps, clinic profiles, phone and directions. Review revenue alongside real traffic and usability before expanding placement.

## 영문 맵 검색 유입과 봇 운영

- 해외환자의 병원 탐색을 우선한다. 검색·인용용 크롤러의 접근을 유지하고 Vercel에서 확인한 대량 학습·수집 봇만 선별 제한한다.
- 운영 변경 전후에는 전송량과 재생성 사용량, 검색 클릭과 전화·길찾기 클릭을 함께 비교한다.
- GA4에는 실제 병원 주소나 진료과·검색어 대신 화면 유형만 보낸다.
- 판단 기준과 검증 절차는 [검색 유입과 봇 운영](docs/search-and-bot-operations.md)을 따른다.
- 공개 데이터 캐시나 봇 차단을 바꿀 때는 [전송량 검증 절차](docs/search-and-bot-operations.md#2026-12-23-비캐시-전송량과-semrushbot)를 사용한다.

## Repository workflow and clinic inquiry operations — 2026-12-28

- **Workspace split:** Edit, build, and push source code ONLY from the clean local Git clone (`/Users/icam/Projects/clinic-in-korea-map`). Treat the Dropbox folder solely as read-only archive storage for large raw HIRA datasets (`data/*.xlsx`, `data/merged_clinics.json`) and brand assets; never commit `node_modules/`.
- **Official inquiry channel:** Use `jowilder96@gmail.com` and `/feedback` (`POST /api/inquiries` → Supabase `clinic_inquiries`). Do NOT reintroduce `shamaim0604@naver.com` in UI or legal pages. Keep SEO `naver-site-verification` and Naver search referrers in `lib/measurement.ts`.
- **Privacy & NC Consulting leads:** `clinic_inquiries` is strictly INSERT-only for public roles (never chain `.select()` after public `.insert()`), and `clinic_manual_edits` is `service_role`-only. Do not send marketing/sales materials to leads unless `marketing_consent = true` and approved.
- **Approval & cache safety:** Never modify `clinics` or send outbound emails without explicit user approval. Default to `--dry-run` in `scripts/apply-clinic-edit.mjs`, never touch `is_premium` or unspecified columns, log approved edits in `clinic_manual_edits`, and refresh only the single clinic cache via `/api/admin/revalidate-clinic` (`public-clinic-detail:<id>`).
- **Operational procedures:** Follow `.agents/skills/clinic-map-inquiry-ops/SKILL.md` and `docs/clinic-inquiry-operations.md` for triaging clinic correction and missing-listing requests.
