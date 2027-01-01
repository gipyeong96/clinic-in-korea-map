# 병원 정보 수정·미노출 문의 및 리드 DB 운영 가이드

영문 사이트(`map.clinicinkorea.com`)의 병원 정보 수정·미노출 문의를 **네이버 메일 없이** Gmail(`jowilder96@gmail.com`) + 구조화 웹 폼(`/feedback`) + Supabase 경량 테이블 + Google Sheets 리드 DB로 처리하는 운영 절차입니다. (월 추가 비용 목표: **\$0**)

---

## 1. 구성 요소

| 항목 | 경로 / 식별자 | 역할 |
| --- | --- | --- |
| 웹 접수 폼 | `https://map.clinicinkorea.com/feedback` | 수정(`correction`), 미노출(`missing_listing`), 제휴(`partnership`), 기능 제안(`suggestion`) 접수 + NC Consulting 선택 마케팅 동의 |
| 접수 API | `POST /api/inquiries` | 허니팟·유효성 검증 후 Supabase `clinic_inquiries`에 **INSERT 전용**으로 저장 (공개 SELECT 차단) |
| 타겟 캐시 갱신 API | `POST /api/admin/revalidate-clinic` | `REVALIDATE_SECRET` 검증 후 단일 병원 태그(`public-clinic-detail:<id>`)와 경로만 무효화 |
| Supabase SQL | `db/clinic-inquiries.sql` | `clinic_inquiries`(문의·리드), `clinic_manual_edits`(수동 수정 감사 로그) |
| Google Sheets | `1kee-oU2C0PpHdkXtHl6GtkN4SQCCiIwABSDTFN-9w7M` | `Inquiries` 탭(전체 접수·진단), `Leads_NC` 탭(병원 담당자 리드·마케팅 동의 여부) |
| 진단 스크립트 | `scripts/triage-inquiries.mjs` | 미처리 문의 조회, DB/진료과/지역/좌표 자동 진단, `--mark-diagnosed` 상태 갱신 |
| 승인 반영 스크립트 | `scripts/apply-clinic-edit.mjs` | 기본 `--dry-run`, 명시적 `--apply` 승인 시에만 `clinics` 수정 + `clinic_manual_edits` 기록 + 옵션 타겟 캐시 갱신 |
| 자동 점검 스케줄 | `Korea Clinic Map 평일 문의 자동 진단` | 평일(월~금) 오전 9시 KST 자동 진단·시트 기록·Gmail 회신 초안(Draft) 생성 (**DB 반영·메일 발송은 승인 전 실행 안 함**) |

- Google Sheets URL: https://docs.google.com/spreadsheets/d/1kee-oU2C0PpHdkXtHl6GtkN4SQCCiIwABSDTFN-9w7M/edit

---

## 2. 최초 1회 설정 (완료 — 2026-12-28 기준)

1. **Supabase SQL 실행 완료 (`0da6719`)**
   - `clinic_inquiries`(`source`에 `'naver_mail'` 포함), `clinic_manual_edits` 테이블 및 RLS 정책이 운영 DB에 반영되어 있습니다.
   - `anon` / `authenticated` 역할은 `clinic_inquiries`에 `INSERT`만 가능하며, 리드 이메일·전화번호 조회는 로컬 `.env.local`의 `SUPABASE_SERVICE_ROLE_KEY`로만 수행합니다.
2. **단일 병원 즉시 캐시 갱신 키 등록 완료**
   - Vercel 프로젝트(`clinic-in-korea-map`, `production`/`preview`)와 로컬 `.env.local`에 동일한 `REVALIDATE_SECRET` 값이 등록되어 있습니다.
3. **운영 배포 및 기존 네이버 메일 이관 완료 (`3baa7c6`, `0da6719`)**
   - `map.clinicinkorea.com`에 `/feedback` 구조화 접수 폼, `/api/inquiries`, `/api/admin/revalidate-clinic`가 배포되었습니다.
   - 기존 네이버 메일(`shamaim0604@naver.com`) 5건(`에스비피부과의원`, `루엘의원`, `너와의원`, `닥터파마니의원`, `그대고운피부과의원`) 이관·DB 반영·감사 로그 기록·Google Sheets 동기화 및 Gmail 회신 초안 4건 생성을 완료했습니다.

---

## 3. 일상 운영 흐름 (자동 진단 → 승인 반영)

### A. 평일 오전 9시 KST 자동 점검 (읽기·초안 전용)
1. `node scripts/triage-inquiries.mjs --status new --json`으로 웹 폼 신규 접수 건과 DB 자동 진단 결과를 조회합니다.
2. `gmail readonly search`로 `jowilder96@gmail.com`의 신규 병원 수정·미노출·제휴 메일을 확인합니다.
3. Google Sheets `Inquiries` 탭과 `Leads_NC` 탭에 신규 건을 추가합니다.
4. `gmail mutate create-draft`로 **회신 초안(Draft)만** 생성합니다 (절대 자동 발송하지 않음).
5. 처리한 DB 문의는 `--mark-diagnosed`로 상태와 초안 ID를 기록합니다.

### B. 엘파바 승인 후 반영
1. 먼저 변경 전후를 미리 확인합니다:
   ```bash
   node scripts/apply-clinic-edit.mjs --clinic-id <UUID_OR_HIRA> --address-en "..." --note "문의 #ID 반영"
   ```
2. 승인 후 실제 반영 + 단일 병원 캐시 갱신:
   ```bash
   node scripts/apply-clinic-edit.mjs --clinic-id <UUID_OR_HIRA> --address-en "..." --inquiry-id <INQUIRY_UUID> --note "문의 #ID 반영" --apply --revalidate
   ```
3. Gmail 초안을 검토 후 발송합니다 (`gmail mutate send-draft <DRAFT_ID>` 또는 Gmail 웹에서 직접 발송).

---

## 4. HIRA 정기 갱신 시 수동 수정분 보호

- 승인된 수동 수정은 모두 `clinic_manual_edits` 테이블에 `hira_code`, `before_data`, `after_data`, `note`와 함께 기록됩니다.
- 추후 분기별 HIRA 데이터 재적재 전, `clinic_manual_edits` 목록을 확인해 수동 보정한 병원명·주소·좌표가 덮어쓰이지 않도록 보존하세요.
- `scripts/apply-clinic-edit.mjs`는 명시한 컬럼만 수정하며 `is_premium` 등 미지정 컬럼은 절대 건드리지 않습니다.

---

## 5. 실전 트러블슈팅 및 운영 체크리스트

- **Git 로컬 클론 vs Dropbox 원본 데이터 역할 분리**: 소스 코드 편집·빌드·push는 `/Users/icam/Projects/clinic-in-korea-map`에서만 수행합니다. Dropbox 폴더는 HIRA 원본 엑셀 12종(`data/*.xlsx`)·`merged_clinics.json` 등 대용량 자산 보관 전용이며, `.gitignore`의 `node_modules/` 규칙으로 하위 폴더 `node_modules` 추적을 막습니다.
- **Supabase `57014 statement timeout` 회피 조회 순서**: 대량 `clinics` 테이블에서 다중 컬럼 `or=(...ilike...)`와 무인덱스 `telephone=eq.*` 조건은 타임아웃을 유발합니다. **① `hira_code`/`id` → ② 단일 `name_ko=ilike.*<term>*` 또는 도로명 `address_ko=ilike.*<road>*` → ③ 로컬 Dropbox `data/merged_clinics.json`** 순서로 조회하세요.
- **자동 로마자 `name_en` 미노출 오인 주의**: DB 누락으로 단정하기 전 기계 로마자 표기를 먼저 확인합니다. (실제 사례: 송파구 `에스비피부과의원`이 `Eseubi Dermatology Clinic`으로 등록되어 목록에서 찾기 어려웠던 건 → `SB Dermatology Clinic`으로 보정)
- **SPF 발송 경고 메일 검증 원칙**: 메일 헤더에 SPF 경고(예: `너와의원` 네이버 경고)가 있어도 즉시 기각하거나 그대로 신뢰하지 말고, 공식 홈페이지의 주소·전화·브랜드명과 교차 검증 후 반영합니다.
- **비프리미엄(일반) 프로필 외부 링크 정책**: 공공데이터(HIRA) 기반 일반 프로필에는 외부 홈페이지 링크·별도 예약 안내 문구를 임의로 노출하지 않으며, 회신 초안에도 해당 정책을 정중히 안내합니다.
- **공개 `POST /api/inquiries` INSERT-only RLS 주의**: 공개 `anon` 역할에는 `SELECT` 권한이 없으므로 `.insert(row)` 뒤에 `.select()`를 체이닝하지 마세요.
- *(별도 참고)* `gipyeong96/clinic-in-korea-map`의 `Clinic Map Search Console` GitHub Action 실패(2026-12-14~)는 12/28 보고서에서 `REAUTH_REQUIRED`(외부 OAuth `Testing` 7일 만료)로 확인되었습니다. 재인증 및 수동 검증 절차는 [search-console-cloud.md](search-console-cloud.md#reauthorization--manual-validation-procedure)를 따릅니다.
