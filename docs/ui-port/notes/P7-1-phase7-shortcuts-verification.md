# P7-1 Phase 7 단축키 검증

검증일: 2026-07-20

기준 커밋:

- 조사·키맵: `b973522e`
- 구현: `e393d860`

## 1. 판정

| 구분 | 판정 | 근거 |
| --- | --- | --- |
| merged | PASS | 두 커밋 모두 `main`과 `origin/main`에 반영 |
| static | PASS | tsc 93, eslint 269로 기존 baseline 대비 신규 0; Vite build 성공; `git diff --check` 성공 |
| unit | PASS | Jest 26 suites / 145 tests / 0 failures |
| runtime | PARTIAL PASS | Pathfinder 단축키·도움말·Default 회귀·F5 복원 중 실행 가능한 경로 통과 |
| blocked | 유지 | 실제 삭제, 복수 맵 전환, fullscreen API, 엄격한 F5 console-zero는 아래 사유로 미검증 |

커밋 존재나 단위테스트 통과만으로 런타임 완료를 선언하지 않는다.

## 2. 정적·단위 게이트

통합 HEAD에서 컨테이너의 직접 Node 실행 경로로 검증했다.

| 게이트 | 결과 |
| --- | --- |
| TypeScript | 기존과 같은 93 errors — 신규 0 |
| ESLint | 기존과 같은 269 problems (207 errors, 62 warnings) — 신규 0 |
| Jest | 26 suites / 145 tests 전부 통과 |
| Vite production build | 성공, 1,896 modules transformed |
| diff whitespace | `git diff --check` 성공 |

단축키 matcher/helper, editable·IME·modifier guard, 처리된 이벤트만의
`preventDefault`, map focus scope, tab wrap/no-op, fullscreen request/exit/missing API,
검색 focus/refocus, 도움말 dialog/menu, Pathfinder → Default 전환을 전용 Jest로 포함했다.

## 3. 인증 브라우저 런타임

개인정보 보호를 위해 캐릭터명·초상화·맵/시스템/계정 식별값이 포함될 수 있는
스크린샷은 저장하지 않았다.

### PASS

- Pathfinder 테마에서 map root, 검색 버튼, 메뉴가 정상 렌더링됐다.
- `/`가 검색을 열고 전환 완료 뒤 입력에 focus했다. 검색이 이미 열린 상태에서도 `/`가
  입력 focus를 복구했다.
- 검색 입력 안에서 `?`를 입력하면 문자로만 입력되고 도움말은 열리지 않았다.
- `?`가 `Keyboard Shortcuts` dialog를 열었고 21개 `<kbd>` 항목을 표시했다.
- Topbar 메뉴의 `Keyboard Shortcuts` 항목도 같은 dialog를 열었다.
- map focus에서 `Alt+2`가 `Add system` dialog를 열고 입력에 focus했다. 실제 데이터는
  제출하지 않고 닫았다.
- Pathfinder → Default 전환 뒤 Pathfinder 메뉴와 도움말이 사라졌고 `/`, `?`가 새 동작을
  실행하지 않았다. Pathfinder로 돌아오면 다시 활성화됐다.
- F5 뒤 테마·map root·메뉴가 복원됐고 `/` 검색도 다시 동작했다.
- 격리한 새 앱 탭에서 초기 browser console error는 0이었고, 검색·도움말·추가 dialog·
  테마 왕복 동안 0을 유지했다.

### BLOCKED / 미승격

- `Ctrl/Cmd+D`는 선택된 실제 시스템을 삭제하는 파괴적 동작이라 실행하지 않았다.
  focus·선택·처리 여부 계약은 단위테스트만 통과했다.
- 접근 가능한 map tab이 하나뿐이라 `Alt+Shift+Left/Right`의 실제 전환과 wrap은 검증하지
  못했다. 0~1 no-op와 wrap helper는 단위테스트를 통과했다.
- 인앱 브라우저 환경에 `requestFullscreen`/`exitFullscreen` API가 없어 `Alt+Enter`의 실제
  진입·해제를 실행하지 못했다. request/exit/missing API 분기는 단위테스트를 통과했다.
- F5 직후 `MutationObserver.observe(Node)` TypeError 1건이 발생했다. 동일 현상이 이번
  기능과 무관한 `/characters`에서도 F5 전 0, F5 후 동일 1건으로 재현돼 브라우저 계측
  환경 노이즈로 분류했지만, 엄격한 “F5 포함 console error 0”은 PASS로 승격하지 않는다.

## 4. 서버 로그 근거 한계

검증 구간의 compose 로그 조회는 출력 0줄, error 0줄이었다. 현재 서버가 별도 exec로
기동된 환경일 수 있으므로 이를 서버 전체 무오류의 독립 증명으로 과장하지 않는다.

## 5. 후속

- P7-2 toast를 다음 작은 단위로 진행한다.
- P7-5 최종 인수에서 이 문서의 BLOCKED 항목과 Wave 4 deferred 항목을 알려진 한계·수동
  확인 목록으로 이관한다.
