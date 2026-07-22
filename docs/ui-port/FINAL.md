# Pathfinder UI Port — Final Handoff

최종 갱신: 2026-07-22

기준 환경: Windows 10 + Docker Desktop (WSL2 backend)

## 1. 결론

Pathfinder UI 이식은 P7-3까지 구현·병합됐고, P7-5 통합 게이트와 인수 문서화를
마쳤다. 실행 가능한 정적·단위·브라우저 경로는 통과했다. 다만 저장소 기존 품질 기준과
실계정·실데이터가 필요한 수동 항목이 남아 있으므로 전체 체크리스트를 완전 green으로
표현하지 않는다.

| 구분 | 최종 판정 | 근거 |
| --- | --- | --- |
| merged | PASS | Phase 6 `c079c3c3`, P7-1 `e393d860`, P7-2 `071333c1`, P7-3 `a6bc6981` |
| static pass | FRONTEND COMPARISON PASS | tsc 93, eslint 269로 기준과 동일해 신규 0; Vite 1,897 modules; add-only event diff |
| unit pass | PASS | 전체 Jest 28 suites / 162 tests, P7-3 ExUnit 4 tests 전부 통과 |
| backend | PARTIAL | 일반 compile 성공; warnings-as-errors와 전체 ExUnit은 기존 기준 문제 유지 |
| runtime pass | PARTIAL PASS | 누적 Pathfinder/Default, Wave 4 위젯, P7 단축키·toast·딥링크의 실행 가능한 경로 통과 |
| blocked | DEFERRED | 제한 권한/실 passage/두 번째 맵·계정/실 offline·실이동/30분 서버 로그 등 아래 목록 |

커밋이나 단위테스트만으로 runtime 완료를 선언하지 않았다. BLOCKED는 추측이나 조작된
값으로 PASS 처리하지 않고 후속 수동 확인 목록으로 보존한다.

## 2. P7-5 통합 게이트

컨테이너의 직접 Node binary와 개발 서버와 분리된 `MIX_BUILD_PATH`를 사용했다.

| 게이트 | 결과 | 판정 |
| --- | --- | --- |
| TypeScript | exit 1, 93 errors | 기존 93과 동일, 신규 0 — 비교 PASS |
| ESLint Mapper | exit 1, 269 problems (207 errors, 62 warnings) | 기존과 동일, 신규 0 — 비교 PASS |
| Vite production build | exit 0, 1,897 modules transformed | PASS |
| 전체 Jest | 28 suites / 162 tests / 0 failures | PASS |
| P7-3 ExUnit | 4 tests / 0 failures | PASS |
| 일반 `mix compile` | 310 files, app 생성 | PASS |
| `mix compile --warnings-as-errors` | 기존 앱·dependency 경고로 exit 1 | KNOWN BASELINE |
| 전체 ExUnit | 930 tests / 13 failures / 64 excluded / 22 skipped | KNOWN BASELINE |
| event contract | 기준 이후 OutCommand 3개 추가, 삭제·변경 0 | PASS |
| whitespace | 코드 staged diff check 성공 | PASS |

전체 ExUnit 13 failures는 이전 감사의 905 tests 시점에도 같은 개수로 기록된
Map duplication, slug recovery, AuthController flash 회귀다. 이번 P7-3 변경과 직접 관련된
테스트는 전부 통과했다. `--warnings-as-errors`도 기존 미사용 변수/alias, deprecated API와
dependency 경고 때문에 실패하며 P7-3 변경 파일의 신규 경고는 없다.

저장소의 기존 `.ex` 파일은 Windows checkout에서 CRLF이므로 repo 전체
`mix format --check-formatted`를 신뢰할 수 없다. 새 P7-3 ExUnit 파일은 `mix format`과
check-formatted를 통과했고, 기존 event handler는 의미 diff를 직접 검토했다.

## 3. 최종 인수 체크리스트

| 계획 항목 | 판정 | 누적 증거 |
| --- | --- | --- |
| 프런트 정적·build·test | PARTIAL PASS | build/Jest green. tsc/eslint는 기존 비영 기준과 동일해 신규 0 |
| Elixir format·compile·test | PARTIAL PASS | 일반 compile/P7-3 tests green. repo CRLF, 기존 경고, 전체 ExUnit 13 failures 유지 |
| Theme=Default 기준선 보존 | CUMULATIVE PASS | 각 Wave의 Default round-trip과 P7-2/P7-3 재검증 통과 |
| Theme=Pathfinder 구조 | CUMULATIVE PASS | 헤더·탭·맵·dock/floating·위젯 구조를 Wave 2~4에서 실브라우저 검증 |
| 두 브라우저 세션 broadcast | CUMULATIVE PARTIAL PASS | Wave 3에서 같은 계정 두 탭의 mass 상태와 edge 삭제 broadcast 통과; 별도 제한 계정은 없음 |
| 캐릭터 실이동 전체 시나리오 | BLOCKED | 실제 이동 가능한 캐릭터 세션을 제공받지 못함 |
| signature paste → link → edge | CUMULATIVE PASS | Wave 2 흐름과 Wave 3 paste/실시간 edge 회귀 증거 유지 |
| 질량·Thera·활동 그래프 실데이터 | PARTIAL PASS | 실행 가능한 실데이터·양 window mode·F5 통과; passage 보정/권한/정확한 polling은 BLOCKED |
| 빈 localStorage 첫 로드 | PASS | fresh browser profile 기본값·무 crash를 P3-5에서 두 차례 확인 |
| 30분 console·server error 0 | PARTIAL | 여러 Wave의 clean console/Phoenix 로그 증거는 있으나 P7 최종 구간의 detached 서버 로그와 연속 30분 증거 없음 |
| event contract 추가 전용 | PASS | `36215c5f..a6bc6981`에서 세 OutCommand 추가만 존재 |

개인정보 보호 때문에 최종 스크린샷 세트는 저장하지 않았다. 인증 화면에는 캐릭터명,
초상화, 맵·시스템·계정 식별값이 포함될 수 있다. 대신 각 검증 문서에 DOM 개수,
computed style, 공개 데이터 상태, 테마 왕복, 테스트 결과와 오류 개수만 기록했다.

## 4. Phase 7 결과

- P7-1: Pathfinder-only 단축키와 도움말을 구현했다. 검색·도움말·추가 진입·Default
  비활성·F5는 runtime 통과했다. 실제 삭제, 복수 맵, fullscreen API는 BLOCKED다.
- P7-2: 공용 ToastProvider를 Pathfinder에서만 우상단 dark card와 severity 좌측 border로
  스킨했다. success와 Default round-trip은 runtime 통과했고 info/제한 권한 error는 BLOCKED다.
- P7-3: LiveView `push_patch(..., replace: true)` 기반의 보수적 시스템 딥링크를 구현했다.
  단일 선택 URL, 새 탭 복원, browser back, Default 경계와 clean console을 runtime 통과했다.
- P7-4: optional magnetizer spike는 이번 Wave의 필수 경로가 아니며 구현·스파이크를
  진행하지 않았다. ReactFlow layout, 저장 좌표, undo/broadcast 영향까지 별도 설계가 필요한
  독립 backlog로 남긴다.
- P7-5: 본 문서, coverage, 태스크별 검증 노트와 인수 문서를 갱신했다.

## 5. 알려진 한계와 필요한 지원

### 계정·세션·맵

- 제한 권한 계정: 메뉴/CTA/오류 toast의 거부 경로
- 현재 계정이 접근 가능한 두 번째 맵: map tab shortcut, cross-map 위젯/딥링크 복원
- 별도 로그인 세션: 제한 권한과 최신 HEAD의 동시성 재검증

### 실데이터·외부 상태

- 실제 passage가 있는 연결과 수동 passage-mass 보정
- Thera 정확한 5분 자동 재호출 시각
- 실제 TQ offline 상태
- 실제 캐릭터 이동에 따른 위치·노드·Local 위젯 갱신
- nullsec endpoint pair가 필요한 bridge/scope-change 확인

### 브라우저·관측

- 인앱 브라우저가 제공하지 않은 fullscreen API의 실제 진입·해제
- 실물 키보드 ESC sweep과 destructive delete shortcut
- detached exec가 아닌 수집 가능한 서버 로그로 연속 30분 오류 0 재검증
- 공용 Provider의 안전한 info 발신 제품 경로와 제한 권한 error toast

### 의도적 미구현

- P6-9 full breadcrumb: authoritative waypoint/read-location 상태가 없어 조사 후 미구현
- P7-4 magnetizer: optional backlog

## 6. 업스트림 머지 가이드

upstream에는 이 작업에서 push하지 않았다. 사용자 fork의 `main`을 기준으로 별도 PR을
만들고, 아래 충돌 지점을 기능 단위로 검토한다.

1. `MapRootContent.tsx`: theme root, overlay portal, shortcut, toast theme sync, deep-link hook이
   모이는 통합 지점이다. hook 호출 순서와 Default guard를 보존한다.
2. `mapHandlers.ts`와 LiveView event handlers: 기존 enum을 수정·삭제하지 말고
   `get_system_activity`, `get_server_status`, `set_system_deep_link`를 추가 전용으로 유지한다.
3. Window settings migrations: P6-1은 `to_8`, P6-4는 `to_9`, current version은 9다.
   upstream migration 번호와 충돌하면 새 번호로 순차 재배치하고 기존 사용자 설정을 보존한다.
4. `pathfinder-app-theme.scss`, Topbar/MapTabs, dock metadata: Pathfinder selector 경계를
   유지하고 PrimeReact 전역/Default 스타일로 규칙이 새지 않게 한다.
5. Thera/activity/server-status 코드는 기존 cache·권한·lazy fetch 계약을 유지한다.
   fabricated fallback 값이나 개인정보 payload를 추가하지 않는다.
6. 충돌 해소 뒤 이 문서 §2의 비교 게이트와 대상 ExUnit을 다시 실행하고, Default와
   Pathfinder를 실제 브라우저에서 왕복한다.

## 7. 증거 문서

- Phase 3: [`notes/P3-5-phase3-verification.md`](notes/P3-5-phase3-verification.md)
- Phase 4: [`notes/P4-7-phase4-verification.md`](notes/P4-7-phase4-verification.md)
- Wave 3: [`notes/WAVE3-VERIFICATION.md`](notes/WAVE3-VERIFICATION.md)
- Phase 6: [`notes/P6-7-phase6-verification.md`](notes/P6-7-phase6-verification.md)
- P7-1: [`notes/P7-1-phase7-shortcuts-verification.md`](notes/P7-1-phase7-shortcuts-verification.md)
- P7-2: [`notes/P7-2-toast-verification.md`](notes/P7-2-toast-verification.md)
- P7-3: [`notes/P7-3-deep-link-verification.md`](notes/P7-3-deep-link-verification.md)
- Coverage: [`baseline/COVERAGE.md`](baseline/COVERAGE.md)
