# Pathfinder UI 이식 — 현재 인수 문서 (2026-07-22)

> 다음 에이전트는 이 문서를 먼저 읽고 `main`에서 재개한다.
> 태스크 원본과 V1~V7 정의는 저장소 루트 `PATHFINDER_UI_PORT_PLAN.md`에 있다.
> 두 문서가 충돌하면 이 문서의 현재 상태와 확정 결정이 우선한다.
> 상태 용어를 엄격히 구분한다: **검증 완료**는 구현과 요구 검증이 끝난 상태, **병합**은 코드가 HEAD에 있으나 수용검증이 남은 상태, **부분 검증**은 명시된 수동·실데이터 항목이 남은 상태다.

## 0-B. 현재 상태 — Wave 5 P7-5 문서화 완료·잔여 BLOCKED deferred (2026-07-22 오케스트레이터 갱신) ★ 최신

**Phase 6 코드 통합 경계 = `c079c3c3`**, **P7-1 구현 경계 = `e393d860`**,
**P7-2 구현 경계 = `071333c1`**, **P7-3 구현 경계 = `a6bc6981`**이다. 현재 HEAD는
`git log`로 확인한다. origin은 사용자 fork이고 upstream에는 push하지 않는다.

### 통합·직접 검토 완료

| 태스크 | main 커밋 | 판정 |
|---|---|---|
| P6-1 Connection Mass | `0890c52c` (기존 병합) | merged + unit pass, runtime partial pass |
| P6-2 Thera 조사 | `16e5972b` (기존 병합) | 조사 완료 |
| P6-3 Thera 이벤트 | `58154221` (기존 병합) | merged + V3 pass, runtime partial pass |
| P6-8 헤더 TQ 상태 | `319c8166` | merged + static/unit pass, online runtime pass; offline BLOCKED |
| P6-4 Thera 위젯 | `40ea8814` | merged + static/unit pass, runtime partial pass |
| P6-5 활동 데이터 | `4b2c58e3` | merged + V3 tests pass, runtime pass on highsec/nullsec/zero state |
| P6-6 활동 그래프 | `d8de6b5b` | merged + static/unit pass, runtime partial pass |
| P6-9 breadcrumb 조사 | `c079c3c3` | 조사 완료, full faithful 구현 불가 판정·미구현 |
| P6-7 Phase 6 게이트 | `P6-7-phase6-verification.md` | static/unit PASS, runtime partial pass; 잔여 BLOCKED 명시 |
| P7-1 단축키 | `e393d860` | merged + static/unit pass, runtime partial pass |
| P7-2 toast | `071333c1` | merged + static/unit pass, success/Default runtime pass; info/error BLOCKED |
| P7-3 딥링크 | `a6bc6981` | merged + static/unit/runtime pass; cross-map 비필수 잔여 BLOCKED |
| P7-5 최종 인수 | `docs/ui-port/FINAL.md` | 통합 게이트·알려진 한계·업스트림 머지 가이드 기록 |

원 WIP `114dca2c`/`38babbf8`/`3deac90c`는 각 기존 worktree에서 이어받아
마감했다. 이제 canonical 결과는 위 `main` 커밋들이며 재구현하지 않는다. 기존 worktree는
삭제하지 않았고 사용자 정리 전까지 보존한다.

직접 diff 검토 및 별도 최종 리뷰 결과:

- `36215c5f..c079c3c3`은 37개 파일, Phase 6 범위 밖 변경 및 신규 의존성 없음.
- Default 분기와 기존 visible widget 기본값 보존. 신규 위젯 3종은 기본 숨김.
- 이벤트 계약은 `get_system_activity`와 `get_server_status` 추가 전용. 기존 항목 삭제·변경 없음.
- P6-1 `to_8` 충돌은 P6-4를 `to_9`로 바꾸고 current version 9로 조정해 해소.
- 리뷰 중 Thera fabricated 수명/열, 권한 누락, stale polling과 activity malformed-zero
  처리를 수정한 뒤 재검토. 최종 통합 리뷰는 추가 발견사항 없음.

### 통합 HEAD 게이트 (`c079c3c3`, 컨테이너 실측)

- tsc 93 errors (기준 동일, 신규 0)
- eslint 269 problems / 207E+62W (기준 동일, 신규 0)
- Vite production build 성공 (1,892 modules)
- Jest **22 suites / 125 tests 전부 통과**
- Phase 6 관련 ExUnit **21 tests / 0 failures**
- 일반 `mix compile` 성공
- `mix compile --warnings-as-errors`는 이번 diff 밖의 기존 파일 4곳/경고 5건 때문에 실패
- 변경 Elixir 파일 `mix format --check-formatted`는 Windows CRLF checkout 문제로 실패
- `git diff --check` 성공, build 뒤 tracked 산출물 변경 없음

세부 명령과 판정은 `docs/ui-port/notes/P6-7-phase6-verification.md`를 따른다.

### 런타임 부분 PASS — 잔여 BLOCKED로 Wave 4 미종료

사용자가 EVE SSO 로그인을 완료한 뒤 인증된 인앱 브라우저에서 실제 UI와 공개 데이터를
검증했다. 검증용 공개 태양계 3개와 테스트 웜홀 연결 1개를 현재 맵에 추가했고 삭제하지
않았다. 이름·ID·캐릭터·계정 정보와 스크린샷은 기록하지 않았다.

런타임 PASS 또는 부분 PASS:

- Connection Mass의 미선택/선택 상태, 질량 필드, passage 없음 상태
- Thera 실데이터 27~28행, 허용 CTA, 수동 refresh, existing-system center
- Activity의 미선택/0건 상태, highsec/nullsec 시스템 전환과 4-bar SVG
- TQ online/players/녹색 상태점 및 Default 부재
- 신규 위젯 3종 on/off, dock/floating 왕복, Default round-trip
- floating과 dock 각각의 F5 후 theme/mode/visibility 및 맵 노드·연결 복원
- 최종 브라우저 console error 0, 전체 상호작용 뒤 서버 `[error]`/`[critical]` 0

잔여 BLOCKED:

- 실제 passage 실시간 추가와 passage 질량 수동 보정
- Thera 정확한 5분 자동 재호출 시각 및 제한 권한 `ADD_SYSTEM` 거부
- 실 TQ offline 상태
- 현재 한 개뿐인 map tab 사이의 맵 전환
- 제한 권한 계정 및 두 번째 로그인 세션

사용자 지원: passage가 있는 테스트 연결, 제한 권한 계정, 두 번째 로그인 세션, 접근 가능한
두 번째 맵이 필요하다. 정확한 Thera 5분 주기와 TQ offline까지 실상태로 요구한다면 이를
관측할 시간/환경도 필요하다. 값을 조작해 PASS 처리하지 않는다. 토큰, 캐릭터명, 초상화,
계정 식별값은 채팅·문서·스크린샷에 남기지 않는다.

### Wave 5 완료 단위와 최종 판정

2026-07-20 사용자 결정으로 위 Wave 4 잔여 BLOCKED는 PASS로 승격하지 않고 deferred
목록으로 유지한 채 Wave 5를 진행했다. P7은 `P7-1 → P7-2 → P7-3 → P7-5` 순서를
지켜 각 태스크를 조사/구현/런타임 검증의 작은 단위로 처리했다.

- **P7-1a 단축키 충돌 조사: 완료** (`b973522e`). Pathfinder-only 키맵, 입력 focus guard,
  구현 파일 경계를 `docs/ui-port/notes/P7-1-shortcut-inventory.md`에 확정했다.
- **P7-1b 구현·정적/단위 게이트: PASS** (`e393d860`). tsc 93 / eslint 269로 신규 0,
  Vite 성공, Jest 26 suites / 145 tests 전부 통과.
- **P7-1c 인증 브라우저: 부분 PASS.** 검색·도움말·시스템 추가 진입·Default 비활성·F5
  복원은 통과. 실제 삭제, 복수 map tab, fullscreen API, 엄격한 F5 console-zero는 BLOCKED.
  세부 판정은 `docs/ui-port/notes/P7-1-phase7-shortcuts-verification.md`를 따른다.
- **P7-2 조사·구현·정적/단위 게이트: PASS** (`071333c1`). 공용 Provider만
  Pathfinder-scoped dark card와 success/error/info/warn 좌측 색 border로 스킨했다.
  tsc 93 / eslint 269로 신규 0, Vite 성공, Jest 27 suites / 147 tests 전부 통과.
- **P7-2 runtime: 부분 PASS.** 안전한 success toast의 우상단 dark card/초록 border,
  Default class 제거·기존 Provider 보존, clean console을 통과했다. 제품 info 발신 경로와
  제한 권한 오류 세션은 BLOCKED — `P7-2-toast-verification.md` 참조.
- **P7-3 조사·구현·게이트: PASS** (`a6bc6981`). Pathfinder-only `system` 단일 쿼리,
  current-map membership, LiveView replace patch, browser-pop 복원을 구현했다. 전용 Jest
  15 tests와 ExUnit 4 tests가 통과했다.
- **P7-3 runtime: PASS.** 실데이터 단일 선택→URL, URL 복사→새 탭 선택 복원, 다른 경로
  이동 후 browser back 복원, Default 비활성/Pathfinder 복귀, clean console을 통과했다.
  두 번째 접근 가능 맵은 없어 cross-map 재검증만 비필수 잔여로 남겼다.
- **P7-4 optional magnetizer: deferred backlog.** 코드와 스파이크 노트는 만들지 않았다.
- **P7-5: 문서화 완료.** 최종 분류, 누적 수용조건, privacy 때문에 생략한 screenshot,
  알려진 한계와 merge guide는 `docs/ui-port/FINAL.md`를 따른다.

Wave 5 최종 통합 게이트:

- tsc 93 errors / eslint 269 problems(207E+62W): 기존 기준과 동일, 신규 0
- Vite production build: 1,897 modules, PASS
- 전체 Jest: 28 suites / 162 tests / 0 failures
- P7-3 ExUnit: 4 tests / 0 failures
- 일반 `mix compile`: PASS
- clean `mix compile --warnings-as-errors`: 기존 앱·dependency 경고로 실패
- 전체 ExUnit: 930 tests / 13 기존 failures / 64 excluded / 22 skipped
- `36215c5f..a6bc6981` event enum diff: 3개 추가, 삭제·변경 0

전체 ExUnit 13 failures는 2026-07-16의 905 tests 기준에서도 같은 개수로 기록된
Map duplication, slug recovery, AuthController flash 회귀다. Wave 4/P7 deferred 항목은
`FINAL.md`의 알려진 한계·수동 확인 목록에 이관했다. P7 최종 서버가 detached exec로
기동돼 최신 브라우저 구간의 독립 서버 로그 증거는 없으며 이를 error 0으로 과장하지 않는다.

**R2 근본원인 정정 (이력):** 헤더 Menu 클릭을 가로챈 `i.pi.pi-chevron-down`은 LiveView 컨트롤이 아니라 **P5-6 MapOverlayStrip의 collapse caret**이었다. `.OverlayStrip`이 `top:6px right:6px z-index:6`으로 뷰포트 우상단(헤더 Search/Menu 자리)에 앵커됐던 것. 수정은 `top: 78px`(헤더 40 + 탭 32 + 여백 6) 1줄. Default 불변(strip은 pathfinder 전용).

### 알려진 환경 사실 (다음 에이전트가 시간 낭비하지 않도록)

- **호스트 `npx`가 깨져 있다** — TypeScript/eslint가 없으면 엉뚱한 npm 패키지로 해석됨. 게이트는 컨테이너에서 실행: `docker compose exec -T wanderer bash -lc 'cd /app/assets && node node_modules/typescript/bin/tsc --noEmit'` 식으로 `node node_modules/<pkg>/bin/...` 직접 호출. 호스트에 yarn 없음.
- **repo의 `.ex` 파일은 CRLF로 커밋돼 있다** (bec26e40 이전부터). 따라서 `mix format --check-formatted`는 Windows 체크아웃에서 파일 전체가 재출력되며 실패한다 — 이번 wave의 회귀가 아니다. 포맷 판정은 워커 worktree(LF)에서 하거나 실패를 이 사유로 기록한다.
- clean 격리 `mix compile --warnings-as-errors`는 Phase 6 diff 밖의 기존 경고 5건 때문에 실패한다. 일반 compile은 성공하고 Phase 6 대상 ExUnit 21건은 통과했다. 해당 경고를 Wave 4 회귀로 기록하거나 범위 밖에서 수정하지 않는다.
- Docker Desktop이 세션 중 여러 번 죽었다. 게이트/앱 실행 전 `docker info`로 엔진 확인 → 필요시 `Start-Process "C:\Program Files\Docker\Docker\Docker Desktop.exe"` 후 `docker compose up -d`.
- 2026-07-20 사용자 로그인 뒤 인앱 브라우저 런타임을 검증했다. Docker Desktop과 SSO 세션이 반복해서 죽을 수 있으므로 잔여 검증 재개 전 로그인과 엔진부터 다시 확인한다.

## 0-A. Wave 3C 통합 후 상태 (2026-07-16, 이력)

- 당시 로컬 `main` HEAD는 `9089e2b1` (P4-8 `21e8ed16`, P4-9 `aa1cff8e`를 각각 merge `02cc7ee9`/`9089e2b1`로 통합). 이후 Wave 3 문서 커밋까지 포함해 `a825c2d2`가 origin/main에 반영됐고, 현재 상태는 §0-B를 따른다.
- Wave 3B 감사와 Wave 3C 통합 게이트 결과는 `notes/WAVE3-VERIFICATION.md` §1~§9에 기록. 통합 HEAD 게이트: tsc 93(신규 0) / eslint 269(신규 0) / Jest 13 suites 74 tests 전부 통과 / vite dev build 성공.
- 감사 발견 결함: D1(Medium, P5-3 확인창이 `ref.current.edge`를 실행 시점에 읽음 — modal 기본값이 완화 요인, hardening 권고), D2(Low), D3(Info). 상세는 WAVE3-VERIFICATION.md §3~§5.
- **런타임 수용검증 완료 (2026-07-16 저녁, 로그인 확보 후):** P5-2~P5-7과 P4-8/P4-9의 실행 가능한 전 항목이 실브라우저에서 **runtime pass** — WAVE3-VERIFICATION.md §10(1차)/§11(최종) 참조. 두 세션 broadcast, 상태 7종 F5, 확인창 Cancel/Accept, D1 마우스 재현 불가(모달 마스크), ESC 닫힘, 실 EOL hover 배지, Routes 스트립/평균보안/Not Found, Signatures 게이지/필터/leads-to, Kills 풀폭 바, Default 회귀 전부 포함.
- 잔여 BLOCKED (§11.4): 제한 권한 계정 gating, nullsec 페어가 필요한 scope-change 확인창, 실물 키보드 ESC 스윕 3건뿐.
- 신규 결함: **R1**(Medium, 간헐적 LiveView 세션 desync/로더 고착 — P5 회귀 아님, 서버 상태 무결, 업스트림 후보), **R2**(Low, 1340px에서 헤더 Menu 버튼이 LiveView chevron에 hit-area 가림). §11.2 참조.
- 테스트 잔재: `pf-ui-wave3` 맵(시스템 3, 시그니처 3, 허브 3) — 삭제해도 무방.
- Wave 3 통합 수용조건은 위 3건의 좁은 잔여 항목을 제외하고 닫혔다. (Wave 4 착수 상태는 §0-B 참조.)

## 0. 즉시 확인할 상태 (2026-07-16 재감사)

- 브랜치: `main`, HEAD `bec26e40`; `origin/main`과 동기화(ahead/behind `0/0`). 병합되지 않은 로컬 Wave 브랜치는 없다.
- **Wave 2는 마감됐다.** P3-5/P4-7 런타임 검수 결과는 `notes/P3-5-phase3-verification.md`, `notes/P4-7-phase4-verification.md`를 참조한다.
- **Wave 3의 P5-2~P5-7 코드와 P5-8 조사 산출물은 `main`에 병합됐다. 그러나 통합 런타임 수용검증은 완료되지 않았다.** 커밋 존재만으로 완료 처리하지 않는다.
- 개정 Wave 3 범위의 **P4-8/P4-9는 미착수**다. Phase 6과 Phase 7도 미착수다.
- 기준 호스트는 과거와 현재 모두 **Windows 10 + Docker Desktop(WSL2 backend)** 이다. Windows 11로 기록하거나 전제하지 않는다.
- 앱 구동: devcontainer compose가 **4-컨테이너 구성**으로 확장됨(`3c0cbdc4`) — wanderer, db, eve-route-builder, wanderer-kills (community-edition과 동일). `cd .devcontainer && docker compose up -d` 후 `docker compose exec -T wanderer bash -lc "cd /app && mix phx.server"`.
- 복원할 기존 개발 DB는 없다. 개발·테스트 DB는 현재 환경에서 새로 만들며, 과거 DB 백업이나 데이터 복구를 선행조건으로 두지 않는다.
- 로컬 `.env`는 이전 개발 PC에서 복사한 파일이며 Git에서 제외된다. 파일에 없는 `CLOAK_KEY`/`FALLBACK_CLOAK_KEY` 등은 원래 없던 값으로 취급하고 임의 생성하지 않는다. 비밀값을 로그·문서·스크린샷에 출력하지 않는다.

### 해소됨: 16a64a52 임시 커밋과 Routes By 차단점

- 오진 기반 임시 커밋 `16a64a52`는 **푸시 전 히스토리에서 드롭**하고 `WRoutesUser.tsx`를 원복했다.
- Routes By 크래시의 근본 원인(업스트림 가드 누락 + `CUSTOM_ROUTE_BASE_URL` 미설정)은 **코드 무수정으로 해소** — 공식 eve-route-builder 컨테이너를 붙여 운영과 동일 구성으로 만들었고, Routes By는 실데이터로 동작한다. 상세와 업스트림 버그 분석은 P3-5 노트 §Blocker resolution.
- 업스트림 제보(routes_by.ex 가드 누락) 여부는 사용자 미결정 — 후보로 남음.

## 1. 범위별 실제 상태

| 범위 | 상태 | 근거 |
|---|---|---|
| Phase 0 | 검증 완료 | 환경, 기준선, Default/Pathfinder 캡처 각 8장, Pathfinder v2.2.4 레퍼런스 |
| Phase 1 | 검증 완료 | 토큰, 전역 스킨, PrimeReact, 위젯 타이틀바, Phase 1 캡처 8장 |
| Phase 2 | 병합·부분 검증 | MapTabs, 헤더, RightBar 재배치. 권한 제한 계정 메뉴와 반복 맵 전환은 미검증. ESC 수정은 P5-5에 병합됐으나 실제 브라우저 재검증 필요 |
| P3-1~P3-5 | 병합·강한 런타임 검증 | dock 설정/컨테이너/위젯/영속화. drag 재정렬 재검증과 일부 실데이터 항목은 잔여 |
| P4-1~P4-7 | 병합·부분 런타임 검증 | 9개 패널 재스킨. 실 killmail, Structures CRUD/타이머, Local 이동·20명+, Signatures undo는 잔여 |
| P4-8/P4-9 | 병합·정적/단위 게이트 통과, 런타임 미검증 | P4-8 `21e8ed16`(+`P4-8-routes-strip.md`), P4-9 `aa1cff8e`(+`P4-9-signatures-kills.md`), 통합 `9089e2b1`. 라이브 확인은 로그인 BLOCKED — WAVE3-VERIFICATION.md §9 |
| P5-1 | 조사 검증 완료 | `P5-1-contextmenu-inventory.md` |
| P5-2/P5-3 | 코드 병합·완료 미증명 | 메뉴 코드가 병합됐지만 전용 테스트와 실제 명령·서버 반영·두 세션 검증 없음 |
| P5-4 | 코드·단위테스트 병합, 라이브 미검증 | 상태색 매핑 노트와 Jest 존재. 상태 저장/F5/payload/시각 검증 필요 |
| P5-5 | 코드·정적 게이트 병합, 핵심 수정 미확증 | 다이얼로그 스킨과 ESC 수정. 실제 브라우저 ESC 및 6종 다이얼로그 조작 검증 필요 |
| P5-6 | 코드·정적 게이트 병합, 라이브 미검증 | 오버레이 스트립. 토글·접기 영속성과 Default 회귀 검증 필요 |
| P5-7 | 코드·단위테스트 병합, 라이브 미검증 | EOL 배지. 실 EOL 데이터와 Default 회귀 검증 필요 |
| P5-8 | 조사 완료·기능 미구현 | faithful occupant는 별도 데이터/이벤트가 필요하다는 결론. `P5-8-occupant-research.md` 참조 |
| Phase 6 | **코드 통합·정적/단위 PASS, 런타임 부분 PASS·잔여 BLOCKED** (§0-B) | P6-1~P6-6/P6-8 코드와 P6-9 조사가 통합됐다. tsc/eslint baseline 신규 0, Vite·Jest 125·관련 ExUnit 21 통과. 로그인 뒤 Mass/Thera/Activity/TQ, toggle, dock/floating, Default, F5, 오류 0의 실행 가능한 경로를 검증했고 passage·정확한 5분 polling·offline TQ·맵 전환·제한 권한·두 번째 세션은 BLOCKED — `P6-7-phase6-verification.md` 참조 |
| Phase 7/최종 인수 | **P7-1/P7-2 runtime 부분 PASS; P7-3 runtime PASS; P7-5 문서 완료** | P7-3 `a6bc6981`, tsc/eslint 신규 0, Vite·Jest 162, 전용 ExUnit 4 통과. 전체 기준 문제와 실계정·실데이터 BLOCKED는 `docs/ui-port/FINAL.md`에 deferred |

### Wave 2 커밋

| 태스크 | 커밋 |
|---|---|
| P3-1 | `049b3686 feat(ui): add P3-1 dock preference` |
| P3-2 | `9d24b8df feat(ui): add P3-2 dock container` |
| P3-3 | `a5d99a1f feat(ui): mount P3-3 dock widgets` |
| P3-4 | `59ffe853 feat(ui): persist P3-4 dock layout` |
| P4-1 | `f5e7693d feat(ui): P4-1 reskin system signatures` |
| P4-2 | `bcb41e74 feat(ui): reskin P4-2 routes widgets` |
| P4-3 | `cd9e4beb feat(ui): reskin P4-3 system kills` |
| P4-4 | `f7df6690 feat(ui): reskin P4-4 structures` |
| P4-5 | `6a05553d feat(ui): P4-5 reskin system info comments` |
| P4-6 | `77f4d822 feat(ui): reskin P4-6 local characters` |
| C/D/B 통합 | `256c5705`, `4d242c2f`, `8f57f020` |

워커 diff는 파일 경계, default 테마 보존, 이벤트 계약 추가 전용 여부를 검토했다. Wave 2 코드에서 이벤트 계약 변경은 없다.

### Wave 3 병합 커밋

| 태스크 | 커밋 | 현재 판정 |
|---|---|---|
| P5-2 | `52ef3518 feat(ui-port): P5-2 restructure system context menu` | 병합, 런타임 미검증 |
| P5-3 | `3ac855a5 feat(ui-port): P5-3 restructure connection and pane menus` | 병합, 런타임 미검증 |
| P5-4 | `4b41d8cb feat(ui-port): P5-4 map system status colors` | 병합·단위테스트, 런타임 미검증 |
| P5-5 | `e27f8f7b feat(ui-port): P5-5 finish dialog skins and fix menu escape` | 병합·정적 게이트, 실제 브라우저 미검증 |
| P5-6 | `8e75144b feat(ui-port): P5-6 map overlay strip` | 병합·정적 게이트, 런타임 미검증 |
| P5-7 | `6441e91c feat(ui-port): P5-7 eol hover badges` | 병합·단위테스트, 런타임 미검증 |
| P5-8 | `033ea98a docs(ui-port): P5-8 occupant data research` | 조사 완료, 기능 미구현 |
| 통합 | `bec26e40 Merge branch 'ui-port/wave3-overlays'` | `main`/`origin/main` HEAD |

P5-2~P5-8을 다시 구현하지 않는다. 다음 단계는 병합된 구현의 수용조건을 검증하고, 발견된 결함만 별도 태스크로 수정하는 것이다.

## 2. 검증 현황

### Wave 2 기록

- TypeScript: 기존 오류 93개, Wave 2 신규 오류 0개
- 변경 파일 ESLint: 기존 오류 10개, 신규 오류 0개
- Vite development build: 통과
- Jest: 7 suites, 33 tests 전부 통과
- default 테마: Pathfinder 전용 dock/헤더가 렌더되지 않음을 런타임에서 확인

### 현재 HEAD 재감사 (2026-07-16)

- 개발 스택 복원과 `.devcontainer/setup.sh` 연속 2회 실행: 통과
- Vite production 자산 빌드: 통과
- Jest: 9 suites, 44 tests 전부 통과
- 전체 ExUnit: 905 tests 중 13 failures. 환경 실패가 아니라 현재 코드의 Map duplication, slug recovery, AuthController flash 회귀로 분류됨
- P5-4/P5-7 전용 Jest는 존재한다. P5-2/P5-3 전용 테스트와 P5-5 portal/ESC 통합 테스트는 없다.
- Wave 3 커밋 메시지의 정적 게이트는 개별 작업선 결과이며, 병합된 HEAD의 V4~V7 통합 수용검증을 대체하지 않는다.
- 최종 P7 게이트는 아직 green이 아니다. 기존 TypeScript/ESLint 부채와 위 ExUnit 실패를 최종 인수 전에 해소하거나 명시적으로 처리해야 한다.

Windows bind mount에서는 Vite watch가 변경을 놓친다. 프론트 반영은 컨테이너에서 다음 명령을 사용한다.

```bash
cd /app/assets && npx vite build --minify false --emptyOutDir false --mode development
```

이번 2026-07-16 재감사에서는 `.devcontainer/setup.sh`의 production 자산 빌드가 연속 2회 통과했다. `copyfile EINVAL`은 과거 Windows 볼륨에서 관찰된 이력으로만 취급하고, 재발하면 실행 위치와 bind mount 상태를 함께 기록한다.

## 3. 런타임 검수 현황

### Wave 2 라이브 검수 기록

전용 맵 `pathfinder-ui-baseline`에서 기존 `Jita`, `Thera`, `Amarr`에 정확히 5개 시스템을 추가했다.

- `Dodixie`, `Hek`, `Rens`, `Perimeter`, `New Caldari`
- 기존 커넥션 2개 유지
- 9개 패널 활성화: Info, Signatures, Local, Routes, Routes By, User Routes, Structures, Kills, Comments
- 개인정보 없는 빈 화면 촬영용 시스템으로 `Hek` 사용 가능

검증 완료 항목:

- dock 최소·최대·중간 비율 조절
- 사용자가 직접 위젯 순서를 변경함
- 새로고침 후 순서, 비율, Comments 접힘 상태 유지
- 유지된 순서: `Signatures → Routes → Structures → Local → Info → Kills → Comments(접힘) → Routes By → User Routes`
- dock ↔ floating 왕복
- Default ↔ Pathfinder 테마 왕복
- `pathfinder-ui-switch-test` 맵 전환 후 복귀
- Signatures 붙여넣기
- Comments `Ctrl+Enter` 추가
- Public Route 추가 후 제거

테스트 데이터:

- Jita Signatures: `COD-001` Wormhole, `COD-002` Relic Site
- Jita Comment: `Wave 2 runtime verification`
- 테스트 Public Route는 제거 완료

아직 검증하지 못한 항목:

- Signatures 지연 삭제/undo 전체 흐름
- Kills, Structures, Local의 실제 데이터 행과 상세 동작
- Structures CRUD/타이머
- Local 이동 및 20명 이상 스크롤
- Phase 2의 권한 제한 계정 메뉴 gating과 5회 이상 연속 맵 전환 stress

### Wave 3 통합 수용검증 — 미완

다음 항목은 코드·커밋이 있어도 실제 앱에서 검증됐다는 근거가 없다. Wave 4 전에 모두 실행하고 결과를 `docs/ui-port/notes/WAVE3-VERIFICATION.md`에 기록한다.

- P5-2: Pathfinder 메뉴에 P5-1 인벤토리의 기존 항목이 모두 남아 있는지, 각 명령 실행, Wanderer 7개 상태 변경→서버 반영→F5 유지, Default 메뉴 불변
- P5-3: 커넥션 EOL/질량/ship size/`Save mass` 잠금/scope/삭제, 빈 캔버스 `Add System`/`Paste`/Select All/Deselect, 확인창 accept/cancel, 두 브라우저 세션 broadcast
- P5-3 회귀: 확인창이 열린 동안 다른 edge 메뉴를 열었을 때 작업 대상이 바뀌지 않는지 확인. 현재 handler는 `ref.current.edge`를 사용하므로 반드시 검증할 것
- P5-4: 상태별 노드 테두리·메뉴 색, `updateSystemStatus` payload 불변, F5 후 유지
- P5-5: MapSettings/Tracking/CharacterActivity/OnTheMap/Connections/Signature settings 열기→조작→ESC/닫기, 폼 hit area, Default 회귀
- P5-6: Pathfinder 전용 overlay strip 표시. 세 canvas toggle은 기존 `interfaceSettings`의 맵별 저장 의미를 유지하고 F5 후 복원된다. strip collapse는 standalone key에 전역 저장되므로 맵을 바꿔도 유지되는 현재 설계를 확인하고 기록한다. Default에서는 strip이 보이지 않아야 한다.
- P5-7: 실제 EOL edge에서 hourglass hover→모든 대상 badge 표시→leave 제거, 데이터 성공/실패·빈 상태, Default 회귀
- 공통: dock/floating, 테마 왕복, 맵 전환, 브라우저 콘솔·서버 오류, 개인정보 없는 증거 캡처

P5-8은 조사 태스크 자체만 완료됐다. occupant line UI가 구현됐다고 간주하지 않는다.

## 4. 현재 차단점 — **해소됨 (2026-07-14, §0 참조)**

> 아래는 진단 기록용으로 남긴다. 해결은 공식 eve-route-builder 컨테이너 추가(코드 무수정)로 완료.

`Routes By`가 보이고 시스템이 선택되면 약 2초마다 서버 Task가 종료되어 LiveView가 끊긴다. (해소 전 증상)

```text
** (ArgumentError) scheme is required for url: /route/findClosest
WandererApp.RouteBuilderClient.find_closest/1
WandererApp.Map.RoutesBy.find/5
```

관련 코드:

- `config/runtime.exs`: `CUSTOM_ROUTE_BASE_URL`을 읽음
- `lib/wanderer_app/route_builder_client.ex`: 설정 검증 없이 URL 조합
- `lib/wanderer_app/map/routes_by.ex`: `{:error, reason}`은 빈 결과로 처리하지만, 위 예외는 반환 전에 raise됨
- 해소 전 구성의 `.env.example`과 devcontainer Compose에는 해당 서비스/환경변수 안내가 없었음. 현재는 `3c0cbdc4`의 4-컨테이너 구성으로 해소됨

프론트 경고 `Map handlers: Unknown command: user_routes`는 `useMapHandlers.ts`의 맵 캔버스 전용 핸들러가 범위 밖 명령을 기록하는 기존 노이즈다. 서버 연결 끊김의 원인이 아니다.

### 현재 판정

4-컨테이너 devcontainer가 `eve-route-builder`와 `CUSTOM_ROUTE_BASE_URL`을 제공하므로 현재 개발 환경의 차단점은 해소됐다. base URL 누락 시 방어 처리는 별도 업스트림 hardening 후보일 뿐 Wave 3의 선행조건이 아니다. 서비스 구성이 다시 바뀌지 않는 한 사용자에게 같은 선택을 다시 묻지 않는다.

## 5. 다음 작업 순서 — Wave 3 마감

1. `git status --short --branch`, 최근 커밋, `git merge-base --is-ancestor bec26e40 HEAD`를 확인한다. 기존 사용자 변경을 정리하거나 덮어쓰지 않는다.
2. 4-컨테이너 devcontainer를 기동하고 현재 통합 HEAD의 V1/V2 기준을 다시 기록한다. 새 오류가 있으면 P4-8/P4-9 전에 원인을 분리한다.
3. B/C를 독립 브랜치·worktree로 분리할 수 있으면 파일 경계가 다른 세 작업을 병렬로 진행한다. 격리할 수 없다면 A의 감사를 먼저 끝낸 뒤 B/C만 병렬로 진행한다.
   - **A — Wave 3 P5 런타임 감사:** §3 체크리스트를 실제 브라우저에서 수행한다. 우선 읽기 전용으로 결함을 기록하고 재구현하지 않는다.
   - **B — P4-8:** Routes 계열 정밀화를 `RoutesWidget` 및 관련 route wrapper/helper/test 범위에서 구현한다.
   - **C — P4-9:** 기존 기능을 먼저 인벤토리한 뒤 `SystemSignatures`와 `WSystemKills`의 실제 gap만 구현한다.
4. 감사에서 발견된 결함은 원래 태스크 경계의 별도 fix 커밋으로 처리한다. 확인창/ESC처럼 실제 브라우저에서만 드러나는 문제를 단위테스트 통과만으로 닫지 않는다.
5. P4-8/P4-9와 필요한 fix를 통합한 HEAD에서 V1~V7을 한 번 더 직렬 실행한다. Default/Pathfinder, dock/floating, 맵 전환, F5, fresh localStorage, 최소 15분 오류 0을 포함한다.
6. 다음 산출물을 갱신한다.
   - `docs/ui-port/notes/WAVE3-VERIFICATION.md`
   - 가능하면 `docs/ui-port/progress/phase5/`의 개인정보 마스킹 캡처와 README
   - `docs/ui-port/baseline/COVERAGE.md`
   - 이 인수 문서의 상태 표와 다음 재개 지점
7. 완료·부분완료·병합됨을 구분해 보고한다. Wave 3의 통합 수용조건과 P4-8/P4-9가 닫히기 전에는 Wave 4를 시작하지 않는다.

### P4-8 수용조건

- Routes 계열 위젯에서 경로를 점이 아닌 점프당 보안색 정사각 segment의 연속 strip으로 표시한다.
- jump count, average security, route 열과 빨간 `Not Found` 상태를 실데이터와 빈 결과에서 확인한다.
- 기존 hub/route action, tooltip, selector, empty state와 이벤트 계약을 보존한다.
- 변경 범위는 Routes 계열 위젯과 순수 render/helper/test로 제한하고 Default 테마는 불변으로 유지한다.

### P4-9 수용조건

- 착수 전 현재 Signatures/Kills 기능을 인벤토리해 이미 존재하는 기능은 재구현하지 않는다.
- 실제 데이터 경로가 있는 항목만 추가한다: scan progress, `Show [All]` filter, `leads to`, created/updated 이중 상대시간과 freshness 색.
- Kills의 `No kills ...` 빈 상태를 Pathfinder 전용 풀폭 상태 바로 정밀화한다.
- paste/link/lazy-delete/undo/sort/filter와 Default 테마를 회귀시키지 않는다.
- 필요한 데이터가 현재 payload에 없으면 fabricated 값 대신 검증 노트에 blocker/제외 근거를 기록한다.

## 6. 확정 결정과 이후 웨이브 (2026-07-15 실게임 레퍼런스 반영 개정)

> **모든 UI 태스크의 시각 기준은 `reference/REAL-UI-OBSERVATIONS.md`다**
> (사용자의 실운용 Pathfinder 스크린샷 관찰 카탈로그. 원본 이미지는
> `reference/local/`, git 제외). v2.2.4 갤러리 스틸보다 이 카탈로그가 우선.

### 기존 확정 결정 (유지)
- P5-6: Pathfinder 전용 맵 오버레이 토글은 `8e75144b`에 구현됨. Grid snapping 토글과 magnetizing, 데이터 출처가 없는 counter badge는 제외. **런타임 검증 대기.**
- P5-7: EOL 커넥션 hover 경과 시간 배지는 `6441e91c`에 구현됨. **실 EOL 데이터 런타임 검증 대기.**
- P6-8: 기존 `ServerStatusTracker`를 이용한 헤더 TQ 상태.
- Region label 추가 작업 없음.
- P5-4의 원본 6종↔Wanderer 7종 상태 매핑은 `4b41d8cb`와 `P5-4-status-mapping.md`에 구현·기록됨. 실물처럼 노드 테두리 색으로 표현한다. **상태 저장 런타임 검증 대기.**
- **확인 다이얼로그는 도입 확정·구현됨** (`3ac855a5`): Pathfinder 테마 한정으로 커넥션 삭제·scope 변경 전에 표시하고 Default는 즉시 실행을 유지한다. **accept/cancel 및 대상 edge 런타임 검증 대기.**

### 신규 태스크 (실게임 레퍼런스에서 도출, 2026-07-15)

| ID | 상태 | 내용 | 규모 | 레퍼런스 |
|---|---|---|---|---|
| **P4-8** | **병합** (`21e8ed16`, 런타임 미검증) | Routes 계열 위젯 스트립 정밀화: 경로를 **점프당 보안색 정사각 세그먼트의 연속 스트립**으로 + `점프수`/`평균보안` 컬럼 + `Not Found` 빨간 텍스트 상태. 위젯 폴더 내 스타일/렌더 함수만, 이벤트 계약 불변. 평균보안은 기존 hop `security` 필드 산술평균 — `P4-8-routes-strip.md` 참조 | S~M | 카탈로그 §10a |
| **P4-9** | **병합** (`aa1cff8e`, 런타임 미검증) | Signatures 위젯 정밀화: 헤더 스캔 진행률 게이지, `Show [All▾]` 그룹 필터 드롭다운, `leads to` 컬럼(링크된 시그니처/시스템), created/updated 이중 상대시간(+신선도 색). **착수 전 기존 기능 인벤토리와 대조해 이미 있는 것은 스킵**. + **Kills 위젯 빈 상태를 풀폭 상태 바로**("No kills ..." 초록 바, 카탈로그 §10f — 백로그 ③에서 흡수, `WSystemKills` 폴더 SCSS/렌더 분기만). probe 강도 %는 데이터 소스 없음으로 제외 — `P4-9-signatures-kills.md` 참조 | S~M | 카탈로그 §10f |
| **P5-8** | **조사 완료** (`033ea98a`) | 기존 name/labels/tag를 faithful occupant로 재사용할 수 없음. persistent occupant는 별도 backend/event 태스크가 필요하며 이번 Wave의 UI 기능 완료로 세지 않음 | S | `P5-8-occupant-research.md`, 카탈로그 §10d |
| **P6-9** | **미착수** | 헤더 오토파일럿/위치 브레드크럼: `경로 시스템 체인 › 📍현재 위치 + 캐릭터 초상화`. **조사 선행**(wanderer의 위치 추적 데이터와 waypoint 체인을 프론트로 노출 가능한지, §6 이벤트 패턴 준수) → 가능 판정 시에만 구현. pathfinder 테마 한정 | 조사 S + 구현 M | 카탈로그 §10e |

### 백로그 (2026-07-15 사용자 결정 완료)

- ~~맵 탭 추적/재생 인디케이터(`▶`)·공유 아이콘~~ — **제외 확정** (사용자: 맵 옆
  장식 아이콘이라 불필요. 실물 헤더 우측의 tracking `on` 토글 표시도 재현 불필요).
- ~~Killboard 풀폭 상태 바~~ — **P4-9로 흡수 확정** (위 표 참조).
- **Stations 모듈 — 보류, 향후 고려용 상세 기록**:
  - 실물(카탈로그 §10f, `화면 캡처 2026-07-15 022911.png`): Structures와 별도
    모듈로, 선택 시스템의 NPC 스테이션 목록을 `station | type | owner`(소유
    세력, 예: Caldari) 컬럼으로 표시. 행 우측에 플래그/삭제류 아이콘.
    k-space 체인에서 도킹 가능 지점 확인 용도(웜홀 시스템엔 스테이션 없음).
  - wanderer 현황: 대응 위젯 없음. 시스템 정적 캐시(`CachedInfo`)에 스테이션
    목록 포함 여부부터 조사 필요. 없으면 ESI 2단 호출(`universe/systems/{id}`의
    stations 배열 → `universe/stations/{id}` 상세) + `@decorate cacheable`
    (TTL 길게, 정적 데이터) + 신규 이벤트(마스터 계획서 §6 패턴) + 신규 위젯.
  - 규모 M. 착수하게 되면 **P6-5(활동 데이터)와 같은 에이전트에 묶을 것** —
    동일한 "ESI 정적 조회+캐싱+소형 위젯" 패턴이라 연달아 하는 게 효율적.

### 남은 웨이브 (개정)

```text
Wave 2  원 범위 구현 + 기본 live 검증 완료; 데이터 의존 잔여는 §3
Wave 3A P5-2~P5-7 구현 병합 + P5-8 조사 완료
Wave 3B P5 통합 감사 — 정적·코드 감사 완료(2026-07-16), 런타임 항목은 로그인 BLOCKED
Wave 3C P4-8 || P4-9 구현·통합 완료 (`9089e2b1`)
        통합 HEAD 정적/단위 gate green; 런타임 수용검증 완료 (WAVE3-VERIFICATION §10/§11)
Wave 3D D1/R2 fix 병합 (`3b5419f7`, `bd7baf16`) — 런타임 재검증 잔여
Wave 4  G: P6-1 병합 ✔ → P6-8 WIP
        H: P6-2 조사 ✔ / P6-3 이벤트 병합 ✔ → P6-4 WIP
        I: P6-5 WIP → P6-6 미착수 → P6-9 미착수
        게이트 P6-7 미착수  ← 현재 지점 (§0-B)
Wave 4  G: P6-1 → P6-8    H: P6-2~4(Thera)    I: P6-5~6(활동 그래프) → P6-9(조사→구현)
        게이트 P6-7
Wave 5  P7-1 → P7-2 → P7-3 → P7-5 + 백로그 항목 결정
```

Wave 3 마감 전 필독: **`reference/REAL-UI-OBSERVATIONS.md`(시각 기준)**,
`P5-1-contextmenu-inventory.md`(메뉴 대조표),
`P5-4-status-mapping.md`, `P5-6-overlay-notes.md`, `P5-8-occupant-research.md`,
P2-6 검수 노트의 실제 브라우저 ESC 이슈(P5-5 구현의 재검증 입력), 그리고 위 확정 결정사항.

Wave 3B/3C 검증 문서가 작성되고 이 상태 표가 다시 갱신되기 전에는 Wave 4를 시작하지 않는다.

Wave 4 참고: P6-1(질량 모듈)과 P6-4(Thera 모듈)는 카탈로그 §10b/§10c에
실물 스펙(필드·컬럼·상태 표기)이 확보되어 있다 — 태스크 발주 프롬프트에 반드시 포함할 것.

## 7. 운영 함정

1. 워커 완료 알림에 worktree 정보가 없으면 메인 워크트리 오염과 브랜치 변경부터 확인한다.
2. 호스트에 Elixir가 없으므로 앱과 Mix 검수는 devcontainer/런타임 컨테이너에서 실행한다.
3. Windows 볼륨에서는 Vite 일회성 development build가 필요하다.
4. 런타임 검수에는 사용자의 EVE SSO 로그인이 필요하다.
5. UI 설정은 localStorage `map-user-settings-v3`에 맵 슬러그별 저장된다. 직접 시드하지 말고 실제 UI로 조작한다.
6. 새 worktree의 Jest/TypeScript 검수에는 `assets/node_modules`와 `deps/` 준비가 필요하지만 커밋하지 않는다.
7. 비밀값, 캐릭터 이름, 초상화, 계정 식별값은 로그·문서·스크린샷에 남기지 않는다.
8. 워커의 완료 보고와 커밋 제목만 믿지 않는다. ancestry, 실제 diff, 테스트 파일, 실제 브라우저 결과를 각각 확인한다.
9. P5-3의 파괴적 동작은 disposable edge에서 Cancel을 먼저 시험한다. 확인창이 열린 상태에서 다른 edge를 열어 대상이 바뀌는지도 검증한다.
10. `eve-route-builder`/`wanderer-kills` 미기동을 UI 회귀로 오진하지 않는다. P4-8/P4-9는 프론트 위젯 범위를 넘겨 backend/event contract를 넓히지 않는다.

## 8. 다음 에이전트에게 전달할 시작 프롬프트

아래 A/B/C는 파일 경계가 달라 병렬 진행할 수 있다. A는 우선 읽기 전용 감사, B와 C는 각각 독립 브랜치/worktree와 독립 커밋을 사용한다. B/C를 격리할 수 없다면 A를 먼저 끝낸 뒤 B/C를 진행한다. 최종 런타임 검증은 모두 통합한 HEAD에서 직렬로 다시 수행한다.

모델 선택을 지원하는 실행기에서는 사용자 요청대로 **5.6 Terra**를 선택한다. 현재 Codex 협업 도구는 하위 에이전트 모델을 지정하는 인자를 제공하지 않으므로 프롬프트만으로 모델을 강제할 수는 없다.

### 에이전트 A — Wave 3 P5 런타임·회귀 감사

```text
Wanderer 저장소의 Wave 3 P5 수용검증을 담당해줘. 먼저 다음 문서를 완전히 읽어라.
- docs/ui-port/notes/EXECUTION-PLAN-AND-HANDOFF.md
- PATHFINDER_UI_PORT_PLAN.md의 V1~V7과 P5-2~P5-5
- docs/ui-port/notes/P5-1-contextmenu-inventory.md
- docs/ui-port/notes/P5-4-status-mapping.md
- docs/ui-port/notes/P5-6-overlay-notes.md
- docs/ui-port/notes/P2-6-phase2-verification.md의 ESC addendum

기준 구현은 main의 `bec26e40`에 이미 병합돼 있다. P5-2~P5-7을 재구현하지 말고 수용조건 대비 실제 상태를 감사한다. 시작 전 `git status --short --branch`, 최근 커밋, `git merge-base --is-ancestor bec26e40 HEAD`를 확인하고 사용자 변경을 보존한다.

4-컨테이너 devcontainer를 사용해 현재 HEAD의 프론트 테스트/build와 필요한 정적 게이트를 실행한다. 실제 브라우저에서 다음을 검증한다.
1. P5-2: 기존 시스템 메뉴 항목 전부, 7개 상태 변경→서버 반영→F5 유지, Default 메뉴 불변.
2. P5-3: disposable edge에서 확인창 Cancel/Accept, lifetime/mass/ship size/`Save mass` 잠금/scope/delete, 빈 캔버스의 `Add System`/`Paste`/Select All/Deselect, 가능하면 두 세션 broadcast. 확인창을 띄운 뒤 다른 edge 메뉴를 열었을 때 대상이 바뀌는지도 확인한다.
3. P5-4: 상태별 노드 border/menu 색과 `updateSystemStatus` 계약 불변.
4. P5-5: 실제 브라우저에서 MapSettings/Tracking/CharacterActivity/OnTheMap/Connections/Signature 관련 UI를 열고 조작한 뒤 ESC/닫기. theme 전환 후 orphan overlay root와 Default 회귀도 확인한다.
5. P5-6: Pathfinder 전용 strip, 세 canvas toggle의 맵별 저장/F5 복원, collapse의 전역 저장·맵 전환 유지, Default에서 미표시.
6. P5-7: 실제 EOL edge에서 hourglass hover badge 표시/제거, 시간 표기, 누락·오류 데이터, Default 회귀.

우선 코드를 수정하지 말고 발견사항을 심각도·재현 절차·파일/라인과 함께 보고한다. 증명한 항목만 `docs/ui-port/notes/WAVE3-VERIFICATION.md`에 기록하고, 로그인이나 실데이터가 필요하면 추측하지 말고 사용자에게 요청한다. 개인정보·비밀값은 어떤 산출물에도 남기지 않는다. Wave 4는 시작하지 않는다.
```

### 에이전트 B — P4-8 Routes 정밀화

```text
Wanderer Pathfinder UI 포트의 P4-8만 구현해줘. 다음 문서를 먼저 읽어라.
- docs/ui-port/notes/EXECUTION-PLAN-AND-HANDOFF.md의 P4-8 수용조건과 운영 함정
- docs/ui-port/reference/REAL-UI-OBSERVATIONS.md §10a
- PATHFINDER_UI_PORT_PLAN.md의 V1/V2/V4/V5/V6

먼저 현재 Routes 렌더링과 데이터 구조를 인벤토리해 이미 있는 기능을 적고, 실제 gap만 구현한다. 변경 범위는 `assets/js/hooks/Mapper/components/mapInterface/widgets/RoutesWidget/`와 꼭 필요한 `WRoutesPublic`/`WRoutesUser`/`WRoutesBy` wrapper, 같은 범위의 helper/test로 제한한다. backend, LiveView 이벤트, `mapHandlers.ts`, 공용 계약을 바꾸지 않는다.

요구사항:
- 점프당 보안색 정사각 segment의 연속 strip
- jump count와 average security 표시
- 빨간 `Not Found` 상태
- 기존 hub/route action, selector, tooltip, empty state 보존
- Pathfinder 테마 한정이며 Default 렌더·동작 불변

average security 등 필요한 값이 현재 payload에 없다면 값을 만들지 말고, 기존 route의 system security 데이터로 정확히 계산 가능한지 먼저 판정한다. 순수 계산/render helper에는 Jest를 추가한다. 포맷, 변경 파일 ESLint, TypeScript baseline 비교, Jest, Vite build를 실행하고 결과를 보고한다. 태스크 하나의 독립 커밋으로 만들고 P4-9나 Wave 4는 건드리지 않는다.
```

### 에이전트 C — P4-9 Signatures/Kills 정밀화

```text
Wanderer Pathfinder UI 포트의 P4-9만 구현해줘. 다음 문서를 먼저 읽어라.
- docs/ui-port/notes/EXECUTION-PLAN-AND-HANDOFF.md의 P4-9 수용조건과 운영 함정
- docs/ui-port/reference/REAL-UI-OBSERVATIONS.md §10f
- PATHFINDER_UI_PORT_PLAN.md의 V1/V2/V4/V5/V6

코드를 수정하기 전에 `SystemSignatures`와 `WSystemKills`의 현재 기능을 인벤토리하고, 이미 존재하는 filter/link/time/undo/empty-state 기능은 재구현하지 않는다. 변경 범위는 다음 폴더와 그 안의 helper/test로 제한한다.
- `assets/js/hooks/Mapper/components/mapInterface/widgets/SystemSignatures/`
- `assets/js/hooks/Mapper/components/mapInterface/widgets/WSystemKills/`

실제 데이터 경로가 확인되는 gap만 추가한다.
- Signatures header scan progress
- `Show [All]` group filter
- `leads to` linked signature/system column
- created/updated 이중 상대시간과 freshness 색
- Pathfinder 전용 Kills `No kills ...` 풀폭 상태 바

기존 paste/link/lazy-delete/undo/sort/filter, 실시간 갱신, Default 테마를 보존한다. payload에 없는 데이터를 fabricated 값으로 채우거나 backend/event contract를 넓히지 말고, 불가능한 항목은 근거와 함께 검증 노트에 남긴다. 순수 helper/logic에는 Jest를 추가하고 포맷, 변경 파일 ESLint, TypeScript baseline 비교, Jest, Vite build를 실행한다. 태스크 하나의 독립 커밋으로 만들고 P4-8이나 Wave 4는 건드리지 않는다.
```

### 오케스트레이터 통합 책임

1. A의 발견사항을 검토하고 실제 결함만 원 태스크 경계의 별도 fix로 처리한다.
2. B/C 커밋의 파일 경계, Default 보존, 이벤트 계약 불변, 테스트를 검토한 뒤 통합한다.
3. 통합 HEAD에서 V1~V7과 §3 전체를 다시 실행한다. 개별 워커 결과를 통합 검증으로 대체하지 않는다.
4. `WAVE3-VERIFICATION.md`, 가능한 Phase 5 캡처, `baseline/COVERAGE.md`, 이 문서를 갱신하고 Wave 4 시작 전 사용자에게 보고한다.

---

## 9. 다음 에이전트 시작 프롬프트 (2026-07-18 기준, §0-B 상태에서 재개)

> §8의 A/B/C 프롬프트는 Wave 3용으로 **완료됐다**. 아래가 현재 유효한 발주서다.
> 기준 HEAD는 `d889fc4d`(= `origin/main`). 시작 전 §0-B를 반드시 읽는다.

### 오케스트레이터 프롬프트 (상위 실행 에이전트)

```text
너는 Wanderer 프로젝트 Pathfinder UI 이식의 Wave 4를 마감하는 상위 실행 에이전트다.
작업 경로: C:\Users\user2\Documents\GitHub\wanderer

반드시 먼저 끝까지 읽어라:
1. docs/ui-port/notes/EXECUTION-PLAN-AND-HANDOFF.md — 특히 §0-B(현재 상태·WIP 위치·환경 함정), §1 상태표, §6 확정 결정, §7 운영 함정
2. PATHFINDER_UI_PORT_PLAN.md — V1~V7 정의, §5 Phase 6 표, §6 신규 이벤트 패턴
3. docs/ui-port/reference/REAL-UI-OBSERVATIONS.md — §10b(질량), §10c(Thera), §10e(브레드크럼)
4. docs/ui-port/notes/WAVE3-VERIFICATION.md §11 — 런타임 검증 방법과 잔여 BLOCKED

현재 기준:
- 기준 호스트는 Windows 10 + Docker Desktop(WSL2). `main` = `origin/main` = `d889fc4d`.
- P6-1/P6-2/P6-3과 D1/R2 fix는 병합·push 완료. 재구현하지 마라.
- P6-4/P6-5/P6-8은 worker 브랜치에 WIP 커밋으로만 존재한다(§0-B 표). 게이트 미실행.
- P6-6(활동 그래프 위젯), P6-7(Phase 6 게이트), P6-9(브레드크럼 조사)는 미착수.
- `.env`는 이전 PC에서 가져온 파일이다. 없는 값(CLOAK_KEY 등)을 임의 생성하지 마라.
- 비밀값·캐릭터명·계정 식별값을 출력물·문서·스크린샷에 남기지 마라.
- 기존 사용자 변경을 reset/checkout/덮어쓰기 하지 마라.

실행 순서:
1. `git status --short --branch`, `git log --oneline -5`, `git merge-base --is-ancestor d889fc4d HEAD` 확인.
2. Docker 엔진 확인(`docker info`; 죽어 있으면 Docker Desktop 실행) → `cd .devcontainer && docker compose up -d` → 필요 시 `docker compose exec -T wanderer bash -lc "cd /app && mix phx.server"`.
3. WIP 3건을 각각 마감시킨다. 각 worktree에서 재개하며 **재구현하지 말고 이어서** 게이트→커밋:
   - G(P6-8): `.claude/worktrees/agent-a7774e69b3b4a4e75`, WIP `114dca2c`
   - H(P6-4): `.claude/worktrees/agent-a18906d02808c68e3`, WIP `38babbf8` — **`to_8` 마이그레이션이 P6-1과 충돌하므로 `to_9`로 변경 + version.ts 재조정 필수**
   - I(P6-5): `.claude/worktrees/agent-af16be3db1e216e57`, WIP `3deac90c`
4. 이어서 미착수분: P6-6(활동 그래프 위젯, SVG 직접 렌더·신규 의존성 금지·Jest 필수), P6-9(조사 노트만, 구현 금지).
5. 각 워커 결과의 파일 경계·Default 테마 보존·이벤트 계약 추가 전용·테스트를 diff로 직접 검토한 뒤 통합한다. 워커 보고만 믿지 마라.
6. 통합 HEAD에서 V1~V7 + 전체 Jest + 필요한 V3를 직렬 재실행한다(§0-B의 컨테이너 실행법 사용).
7. 실제 브라우저에서 신규 위젯 3종(질량·Thera·활동그래프)과 P6-8 헤더 TQ를 실데이터로 검증한다. dock/floating, Default 회귀, F5, 콘솔·서버 로그 0 에러 포함. **EVE SSO 로그인이 없으면 추측 PASS 금지 — BLOCKED로 기록하고 사용자에게 로그인을 요청하라.**
8. P6-7 게이트 결과를 `docs/ui-port/notes/P6-7-phase6-verification.md`에 기록하고, `baseline/COVERAGE.md`와 이 인수 문서 §0-B를 갱신한다.
9. merged / static pass / unit pass / runtime pass / BLOCKED를 구분해 보고한다. 커밋 존재나 단위테스트 통과만으로 완료를 선언하지 마라.
10. Wave 4 검증·문서화가 끝나기 전에 Wave 5(Phase 7)를 시작하지 마라.

서브에이전트는 sonnet 5를 사용하고, 파일 경계가 겹치지 않는 작업만 병렬 실행하라.
세션/모델 한도로 워커가 죽으면 SendMessage로 같은 에이전트를 재개하고, 죽기 전 미커밋 작업은 WIP 커밋으로 보존하라.
```

### 워커 프롬프트 — P6-8 마감 (G 스트림 재개)

```text
Wanderer Pathfinder UI 포트의 P6-8(헤더 TQ 서버 상태)만 마감하라.
worktree: C:\Users\user2\Documents\GitHub\wanderer\.claude\worktrees\agent-a7774e69b3b4a4e75 (WIP 커밋 `114dca2c`)

먼저 읽어라 (메인 저장소 C:\Users\user2\Documents\GitHub\wanderer\ 원본, 메인 저장소 파일 수정 금지):
- docs/ui-port/notes/EXECUTION-PLAN-AND-HANDOFF.md §0-B(환경 함정)·§6(P6-8 확정 결정: 기존 ServerStatusTracker 이용)·§7
- PATHFINDER_UI_PORT_PLAN.md §6(신규 이벤트 패턴), V1/V2/V3/V4/V5

WIP에 이미 있는 것(재작성 금지, 검토·완성만): TqStatus.tsx/.module.scss/.test.tsx, Topbar.tsx/.test.tsx 수정,
mapHandlers.ts 수정, server_status_tracker.ex, map_core_event_handler.ex, test/unit/map/server_status_event_test.exs.

마감 작업:
1. WIP 내용을 검토해 미완성 부분을 완성한다. 기존 캐시만 읽고 신규 ESI 호출 금지. 페이로드에 비밀값·개인정보 없음. 이벤트 계약은 추가 전용.
2. Default 테마 불변(pathfinder 분기에서만 표시).
3. V3: 컨테이너에서 `cd /app/.claude/worktrees/agent-a7774e69b3b4a4e75 && MIX_DEPS_PATH=/app/deps MIX_BUILD_PATH=/tmp/mix_build_g mix compile --warnings-as-errors` + 네 테스트 실행. **절대 /app에서 mix compile/test 실행 금지.** `mix format --check-formatted`는 네 변경 파일만 대상으로 하라(repo 전체는 CRLF로 커밋돼 있어 항상 실패한다).
4. 프론트 게이트: 호스트 npx가 깨져 있으니 `node node_modules/typescript/bin/tsc --noEmit`, `node node_modules/eslint/bin/eslint.js js/hooks/Mapper --ext .ts,.tsx`, `node node_modules/jest/bin/jest.js`, `node node_modules/vite/bin/vite.js build --emptyOutDir false`를 사용. 수정 전 기준을 직접 측정하고 신규 0을 증명하라(통합 HEAD 기준: tsc 93, eslint 269, jest 101).
5. WIP 커밋을 정리해 `feat(ui-port): P6-8 header tq status` 최종 커밋 1개로 만든다(WIP 커밋 위에 쌓거나 squash 모두 허용). 커밋 메시지 끝에 `Co-Authored-By: Claude Fable 5 <noreply@anthropic.com>`.
push 금지. 다른 태스크(P6-4/P6-5/P6-6) 범위 침범 금지.
최종 보고: 변경 파일 전체, 게이트 결과(기준 대비 신규 0 여부), 커밋 해시, backend 변경 유무와 테스트 결과.
```

### 워커 프롬프트 — P6-4 마감 (H 스트림 재개)

```text
Wanderer Pathfinder UI 포트의 P6-4(Thera 위젯 UI)만 마감하라.
worktree: C:\Users\user2\Documents\GitHub\wanderer\.claude\worktrees\agent-a18906d02808c68e3 (WIP 커밋 `38babbf8`)

먼저 읽어라 (메인 저장소 원본, 메인 저장소 파일 수정 금지):
- docs/ui-port/notes/EXECUTION-PLAN-AND-HANDOFF.md §0-B(환경 함정 + 마이그레이션 충돌 경고)·§7
- docs/ui-port/reference/REAL-UI-OBSERVATIONS.md §10c (실물 스펙)
- docs/ui-port/notes/P6-2-thera-research.md (네가 쓴 조사 결과)
- PATHFINDER_UI_PORT_PLAN.md V1/V2/V4/V5/V6

WIP에 이미 있는 것: TheraConnections 위젯 폴더 전체, 마이그레이션 `to_8.ts`/`to_8.test.ts`, constants.tsx·widgets/index.ts·version.ts 수정.
백엔드 이벤트 `get_thera_connections`는 이미 main에 병합됐다(`58154221`) — 재구현 금지, 소비만 하라.

마감 작업:
1. **필수: 마이그레이션 번호 충돌 해소.** 병합된 P6-1이 `to_8`을 선점했다. 네 마이그레이션을 `to_9`로 rename하고 `migrations/list/index.ts`와 `version.ts`를 재조정하라. 기존 localStorage 사용자가 크래시 없이 로드되는지 테스트로 확인하라.
2. §10c 스펙 대조: CTA `+ Thera not found on map. Click here to add`, eve-scout 출처 행, 컬럼 `sec | system | region | … | con. | type | 수명`, sec 색상 숫자, type 클래스 배지, 수명 `<9h` 형식, 행 클릭 시 맵에 있으면 `Commands.centerSystem`, 헤더 새로고침, 데이터 없음/페치 실패 상태.
3. 위젯 등록은 **기본 숨김**, 등록 diff 최소화. Default 테마 불변. 이벤트 계약 추가 전용(이미 추가된 것 외 확장 금지).
4. 프론트 게이트: 호스트 npx 깨짐 — `node node_modules/typescript/bin/tsc --noEmit`, `node node_modules/eslint/bin/eslint.js js/hooks/Mapper --ext .ts,.tsx`, `node node_modules/jest/bin/jest.js`, `node node_modules/vite/bin/vite.js build --emptyOutDir false`. 수정 전 기준 직접 측정 → 신규 0 증명(통합 HEAD 기준: tsc 93, eslint 269, jest 101).
5. `feat(ui-port): P6-4 thera widget` 최종 커밋 1개. 끝에 `Co-Authored-By: Claude Fable 5 <noreply@anthropic.com>`.
push 금지. 다른 스트림 범위 침범 금지.
최종 보고: 마이그레이션 충돌 해소 방법, 변경 파일 전체, 게이트 결과, 커밋 해시.
```

### 워커 프롬프트 — P6-5 마감 + P6-6 + P6-9 (I 스트림 재개)

```text
Wanderer Pathfinder UI 포트의 P6-5 마감 → P6-6 구현 → P6-9 조사를 순서대로 하라.
worktree: C:\Users\user2\Documents\GitHub\wanderer\.claude\worktrees\agent-af16be3db1e216e57 (WIP 커밋 `3deac90c`)

먼저 읽어라 (메인 저장소 원본, 메인 저장소 파일 수정 금지):
- docs/ui-port/notes/EXECUTION-PLAN-AND-HANDOFF.md §0-B(환경 함정)·§6(P6-9 행)·§7
- PATHFINDER_UI_PORT_PLAN.md P6-5/P6-6 행, §4 V1/V2/V3/V4/V6, §6 이벤트 패턴, §7 "활동 그래프 ESI 부하" 리스크
- docs/ui-port/reference/REAL-UI-OBSERVATIONS.md §3/§10e (P6-9 입력)
- docs/ui-port/notes/P6-5-activity-research.md (네가 쓴 조사 결과)

WIP에 이미 있는 것: api_client.ex(ESI 2종), map_kills_event_handler.ex, map_event_handler.ex 라우팅, mapHandlers.ts, test/wanderer_app/esi/·test/wanderer_app_web/live/ 테스트, P6-5 조사 노트.

작업 순서:
1. P6-5 마감 — `@decorate cacheable` TTL≥1h 확인, 선택된 시스템에 한해 lazy 조회(맵 로드만으로 대량 호출되면 fail), 권한 체크·페이로드에 토큰/개인정보 없음. V3: 컨테이너에서 `cd /app/.claude/worktrees/agent-af16be3db1e216e57 && MIX_DEPS_PATH=/app/deps MIX_BUILD_PATH=/tmp/mix_build_i mix compile --warnings-as-errors` + 캐시 적중 테스트(같은 인자 2회 호출 시 HTTP 1회) 실행. **절대 /app에서 mix compile/test 실행 금지.** `mix format --check-formatted`는 네 변경 파일만 대상(repo 전체는 CRLF로 커밋돼 항상 실패).
   → `feat(ui-port): P6-5 system activity data` 커밋.
2. P6-6 — 최근 N시간 jumps/kills 바 차트. **신규 의존성 금지, SVG 직접 렌더**(막대+축+툴팁). 데이터→좌표 변환은 순수 helper로 분리하고 Jest 필수. 시스템 전환 시 갱신, 0건 빈 상태. 위젯 등록은 기본 숨김·diff 최소화. **마이그레이션을 추가해야 하면 `to_8`은 P6-1이, `to_9`는 P6-4가 쓸 예정이니 번호를 먼저 확인하라.**
   → `feat(ui-port): P6-6 activity graph widget` 커밋.
3. P6-9 — 조사 노트만. 헤더 오토파일럿/위치 브레드크럼(§10e)이 §6 패턴으로 프론트 노출 가능한지 판정하고 `docs/ui-port/notes/P6-9-breadcrumb-research.md`에 가능/불가·필요 이벤트·예상 규모를 기록. **구현 금지.**
   → `docs(ui-port): P6-9 breadcrumb research` 커밋.

프론트 게이트(호스트 npx 깨짐): `node node_modules/typescript/bin/tsc --noEmit`, `node node_modules/eslint/bin/eslint.js js/hooks/Mapper --ext .ts,.tsx`, `node node_modules/jest/bin/jest.js`, `node node_modules/vite/bin/vite.js build --emptyOutDir false`. 수정 전 기준 직접 측정 → 신규 0 증명(통합 HEAD 기준: tsc 93, eslint 269, jest 101).
각 커밋 끝에 `Co-Authored-By: Claude Fable 5 <noreply@anthropic.com>`. push 금지. 다른 스트림 범위 침범 금지.
최종 보고: 태스크별 게이트 결과·커밋 해시, P6-5 캐시 적중 증거, P6-9 판정.
```
