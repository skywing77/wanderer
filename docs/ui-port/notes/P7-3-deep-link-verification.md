# P7-3 Pathfinder 시스템 딥링크 검증

검증일: 2026-07-22

구현 커밋: `a6bc6981`

## 1. 판정

| 구분 | 판정 | 근거 |
| --- | --- | --- |
| merged | PASS | 구현과 테스트가 `main`의 독립 커밋으로 반영됨 |
| static | PASS | tsc 93 / eslint 269로 기존 기준 대비 신규 0, Vite build 성공, event enum 추가 전용 |
| unit | PASS | 전용 Jest 15 tests, 전용 ExUnit 4 tests, 전체 Jest 28 suites / 162 tests 전부 통과 |
| runtime | PASS | 단일 선택 URL 반영, 새 탭 복원, 뒤로가기 복원, Default 비활성 경계를 인증 브라우저에서 확인 |
| blocked | 비필수 잔여 | 접근 가능한 두 번째 맵이 없어 실제 map 전환은 재검증하지 못했고 detached 서버의 독립 로그 증거가 없음 |

P7-3의 원 수용조건인 “URL 복사 → 새 탭 → 같은 시스템 선택”과 브라우저 뒤로 가기는
실데이터에서 모두 통과했다. 시스템명·맵 slug·ID는 기록하지 않았다.

## 2. 소극 구현 결정

- Pathfinder 테마에서만 활성화한다. Default 렌더·선택 계약은 바꾸지 않는다.
- 쿼리 계약은 `system=<positive decimal ID>` 한 개뿐이다. 0, 선행 0, 비숫자,
  중복 parameter는 복원하지 않는다.
- 단일 선택은 현재 맵의 `systems`에 실제 존재할 때만 서버에 반영한다. 선택 없음이나
  다중 선택은 쿼리를 제거한다.
- 브라우저 History API를 직접 호출하지 않는다. LiveView가
  `push_patch(..., replace: true)`로 현재 맵 경로를 소유한다.
- 초기 URL과 실제 browser-pop 복원은 기존 `Commands.selectSystems`를 재사용한다.
  LiveView 자신의 replace patch인 `phx:navigate`의 `pop: false`는 재적용하지 않는다.
- 맵 초기화와 선택 명령의 순서 경쟁을 피하려고 기존 MapWrapper 복원과 같은 200ms
  command delay를 사용하고, URL 요청 선택이 도착하기 전의 stale selection을 URL로
  되돌려 쓰지 않는다.

## 3. 구현·계약 경계

- `useSystemDeepLink.ts`: URL parser, 초기/pop 복원, 선택→서버 동기화, race suppression
- `MapRootContent.tsx`: 기존 Pathfinder theme boolean으로 hook 활성화
- `mapHandlers.ts`: `set_system_deep_link` OutCommand 한 항목만 추가
- `map_core_event_handler.ex`: 유효 문자열/null payload와 현재 map slug만 받아 replace patch
- 프런트·서버 전용 테스트 추가

`36215c5f..a6bc6981`의 `mapHandlers.ts` diff는
`get_system_activity`, `get_server_status`, `set_system_deep_link` 세 항목의 추가뿐이며
기존 enum 삭제·이름 변경·payload 변경은 없다. 신규 dependency와 저장 schema 변경도 없다.

## 4. 정적·단위·서버 게이트

| 게이트 | 결과 |
| --- | --- |
| TypeScript | 93 errors — 기존 기준과 동일, 신규 0 |
| ESLint | 269 problems (207 errors, 62 warnings) — 기존 기준과 동일, 신규 0 |
| Vite production build | PASS, 1,897 modules transformed |
| P7-3 Jest | 1 suite / 15 tests / 0 failures |
| 전체 Jest | 28 suites / 162 tests / 0 failures |
| P7-3 ExUnit | 4 tests / 0 failures |
| 일반 `mix compile` | PASS, 격리 `MIX_BUILD_PATH` 사용 |
| `mix compile --warnings-as-errors` | 기존 앱·dependency 경고 때문에 실패; P7-3 변경 파일 경고 없음 |
| 전체 ExUnit | 930 tests / 13 기존 failures / 64 excluded / 22 skipped |
| whitespace | staged `git diff --check` PASS |

전체 ExUnit 13 failures는 이전 인수 문서에 905 tests 시점부터 동일 개수로 기록된
Map duplication, slug recovery, AuthController flash 회귀다. P7-3 대상 4 tests는 별도
격리 실행에서 전부 통과했다. 새 ExUnit 파일은 `mix format`과 check-formatted를 통과한다.
기존 event handler는 Windows checkout의 저장소 CRLF 때문에 파일 전체 포맷 체크를
신뢰할 수 없다는 기존 제한을 유지한다.

## 5. 인증 브라우저 런타임

- Pathfinder의 현재 맵에서 안전한 노드 한 개를 선택하자 같은 경로에 정확히 한 개의
  유효 `system` 쿼리가 생겼다.
- 그 URL을 새 인증 탭에서 열자 맵 로드 후 선택 노드가 1개였고, 선택 ID와 URL 쿼리가
  일치했다.
- 다른 앱 경로로 이동한 뒤 브라우저 뒤로 가기를 실행하자 같은 맵과 단일 선택이 다시
  복원됐다.
- Default로 전환하면 Pathfinder hook이 비활성화되며 기존 쿼리와 선택은 손상되지 않았다.
  Pathfinder로 돌아와도 둘 다 유지됐다.
- 최종 검증은 새 인증 탭에서 다시 실행했고 페이지 로드, Default 왕복, Pathfinder 복귀
  전체에서 browser console error 0건이었다.
- 개인정보 보호를 위해 스크린샷과 표시 이름, URL 값, 시스템·맵 식별값을 저장하지 않았다.

서버가 detached exec로 기동돼 이 구간은 compose log에 독립 출력이 없었다. 브라우저
수용조건은 PASS지만 “서버 로그 0”의 독립 증거로 승격하지 않는다.

## 6. 잔여

- 접근 가능한 map tab이 하나뿐이라 다른 맵으로 전환할 때 쿼리가 제거되고 새 맵 상태가
  정상 복원되는 경로는 런타임에서 재실행하지 못했다. 기존 `change_map`은
  `push_navigate`를 유지하고 단위 설계상 현재 쿼리를 전달하지 않는다.
- 제한 권한 계정이나 별도 API 권한은 이 기능의 payload에 포함되지 않는다. 서버 이벤트는
  이미 인증된 현재 LiveView socket의 map slug만 사용하며 토큰·사용자 데이터는 전송하지 않는다.
