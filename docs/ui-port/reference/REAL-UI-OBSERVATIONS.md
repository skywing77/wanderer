# 실제 Pathfinder UI 관찰 카탈로그

사용자가 제공한 **실제 운용 중인 Pathfinder** 스크린샷에서 관찰한 UI 세부를
기록한다. 원본 이미지는 개인정보 때문에 `reference/local/`(git 제외)에만 있으므로,
이 카탈로그가 이미지 없는 환경에서의 유일한 참조점이다.

> 출처: 사용자 게임플레이 스크린샷 3장 (2026-07-15 제공). goryn-clade v2.2.4
> 공식 레퍼런스(`REFERENCE.md`)보다 밀도·기능이 훨씬 높다 — 이게 이식 목표의
> 실제 기준선이다.

## 0. 로컬 이미지 파일 매핑 (`local/` — git 제외)

| 파일 | 내용 |
|---|---|
| `image-1784050102803.png` | 전체 레이아웃 A — System info(친밀도 배너)+Signatures 툴바/컬럼, Thera 전체 테이블, Killboard 상태 바, Routes "Not Found" 상태 |
| `image-1784050126011.png` | 전체 레이아웃 B — Connection(질량) 모듈 상세(로그 2행 변형) |
| `화면 캡처 2026-07-15 022911.png` | 최고 해상도 — 상단 브레드크럼, 노드 상태 보더, Routes 컬러 스트립, Stations 모듈, Connection 모듈(1행 변형), 캔버스 우상단 툴바+카운터 |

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

## 9. 우리 현재 빌드와의 괴리

> 근거: `SolarSystemNodeTheme.tsx` + `useSolarSystemNode.ts` 소스 확인
> (2026-07-15) + 2026-07-14 런타임 관찰. **노드 렌더링은 이미 상당 부분
> 구현돼 있다** — 아래 표는 소스로 확정한 상태다(런타임 추정 아님).

| # | 실제 Pathfinder | 우리 현재 (소스 확정) | 판정 / 매핑 |
|---|---|---|---|
| G1 | 노드 클래스 배지(C1~6/H/L/NS) 색상 | **있음** — `classTitle` + `classTitleColor` | 갭 아님. 색 매핑만 P5-4에서 점검 |
| G2 | 노드 스태틱 소형 배지 | **있음** — `isWormhole` 시 `sortedStatics`→`WormholeClassComp` | 갭 아님 (k-space 노드엔 미표시가 정상) |
| G3 | 노드 점유자/메모 라인(occupant, 예: "Zz Observer zZ") | 불명확 — `customName`/`tag`/`labelsInfo`는 있으나 "occupant"(거주 코프) 전용 필드는 안 보임 | **조사 필요**: occupant 데이터가 프론트에 오는지 |
| G4 | 노드 잠금/이펙트 아이콘 | **있음** — `locked`→LOCK, `effectName`→effect(웜홀), 웨이포인트→MAP_MARKER | 대체로 갭 아님. 구조물 아이콘만 확인 필요 |
| G5 | 상단 오토파일럿 경로 브레드크럼(VY-866›RGUL›D9Z›4LNE-M) | **없음** (헤더에 미구현) | 신규 태스크 후보 — 백엔드 위치/경로 데이터 필요 |
| G6 | Routes 보안색 **연속 스트립** | 점 나열(P4-2) | P4-2 정밀화 후보 (스트립 vs 점) |
| G7 | 맵 탭의 추적/재생 인디케이터 | 없음 | Phase 2 탭 보강 후보(소) |
| G8 | 커넥션 질량 모듈(Connection) | 미구현 | **P6-1** (계획대로) |
| G9 | Thera 모듈 | 미구현 | **P6-4** (계획대로) |

**핵심 정정**: 노드 렌더링(G1/G2/G4)은 대부분 이미 구현돼 있다. 실제 괴리는
주로 **① 노드가 아니라 상단 바/탭(G5/G7), ② 계획된 미구현 위젯(G8 P6-1,
G9 P6-4), ③ 세부 스타일 정밀화(G6)** 에 있다.

---

## 10. 전체 해상도 재검토 추가 관찰 (2026-07-15, 로컬 파일 기준)

파일이 로컬에 저장된 뒤 원본 해상도로 재검토하며 확인/추가된 세부.

### 10a. Routes 모듈 — 스트립의 정확한 형태 (G6 확정)
- 컬럼: `system | 점프수 | 평균보안 | route`. 관찰 행: 목적지, `32`, `0.45`,
  그리고 **점프당 1개의 보안색 정사각 세그먼트 32개가 가로로 나열된 스트립**
  (초록/노랑/주황/빨강 + 청록 계열). 점(dot)이 아니라 **각진 사각 타일**이다.
- 경로 없음 상태: 행에 빨간 텍스트 `Not Found`.
- 헤더 툴바: 목록/검색/새로고침 아이콘. 행 우측: 개별 설정/복사/새로고침/삭제
  아이콘.

### 10b. Connection(질량) 모듈 — P6-1 스펙 확정
- 헤더 우측: `<시스템A> ❓ » ❓ <시스템B>` — 웜홀 타입 미상은 `❓` 배지.
- 필드 5행: `Wormhole`(우측에 분절형 게이지 바), `Total mass`, `Logged mass`,
  `Ship mass`, `Mass left`. 값 없음은 빨간 `undefined`, 질량값은
  `-1,400 t`/`-15,500 t`(주황) 형식.
- 통과 로그 테이블: `# | mass | log` — 행당 캐릭터 초상화(2개: 캐릭터+함선?),
  질량(`1,210 t`), 경과시간(`6m 47s`, `1d 12h 9m 1s`) + 편집✏/삭제✖ 아이콘,
  하단 합계(`2,540 t`), `1 - N of N` 페이지네이션.
- 빈 우측 영역 중앙에 `+ add connection` + `ctrl` + `click` 키 힌트.

### 10c. Thera Connection 모듈 — P6-4 스펙 확정
- 상단 CTA: `+ Thera not found on map. Click here to add`.
- 출처 표시 행(eve-scout) 아래, 컬럼: `sec | system | region | (시스템간 점프
  관련 수치들) | con. | type | 수명`. sec은 색상 숫자(0.2/0.6/0.5...), type은
  클래스 배지(`C12`/`C2`/`L`/`0.0`), 수명은 `<9h`/`<4h`/`<16h` 형식, con.
  컬럼은 코드+화살표(`M6U5 → C12` 형태).
- 헤더 우측: 열기/새로고침 아이콘.

### 10d. 노드 상태 보더 (P5-4 입력)
- 노드 박스 테두리 색이 상태를 표현: **빨강**(hostile 추정) / **주황**
  (occupied/unknown 추정) / **파랑**(선택 또는 friendly) / 기본 회색.
- 상단에 잠금 아이콘과 함께 별도 행으로 고정된 노드들이 있음(북마크/거점으로
  보임 — 배치 관례일 수도 있음).
- 활성(현 위치?) 노드에는 `+1` 카운터 배지와 드롭다운 캐럿(▾)이 붙음.
- occupant 라인은 `✦ <이름>` 형식으로 노드 하단에 별도 행.

### 10e. 상단 바 세부 (G5 입력)
- 좌측: `Menu | 초상화+이름 | ✈(핀) | ①①③` — 숫자 배지 3개(추적/온라인
  카운터로 추정).
- 우측: `... › <시스템> › <시스템> › <시스템> › 📍(위치핀) <현재시스템> [초상화]`
  — **오토파일럿 경로 브레드크럼 + 현재 위치 핀 + 해당 캐릭터 초상화**.
  이어서 `online` 표시, 초록 `on` 토글, `Map ▾`.
- 맵 탭: `▶ <맵이름> ⤴(공유)` + `+ add`.

### 10f. 기타
- 캔버스 좌하단: 줌 레벨 `100` 표시 + 좌우 화살표.
- 캔버스 우상단: 아이콘 스트립(모래시계/비행기/건물/사람/그리드) 아래에
  접기 캐럿(∨)과 카운터 배지(`0` 빨강, `3` 회색) 세로 스택 — P5-6/P5-7 대상.
- Stations 모듈(스테이션 목록: `station | type | owner`)이 Structures와 별도로
  존재 — wanderer에 대응 위젯 없음(백로그 후보).
- Killboard 모듈: 헤더에 상태 점(빨강)+아이콘들, 본문은 풀폭 상태 바
  (초록 = "No kills found within the last 24h").
- Signatures 헤더에 스캔 진행률 게이지(100%, 초록)와 `Show [All▾]` 드롭다운,
  `leads to` 컬럼(연결 시그니처 표시), created/updated 이중 상대시간
  (updated는 신선도에 따라 색 변화).
