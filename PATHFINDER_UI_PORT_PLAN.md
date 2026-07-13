# Pathfinder UI/UX → Wanderer 이식 — 상세 실행 계획서 (v2: 태스크 분해 + 검수 계획)

> **이 문서는 다른 에이전트에게 그대로 전달하기 위한 자기완결(self-contained) 실행 계획서다.**
> 이 문서만 읽고 작업을 시작할 수 있도록 배경·원칙·현재 상태·목표 스펙·태스크 단위 작업 분해·태스크별 검수 계획을 모두 담았다.
> 사전 분석 보고서: 같은 폴더의 `PATHFINDER_UI_MIGRATION_ANALYSIS.md` (선택 참고).

---

## 0. 미션 요약

**Wanderer**(EVE Online 웜홀 매핑 툴, Elixir/Phoenix + React)를 본체로 유지하면서,
UI/UX를 **Pathfinder**(goryn-clade/pathfinder, PHP + jQuery의 클래식 매핑 툴)처럼 보이고 동작하게 만든다.

- 백엔드(인증·ESI 캐싱·실시간 동기화·데이터 모델)는 **wanderer 것을 그대로 사용** — 변경 최소화
- 프론트엔드는 wanderer의 React 코드베이스 위에서 **pathfinder의 look & feel과 상호작용 문법을 재현**
- pathfinder의 PHP/jQuery 코드를 이식하는 것이 **아니다**. 디자인·UX 레퍼런스로만 사용한다.

### 작업 대상 저장소
- **Wanderer**: `C:\Users\user\Documents\GitHub\wanderer` (github: wanderer-industries/wanderer, v1.101.x)
  - 작업은 별도 브랜치/워크트리에서 할 것 (main 직접 수정 금지)
- **Pathfinder 원본 (UX 레퍼런스)**: goryn-clade/pathfinder v2.2.4
  - 로컬 클론이 `C:\Users\user\AppData\Local\Temp\claude\pf-orig`에 있을 수 있으나 임시 경로라 사라졌을 수 있음.
    없으면: `git clone --depth 1 https://github.com/goryn-clade/pathfinder.git <적당한 경로>`
  - ⚠️ `C:\Users\user\Documents\GitHub\pathfinder`는 사용자의 **수정된 포크**다. UX 레퍼런스는 반드시 **원본 클론**을 쓸 것.

---

## 1. 불변 원칙 (모든 태스크에 적용)

1. **LiveView 이벤트 계약을 깨지 말 것.**
   - 계약 정의: `assets/js/hooks/Mapper/types/mapHandlers.ts` — `Commands`(서버→클라), `OutCommand`(클라→서버)
   - 서버측: `lib/wanderer_app_web/live/map/map_event_handler.ex` + `event_handlers/map_*_event_handler.ex` (11개 도메인별 핸들러)
   - 기존 이벤트의 이름/페이로드 변경 금지. 신규 기능은 **이벤트 추가**로만 (6장 패턴 참조).
2. **기존 default 테마를 회귀시키지 말 것.** 모든 변경은 테마 분기(`pathfinder`) 아래에서만 활성화. 테마를 `default`로 두면 기존 화면이 그대로 나와야 한다.
3. **백엔드(lib/) 변경은 최소화.** 스타일/레이아웃 작업에서 백엔드를 건드릴 일은 없다. 신규 위젯의 데이터 노출만 예외(6장).
4. **업스트림 추적성.** wanderer-industries 업스트림 머지를 계속 받을 수 있도록:
   - 기존 컴포넌트를 크게 재작성하지 말고, 테마 분기·오버라이드 파일·신규 파일 추가 위주로 작업
   - 스타일은 가능한 한 `pathfinder-theme.scss` 및 신규 `*.pathfinder.scss` 파일에 격리
5. **각 태스크 완료 시점마다 앱이 정상 구동·컴파일되어야 한다** (중간 상태로 커밋 금지).
6. 외부 라이브러리 추가는 최소화. 차트가 필요하면 이미 있는 의존성 우선 검토 후, 없으면 경량 라이브러리 1개까지 허용.

---

## 2. 현재 상태 (As-Is) — 반드시 먼저 파악할 것

### 2.1 ★ Wanderer에는 이미 'Pathfinder' 테마의 골격이 있다

업스트림이 맵 캔버스 수준의 pathfinder 테마를 이미 구현해 놨다. **이걸 확장하는 것이 이 프로젝트의 기본 전략이다.**

| 요소 | 파일 | 내용 |
|---|---|---|
| 테마 enum | `assets/js/hooks/Mapper/mapRootProvider/types.ts` | `AvailableThemes.pathfinder = 'pathfinder'` |
| 테마 선택 UI | `assets/js/hooks/Mapper/components/mapRootContent/components/MapSettings/constants.ts` | Interface 설정에 'Pathfinder' 옵션 존재 |
| 테마 CSS | `assets/js/hooks/Mapper/components/map/styles/pathfinder-theme.scss` (55줄) | 맵 캔버스 CSS 변수 오버라이드: 검정 배경(#000), Oxygen 폰트, 웜홀 클래스 색상, 노드 색 등 |
| 테마 공통 변수 | 같은 폴더 `eve-common-variables.scss`(124줄), `eve-common.scss`(573줄) | 테마가 오버라이드하는 변수 전체 목록 |
| 테마별 노드 | `assets/js/hooks/Mapper/components/map/components/SolarSystemNode/SolarSystemNodeTheme.tsx` | pathfinder 스타일 시스템 노드 (default용 `SolarSystemNodeDefault.tsx`와 병존) |
| 테마별 동작 | `assets/js/hooks/Mapper/components/map/helpers/getThemeBehavior.ts` | 테마별 노드 컴포넌트/pan&drag/connectionMode 스위칭. **신규 테마 동작 분기는 여기에 추가** |
| 전역 스킨 훅 | `assets/js/hooks/Mapper/components/mapRootContent/MapRootContent.tsx` | 최상위 div에 `{theme}-theme` 클래스 부여 → `.pathfinder-theme` 하위 CSS로 **앱 전체** 스킨 가능 |

### 2.2 맵 캔버스는 이미 기능적으로 pathfinder에 근접

- 엣지(커넥션): `SolarSystemEdge.tsx` — 질량 상태(verge/half), 프리깃 사이즈, 시간 상태(EOL) 클래스 지원
- 시그니처↔커넥션 연결(엔드포인트 라벨의 데이터 근거): `OutCommand.linkSignatureToSystem`, `unlinkSignature`
- 커넥션 통과 이력(질량 추적 데이터): `OutCommand.getPassages`, `updatePassageMass`, `getConnectionInfo` + `types/connectionPassages.ts`, 다이얼로그 `mapRootContent/components/Connections/`

### 2.3 위젯 시스템 (현재는 플로팅 윈도우 방식)

- 등록부: `assets/js/hooks/Mapper/components/mapInterface/constants.tsx` — `WidgetsIds` enum + `DEFAULT_WIDGETS` (WindowManager 기반, position/size/zIndex)
- 위젯 9종: `SystemInfo`, `SystemSignatures`(클립보드 파싱 있음), `LocalCharacters`, `WRoutesPublic/User/By`, `SystemStructures`, `WSystemKills`, `CommentsWidget`
- 위치: `assets/js/hooks/Mapper/components/mapInterface/widgets/`
- WindowManager: `assets/js/hooks/Mapper/components/ui-kit/WindowManager/`

### 2.4 레이아웃 구성 (현재)

`MapRootContent.tsx`: `Layout(map=MapWrapper)` + `Topbar` + `RightBar`(우측 세로 아이콘 바) + `MapInterface`(위젯 윈도우들) + 다이얼로그들(`MapSettings`, `TrackingDialog`, `CharacterActivity`, `OnTheMap`, `TopSearch`, `WormholeSignaturesDialog`).
UI 라이브러리: PrimeReact 10 + Tailwind. 빌드: Vite (`assets/`).

### 2.5 이벤트 계약 요약 (전체 목록은 `types/mapHandlers.ts` 참조)

- **서버→클라 `Commands`**: init, add/update/remove Systems·Connections, charactersUpdated, presentCharacters, mapUpdated, killsUpdated, detailedKillsUpdated, routes/userRoutes/routesListBy, signaturesUpdated, comments, characterActivityData, trackingCharactersData, pings, userSettingsUpdated …
- **클라→서버 `OutCommand`**: hub/route 조작, 시스템 CRUD(이름·설명·상태·태그·라벨·잠금·위치), 커넥션 상태 변경(time/mass/shipSize/locked/customInfo), 시그니처 update/link/unlink/undo, 구조물, 킬 조회, 코멘트, 트래킹/팔로우, 핑, autopilot waypoint, 검색 …
- 브리지: `MapRoot.tsx` → `useMapperHandlers.ts`가 `hooks.pushEventAsync(type, data)`로 전송, 서버 push는 `handleEvent('map_event', ...)`로 수신.

---

## 3. 목표 상태 (To-Be) — Pathfinder UX 스펙

### 3.1 화면 구조 (원본 pathfinder 기준)

```
┌────────────────────────────────────────────────────────────┐
│ [헤더] 로고 | 활성 캐릭터(초상화+이름) | 캐릭터 전환 |       │
│         서버 상태 | 동기화 상태 | 메뉴 버튼(좌/우 슬라이드)   │
├────────────────────────────────────────────────────────────┤
│ [맵 탭바] 맵1 | 맵2 | 맵3 | (+)   ← 아이콘+이름, 탭 전환    │
├────────────────────────────────────────────────────────────┤
│ [맵 캔버스] 프리폼 그래프                                    │
│   좌상단 오버레이: 타이머/줌/필터/그리드/매그니타이저 토글    │
│   우상단 오버레이: 로컬 캐릭터 목록                          │
├────────────────────────────────────────────────────────────┤
│ [하단 모듈 그리드] 2~3열, 드래그로 순서 변경                 │
│  시그니처 | 라우트 | 킬보드 | 인텔 | 그래프 | 시스템정보 …  │
└────────────────────────────────────────────────────────────┘
+ 좌/우 slidebars 메뉴, 전체화면 토글, 단축키, 딥링크
```

### 3.2 디자인 토큰 (원본 `sass/_colors.scss`에서 추출 — 이 값을 CSS 변수로 이식)

| 토큰 | 값 | 용도 |
|---|---|---|
| bg-color | `#05050a` | 앱 전체 배경 (거의 순검정) |
| gray-darkest~lightest | `#1d1d1d` `#2b2b2b` `#313335` `#3c3f41` `#63676a` `#adadad` `#eaeaea` | 패널/보더/텍스트 계층 |
| blue | `#428bca` (dark `#316490`, lighter `#57889c`) | 프라이머리/링크/C1-C2 |
| teal 계열 | `#6caead` `#568a89` `#477372` `#375959` `#212C30` `#1b2326` | 패널 강조·헤더 배경 (pathfinder 시그니처 색감) |
| green | `#5cb85c` (light `#66c84f`, dark `#4f9e4f`) | friendly/성공/하이섹 |
| red | `#d9534f` (dark `#a52521`, darker `#58100d`) | hostile/위험/널섹/C5-C6 |
| orange | `#e28a0d` (light `#f0ad4e`) | 경고/로우섹/C3-C4 |
| yellow | `#e2ce48` (lighter `#ffffbb`) | 태그/강조 |
| indigo | `#7986cb` (dark `#5c6bc0`) | C13/특수 |
| pink | `#e06fdf` | 매그니타/이펙트 |
| purple-dark | `#3e264e` | EOL 커넥션 보라 |
| aqua | `#44aa82` | drifter/Thera 계열 |
| 폰트 | Oxygen (300/400/700) | 이미 pathfinder-theme.scss에 import 있음 |

시스템 상태 색(클래스 `pf-system-status-*`: friendly/occupied/hostile/empty/unscanned)의 정확한 값은 원본 `sass/layout/_main.scss:1318` 부근에서 추출할 것.
웜홀 클래스 색은 이미 wanderer `pathfinder-theme.scss`에 반영돼 있음 (`--eve-wh-type-color-*`).

### 3.3 상호작용 문법 (원본 참조 파일)

| UX 요소 | 원본 파일 (pf-orig 기준) |
|---|---|
| 맵 조작 전반, 컨텍스트 메뉴 4종(맵/시스템/커넥션/엔드포인트) | `js/app/map/map.js`(3,378줄), `js/app/map/contextmenu.js` |
| 시스템 노드 마크업/상태 | `js/app/map/system.js`, `app/Model/Pathfinder/SystemStatusModel.php`(상태 5종) |
| 매그니타이저(자동 배치) | `js/app/map/magnetizing.js` (farahey.js) |
| 로컬 캐릭터 오버레이 | `js/app/map/local.js` |
| 맵 오버레이(타이머 등) | `js/app/map/overlay/` |
| 하단 모듈 프레임(접기/설정/정렬) | `js/app/module_map.js`(1,837줄), `js/app/ui/module/base.js` |
| 모듈 8종 | `js/app/ui/module/` — system_info, system_signature, system_route, system_killboard, system_intel, system_graph, connection_info, global_thera |
| 다이얼로그 13종 | `js/app/ui/dialog/` — map_settings, map_info, jump_info, stats, system_effects, shortcuts, account_settings, notification 등 |
| 테마/스타일 전체 | `sass/` (특히 `layout/_map.scss`, `layout/_map_module.scss`, `layout/module/`) |

---

## 4. 공통 검수 루틴 (검수 프로파일 정의)

각 태스크의 "검수" 항목에서 아래 프로파일 ID로 참조한다. **모든 태스크는 커밋 전에 지정된 프로파일을 통과해야 한다.**
실패 시: 커밋하지 말고 원인 수정 → 재검수. 원인을 못 찾으면 작업을 되돌리고(해당 태스크 diff 폐기) 문제를 기록한 뒤 중단.

### V1 — 프론트 빌드 게이트 (프론트 파일을 건드린 모든 태스크)
```
cd assets
npx tsc --noEmit            # 타입 에러 0 (기존 에러가 있다면 "신규 에러 0"으로 판정 — 작업 전 카운트 기록)
npx eslint js/hooks/Mapper --ext .ts,.tsx   # 신규 경고/에러 0
yarn build                  # vite 빌드 성공
```
- 판정: 세 명령 모두 exit 0. eslint/tsc는 **작업 전 결과와 비교**해 새로 생긴 항목이 없어야 함(작업 시작 시 기준 카운트를 먼저 떠 둘 것).

### V2 — 프론트 단위테스트 (로직 파일을 건드린 태스크: helpers, hooks, provider, 파서 등)
```
cd assets && yarn test      # jest — 기존 테스트 전부 통과
```
- 신규 로직(파서·계산·상태 전환)을 추가한 태스크는 **jest 테스트를 최소 1개 신규 작성**한다.

### V3 — 백엔드 게이트 (lib/ 를 건드린 모든 태스크)
```
mix format --check-formatted   # 또는 make format 후 diff 확인
mix compile --warnings-as-errors   # 신규 경고 0
MIX_ENV=test mix test test/<관련 경로>   # 관련 테스트만이라도 필수, 여유 있으면 make test
```

### V4 — 런타임 스모크 (모든 태스크, 마지막에 실행)
```
make start   # 앱 구동
```
1. 로그인 → 맵 열기까지 진행
2. 브라우저 콘솔에 **에러 0** (경고는 작업 전과 비교해 신규 없음)
3. 서버 iex 콘솔에 크래시/에러 로그 없음 (LiveView 재마운트 루프, GenServer 크래시 특히 확인)
4. 해당 태스크의 대상 기능을 실제로 조작 (태스크별 체크리스트 수행)

### V5 — default 테마 회귀 (테마/스타일/레이아웃 태스크 전부)
1. Map Settings → Theme: **Default**로 전환
2. 맵 캔버스 / 위젯 2종(SystemInfo, SystemSignatures) / Topbar / 다이얼로그 1종(MapSettings) 스크린샷
3. Phase 0에서 만든 기준선 스크린샷과 비교 — **픽셀 수준 동일해야 함** (변화가 있으면 오버라이드가 default 스코프로 샌 것 → 버그)

### V6 — pathfinder 테마 시각 검수 (스타일 태스크)
1. Theme: **Pathfinder** 전환
2. 태스크 대상 요소 스크린샷 → `docs/ui-port/screenshots/<phase>-<task>/` 에 저장
3. 원본 레퍼런스(Phase 0-4 수집분)와 나란히 비교, 체크리스트: 배경색/텍스트 계층/강조색/밀도(폰트 크기·행 높이)/아이콘
4. 판정 기준: "원본과 동일"이 아니라 **"원본과 같은 계열로 인지되는가"** — 색상 토큰 오용(예: teal 자리에 blue)만 fail

### V7 — 상태 보존 검수 (설정/레이아웃 저장을 건드린 태스크)
1. 설정 변경 → 새로고침(F5) → 설정 유지 확인 (localStorage)
2. 테마·레이아웃 모드를 바꿨다가 되돌렸을 때 위젯 배치가 유실되지 않음
3. 시크릿 창(localStorage 없음)에서 첫 로드가 기본값으로 정상 동작

> **작업 규약**: 태스크 1개 = 커밋 1개. 커밋 메시지에 태스크 ID 포함 (예: `P1-2: pathfinder 전역 오버라이드 레이어 추가`).
> 각 Phase 종료 시 Phase 통합 검수(각 Phase 마지막 태스크)까지 통과해야 다음 Phase 진입.

---

## 5. 작업 분해 — Phase 0~7, 태스크 단위

> 규모: S(1–2시간) / M(반나절) / L(1일+). 태스크 ID는 `P{phase}-{번호}`.

### Phase 0 — 환경 준비·기준선 (전체 S~M)

| ID | 작업 | 검수 |
|---|---|---|
| **P0-1** | **환경 구동.** `.env` 존재 확인(없으면 사용자에게 요청 — EVE SSO 키는 임의 생성 불가), PostgreSQL 기동 확인, `make migrate` → `make start`. 개발 포트는 `config/dev.exs`에서 확인 | 로그인 → 맵 생성/열기 성공. 브라우저 콘솔 에러 0. 서버 로그에 크래시 없음. **이 상태를 "클린 기준"으로 기록** (콘솔 경고 수, eslint/tsc 기존 에러 수 포함) |
| **P0-2** | **default 테마 기준선 스크린샷.** 맵 캔버스(시스템 3개+커넥션 2개 이상 배치), 위젯 4종(Info/Signatures/Local/Routes), MapSettings 다이얼로그, Topbar+RightBar. `docs/ui-port/baseline/default/`에 저장 | 스크린샷 7장 이상 존재, 각 파일명이 대상을 설명(`map-canvas.png` 등). 이후 V5의 비교 기준이 되므로 창 크기 고정(1920×1080 권장)하고 크기를 README에 기록 |
| **P0-3** | **pathfinder 테마 현황 스크린샷 + 커버리지 목록.** Theme=Pathfinder로 같은 구도 촬영 → `baseline/pathfinder-asis/`. "테마가 이미 바꾸는 것 / 안 바꾸는 것" 목록을 `docs/ui-port/COVERAGE.md`로 작성 | 스크린샷 세트 + COVERAGE.md 존재. 목록에 최소: 맵 배경(적용됨), 노드(적용됨), 위젯/다이얼로그/탑바(미적용) 판정 포함 |
| **P0-4** | **원본 레퍼런스 이미지 수집.** goryn-clade/pathfinder README·wiki·releases에서 UI 스크린샷 확보 → `docs/ui-port/reference/`. 원본 클론 확보(§0 경로 확인, 없으면 재클론) | 최소 3장(전체 레이아웃/맵 캔버스/모듈 영역). 원본 클론 경로가 유효함을 `ls`로 확인 |

### Phase 1 — 디자인 토큰 전역화 (전체 M)

| ID | 작업 | 검수 |
|---|---|---|
| **P1-1** | **토큰 변수 추가.** `pathfinder-theme.scss`에 §3.2 색상표를 `--pf-*` CSS 변수로 추가 (기존 `--rf-*`/`--eve-*`와 이름 충돌 금지). 시스템 상태 5종 색상은 원본 `sass/layout/_main.scss:1318` 부근에서 추출해 `--pf-status-{friendly,occupied,hostile,empty,unscanned}`로 추가 | V1. + `git diff`에서 기존 변수 삭제/변경이 없는지 확인(추가만). V4에서 pathfinder 테마 켜도 화면 변화 없음(변수 정의만 했으므로) — 변화가 있다면 뭔가 잘못 건드린 것 |
| **P1-2** | **전역 오버라이드 레이어 신설.** `assets/js/hooks/Mapper/common-styles/pathfinder-app-theme.scss` 생성, `common-styles/main.scss`에서 import. 첫 단계로 `.pathfinder-theme` 스코프에서 앱 배경(`--pf-bg`)·기본 텍스트색·패널 배경만 적용 | V1, V4, **V5(중요: default 불변)**, V6(배경이 #05050a 계열로 변한 것 확인) |
| **P1-3** | **PrimeReact 오버라이드.** 같은 파일에 `.pathfinder-theme` 스코프로 Dialog/Dropdown/Button/InputText/DataTable/Tooltip의 배경·보더·헤더를 토큰 기반으로 오버라이드. PrimeReact CSS 클래스(`.p-dialog`, `.p-dropdown` 등) 대상 | V1, V4, V5, V6(MapSettings 다이얼로그 열어 헤더가 어두운 티일/그레이 계열, 보더 얇음 확인). 기능 검수: 다이얼로그 열기/닫기/드롭다운 선택/입력 모두 동작(스타일이 클릭 영역을 깨지 않는지) |
| **P1-4** | **위젯 타이틀바 스킨.** WindowManager 타이틀 렌더 지점(`ui-kit/WindowManager/`)에 테마 조건부 클래스 추가(마크업 변경 최소), pathfinder 모듈 헤더 룩(어두운 배경, 대문자/굵은 소형 타이틀, 우측 아이콘 정렬) 적용 | V1, V4, V5, V6. 기능 검수: 위젯 드래그/리사이즈/닫기 여전히 동작. 타이틀 텍스트가 길 때 말줄임 처리 확인 |
| **P1-5** | **Phase 1 통합 검수 + 기준선 갱신.** pathfinder 테마 전체 스크린샷 세트 재촬영 → `docs/ui-port/progress/phase1/` | V1+V2+V4+V5+V6 전체 재실행. COVERAGE.md 갱신(전역 배경·다이얼로그·위젯 프레임 = 적용됨으로) |

### Phase 2 — 앱 크롬: 헤더·맵 탭바·메뉴 (전체 L)

| ID | 작업 | 검수 |
|---|---|---|
| **P2-1** | **조사(코드 변경 없음): 맵 목록·전환 경로.** ① 사용자의 맵 목록을 어디서 얻는가(`lib/wanderer_app_web/live/maps/`, `router.ex`의 `/{map_slug}` 라우트) ② 현재 React가 맵 슬러그를 아는가(`CommandInit.map_slug` 있음) ③ LiveView navigate로 맵 전환 시 소켓/상태 처리. 결과를 `docs/ui-port/notes/P2-1-map-tabs-research.md`로 작성 | 조사 노트에 다음이 반드시 포함: 맵 목록 데이터의 정확한 소스(모듈/함수), 전환 방식 결정(navigate vs push_patch)과 근거, 필요한 신규 이벤트 유무. **코드 diff가 없어야 함**(`git status` 클린) |
| **P2-2** | **MapTabs 컴포넌트 (정적).** `components/topbar/` 하위에 `MapTabs.tsx` 신규. 하드코딩 목데이터로 탭 렌더(아이콘+이름, 활성 탭 강조). pathfinder 테마에서만 표시(`getThemeBehavior` 또는 interfaceSettings 분기) | V1, V4, V5(default에서 탭바 자체가 안 보여야 함), V6(탭 스타일). 반응형: 창 폭 800px에서 탭 오버플로 시 스크롤/축약 동작 |
| **P2-3** | **MapTabs 실데이터 + 전환.** P2-1 결정에 따라 맵 목록 주입(기존 이벤트로 불가능하면 6장 패턴으로 `get_user_maps` OutCommand 추가) 및 클릭 시 맵 전환 구현 | V1, V4(+백엔드 변경 시 V3). 기능 검수: 맵 2개 이상인 계정에서 ① 탭 클릭 → 해당 맵 로드 ② 전환 후 맵 데이터 정상(시스템/커넥션 렌더) ③ 전환 5회 반복해도 소켓 에러/메모리 경고 없음 ④ 접근 권한 없는 맵이 탭에 안 보임 |
| **P2-4** | **Topbar 재구성.** pathfinder 헤더 배치: 좌측 로고/맵명, 우측 활성 캐릭터(초상화+이름)·서버 상태·메뉴 토글. 기존 Topbar 컴포넌트에 테마 분기 레이아웃 추가 (기존 배치는 default용으로 보존) | V1, V4, V5, V6. 기능 검수: 캐릭터 전환/추적 토글 등 기존 Topbar 기능이 pathfinder 배치에서도 전부 접근 가능(기능 누락 체크리스트: Topbar의 기존 버튼을 작업 전 나열해 두고 1:1 대조) |
| **P2-5** | **RightBar 재배치.** 우측 세로 아이콘 바 항목(OnTheMap/MapSettings/Tracking/WormholeRef/Pings)을 pathfinder식 헤더 드롭다운 또는 슬라이드 메뉴로 이동. pathfinder 테마에서만 | V1, V4, V5(default에서 RightBar 원위치), V6. 기능 검수: 5개 항목 각각 새 위치에서 열림. 키보드/포커스 트랩 정상(메뉴 열고 ESC로 닫기) |
| **P2-6** | **Phase 2 통합 검수.** 전체 크롬 스크린샷 → `progress/phase2/`, COVERAGE.md 갱신 | V1+V2+V4+V5+V6+V7(메뉴 상태 저장이 있다면). 30분 사용 시나리오: 로그인→맵 전환→시스템 추가→캐릭터 확인→설정 열기까지 에러 0 |

### Phase 3 — 하단 모듈 그리드(dock 모드) (전체 L)

| ID | 작업 | 검수 |
|---|---|---|
| **P3-1** | **설정 스키마 확장.** `interfaceSettings`에 `windowsMode: 'floating' \| 'dock'` 추가 (`mapRootProvider` 타입·기본값·저장 経로). MapSettings UI에 토글 추가. pathfinder 테마 최초 선택 시 기본 dock (단, 사용자가 명시 변경하면 그 값 우선) | V1, V2(설정 마이그레이션 로직 테스트 — 기존 localStorage에 windowsMode 없던 사용자가 로드 시 크래시 없이 기본값), V4, **V7** |
| **P3-2** | **dock 컨테이너 (빈 껍데기).** 화면 상(맵)/하(모듈 영역) 분할 레이아웃 + 사이 리사이즈 핸들. 모듈 영역은 일단 빈 그리드. `mapInterface/` 하위 `DockContainer.tsx` 신규. floating 모드에서는 렌더 안 함 | V1, V4, V5(default+floating 불변). 기능 검수: 핸들 드래그로 상하 비율 조절, 새로고침 후 비율 유지(V7), 최소/최대 높이 제한 동작(모듈 영역 0px/맵 0px 불가), 창 리사이즈 시 레이아웃 붕괴 없음 |
| **P3-3** | **위젯 dock 마운트.** `DEFAULT_WIDGETS`의 위젯 컴포넌트들을 dock 그리드(2–3열)에 배치. **위젯 내부 코드 수정 금지** — 컨테이너만 교체. 표시/숨김은 기존 `STORED_VISIBLE_WIDGETS` 설정 재사용 | V1, V4. 기능 검수(위젯별 스모크): Signatures 클립보드 붙여넣기 동작 / Routes 허브 추가 / Local 캐릭터 표시 / Info 시스템 선택 반영 — **floating일 때와 동일 동작**. dock↔floating 전환 왕복 후 위젯 상태 유실 없음(V7) |
| **P3-4** | **dock 배치 편집.** 열 안 드래그로 순서 변경, 모듈 접기(collapse), 배치 localStorage 저장(기존 `WINDOWS_LOCAL_STORE_KEY` 버저닝 패턴 준수 — `CURRENT_WINDOWS_VERSION` 증가 시 마이그레이션 함수 필수) | V1, V2(배치 저장/마이그레이션 로직 테스트), V4, V7. 기능 검수: 순서 변경→새로고침→유지 / 접기→새로고침→유지 / localStorage 삭제 후 첫 로드 기본 배치 정상 |
| **P3-5** | **Phase 3 통합 검수.** | V1+V2+V4+V5+V6+V7. 시나리오: dock 모드에서 실제 매핑 작업(시스템 5개 추가, 시그니처 paste, 라우트 확인) 15분간 에러 0. 스크린샷 → `progress/phase3/` |

### Phase 4 — 위젯 재스킨 (전체 M~L)

> 공통 방식: 각 위젯 폴더에 `.pathfinder-theme &` SCSS 분기 또는 `*.pathfinder.scss` 추가. 마크업 변경은 조건부 클래스까지만.
> 공통 검수: **V1, V4, V5, V6** + 아래 위젯별 기능 체크. 각 위젯 작업 전 해당 위젯의 "기능 목록"을 먼저 나열하고(버튼/인터랙션 인벤토리), 작업 후 1:1 대조한다.

| ID | 작업 (위젯 → 원본 레퍼런스) | 위젯별 기능 검수 체크리스트 |
|---|---|---|
| **P4-1** | **SystemSignatures** → `system_signature.js`: 컴팩트 줄무늬 테이블, 그룹별 색, 수명 표시, undo 노출 | 클립보드 paste로 시그니처 갱신 / 삭제 후 undo / 시그니처→커넥션 링크 / 정렬·필터 / lazy 삭제 옵션 동작 |
| **P4-2** | **RoutesWidget 계열(WRoutesPublic/User/By)** → `system_route.js`: 경로를 보안색 점 나열로, 허브 추가 버튼 | 허브 추가/삭제 / 경로 재계산 표시 / 점 hover 시 시스템명 툴팁 / 경로 없음 상태 표기 |
| **P4-3** | **WSystemKills** → `system_killboard.js`: 컴팩트 리스트, 함선 아이콘, 시간 상대 표기 | 킬 목록 로드 / 항목 클릭 시 zkillboard 링크 / 시스템 전환 시 갱신 |
| **P4-4** | **SystemStructures** → `system_intel.js`: 상태 배지, 타이머 강조 | 구조물 추가/편집/삭제 / 타이머 표시 / 시스템 전환 반영 |
| **P4-5** | **SystemInfo + CommentsWidget** → `system_info.js`: 정적정보 상단 고정(보안/이펙트/스태틱), 설명 영역 | 시스템 선택 반영 / 설명 편집 저장 / 코멘트 추가·삭제 / 스태틱 웜홀 정보 표기 |
| **P4-6** | **LocalCharacters** → `local.js`: 초상화+함선 컴팩트 행, 인원 배지 | 캐릭터 온라인/이동 실시간 반영(캐릭터 이동시켜 확인) / 인원수 배지 갱신 / 스크롤 성능(20명 이상 시) |
| **P4-7** | **Phase 4 통합 검수.** 위젯 6종 나란히 스크린샷 → `progress/phase4/`, 원본 모듈 스크린샷과 비교표 작성 | V1+V2+V4+V5+V6. dock/floating 양쪽 모드에서 모든 위젯 렌더 확인 |

### Phase 5 — 컨텍스트 메뉴·다이얼로그 (전체 M)

| ID | 작업 | 검수 |
|---|---|---|
| **P5-1** | **조사(코드 변경 없음): 현재 메뉴 인벤토리.** `components/contexts/`와 `MapContextMenu`의 현재 메뉴 항목 전수 목록화 + 원본 `contextmenu.js` 항목과 대조표 작성 → `notes/P5-1-contextmenu-inventory.md` | 대조표에 [wanderer에만 있음 / 원본에만 있음 / 양쪽 있음] 3분류 완비. diff 없음 |
| **P5-2** | **시스템 우클릭 메뉴 재구성.** 원본 구조: 상태 변경(5색 서클 서브메뉴)/태그/잠금/rally/waypoint/삭제. wanderer 기존 항목은 전부 유지하되 배치·그룹핑·아이콘을 원본식으로 (테마 분기) | V1, V4, V5(default 메뉴 불변), V6. 기능 검수: P5-1 인벤토리의 wanderer 항목 전부가 새 메뉴에서 실행 가능. 상태 5종 각각 클릭→노드 색 변경→서버 반영(새로고침 후 유지) |
| **P5-3** | **커넥션/여백 우클릭 메뉴 재구성.** 커넥션: scope/EOL/질량 상태/프리깃/잠금/삭제. 여백: 시스템 추가/선택 해제/(후일 매그니타이저 자리) | 동일 패턴. EOL 토글→엣지가 보라 점선으로 / 질량 상태 변경→색 변경 / 각 조작이 서버 반영되는지(다른 브라우저 세션에서 동시 확인 — 실시간 브로드캐스트 검증) |
| **P5-4** | **시스템 상태 색 매핑.** wanderer 상태 enum(`map/constants.ts` 확인)과 pathfinder 5종 상태의 색·이름 매핑을 확정하고 노드/메뉴에 적용. 매핑 근거를 코드 주석이 아닌 `notes/`에 기록 | V1, V4, V6. 상태별 노드 스크린샷 5장. `updateSystemStatus` 페이로드가 기존과 동일함을 확인(네트워크 탭 또는 서버 로그) — **이벤트 계약 불변 원칙** |
| **P5-5** | **다이얼로그 스킨 마감.** P1-3 오버라이드를 전 다이얼로그에 확대(MapSettings/Tracking/CharacterActivity/OnTheMap/Connections 등), Bootstrap 3 모달 룩(어두운 헤더 바, 얇은 보더) | V1, V4, V5, V6. 다이얼로그 6종 각각 열기→조작→닫기. 폼 요소(체크박스/드롭다운/입력) 클릭 영역 정상 |

### Phase 6 — 신규 위젯 3종 (전체 L)

| ID | 작업 | 검수 |
|---|---|---|
| **P6-1** | **Connection Info(질량 계산기) 위젯.** 기존 `Connections` 다이얼로그(`mapRootContent/components/Connections/`)의 로직(`getPassages`/`getConnectionInfo`/`updatePassageMass`)을 재사용해 위젯화. 표시: 통과 로그(캐릭터/함선/질량/시각) + 잔여 질량 게이지. 원본 UX: `js/app/ui/module/connection_info.js` | V1, V2(질량 합산 로직 테스트 — 함선 질량 합산·게이지 % 계산), V4. 기능 검수: 커넥션 선택→로그 표시 / 캐릭터가 실제 웜홀 통과 시 로그 실시간 추가 / 질량 수동 보정(updatePassageMass) 반영 / 커넥션 미선택 시 빈 상태 UI |
| **P6-2** | **조사(코드 변경 없음): Thera 데이터 노출 경로.** `lib/wanderer_app/server/thera_data_fetcher.ex`(+turnur)가 어떤 캐시 키/구조로 저장하는지, 프론트로 나가는 기존 이벤트가 있는지 조사 → `notes/P6-2-thera-research.md` | 노트에: 캐시 키·데이터 구조·갱신 주기·기존 노출 여부·신규 이벤트 필요성 판정 포함. diff 없음 |
| **P6-3** | **Thera 이벤트 노출(필요 시, 백엔드).** 6장 패턴대로 `get_thera_connections` OutCommand 추가: `mapHandlers.ts` + 적합한 도메인 핸들러(예: routes) + `map_event_handler.ex` 라우팅. **기존 캐시 데이터만 읽기** — 신규 ESI 호출 금지 | **V3(핵심)**: 신규 handle_ui_event에 대한 테스트 작성(`test/` 기존 이벤트 핸들러 테스트 패턴 모방), V1, V4. 페이로드에 개인정보/토큰 미포함 확인 |
| **P6-4** | **Thera 위젯 UI.** 원본 `global_thera.js` 참조: Thera/Turnur발 커넥션 테이블(진입 시스템/보안/클래스/수명), 행 클릭 시 해당 시스템이 맵에 있으면 `Commands.centerSystem`으로 센터링 | V1, V4, V6. 기능 검수: 데이터 로드(EVE-Scout 실데이터) / 5분 방치 후 자동 갱신 여부(P6-2 조사의 갱신 주기와 일치) / 행 클릭 센터링 / 데이터 없음/페치 실패 시 빈 상태·에러 상태 UI |
| **P6-5** | **조사+백엔드: 시스템 활동(jumps/kills) 데이터.** wanderer가 ESI `universe/system_jumps`·`system_kills`를 수집하는지 조사(`api_client.ex`, `map_zkb_data_fetcher.ex`). 없으면 `api_client.ex`에 GET 2개 추가(**`@decorate cacheable` TTL≥1h 필수**) + `get_system_activity` 이벤트 노출 | V3(신규 함수 테스트: 캐시 적중 확인 — 같은 인자 2회 호출 시 HTTP 1회), V1, V4. ESI 호출이 선택된 시스템에 한해 lazy하게만 발생하는지 서버 로그로 확인(맵 로드만으로 대량 호출되면 fail) |
| **P6-6** | **활동 그래프 위젯 UI.** 최근 N시간 jumps/kills 바 차트. 차트는 신규 의존성 없이 SVG 직접 렌더 우선(막대+축+툴팁 수준). 원본 UX: `system_graph.js` | V1, V2(데이터→차트 좌표 변환 로직 테스트), V4, V6. 기능 검수: 시스템 전환 시 갱신 / 데이터 0건 시 빈 상태 / 하이섹·널섹 시스템 각각 실데이터 확인 |
| **P6-7** | **Phase 6 통합 검수.** 신규 위젯 3종을 dock/floating 양쪽에서 확인, COVERAGE.md·스크린샷 갱신 | V1+V2+V3+V4+V5+V6+V7 전체. 신규 위젯 3종을 위젯 표시 설정에서 켜고 끄기 왕복 정상 |

### Phase 7 — 마감 (전체 M)

| ID | 작업 | 검수 |
|---|---|---|
| **P7-1** | **단축키.** 원본 `ui/dialog/shortcuts.js` 참조, 최소 세트: 검색 열기/시스템 추가/선택 삭제/전체화면/탭 전환. 기존 wanderer 단축키와 충돌 조사 먼저(문서화), 단축키 도움말 다이얼로그 추가 | V1, V4. 기능 검수: 각 단축키 동작 / 입력 필드 포커스 중에는 발동 안 함(시그니처 paste 중 오발동 테스트) / 도움말 다이얼로그에서 목록 확인 |
| **P7-2** | **토스트 스킨.** `ToastProvider`를 pnotify 룩(우상단, 어두운 카드, 타입별 좌측 보더 색)으로 — `.pathfinder-theme` 스코프 | V1, V4, V5, V6. 성공/에러/정보 토스트 각 1회 유발(예: 시스템 추가 성공, 권한 없는 조작)해 색 구분 확인 |
| **P7-3** | **딥링크.** 시스템 선택을 URL 쿼리로 반영/복원 (LiveView push_patch 범위 조사 후 소극 구현. 무리면 스킵하고 이슈화) | V1, V4. URL 복사→새 탭 열기→같은 시스템 선택 상태. 뒤로가기 동작이 깨지지 않음 |
| **P7-4** | **(선택) 매그니타이저 스파이크.** 원본 `magnetizing.js`(farahey) 분석 → ReactFlow 위 경량 구현 타당성 평가만. 구현은 별도 결정 | 스파이크 노트(`notes/P7-4-magnetizer-spike.md`): 접근법·예상 규모·권장 여부. 코드 diff 없음 |
| **P7-5** | **최종 통합 검수 + 인수 문서.** 전 Phase 검수 재실행, 최종 스크린샷 세트, 알려진 한계 목록, 업스트림 머지 가이드(충돌 예상 지점) 작성 → `docs/ui-port/FINAL.md` | 아래 §5.1 최종 인수 체크리스트 전체 통과 |

### 5.1 최종 인수 체크리스트 (P7-5에서 실행)

- [ ] `cd assets && npx tsc --noEmit && npx eslint js/hooks/Mapper --ext .ts,.tsx && yarn build && yarn test` 전부 통과
- [ ] `mix format --check-formatted && mix compile --warnings-as-errors && MIX_ENV=test mix test` 전부 통과
- [ ] Theme=Default: Phase 0 기준선과 화면 동일 (V5 전 항목)
- [ ] Theme=Pathfinder: §3.1 레이아웃 구조 재현 (헤더/탭바/맵/dock 모듈 그리드)
- [ ] 두 브라우저 세션 동시 접속: 한쪽 조작(시스템 추가/상태 변경/커넥션 EOL)이 다른 쪽에 실시간 반영
- [ ] 캐릭터 실이동 시나리오: 위치 갱신 → 노드 자동 추가 → 로컬 위젯 반영
- [ ] 시그니처 paste → 링크 → 엣지 표시 전체 플로우
- [ ] 신규 위젯 3종(질량/Thera/활동그래프) 실데이터 동작
- [ ] localStorage 초기화 후 첫 로드 정상 (신규 사용자 경로)
- [ ] 브라우저 콘솔·서버 로그: 30분 사용 시나리오에서 에러 0
- [ ] 이벤트 계약 diff 확인: `git diff main -- assets/js/hooks/Mapper/types/mapHandlers.ts` 에 **삭제/변경 없음, 추가만**

---

## 6. 신규 이벤트 추가 패턴 (백엔드 작업이 필요한 경우만)

P2-3, P6-3, P6-5에서 필요할 수 있다. 기존 패턴을 그대로 따를 것:

1. **클라→서버 요청 추가**
   - `assets/js/hooks/Mapper/types/mapHandlers.ts`의 `OutCommand`에 항목 추가
   - 위젯에서 `useMapRootState()`의 `outCommand`(→ `pushEventAsync`) 호출
2. **서버 핸들러**
   - `lib/wanderer_app_web/live/map/event_handlers/`에서 가장 유사한 도메인 핸들러(예: `map_routes_event_handler.ex`)를 모델로 신규/기존 핸들러에 `handle_ui_event("이벤트명", body, socket)` 절 추가
   - `lib/wanderer_app_web/live/map/map_event_handler.ex`의 라우팅(이벤트명 → 도메인 핸들러 위임 절)에 등록
3. **서버→클라 push가 필요하면**
   - `Commands`(mapHandlers.ts)에 항목 추가 + `useMapperHandlers`가 수신하는 `map_event`로 push (서버측 기존 핸들러 코드에서 push 유틸 사용례 검색)
4. **데이터 소스**
   - ESI 신규 호출: `lib/wanderer_app/esi/api_client.ex`에 함수 추가, `@decorate cacheable(cache: Cache, key: ..., opts: [ttl: ...])` 필수
   - 서버 상태(Thera 등): `lib/wanderer_app/server/*_fetcher.ex`가 캐시에 넣는 키를 조사해 재사용
5. **검수 공통**: 신규 이벤트는 반드시 ① 테스트 추가(V3) ② 페이로드에 토큰/민감정보 미포함 ③ 권한 확인(해당 맵 ACL 통과자만 응답) — 기존 핸들러의 권한 체크 패턴을 복사할 것

---

## 7. 리스크·주의사항

| 리스크 | 대응 |
|---|---|
| 업스트림 머지 충돌 | 스타일 격리(신규 파일), 기존 컴포넌트 마크업 변경 최소화, 테마 분기 유지 |
| PrimeReact 전역 오버라이드가 default 테마 오염 | 모든 오버라이드는 `.pathfinder-theme` 스코프 하위로만. **매 스타일 태스크마다 V5 실행** |
| 맵 탭바의 LiveView 세션 구조 | 실제 동시 렌더가 아닌 "빠른 전환 탭"으로 구현 (LiveView당 1맵). 핫스왑 시도는 별도 스파이크로 |
| WindowManager 개조 범위 초과 | dock 모드는 컨테이너 레벨에서만. 위젯 내부 로직 수정 금지 (P3-3 원칙) |
| localStorage 스키마 변경으로 기존 사용자 크래시 | `CURRENT_WINDOWS_VERSION` 버저닝·마이그레이션 준수, V7로 매번 검증 |
| 활동 그래프의 ESI 신규 수집 부하 | cacheable 데코레이터 + TTL≥1h, 선택된 시스템에 한해 lazy 조회 (P6-5 검수 항목) |
| 검수 환경 한계(EVE 계정/실데이터 필요) | 캐릭터 이동·질량 로그 등 실데이터 검증이 불가능한 환경이면 해당 항목을 "미검증"으로 명시하고 사용자에게 수동 확인 요청 목록 제공 |
| 라이선스 | pathfinder MIT — 디자인 차용 문제없음. 코드 복사는 하지 않음(스택이 달라 불가능하기도 함) |

---

## 8. 참조 파일 인덱스

### Wanderer (작업 대상)
```
assets/js/hooks/Mapper/
├─ MapRoot.tsx / useMapperHandlers.ts          # LiveView 브리지 (수정 금지)
├─ types/mapHandlers.ts                        # 이벤트 계약 (추가만 허용)
├─ mapRootProvider/ (types.ts: AvailableThemes)# 테마 enum·설정 상태
├─ components/
│  ├─ mapRootContent/MapRootContent.tsx        # 최상위 레이아웃 + {theme}-theme 클래스
│  ├─ mapRootContent/components/               # 다이얼로그들, RightBar, Connections(질량)
│  ├─ map/ (Map.tsx, components/SolarSystemNode|Edge, helpers/getThemeBehavior.ts)
│  ├─ map/styles/ (pathfinder-theme.scss, eve-common*.scss)   # ★ 테마 확장 지점
│  ├─ mapInterface/ (MapInterface.tsx, constants.tsx, widgets/)  # 위젯 시스템
│  ├─ topbar/ / layout/ / ui-kit/WindowManager/
│  └─ contexts/                                # 컨텍스트 메뉴
lib/wanderer_app_web/live/map/                 # LiveView + 이벤트 핸들러 11종
lib/wanderer_app/esi/api_client.ex             # ESI + 캐싱 데코레이터
lib/wanderer_app/server/thera_data_fetcher.ex  # Thera 데이터 (Phase 6)
```

### Pathfinder 원본 (UX 레퍼런스, 읽기 전용)
```
js/app/map/{map.js, system.js, contextmenu.js, magnetizing.js, local.js, overlay/}
js/app/module_map.js + js/app/ui/module/*      # 하단 모듈 8종
js/app/ui/dialog/*                             # 다이얼로그 13종
js/app/init.js                                 # mapIcons, 각종 상수
sass/_colors.scss                              # 색상 팔레트 (3.2절에 추출됨)
sass/layout/{_map.scss, _map_module.scss, _main.scss(:1318 상태색), module/}
app/Model/Pathfinder/SystemStatusModel.php     # 시스템 상태 5종 정의
```

### 검수 산출물 저장 규약
```
docs/ui-port/
├─ baseline/default/          # P0-2: default 테마 기준선 (V5 비교 기준)
├─ baseline/pathfinder-asis/  # P0-3: 작업 전 pathfinder 테마
├─ reference/                 # P0-4: 원본 pathfinder 스크린샷
├─ progress/phase{1..7}/      # Phase별 결과 스크린샷
├─ notes/                     # 조사 태스크 산출물 (P2-1, P5-1, P6-2, P7-4 등)
├─ COVERAGE.md                # 테마 적용 범위 현황 (Phase마다 갱신)
└─ FINAL.md                   # P7-5: 인수 문서
```
