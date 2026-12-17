# 영문 맵 주간 가이드 MVP

## 주간 작업

- 기존 글 보강 1편과 신규 영문 가이드 1편을 한 주 묶음으로 준비한다. 새 글은 해외 환자의 예약·찾아가는 길·언어 지원 등 실제 방문 질문을 답한다.
- 기존 GSC 코드의 `collect(include_editorial=True)`를 Google Cloud 편집 작업에서 호출한다. 검증된 영문 맵 URL 속성의 확정 28일 자료에서 공개 가이드와 검색어를 조회한다. 결과는 작업 메모리에서만 쓰고, 원본 검색어와 인증정보는 로그·Git·Slack에 넣지 않는다. 인증 실패와 데이터 부족은 보고에 구분해 표시한다.
- 동일 한국시간 주차의 기존 검토 PR부터 조회한다. 기존 위클리 초안이 있으면 새로 만들지 않는다. 두 편을 검증한 뒤 초안 PR 하나를 준비하고 반음님 Slack 개인 DM에 링크·선정 근거·미확인 항목을 보낸다.
- 원고별 명시적 공개 승인이 있어야 운영에 반영한다. 한글·영문 WordPress 파이프라인은 독립적으로 운영한다.

## Google Cloud 연결 확인

기존 WordPress와는 별도 편집 실행 작업으로 구성한다. 기존 Scheduler 주간 예약은 한 회차가 GSC 읽기부터 PR 검증과 DM까지 성공한 뒤 교체한다. Cloud Run 런타임에서 GSC 속성 읽기, 비공개 작업 자격 증명, 이 저장소의 브랜치·초안 PR 작성 권한, Slack 개인 DM 권한을 각각 검증한다. 자격 증명은 운영 비밀 저장소에서 주입하고, 동일 주간 실행을 겹치지 않게 검증한다. 슬랙 알림 실패는 공개 채널로 재전송하지 않는다. 이 문서는 Google Cloud 연결 및 실사용 배포를 확인한 기록이 아니다.

## 일회성 연결 검증

저장소 루트에서 `docker build -f scripts/editorial/Dockerfile.smoke .`로 이미지를 빌드한다. 이 이미지는 별도 Cloud Run Job에서 수동 실행하고 태스크 1개, 재시도 0회로 설정한다. 기존 WordPress 서비스나 Scheduler에 연결하지 않는다. GSC 읽기 전용 OAuth 변수 세 개와 `CLINIC_MAP_SLACK_BOT_TOKEN`은 Secret Manager에서 주입한다. Slack 앱은 대상 사용자와 DM을 열고 메시지를 게시할 수 있어야 한다.

실행 성공 로그와 개인 DM의 검증 메시지를 함께 확인한다. GSC 데이터가 비어 있으면 0행으로 보고하며, GSC 읽기 실패 시 Slack 발송 단계에 도달하지 않는다. Slack 응답에서 대상 개인 채널과 메시지 타임스탬프를 확인한 경우에만 성공으로 기록한다. 메시지에는 집계 기간과 행 수만 담는다. 이 검증으로 주제 선정·원고·PR 자동 생성이 가동된 것으로 처리하지 않는다.

### Cloud Build로 이미지 빌드

저장소 루트에서 `gcloud builds submit --config scripts/editorial/cloudbuild.smoke.yaml --substitutions=_IMAGE=<Artifact Registry 이미지 URI>`를 실행한다. 기존 Artifact Registry 저장소와 고유 이미지 태그를 지정한다. 이 설정은 이미지를 빌드하고 푸시하며 Cloud Run 서비스나 예약을 변경하지 않는다. 실행 계정에는 영문 맵 GSC 자격과 Slack 봇 토큰을 기존 운영 방식에 맞게 연결한 후 일회성 작업을 실행한다.
