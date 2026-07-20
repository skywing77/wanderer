# P6-7 Phase 6 통합 검증

검증일: 2026-07-20

기준 환경: Windows 10 + Docker Desktop (WSL2 backend)

코드 검증 HEAD: `c079c3c3` (검증 문서 커밋 전)

## 판정 요약

| 구분 | 판정 | 근거 |
| --- | --- | --- |
| merged | PASS | P6-8 `319c8166`, P6-4 `40ea8814`, P6-5 `4b2c58e3`, P6-6 `d8de6b5b`, P6-9 `c079c3c3`가 `main`에 통합됨 |
| static pass | FRONTEND PASS | tsc 93 errors / eslint 269 problems(207E+62W)로 기존 기준과 동일해 신규 0, Vite build 성공, `git diff --check` 성공 |
| unit pass | PASS | 전체 Jest 22 suites / 125 tests, Phase 6 V3 대상 ExUnit 21 tests / 0 failures |
| backend compile | PARTIAL | 일반 `mix compile` 성공. `--warnings-as-errors`는 이번 diff 밖의 기존 경고 5건 때문에 실패 |
| runtime pass | BLOCKED | 선택된 브라우저에 EVE SSO 세션이 없어 `/welcome`으로 이동했고 맵 React mount가 존재하지 않음 |
| Wave 4 종료 | BLOCKED | 실데이터, dock/floating, Default, F5, 맵 전환, 제한 권한 계정, 두 번째 세션 수용검증이 남음 |

커밋 존재나 단위테스트 성공을 런타임 완료로 간주하지 않는다. 아래 BLOCKED
항목이 해소되기 전에는 Wave 5(Phase 7)를 시작하지 않는다.

## 통합 및 직접 검토

- `36215c5f..c079c3c3`은 37개 파일이며 Phase 6 코드·테스트·조사 노트 범위 안이다.
- `mix.exs`, `mix.lock`, `assets/package.json`, lockfile 변경이 없어 신규 의존성이 없다.
- 신규 위젯 3종은 기본 숨김이고 기존 기본 표시 위젯 목록은 유지됐다.
- Pathfinder 분기 밖의 Default 렌더 경로를 바꾸지 않았다.
- 저장 버전은 P6-1의 `to_8` 뒤 P6-4가 `to_9`를 사용하며 현재 버전은 9다.
  기존 visibility는 보존하고 새 위젯 메타데이터만 보충한다.
- `mapHandlers.ts` 이벤트 계약 변경은 `get_system_activity`와
  `get_server_status` 추가뿐이며 기존 enum 항목의 삭제·변경은 없다.
- TQ는 기존 `ServerStatusTracker` 캐시만 읽으며 UI 요청이 새 ESI 호출을 만들지 않는다.
- 활동 데이터는 선택된 시스템에서 활동 위젯이 보일 때만 요청한다. CCP public
  jumps/kills 응답 전체를 엄격히 검증하며 오류·malformed 응답을 0으로 조작하지 않고
  `unavailable`로 반환한다. 캐시는 애플리케이션 노드별 1시간 TTL이다.
- Thera 행 CTA는 `ADD_SYSTEM` 권한을 확인하고, 시스템/요청 전환 뒤 늦게 도착한 응답을
  버리는 mounted/request-sequence guard가 있다.
- 리뷰 중 발견한 fabricated Thera 수명(`<24h`)·가공 `con` 열, CTA 권한 누락,
  stale polling, malformed ESI zero 처리 문제를 병합 전에 수정하고 재검토했다.

## V1 — 프런트 정적 게이트

컨테이너에서 호스트 `npx`를 사용하지 않고 직접 Node binary로 실행했다.

| 명령 | 결과 | 기준 비교 |
| --- | --- | --- |
| `node node_modules/typescript/bin/tsc --noEmit` | exit 1, 93 errors | 기존 93, 신규 0 — 비교 게이트 PASS |
| `node node_modules/eslint/bin/eslint.js js/hooks/Mapper --ext .ts,.tsx` | exit 1, 269 problems (207E+62W) | 기존 269(207E+62W), 신규 0 — 비교 게이트 PASS |
| `node node_modules/vite/bin/vite.js build --emptyOutDir false` | exit 0, 1,892 modules | PASS |
| `git diff --check 36215c5f..c079c3c3` | exit 0 | PASS |

통합 직후 eslint가 275로 증가한 원인은 배럴 파일의 병합 구간 6줄만 LF이고 나머지가
CRLF인 혼합 줄바꿈이었다. 해당 파일을 저장소 Prettier로 정규화한 뒤 269로 재실행했다.
빌드 뒤 tracked 산출물 변경은 없었다.

## V2 — 프런트 단위테스트

`node node_modules/jest/bin/jest.js --runInBand`:

- 22 suites passed / 22 total
- 125 tests passed / 125 total
- 0 snapshots, 0 failures

질량 계산, Thera 파서·hook·컴포넌트, 활동 payload→SVG 좌표, TQ 상태,
`to_8`/`to_9` 마이그레이션과 기존 회귀 테스트를 포함한다.

## V3 — 백엔드 게이트

개발 서버 오염을 피하려고 `MIX_DEPS_PATH=/app/deps`와
`MIX_BUILD_PATH=/tmp/mix_build_p67`을 사용했다.

- 일반 `mix compile`: 성공, `Generated wanderer_app app`.
- `mix compile --warnings-as-errors`: 실패. 경고는 이번 Phase 6 diff에 포함되지 않은
  기존 파일 4곳의 5건(미사용 변수/alias와 Gettext deprecated API)이며 변경 파일 경고는 없다.
- 관련 테스트 4개 파일: 21 tests, 0 failures.
  - `test/unit/map/server_status_event_test.exs`
  - `test/unit/map/map_routes_thera_connections_test.exs`
  - `test/wanderer_app/esi/api_client_activity_test.exs`
  - `test/wanderer_app_web/live/map/event_handlers/map_kills_event_handler_activity_test.exs`
- 변경 Elixir 파일만 대상으로 한 `mix format --check-formatted`는 Windows checkout의
  기존 CRLF 때문에 파일 전체를 LF로 제시하며 실패했다. 이는 인수 문서 §0-B의 알려진
  환경 문제와 동일하고 의미 있는 포맷 diff는 확인되지 않았다.

따라서 V3의 기능 테스트와 일반 컴파일은 pass지만, clean
`--warnings-as-errors` 및 Windows checkout 포맷 명령은 기존 저장소 기준 문제로
BLOCKED/known baseline으로 기록한다.

## V4~V7 — 실브라우저 상태

Docker compose 4개 서비스를 올리고 통합 HEAD에서 Phoenix endpoint를 재시작했다.
endpoint 준비 신호는 1회, 시작 로그의 `[error]`는 0건이었다.

선택된 인앱 브라우저는 `http://localhost:4444/welcome`에 도착했다. 인증된 단일 slug
맵 경로가 아니며 `#mapper[phx-hook="Mapper"]`, React Flow root, Map Settings control이
모두 없었다. 따라서 다음 항목은 실행하거나 PASS로 추정하지 않았다.

| 항목 | 상태 | 필요한 증거 |
| --- | --- | --- |
| Connection Mass | BLOCKED | 실 커넥션 선택, passage 실시간 추가, 수동 질량 보정, 미선택 empty state |
| Thera Connections | BLOCKED | EVE-Scout 실데이터, 5분 갱신, existing-system center, ADD_SYSTEM 허용/거부 |
| Activity Graph | BLOCKED | 선택 시스템 전환, 0건 상태, highsec 및 nullsec 실데이터 |
| Header TQ | BLOCKED | Pathfinder 헤더의 online/offline 및 players 표시 |
| widget toggle | BLOCKED | 세 위젯 켜기/끄기 왕복 |
| dock / floating | BLOCKED | 세 위젯을 양 모드에서 렌더·조작 |
| Default 회귀 | BLOCKED | 신규 위젯 기본 숨김, TQ 미표시, 기존 Topbar/위젯 불변 |
| V7 상태 보존 | BLOCKED | F5 뒤 visibility/배치/모드 복원, 맵 전환 뒤 올바른 데이터 |
| 오류 0 | PARTIAL | 서버 시작 로그 0만 확인. 로그인 후 브라우저 console과 상호작용 서버 로그는 미확인 |
| 권한·동시성 | BLOCKED | 제한 권한 계정과 두 번째 로그인 세션이 없음 |

개인정보가 포함될 수 있는 화면은 캡처·저장하지 않았고, 인증된 맵이 없어 Phase 6
스크린샷 증거도 만들지 않았다.

## P6-9 조사 결론

`docs/ui-port/notes/P6-9-breadcrumb-research.md`에 조사 결과를 기록했다. 현재 위치와
초상화는 기존 프런트 데이터로 가능하지만, 원본과 같은 autopilot/read-location
breadcrumb 체인은 authoritative read source·waypoint state·이벤트가 없어 충실하게
구현할 수 없다. 이번 Wave에서는 조사만 완료했고 값을 추정하거나 UI를 구현하지 않았다.

## BLOCKED 해소에 필요한 사용자 지원

1. 선택된 로컬 브라우저에서 유효한 초대 흐름으로 EVE SSO 로그인한다.
2. 질량 passage가 있는 커넥션, Thera 실데이터, highsec/nullsec 시스템이 있는 테스트 맵을 제공한다.
3. 제한 권한 계정과 두 번째 세션을 사용할 수 있게 한다.

토큰·캐릭터명·초상화·계정 식별값은 채팅이나 문서에 제공하지 않는다. 로그인 완료 후
동일 체크리스트를 이어서 실행하고, 관찰된 항목만 runtime pass로 승격한다.
