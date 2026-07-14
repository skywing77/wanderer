# Pathfinder UI 이식 — Wave 2 인수 문서 (2026-07-14)

> 다음 에이전트는 이 문서를 먼저 읽고 `main`에서 재개한다.
> 태스크 원본과 V1~V7 정의는 저장소 루트 `PATHFINDER_UI_PORT_PLAN.md`에 있다.
> 두 문서가 충돌하면 이 문서의 현재 상태와 확정 결정이 우선한다.

## 0. 즉시 확인할 상태 (2026-07-14 Wave 2 마감 갱신)

- 브랜치: `main` (미푸시 커밋 존재 — 푸시 여부는 사용자 결정)
- **Wave 2 완료.** P3-5/P4-7 런타임 검수 통과 — `notes/P3-5-phase3-verification.md`, `notes/P4-7-phase4-verification.md` 참조. **Wave 3는 시작하지 않았다.**
- 앱 구동: devcontainer compose가 **4-컨테이너 구성**으로 확장됨(`3c0cbdc4`) — wanderer, db, eve-route-builder, wanderer-kills (community-edition과 동일). `cd .devcontainer && docker compose up -d` 후 `docker compose exec -T wanderer bash -lc "cd /app && mix phx.server"`.
- 로컬 `.env`: `WANDERER_KILLS_SERVICE_ENABLED="true"`로 변경됨(미커밋 파일).

### 해소됨: 16a64a52 임시 커밋과 Routes By 차단점

- 오진 기반 임시 커밋 `16a64a52`는 **푸시 전 히스토리에서 드롭**하고 `WRoutesUser.tsx`를 원복했다.
- Routes By 크래시의 근본 원인(업스트림 가드 누락 + `CUSTOM_ROUTE_BASE_URL` 미설정)은 **코드 무수정으로 해소** — 공식 eve-route-builder 컨테이너를 붙여 운영과 동일 구성으로 만들었고, Routes By는 실데이터로 동작한다. 상세와 업스트림 버그 분석은 P3-5 노트 §Blocker resolution.
- 업스트림 제보(routes_by.ex 가드 누락) 여부는 사용자 미결정 — 후보로 남음.

## 1. 완료된 범위

| 범위 | 상태 | 근거 |
|---|---|---|
| Phase 0 | 완료 | 환경, 기준선, Pathfinder v2.2.4 레퍼런스 |
| Phase 1 | 완료 | 토큰, 전역 스킨, PrimeReact, 위젯 타이틀바 |
| Phase 2 | 완료 | MapTabs, 헤더, RightBar 재배치, V1~V6 통과 |
| P5-1 | 완료 | `P5-1-contextmenu-inventory.md` |
| P3-1~P3-4 | 코드 완료·머지 | dock 설정, 컨테이너, 위젯 마운트, 레이아웃 영속화 |
| P4-1~P4-6 | 코드 완료·머지 | 9개 패널의 Pathfinder 테마 재스킨 |
| P3-5/P4-7 | **완료** (2026-07-14) | 런타임 검수 통과. 스크린샷은 라이브 검수·미보관(사유·수동 캡처 목록은 P3-5 노트). 잔여 수동 체크리스트는 두 검수 노트 참조 |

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

## 2. 정적 검수 결과

- TypeScript: 기존 오류 93개, Wave 2 신규 오류 0개
- 변경 파일 ESLint: 기존 오류 10개, 신규 오류 0개
- Vite development build: 통과
- Jest: 7 suites, 33 tests 전부 통과
- default 테마: Pathfinder 전용 dock/헤더가 렌더되지 않음을 런타임에서 확인

Windows bind mount에서는 Vite watch가 변경을 놓친다. 프론트 반영은 컨테이너에서 다음 명령을 사용한다.

```bash
cd /app/assets && npx vite build --minify false --emptyOutDir false --mode development
```

일반 production build의 `copyfile EINVAL`은 알려진 Windows 볼륨 문제다.

## 3. 런타임 검수에서 완료한 것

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
- 빈 localStorage 시작 상태(브라우저 개인정보 정책상 자동 검사하지 말고 수동으로 기록)
- 오류 없는 15분 연속 시나리오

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
- `.env.example`과 devcontainer Compose에는 해당 서비스/환경변수 안내가 없음

프론트 경고 `Map handlers: Unknown command: user_routes`는 `useMapHandlers.ts`의 맵 캔버스 전용 핸들러가 범위 밖 명령을 기록하는 기존 노이즈다. 서버 연결 끊김의 원인이 아니다.

### 사용자에게 확인할 선택지

권장안은 `RouteBuilderClient.find_closest/1`가 base URL의 nil/빈 값을 감지해 `{:error, :not_configured}`를 반환하도록 하는 소형 방어 수정이다. `RoutesBy.find/5`의 기존 오류 분기가 빈 목록을 반환하므로 서버는 끊기지 않는다. 대안은 실제 route-builder 서비스 URL과 실행 환경을 사용자에게 제공받는 것이다.

**아직 어느 쪽도 승인받지 않았다. 다음 에이전트는 여기서 먼저 질문한다.**

## 5. 다음 에이전트의 재개 순서 — **완료됨 (2026-07-14)**

> 아래 1~10 중 8(스크린샷 아카이브)만 브라우저 패널 보안 제약으로 미완 — 라이브 검수로 대체하고 P3-5 노트에 수동 캡처 목록을 남겼다. 나머지는 전부 수행됨. 다음 세션은 이 절 대신 §6(이후 웨이브)에서 Wave 3를 시작하면 된다.

1. `git status --short --branch`와 HEAD가 위 상태와 일치하는지 확인한다.
2. `16a64a52`의 `WRoutesUser.tsx` 변경을 원복한다. 사용자 승인 전 백엔드는 수정하지 않는다.
3. 사용자에게 방어 수정 허용 또는 실제 route-builder 설정 제공 중 하나를 요청한다.
4. 승인된 방식으로 차단점을 해결하고 Elixir 단위 테스트를 추가한다.
5. V1/V2: format, compile, 변경 파일 ESLint, TypeScript 기준 비교, Vite, Jest를 다시 실행한다.
6. 앱을 재빌드·재시작하고 브라우저/서버 오류 0을 확인한다.
7. V4~V7을 15분 이상 실행한다. dock/floating, 테마 왕복, 맵 전환, 9개 패널을 포함한다.
8. 개인정보를 DOM에서 마스킹하고 최종 스크린샷을 새로 촬영한다. 이전 인메모리 캡처는 사용하지 않는다.
9. 다음 산출물을 작성하고 태스크별 독립 커밋을 만든다.
   - `docs/ui-port/notes/P3-5-phase3-verification.md`
   - `docs/ui-port/notes/P4-7-phase4-verification.md`
   - `docs/ui-port/progress/phase3/`의 dock/default 회귀 이미지와 README
   - `docs/ui-port/progress/phase4/`의 dock 상·하단/floating 이미지와 README
   - 필요 시 `docs/ui-port/baseline/COVERAGE.md` 갱신
10. 작업 트리와 커밋 구성을 확인한 뒤 **Wave 3를 시작하지 말고 사용자에게 보고한다.**

## 6. 확정 결정과 이후 웨이브 (2026-07-15 실게임 레퍼런스 반영 개정)

> **모든 UI 태스크의 시각 기준은 `reference/REAL-UI-OBSERVATIONS.md`다**
> (사용자의 실운용 Pathfinder 스크린샷 관찰 카탈로그. 원본 이미지는
> `reference/local/`, git 제외). v2.2.4 갤러리 스틸보다 이 카탈로그가 우선.

### 기존 확정 결정 (유지)
- P5-6: Pathfinder 전용 맵 오버레이 토글. Grid snapping 토글과 magnetizing은 제외.
  실물 확인됨 — 카탈로그 §10f (우상단 아이콘 스트립 + 접기 캐럿 + 카운터 배지).
- P5-7: EOL 커넥션 hover 경과 시간 배지 (우상단 스트립의 모래시계 아이콘).
- P6-8: 기존 `ServerStatusTracker`를 이용한 헤더 TQ 상태.
- Region label 추가 작업 없음.
- P5-4는 원본 6종과 Wanderer 7종 상태 매핑을 먼저 설계한다.
  **레퍼런스 보강**: 실물에서 상태가 노드 "테두리 색"으로 표현됨(카탈로그 §10d).
- **확인 다이얼로그 도입 확정** (2026-07-15): pathfinder 테마 한정으로 커넥션 삭제·scope 변경 전 확인창. default 테마는 즉시 실행 유지. P5-3에서 구현.

### 신규 태스크 (실게임 레퍼런스에서 도출, 2026-07-15)

| ID | 내용 | 규모 | 레퍼런스 |
|---|---|---|---|
| **P4-8** | Routes 계열 위젯 스트립 정밀화: 경로를 **점프당 보안색 정사각 세그먼트의 연속 스트립**으로 + `점프수`/`평균보안` 컬럼 + `Not Found` 빨간 텍스트 상태. 위젯 폴더 내 스타일/렌더 함수만, 이벤트 계약 불변 | S~M | 카탈로그 §10a |
| **P4-9** | Signatures 위젯 정밀화: 헤더 스캔 진행률 게이지, `Show [All▾]` 그룹 필터 드롭다운, `leads to` 컬럼(링크된 시그니처/시스템), created/updated 이중 상대시간(+신선도 색). **착수 전 기존 기능 인벤토리와 대조해 이미 있는 것은 스킵**. + **Kills 위젯 빈 상태를 풀폭 상태 바로**("No kills ..." 초록 바, 카탈로그 §10f — 백로그 ③에서 흡수, `WSystemKills` 폴더 SCSS/렌더 분기만) | S~M | 카탈로그 §10f |
| **P5-8** | (조사) 노드 occupant 라인(`✦ <점유자>`) 데이터 경로 조사 — wanderer의 custom name/labels로 표현 가능한지, 별도 데이터가 필요한지 판정만. diff 0 | S | 카탈로그 §10d |
| **P6-9** | 헤더 오토파일럿/위치 브레드크럼: `경로 시스템 체인 › 📍현재 위치 + 캐릭터 초상화`. **조사 선행**(wanderer의 위치 추적 데이터와 waypoint 체인을 프론트로 노출 가능한지, §6 이벤트 패턴 준수) → 가능 판정 시에만 구현. pathfinder 테마 한정 | 조사 S + 구현 M | 카탈로그 §10e |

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
Wave 2  완료 (2026-07-14)
Wave 3  E: P5-2 → P5-3 → P5-4 → P5-8(조사)     F: P5-5 → P5-6 → P5-7
        먼저 끝나는 에이전트가 이어서: P4-8 → P4-9 (위젯 폴더 — E/F 경계와 안 겹침)
Wave 4  G: P6-1 → P6-8    H: P6-2~4(Thera)    I: P6-5~6(활동 그래프) → P6-9(조사→구현)
        게이트 P6-7
Wave 5  P7-1 → P7-2 → P7-3 → P7-5 + 백로그 항목 결정
```

Wave 3 착수 전 필독: **`reference/REAL-UI-OBSERVATIONS.md`(시각 기준)**,
`P5-1-contextmenu-inventory.md`(메뉴 대조표),
P2-6 검수 노트의 ESC 이슈(P5-5에서 처리, 진단 데이터 포함),
그리고 위 결정사항(상태 매핑 6종 vs 7종, 확인 다이얼로그는 사용자 결정 필요).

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

## 8. 다음 에이전트에게 전달할 시작 프롬프트 (Wave 3용)

```text
docs/ui-port/notes/EXECUTION-PLAN-AND-HANDOFF.md를 먼저 읽고 main에서 Wave 3를 진행해줘. 너는 오케스트레이터다.
시각 기준은 docs/ui-port/reference/REAL-UI-OBSERVATIONS.md(실게임 관찰 카탈로그)이고, 로컬 이미지가
reference/local/에 있으면 직접 열어서 참조해(git 제외 폴더 — 커밋 금지).
- 에이전트 E: P5-2 → P5-3 → P5-4 → P5-8(조사) (컨텍스트 메뉴 재구성 — P5-1 인벤토리 필독, 상태 매핑 6종 vs 7종 설계,
  상태는 노드 테두리 색으로 표현됨(카탈로그 §10d))
- 에이전트 F: P5-5 → P5-6 → P5-7 (다이얼로그 폴리시 + P2-6 노트의 ESC 이슈 처리, 맵 오버레이 토글(§10f), EOL hover 배지)
- 먼저 끝나는 에이전트: P4-8(Routes 스트립, §10a) → P4-9(Signatures 정밀화, §10f — 기존 기능 대조 후 갭만)
워커는 Sonnet + worktree 격리, 인수 문서 §7 운영 함정과 파일 경계를 지켜라. 태스크 1개=커밋 1개, 워커는 V1/V2까지,
런타임 검수(V4~V7)는 오케스트레이터가 4-컨테이너 devcontainer 스택에서 수행(EVE 로그인은 나에게 요청).
원본 pathfinder의 커넥션 삭제/scope 변경 확인 다이얼로그 도입 여부는 작업 전에 나에게 물어봐.
Wave 4는 시작하지 말고 결과만 보고해.
```
