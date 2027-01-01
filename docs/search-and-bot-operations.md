# 영문 기평헬스 맵 검색 유입과 봇 운영

- 해외환자가 병원을 찾고 전화·길찾기까지 이어지도록 돕는다. SEO·GEO·AEO 성과는 검색 클릭, AI 추천 유입, 전화·길찾기 클릭으로 확인한다. 전체 운영비 목표는 월 3만원 이하로 관리한다.
- 검증된 Googlebot·Bingbot과 AI 검색·인용용 OAI-SearchBot의 접근을 유지한다. AI 학습용 GPTBot은 검색용 OAI-SearchBot과 별도로 취급한다.
- 대량 학습·백링크 수집 봇은 Vercel 요청량, 경로, 전송량을 확인한 뒤 확인된 봇만 선별 차단한다. Amazonbot·SE Ranking 백링크 봇처럼 이미 적용한 규칙은 추가 전에 현황을 확인한다.
- 정체가 불분명한 자동화는 병원 목록·상세의 반복 패턴을 확인하고 해당 요청에만 제한을 검토한다. 국가나 브라우저 이름만으로 일괄 차단하지 않는다.
- 변경 전후 같은 길이의 기간과 요일을 비교한다. Vercel에서는 봇별 요청·차단, 전송량, 페이지 재생성 사용량을 보고, Search Console과 GA4에서는 자연검색 클릭과 환자 행동을 확인한다. 정상 접근이나 검색 노출에 영향이 발견되면 해당 규칙을 되돌린다.
- GA4의 `/measure/*`는 실제 URL 대신 보내는 화면 유형이다. 병원명·ID·지역명·진료과·검색어·쿼리 문자열을 GA4로 보내지 않는다. Vercel에는 실제 요청 경로가 기록된다. 시간대와 집계 단위를 맞춰 비교하고 GA4 세션과 CDN 요청을 같은 수치로 해석하지 않는다.

## 상세 페이지 캐시와 DB 장애 대응

- 24시간 시험은 골드만 강남·서울역 상세 두 곳에 적용했다. 다른 공개 상세의 기준은 6시간이다. 첫 적용 후 강남만 `public-clinic-detail:goldman-gangnam` 태그로 갱신해 강남 `STALE → HIT`, 서울역 `HIT`를 운영 도메인에서 확인했다. 지점 정보 변경 시 해당 지점 태그만 무효화하고 다음 방문 이후 응답을 확인한다.
- DB 대기 비용은 Vercel 함수 메모리와 Supabase의 시간대별 응답 코드·지연을 대조한다. 12/10~11 급증 때 상세 키는 모두 인덱스가 있었고 REST 503·504·522가 함께 증가했다. DB 장애의 근본 원인은 미확정이다.
- 공개 상세의 Supabase 요청은 8초 한 번으로 제한한다. 정상 본문 캐시가 있는 페이지는 일시 오류에 캐시를 404로 바꾸지 않는다. 배포 후 상세·목록·지도 정상 응답, 시간 초과, 5xx, Vercel 메모리 비용을 비교한다. 24시간 캐시 시험에서 비용 절감액은 아직 확인되지 않았다.

## 비용과 캐시 시험 비교

- Vercel 팀 초과 사용료와 프로젝트 태그별 함수 메모리 비용을 함께 기록한다. Supabase는 같은 UTC 기간의 요청 수, 5xx, 업스트림 응답 8초 이상을 아래 기준으로 집계한다. 업스트림 지연 건수는 앱 타임아웃의 직접 집계와 구분한다.
- 24시간 상세 시험을 공개 연락처와 좌표가 있는 비프리미엄 의료기관 10곳에 추가했다. 최근 24시간 정상 상세 DB 조회 상위 중 선정했으며 개별 조회는 2~4건이었다. 날짜·요일을 맞춰 비교하고 `public-clinic-detail:<공개 상세 ID>`로 해당 기관만 갱신한다.
- 강남역·잠실역 전체 및 비뇨의학과 기본 1km 첫 페이지는 60초간 캐시한다. 검색어, 필터, 다른 반경, 다음 페이지와 GPS 검색은 기존 경로를 사용한다. RPC 로그에서는 세부 입력별 반복 여부를 확인할 수 없어 두 역에서 시험한다.

```sql
SELECT multiIf(log_attributes['request.path']='/rest/v1/rpc/nearby_clinics_page','station_rpc',log_attributes['request.path']='/rest/v1/clinics' AND position(log_attributes['request.url'],'select=id%2Chira_code%2Cname_en')>0,'detail_fields','other') AS route_group, count() AS requests, countIf(log_attributes['response.status_code'] LIKE '5%') AS failures, countIf(toFloat64OrZero(log_attributes['response.origin_time'])>=8000) AS upstream_8s_or_more FROM logs WHERE source='edge_logs' GROUP BY route_group ORDER BY route_group
```

### 도티 일일보고 기준

- 한국시간으로 직전 완료 구간을 기록하고, Vercel과 Supabase는 같은 UTC 시작·종료로 조회한다. Vercel 일별 장부 경계가 한국 17시이면 맞춰 표시한다. 확정 장부와 최신 이메일 알림의 시점이 다르면 두 금액을 더하지 않는다.
- **영문 맵 비용:** 프로젝트 태그의 함수 메모리, ISR 쓰기. **ICAM 팀 비용:** 기본료 제외 추가 사용료와 집계 시각. **Supabase:** 상세 조회와 역 주변 RPC의 요청·5xx·8초 이상 업스트림 응답, 전일 같은 길이와 비교. 접근 불가·집계 지연은 미확인으로 표시한다.
- **캐시:** 상세 시험 12곳과 강남역·잠실역 첫 페이지의 정상 응답, 조회 추이, 장애 시나리오를 본다. 전체 역 주변 RPC 합계는 시험 경로만의 적중률이 아니다. 24시간 시험은 충분한 동기간 로그를 모은 뒤 확대한다.
- **DB 보호:** 공개 상세와 역 기반 조회는 8초 응답 제한을 둔다. 역 기반 조회의 실패를 빈 결과로 캐시하지 않는다. GPS 검색은 별도 경로다.

## 방화벽·자동화 트래픽·장애 진단

1. 운영 호스트, 경로, 쿼리 조건, 한국시간과 UTC 구간을 기록한다. 홈·문제 경로·비교 경로의 HTTP 상태와 실제 본문을 각각 확인한다. HTTP 200이어도 오류 안내가 표시되면 검색 실패로 분류한다.
2. 같은 UTC 구간의 Vercel 운영 함수 로그와 Firewall 이벤트, Supabase 게이트웨이·Postgres 로그를 대조한다. 요청 ID가 연결되지 않으면 시간상 일치와 직접 확인을 구분한다. 방화벽 조치 건수, 함수 오류, DB 실행 제한, 앱 요청 취소, 진단 연결 시간 초과를 별도로 기록한다.
3. 역 주변 장애에는 [읽기 전용 집계 쿼리](../scripts/diagnostics/station-search-incident.sql)를 Supabase 통합 로그의 `logs` 테이블에서 실행한다. 시작·종료 UTC를 명시하고 한 번에 최대 24시간을 조회한다. 게이트웨이와 Postgres 건수는 합산하지 않는다. 8초 미만의 500도 DB `statement_timeout`일 수 있다. `57014`는 오류 메시지까지 확인해 실행 제한과 다른 취소를 구분한다. 역·반경이 로그에 없으면 RPC 전체로 표시한다.
4. DB 병목은 운영 요청과 같은 역할·조건으로 `EXPLAIN`부터 확인한다. 예상 행 수·비용과 실측을 구분한다. 실제 읽기량이 필요하면 여유 있는 시점에 좁은 쿼리 한 건만 제한 시간을 두고 읽기 전용으로 측정한다. 연결이 끊기면 실측 미확보로 남긴다.
5. 스크래핑 의심은 Vercel Firewall에서 경로·반복량·현재 규칙 결과를 먼저 관찰한다. 방어 조치가 필요하면 근거가 있는 패턴에만 로그 관찰 후 제한을 검토하고 환자 접근·검색/인용 크롤러·전화 및 길찾기를 확인한다. 공개 상세의 기본 대응은 기존 Vercel Firewall이다. BotID는 브라우저 전용 고비용 API의 남용 근거가 생기면 다시 검토한다. 광범위한 챌린지, 별도 프록시, 유료 옵션은 별도 운영 결정으로 다룬다.

검증 사례는 [12월 11일 강남역 장애 기록](https://github.com/gipyeong96/cheolsu-orchestrator/blob/main/wiki/04_RUNBOOKS/verification_and_deploy.md#2026-12-11-강남역-주변-검색-장애)을 참조한다.

## 2026-12-23 비캐시 전송량과 SemrushBot

- 공개 상세는 서버 Data Cache와 페이지 ISR을 사용한다. 기본 상세 데이터와 HTML/RSC는 6시간, 시험 대상 상세 데이터는 24시간이다. 상세용 Supabase 조회는 필요한 컬럼을 명시한다. 1시간으로 일괄 단축하면 갱신이 더 잦아질 수 있다. 여러 병원 ID는 각자 캐시 키를 쓰므로 상세 방문 수로 DB 호출 절감량을 추정하지 않는다.
- 역 목록을 확대할 때는 반복 유입이 확인된 역의 공용 기본 첫 페이지만 소규모로 시험한다. RPC 반환 필드와 응답 크기를 먼저 확인하고 검색어·필터·개인 위치 요청은 기존 범위를 따른다.
- 12/22 17:45~12/23 10:09 KST Vercel 분류에서 Semrush 상세 요청 3,189건 중 2,448건이 MISS였다. 영문 운영 호스트의 `/clinics/detail/`에서 `SemrushBot/`만 차단했고 활성 규칙과 일반 상세 200을 확인했다. 적용 직후 차단 건수와 전송량 절감은 미확인이다.
- 같은 길이·시간대의 전후 구간에서 새 방화벽 규칙의 방어 이벤트와 Vercel 상세 경로 HIT/MISS/STALE을 비교한다. Supabase에서는 [읽기 전용 집계 SQL](../scripts/diagnostics/public-read-egress.sql)로 402·5xx·상세 조회·역 RPC를 보고, 비캐시 전송량은 사용량 화면의 실측으로 별도 비교한다. Vercel HIT 비율은 Supabase 캐시 적중률이 아니다. 상세 집계는 지정한 SELECT 형태에 한정된다. 응답 시간 필드의 관측 건수가 적으면 지연 비교에 그 범위를 명시한다.
- [Next.js 14 Data Cache 참고](https://nextjs.org/docs/14/app/api-reference/functions/unstable_cache) · [Vercel Firewall 관측](https://vercel.com/docs/vercel-firewall/firewall-observability) · [Semrush 크롤러](https://www.semrush.com/bot/)

## 2026-12-29 운영 인계 요약 (철수 → 엘파바)

- **Supabase Pro 전환 및 HTTP 402 해소**: 12/24 Supabase 비캐시 전송량이 `5.578GB / 5GB`에 도달해 HTTP 402가 발생했고, 12/24 Supabase Pro 전환 후 해소되었다. 12/29 기준 최근 24시간 Supabase 엣지 로그 161,217건 중 402는 `0건`이었으며, Chrome으로 잠실역 1km 비뇨의학과 18곳과 골드만 잠실점 상세(주소·길찾기) 정상 동작을 확인했다.
- **운영비 목표**: Vercel·Supabase·Google Cloud 합산 **월 3만 원 이하** 관리. Vercel은 팀 전체 청구액과 영문 맵 사용분을 구분해 집계한다.

### 적용된 봇 방어 이력

| 시점 | 적용한 조치 | 확인한 전후 결과 / 근거 |
| --- | --- | --- |
| 10/28 | `meta-externalagent` Vercel 방화벽·`robots.txt` 제한 + 상세 페이지 1시간 캐시 (PR #67) | 변경 전 12시간 CDN 약 10.3만 건 중 해당 봇 약 8.6만 건. 적용 후 대상 403, Googlebot·OAI-SearchBot·PerplexityBot·Facebook 미리보기 200. 상세 캐시 MISS → HIT 확인 |
| 11/22~28 | `GPTBot`·`Reflectionbot`·`Amazonbot`(약 2.2만)·`SE Ranking`(약 2.6만) 차단 + 싱가포르 특정 연결 패턴 브라우저 검증 (`Googlebot`·`Bingbot`·`OAI-SearchBot` 허용 유지; PR #115) | 싱가포르 패턴 규칙 적용 전후 각 2분 비교: 허용 32→0건, 브라우저 검증 0→8건. 장기 절감 효과는 동일 기간 대조로 추가 확인 필요 |
| 12/23 | `/clinics/detail/` 경로에서만 `SemrushBot` 차단 (PR #120) | 차단 직후 일반 접속 200. 13~17시 표본 상세 조회 3,019→2,063건(-31.7%), 역 주변 조회 731→975건(+33.4%). SemrushBot 단독 절감량은 미확인 |

### 인계 후 4가지 운영 기준

1. **Search Console Action (`clinic-search-console.yml`)**: 12/28 보고서에서 `REAUTH_REQUIRED` 확인. 외부 OAuth 앱이 `Testing` 상태라 갱신 토큰이 7일마다 만료된다. 평일 오전 5시 KST 영문 맵 검색 성과 보고서용으로 오전 9시 개발 워크플로와 별개다. 재인증 절차는 [Search Console cloud read](search-console-cloud.md#reauthorization--manual-validation-procedure)를 따른다.
2. **24시간 상세 캐시·역 주변 60초 캐시 유지 및 확대**: 상세 기본 6시간, 12곳 상세 데이터 24시간 시험, 강남역·잠실역 기본 첫 페이지 60초를 유지한다. 동일 시간대 Vercel HIT/MISS, Supabase 조회·비캐시 전송량, 오류·갱신 지연을 대조한 뒤 반복 조회가 많은 역의 기본 첫 페이지만 소규모로 확대한다.
3. **한국어 맵(`map.gipyeong.com`, `gipyeong-clinic-finder-ko`) DB 공유 확인 원칙**: 한·영문 맵은 Git 저장소와 Vercel 배포가 별도이며, 양쪽 운영 `SUPABASE_URL`이 비공개(`sensitive`)라 동일 `clinics` 테이블 공유 여부는 미확인이다. 스키마·RPC·공통 병원 레코드를 수정하기 전에 양쪽 프로젝트 참조를 대조하고, 공유가 확인되면 두 사이트의 검색·상세를 함께 검증한다.
4. **리드·프리미엄 파트너**: 기존 운영 자료는 골드만 5개 지점 노출 기준뿐이며 별도 리드 시트는 없었다. 향후 병원 수정·미노출 문의와 NC Consulting 리드는 [병원 문의·리드 운영 가이드](clinic-inquiry-operations.md)(`clinic_inquiries` + Google Sheets)로 통합 관리한다.
