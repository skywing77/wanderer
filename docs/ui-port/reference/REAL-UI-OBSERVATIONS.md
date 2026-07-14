# 실제 Pathfinder UI 관찰 카탈로그

사용자가 제공한 **실제 운용 중인 Pathfinder** 스크린샷에서 관찰한 UI 세부를
기록한다. 원본 이미지는 개인정보 때문에 `reference/local/`(git 제외)에만 있으므로,
이 카탈로그가 이미지 없는 환경에서의 유일한 참조점이다.

> 출처: 사용자 게임플레이 스크린샷 3장 (2026-07-15 제공). goryn-clade v2.2.4
> 공식 레퍼런스(`REFERENCE.md`)보다 밀도·기능이 훨씬 높다 — 이게 이식 목표의
> 실제 기준선이다.

---

## 1. 시스템 노드 렌더링 (실제 Pathfinder)

한 노드가 담는 정보가 우리 예상보다 많다:

- **좌측 클래스 배지**: `C1`~`C6` / `H` / `L` / `NS` — 웜홀 클래스별 색상.
  관찰된 색: C1 파랑, C2 초록, C3 파랑, C4 주황, C5 빨강, C6 빨강 계열.
- **시스템 이름**: EVE 이름 또는 **사용자 커스텀 이름**(한글 가능).
  예: `J134716 ALCSA`, `J230905 MGLA 생산`, `J65520 카리바라`, `고양이집`,
  `J164417 (구)Stay Feral`.
- **이름 아래 지역/컨스텔레이션 부제**: `Tash-Murkon`, `Black Rise`,
  `The Forge`, `Genesis`, `Aridia`, `Molden Hea...`, `Sinq Laison`, `Khanid`.
- **잠금 아이콘** 🔒: 잠긴 시스템에 표시 (스크린샷 C의 대부분 노드).
- **이펙트 아이콘**: 컬러 점 (예: Red Giant = 빨강).
- **스태틱/구조물 아이콘**: 노드 하단 우측에 작은 배지 (예: J35703 CHUJI에 구조물
  아이콘, 각 노드 하단에 스태틱 클래스 `C6`/`C5`/`H`/`L` 소형 배지).
- **점유자/메모 텍스트**: 노드 아래에 별도 라인. 예: `고양이집` 노드 아래
  `Zz Observer zZ` (occupant/코프 표시로 추정).
- **오토파일럿/웨이포인트 아이콘**: 일부 노드(스크린샷 C의 `J14055 대피소`,
  파란 하이라이트)에 비행기 아이콘 — 현재 목적지/경로 대상 표시.
- **선택 하이라이트**: 활성 시스템은 파란 테두리 강조 (`고양이집` C4).

## 2. 커넥션(엣지) 렌더링

- 일반 커넥션: 회색 곡선.
- **마젠타/핑크 커넥션**: 스크린샷 C의 `Getrenjesa`↔`J103529` — 프리깃 사이즈
  웜홀 또는 특수 상태로 추정.
- 엣지 위 `+1` 등 소형 배지가 붙는 지점 관찰됨(질량/점프 관련 추정).

## 3. 상단 바 (Top bar)

- 좌: `Menu` | 캐릭터 초상화 + 이름(`skybluewing sky`) + 온라인 상태 점 배지
  (초록/빨강 숫자 카운터 — 추적 캐릭터 온/오프라인 수로 추정).
- **중앙~우: 오토파일럿 경로 브레드크럼** (스크린샷 C):
  `VY-866 › RGUL... › D9Z-... › 📍4LNE-M` — 활성 파일럿의 현재 위치와 경로 체인.
  **우리 헤더에 아직 없는 요소.**
- 우: 온라인 상태, `on` 토글, `Map` 드롭다운.

## 4. 맵 탭

- 탭 라벨: `고양이 구멍`, `고양이 구멍` 등 사용자 맵 이름.
- 탭 앞에 `▶` 재생 아이콘 + `◀ ▶` 네비게이션 → 맵 추적 활성 표시로 추정.
- `+ add` 버튼으로 시스템/맵 추가.

## 5. 하단 좌측 모듈 (탭 전환식)

동일 위치에서 **System info ↔ Connection** 모듈이 전환된다.

### 5a. System info 모듈
- 헤더 브레드크럼: `W Space >> D-R00021 >> C-C00204 >> J213429`
  (스페이스타입 >> region >> constellation >> system).
- 상단 탭: 맵/체인 이름(`고양이집`)이 파란 강조 탭으로.
- 필드: `Name`(J213429 C4), `Security`, `Effect`(Red Giant + 빨강 점),
  `Planets`(9), `Static`(C247 → C3), `Static`(H900 → C5).
- 스태틱은 시그니처 코드 + 목적지 클래스 배지(색상)로 표기.

### 5b. Connection 모듈 (질량 추적) — P6-1 대상
- 헤더: `J65520 카리바라 >> J151813 CHROM` (양 끝 시스템).
- 필드: `Wormhole`, `Total mass`(undefined), `Logged mass`(-2,540 t / -1,400 t),
  `Ship mass`(-15,500 t), `Mass left`(undefined) — undefined는 빨강 강조.
- 질량 게이지 바(헤더 우측 소형 막대).
- **통과 로그 테이블**: `# | mass | log` 컬럼 + 캐릭터 초상화 행 +
  경과시간(`6m 47s`, `1d 03h 06m ...`). `1 - 2 of 2` 페이지네이션.
- `+ add connection ctrl + click` 안내.

## 6. 하단 Signatures 모듈

- 툴바: `Show [All ▾] | Filter | undo | select all | delete(N) | Search`.
- 컬럼: `ID | group | type | description | leads to | created | updated`.
- 그룹 색: Data/Ore 등 좌측 색 점.
- 행 예: `[Q] Data "Unsecured Frontier Trinary Hub"`,
  `GWT Ore "Ordinary Perimeter Deposit"`.
- `created`/`updated`는 상대시간(`3d 20h 5m`, `1h 45m 34s`).
- `Showing 1 to 3 of 3 signatures` + Previous/Next.

## 7. 우측 모듈 스택

- **Routes**: `system | ↔ | route` 컬럼. 라우트가 **보안색 세그먼트 가로 스트립**
  으로 렌더됨 (스크린샷 C: `jita 32 0.45` + 색상 막대가 가로로 32점프 나열).
  우리 계획의 "보안색 점 나열"보다 **연속 스트립**에 가깝다.
- **Structures**: `type | name | owner | note | updated` — "No structures recorded".
- **Stations**: `station | type | owner` (스크린샷 C, Caldari...).
- **Thera Connection** — P6-4 대상: "Thera not found on map. Click here to add"
  안내 + EVE-Scout 목록. 컬럼: `sec | system | region | ... | con | type`.
  각 행: 보안값(색), 시스템, region, 클래스 배지, 커넥션 타입.
  관찰된 시스템: Ulmani/Deklein, Mardoo/Metropolis, TCA6-3/Period Basis,
  Bosell/Genesis, K56S-M/The Spire, V-0JEN/Vale of the Silent, D-W7F0/Detve,
  Khnar/Aridia, Barentio/Sinq Laison 등.
- **Killboard**: 하단 초록 상태 바 "No kills found within the last 24h".

## 8. 맵 캔버스 우상단 툴바

아이콘 세트(좌→우 추정): 타이머/시계 🕐, 오토파일럿 ✈, 구조물 🏛,
그리드 레이아웃 배치 아이콘들. + 우측에 줌 컨트롤과 카운터 배지.

---

## 9. 우리 현재 빌드와의 괴리 (검증 필요 — 사이드바이 사이드 미실시)

> 근거: 2026-07-14 런타임 검수에서 관찰한 우리 pathfinder 노드는
> `이름 + 보안값 + region 부제`까지는 렌더함(예: "Jita / The Forge / 0.9").
> 아래는 실제 Pathfinder 대비 **후보 갭** — 다음 세션에서 실제 확인 후 태스크화.

| # | 실제 Pathfinder | 우리 현재(추정) | 매핑 후보 |
|---|---|---|---|
| G1 | 노드 좌측 클래스 배지(C1~6/H/L/NS) 색상 | 확인 필요 | Phase 4 노드 / P5-4 상태색 |
| G2 | 노드 하단 스태틱 소형 배지 | 없을 가능성 | 신규 소형 태스크 후보 |
| G3 | 노드 점유자/메모 라인(occupant) | 확인 필요 | 데이터 노출 여부 조사 필요 |
| G4 | 노드 잠금/이펙트/구조물 아이콘 | 부분적일 수 있음 | Phase 4 / P5-2 |
| G5 | 상단 오토파일럿 경로 브레드크럼 | **없음** | 신규 태스크 후보(백엔드 위치 데이터) |
| G6 | Routes 보안색 연속 스트립 | 점 나열(P4-2) | P4-2 정밀화 |
| G7 | 맵 탭의 추적/재생 인디케이터 | 없음 | Phase 2 탭 보강 후보 |
| G8 | 커넥션 질량 모듈(Connection) | 미구현 | **P6-1** (계획대로) |
| G9 | Thera 모듈 | 미구현 | **P6-4** (계획대로) |

**주의**: G1~G7 중 일부는 이미 구현돼 있을 수 있다. 실제 갭 확정은 우리 빌드를
실제 Pathfinder와 나란히 놓고 비교해야 하며, 그 전까지 이 표는 "확인 대상"이다.
사용자가 레퍼런스를 추가로 보낼 예정이므로, 전체 갭 목록은 그 후 확정한다.
