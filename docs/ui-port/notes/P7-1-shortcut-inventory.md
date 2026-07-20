# P7-1a 단축키 충돌 조사와 확정 키맵

조사일: 2026-07-20

상태: 조사·구현 완료, 정적/단위 PASS, 런타임 부분 PASS

기준:

- Wanderer `main`: `b262ebe5`
- Pathfinder 원본: `goryn-clade/pathfinder` v2.2.4, tag commit `536cd425`
- 원본 대조 파일: `js/app/key.js`, `js/app/map/util.js`,
  `js/app/ui/dialog/shortcuts.js`, `public/templates/dialog/shortcuts.html`

## 1. Pathfinder v2.2.4 원본

원본 `shortcuts.js`는 키를 직접 등록하지 않는다. `Key.getGroupedShortcuts()`가 반환한
Global/Map/Signature 그룹을 Mustache 템플릿에 전달해 `<kbd>` 목록을 렌더한다. 실제
키 등록과 입력 가드는 `key.js`, 맵 명령 연결은 `map/util.js`가 담당한다.

| 그룹 | 원본 키 | 동작 | 실행 범위 |
| --- | --- | --- | --- |
| Global | `Esc` | 열린 다이얼로그 닫기 | 도움말 표시 조합. key registry event가 아니라 Bootbox 기본 동작 |
| Global | `Ctrl+R` | 탭 다시 로드 | 전역 |
| Global | `Ctrl+V` | clipboard로 signatures/D-Scan 갱신 | native paste alias |
| Map | `Alt+N` | 선택 시스템 이름 변경 | 전역 등록 후 active map/system 확인 |
| Signature | `Alt+3` | 새 signature | 전역 등록 후 active map 확인 |
| Map | `Space` + drag | 맵 이동 | 조합 안내 |
| Map | `Alt+2` | 새 시스템 | map focus 필요 |
| Map | `Ctrl+A` | 모든 시스템 선택 | map focus 필요 |
| Map | `Ctrl+D` | 선택 시스템 삭제 | map focus 필요 |
| Signature | `Ctrl` + click | 여러 행 선택 | signature table |
| Signature | 화살표 | table navigation | signature table |

원본 입력 가드는 `INPUT`, `TEXTAREA`, `.note-editable`을 제외한다. 일반
`contenteditable`, `SELECT`, ARIA textbox는 포괄하지 않는다. 이 부분은 동작을 그대로
복사하지 않고 현재 React UI에 맞게 보강한다.

## 2. Wanderer 기존 단축키와 충돌

현재 공통 listener는 `hooks/useHotkey.ts` 하나이며 `window.keydown`을 사용한다.
`INPUT`과 `TEXTAREA`만 제외하고, callback이 실제 명령을 처리했는지 확인하기 전에
`preventDefault()`를 호출한다.

| 현재 키 | 위치 | 동작/범위 | P7-1 영향 |
| --- | --- | --- | --- |
| `Delete` | `MapWrapper` | event target이 map root 내부일 때 선택 시스템 삭제 | 기존 alias로 보존 |
| `Ctrl/Cmd+Z` | Signatures | 삭제 undo | 그대로 보존 |
| `Ctrl/Cmd+A` | Signatures | signature 전체 선택 | 원본 map `Ctrl+A`를 추가하면 충돌하므로 추가하지 않음 |
| `Backspace`/`Delete` | Signatures | signature widget focus일 때 선택 삭제 | 그대로 보존 |
| `Backspace`/`Delete` | Structures | 선택 structure 삭제, 현재 scope 확인 없음 | map/signature Delete와 중복 실행 위험. P7-1b에서 structure widget scope로 제한 |
| `Ctrl/Cmd+Enter` | Comments | 편집 완료 | editable 예외가 필요한 기존 동작으로 보존 |

추가 충돌 판정:

- 원본 `Ctrl+D`는 브라우저 bookmark와 충돌한다. 원본 키를 유지하되 map focus와 실제
  선택이 있을 때만 가로채고, 도움말에 browser shortcut override임을 명시한다. 원본은
  빈 선택도 delete dialog로 전달하므로 이 guard는 Wanderer의 안전 차이다.
- `Ctrl+R`, `Ctrl+V`는 reload와 clipboard의 기존 브라우저/native 계약을 유지하며 P7에서
  재등록하지 않는다.
- browser tab 전환용 `Ctrl+Tab`/`Ctrl+PageUp`과 history용 `Alt+Left/Right`, browser
  fullscreen용 `F11`은 앱 단축키로 사용하지 않는다.
- 별도 fullscreen 구현은 현재 `assets/`에 없다.

## 3. P7-1 확정 키맵

신규 단축키는 **Pathfinder 테마에서만** 활성화한다. Default 테마의 시각·키보드 동작은
그대로 둔다.

| 키 | 동작 | 결정 근거 |
| --- | --- | --- |
| `/` | 맵 검색 열기와 검색 입력 focus | browser 예약 키가 아니며 map 검색 관례와 일치 |
| `Alt+2` | 시스템 추가 다이얼로그 | Pathfinder 원본과 동일 |
| `Ctrl/Cmd+D` | 선택된 map 시스템 삭제 | 원본은 `Ctrl+D`; `Cmd`는 Wanderer cross-platform 확장. map focus + 실제 선택이 있을 때만 처리 |
| `Alt+Enter` | 앱 fullscreen 진입/해제 | `F11`을 가로채지 않고 기존 Comments `Ctrl/Cmd+Enter`와 구분 |
| `Alt+Shift+←` / `Alt+Shift+→` | 이전/다음 map tab, 끝에서 순환 | browser tab/history shortcut을 피함. map이 2개 이상일 때만 처리 |
| `?` | Keyboard Shortcuts 도움말 | 도움말 발견성을 위한 전용 키 |

기존 `Delete` map 삭제 alias는 제거하지 않는다. 도움말은 신규 키와 함께 기존 contextual
키(`Delete`, signature select/undo/delete, Comments submit)를 별도 그룹으로 표시한다.

## 4. 포커스·실행 계약

P7-1b 구현은 다음 조건을 만족해야 한다.

1. `input`, `textarea`, `select`, `contenteditable`, ARIA textbox/combobox 및 그 자손에서는
   신규 P7 단축키가 발동하지 않는다.
2. 기존 Comments `Ctrl/Cmd+Enter`처럼 편집기 안에서 의도된 hotkey는 명시적
   `allowInEditable` 예외를 사용한다.
3. map 추가·삭제는 map root가 현재 event scope일 때만 실행한다.
4. 이미 `defaultPrevented`인 event와 IME composition event는 무시한다.
5. 실제 명령이 실행된 경우에만 `preventDefault()`한다. 여러 window listener가 같은
   Delete를 중복 처리하지 않도록 widget scope를 명확히 한다.
6. map이 0~1개면 tab 전환은 no-op이며 기존 browser 동작을 가로채지 않는다.

현재 `[data-window-id=MAP_ROOT_ID]` root에는 `tabIndex`와 focus-on-pointer 계약이 없다.
기존 `Delete`는 실제 focus가 아니라 `event.target.closest(...)`에 우연히 의존한다.
P7-1b는 map root에 명시적 focus boundary를 추가하고 pointer interaction 뒤 focus되는지
테스트하거나, 그와 동등하게 검증 가능한 active-map semantics를 먼저 확정해야 한다.

## 5. 구현 경계와 검증

권장 변경 후보(구현 전 diff를 최소화하는 방향으로 최종 확정):

- `hooks/`: modifier·editable·scope를 명시할 수 있는 P7 shortcut matcher/hook와 Jest
- `MapRootContent.tsx`: Pathfinder-only shortcut orchestration, 검색/help/fullscreen 상태
- `TopSearch.tsx`: controlled open 상태를 지원하되 기존 버튼 동작 보존
- `Map.tsx`/`MapWrapper.tsx`: 명시적 map focus boundary와 add/delete 호출 seam
- `topbar/TopbarMenu.tsx`: Pathfinder menu의 `Keyboard Shortcuts` 진입점
- 신규 `KeyboardShortcutsDialog`: 정적 키 목록과 `<kbd>` 표시
- `SystemStructures.tsx`/`SystemStructuresContent.tsx`: focus marker를 부모에 두고 Delete를
  structure widget scope로 제한

비범위:

- 백엔드, `OutCommand`/`Commands` 이벤트 계약, 신규 dependency, localStorage schema
- 원본 jQuery key registry 코드 복사
- P7-2 toast, P7-3 deeplink, P7-4 magnetizer

검증:

- V1 baseline 비교: tsc 93 / eslint 269 대비 신규 0, Vite build
- V2: modifier 일치, input/textarea/select/contenteditable/IME guard, 실제 처리 시에만
  preventDefault, map focus 획득, map tab wrap/0~1 no-op, fullscreen request/exit,
  도움말 menu/`?` 진입과 목록·키 표기
- V4: 각 키 실제 조작, signature paste 입력 중 오발동 0, 도움말 menu/`?`, Default에서
  신규 shortcut 비활성, browser console·서버 로그 error 0

## 6. 구현·검증 결과

- 키맵 조사: `b973522e`
- 구현: `e393d860`
- 통합 게이트: tsc 93 / eslint 269로 신규 0, Vite 성공, Jest 26 suites / 145 tests 통과
- 인증 브라우저에서 `/`, `?`, menu 도움말, `Alt+2`, Default 비활성, F5 복원을 확인했다.
- 실제 시스템 삭제, 복수 map tab 전환, fullscreen API, 엄격한 F5 console-zero는 환경·안전
  제약으로 BLOCKED이며 PASS로 승격하지 않았다.

세부 증거와 판정은 `P7-1-phase7-shortcuts-verification.md`를 따른다.
