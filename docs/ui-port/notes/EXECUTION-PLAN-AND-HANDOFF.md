# Pathfinder UI 이식 — 실행 계획 + Phase 2 인수 문서 (2026-07-14)

> **이 문서만 읽고 Wave 2부터 이어서 작업할 수 있도록 작성됐다.**
> 태스크 상세 정의·검수 프로파일(V1~V7)의 원본은 리포 루트 `PATHFINDER_UI_PORT_PLAN.md`.
> 이 문서가 마스터 계획서와 충돌하면 **이 문서(§1 결정사항)가 우선**한다.

---

## 0. 현재 상태 스냅샷 (Phase 2 완료 시점)

### 완료된 것 (`main` 브랜치에 전부 머지됨, 2026-07-14 통합 완료)

| 범위 | 내용 | 검수 |
|---|---|---|
| Phase 0 | 환경/기준선/레퍼런스 (P0-0~P0-4) | 완료 |
| Phase 1 | `--pf-*` 토큰, 전역 스킨(`pathfinder-app-theme.scss`), PrimeReact 오버라이드, 위젯 타이틀바 (P1-1~P1-5) | 완료 |
| Phase 2 | MapTabs+`changeMap`(P2-2/3), 2단 pathfinder 헤더(P2-4), RightBar→헤더 메뉴 이동(P2-5), 폴리시+검수(P2-6) | **V1~V6 전부 통과** — `notes/P2-6-phase2-verification.md` 참조 |
| P5-1 | 컨텍스트 메뉴 인벤토리 조사 (Wave 3 입력물) | `notes/P5-1-contextmenu-inventory.md` |

### 브랜치 상태
- **`main`** = 유일한 통합 지점 (구 `pathfinder-ui-integration`은 main으로 통합 후 삭제됨). 여기서 분기해 작업하고 여기로 머지할 것. 원격(origin)에는 아직 푸시 안 됨.
- 작업용 `ui-port/*`·`codex/*`·구 통합 브랜치는 전부 main으로 흡수 후 삭제됨.
- 이벤트 계약 확인 커맨드: `git diff upstream/main -- assets/js/hooks/Mapper/types/mapHandlers.ts` → 추가만 있어야 함 (현재 `changeMap`+`available_maps` 추가뿐).

### 알려진 이슈 (열린 것)
1. **ESC로 헤더 햄버거 메뉴가 안 닫힘** — 런타임 재현 확인됨(컴포넌트 테스트는 통과, 실브라우저의 PrimeReact 전역 ESC 처리에서 실패. 진단 데이터는 P2-6 검수 노트 addendum). 바깥 클릭은 정상이라 경미. **P5-5에서 처리.**
2. **LiveView 상단 컨트롤 소유권** — pathfinder 헤더 좌측은 현재 LiveView 피커가 차지(React 브랜드 블록은 P2-6에서 제거). 원본 §3.1에 충실하려면 pathfinder 테마에서 LiveView 컨트롤을 숨기고 React가 로고/맵명 소유 — LiveView 템플릿 수정 필요, 별도 태스크로.
3. **테마가 맵별 저장** — default 테마 맵으로 탭 전환하면 탭바 사라짐. 기존 wanderer 동작(회귀 아님). 테마 전역화는 UX 개선 후보.
4. 미검증 수동 체크리스트: TRACK_CHARACTER 없는 계정의 메뉴 게이팅, 탭 5회+ 연속 전환 스트레스.

---

## 1. 사용자 확정 결정사항 (마스터 계획서 대비 변경)

| # | 결정 | 반영 |
|---|---|---|
| 1 | 맵 오버레이 토글 구현 (계획서 §3.1에 스펙만 있던 갭) | 신규 **P5-6** |
| 2 | Grid snapping 항상 켜짐 — 토글 버튼 없음 (`Map.tsx`의 ReactFlow `snapToGrid` 하드코딩 유지) | P5-6에서 grid 버튼 제외 |
| 3 | Magnetizing 항상 꺼짐 — 버튼·기능 모두 미구현 | P5-6에서 제외, **P7-4 스파이크 삭제** |
| 4 | Region label 추가 작업 없음 (노드가 이미 표시) | 태스크 없음 |
| 5 | 우상단 EOL hover 오버레이(모래시계) 구현 | 신규 **P5-7** |
| 6 | 헤더 서버 상태(TQ) 표시 — 백엔드 `ServerStatusTracker` 이미 존재 확인 | 신규 소형 **P6-8** (Wave 4, 에이전트 G) |

### 신규 태스크 정의

**P5-6 (맵 오버레이 토글, S~M)** — 원본 `js/app/map/overlay/` 조사 후 좌상단 오버레이 구현, pathfinder 테마 한정.
grid snap·magnetizer 버튼 제외(§1 결정 2·3). wanderer에 대응 기능 없는 항목은 만들지 말고 제외 사유만 노트에. 검수 V1, V4, V5, V6.

**P5-7 (우상단 EOL hover 오버레이, M)** — hover 시 EOL 커넥션에 경과 시간 배지. 데이터 이미 존재:
`map_X:conn_Y:mark_eol_time` 캐시(`map_server_connections_impl.ex:990`) + 기존 `getConnectionInfo`의 `marl_eol_time` 필드(오타지만 계약 동결).
구현: hover 시 EOL 커넥션별 `getConnectionInfo` 병렬 호출 우선, 느리면 §6 패턴 일괄 이벤트 1개. 검수 V1, V2(경과시간 포맷 테스트), V4, V5, V6.

**P6-8 (헤더 서버 상태, S)** — `WandererApp.Server.ServerStatusTracker`의 상태를 마스터 계획서 §6 패턴으로 노출(기존 캐시 읽기만, init 확장 또는 신규 command 조사 후 결정), pathfinder 헤더 우측에 TQ online/offline+플레이어 수. 검수 V3, V1, V4, V5.

**P5-2~P5-4 발주 시 주의 (P5-1 조사 결과)** — ① 원본 상태는 6종(unknown 포함), wanderer 7종 하드코딩 → P5-4는 매핑 설계 필요. ② 원본은 커넥션 삭제/scope 변경에 확인 다이얼로그 — 도입 여부는 사용자 결정 사항. ③ MapContextMenu(툴바 팝업)는 우클릭 메뉴 아님, 범위 밖. ④ PF-only 항목 중 구현 가치 있는 것은 select-all 정도.

---

## 2. 남은 작업 — 웨이브 구성

```
Wave 2  ┌ P3-1 → P3-2 → P3-3 → P3-4 → P3-5   (에이전트 B: dock 모드)
  병렬  ├ P4-1, P4-5                   (에이전트 C: Signatures, Info/Comments 스킨)
        └ P4-2, P4-3, P4-4, P4-6       (에이전트 D: Routes, Kills, Structures, Local 스킨)
        게이트: P3-5 + P4-7 통합 검수 (dock/floating 양쪽에서 위젯 6종 확인)
Wave 3  ┌ P5-2 → P5-3 → P5-4          (에이전트 E: 컨텍스트 메뉴 재구성 — P5-1 노트 필독)
  병렬  └ P5-5 → P5-6 → P5-7          (에이전트 F: 다이얼로그 폴리시(+ESC 이슈), 맵 오버레이, EOL hover)
Wave 4  ┌ P6-1 → P6-8                  (에이전트 G: 질량 위젯, 서버 상태)
  병렬  ├ P6-2 조사 → P6-3 → P6-4      (에이전트 H: Thera)
        └ P6-5 조사+백엔드 → P6-6      (에이전트 I: 활동 그래프)
        게이트: P6-7
Wave 5  P7-1 → P7-2 → P7-3 → P7-5 최종 인수  (에이전트 J + 오케스트레이터)
```

파일 경계(병렬 충돌 방지): B=`mapInterface/`(위젯 폴더 제외)+`WindowManager/`+`mapRootProvider/`+MapSettings, C/D=각자 위젯 폴더만(공유 스타일·constants 금지), E=`contexts/`+`map/constants.ts`, F=다이얼로그 SCSS+`components/map/` 오버레이 신규. P6 3트랙은 `mapHandlers.ts` enum·`map_event_handler.ex` 라우팅 각 1줄 충돌 예상 — 오케스트레이터가 순차 머지로 해소.

## 3. 운영 규약 (Phase 2에서 검증된 방식)

- **오케스트레이터**: 발주(워커=Sonnet, worktree 격리, 백그라운드) → 완료 시 diff 리뷰(계약/경계/default 보존) → integration 머지 → 웨이브 단위 런타임 검수(V4~V7) → 다음 발주. 태스크 1개=커밋 1개, 워커는 V1/V2(+V3)까지만.
- **워커 프롬프트 필수 요소**: ①`git checkout -b <브랜치> main` 후 HEAD 해시 검증 ②마스터 계획서 §1 불변 원칙 ③파일 경계 명시 ④검수 명령(작업 전 기준 카운트 → 신규 에러 0) ⑤커밋 규약 ⑥앱 구동 금지.

### 함정 목록 (실제로 겪은 것 — 반드시 읽을 것)
1. **에이전트 worktree 격리가 조용히 실패할 수 있다.** 완료 알림에 worktree 블록이 없으면 그 에이전트는 메인 워크트리에서 작업한 것 — 메인 워크트리 브랜치가 바뀌었는지 즉시 확인하라. (실제로 발생: 머지가 엉뚱한 브랜치를 전진시킴. 머지 전 `git branch --show-current` 확인 습관화.)
2. **호스트에 Elixir 없음 — 앱은 devcontainer로 구동**: `cd .devcontainer && docker compose up -d` 후 `docker compose exec -T wanderer bash -lc "cd /app && mix phx.server"` (포트 4444). Docker Desktop이 꺼져 있으면 먼저 실행.
3. **Windows 볼륨 마운트에서 vite watch가 파일 변경을 감지 못 한다.** 머지 후 프론트 반영은 컨테이너 안에서 일회성 빌드: `docker compose exec -T wanderer bash -lc "cd /app/assets && npx vite build --minify false --emptyOutDir false --mode development"`.
4. **런타임 검수는 EVE SSO 로그인 필요** — 에이전트가 대신 못 한다. 사용자에게 브라우저 패널 로그인을 요청할 것. 테스트 맵 2개 존재: `pathfinder-ui-baseline`(Thera 노드 1개), `pathfinder-ui-switch-test`.
5. **설정 원리**: 테마 등 인터페이스 설정은 localStorage `map-user-settings-v3`에 **맵 슬러그별** 저장. localStorage를 외부에서 시드하면 즉시 반영 안 될 수 있음(리마운트 후 반영) — 검수는 가급적 실제 UI(Map Settings → Theme)로 조작.
6. **워커의 jest/tsc 실행에는 `assets/node_modules`와 `deps/` 필요** — 새 워크트리에서 워커가 `corepack yarn install` + deps 정션으로 해결한 전례 있음(커밋에 포함 금지, gitignored).
7. **세션 사용량 한도로 에이전트가 중단될 수 있다** — 중단돼도 워크트리에 미커밋 작업이 남는다. 한도 리셋 후 SendMessage로 같은 에이전트를 재개하면 컨텍스트 유지된 채 이어서 한다.
