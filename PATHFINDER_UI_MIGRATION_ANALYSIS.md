# Wanderer vs Pathfinder 비교 분석 — "wanderer 기반 + pathfinder UI 재구현" 관점

- 분석 기준: **원본 goryn-clade/pathfinder** (v2.2.4, commit `536cd42`, 포크 수정사항 제외)
- Wanderer: v1.101.4 (현재 워크트리)
- 목표: wanderer의 백엔드(인증·ESI·캐싱·실시간)를 그대로 쓰고, UI만 pathfinder처럼 재구현

---

## 1. 한눈에 보는 스택 비교

| 영역 | Wanderer | Pathfinder (원본) |
|---|---|---|
| 백엔드 언어 | Elixir 1.16 / Phoenix 1.7 (OTP) | PHP 7.2+ / Fat-Free Framework(F3) 3.7 |
| 데이터 모델 | Ash Framework 리소스 + Ecto/PostgreSQL | F3 Cortex ORM + MySQL (universe DB 별도) |
| 프론트엔드 | React 18 + TypeScript + ReactFlow 11 + PrimeReact, Vite 빌드 | jQuery 3.4 + RequireJS + jsPlumb 2.x + Bootstrap 3 + Mustache, Gulp 빌드 |
| 실시간 동기화 | Phoenix LiveView WebSocket (기본), PubSub 브로드캐스트 | AJAX 폴링 (기본) + 선택적 외부 WebSocket 데몬(ZMQ) + SharedWorker |
| 인증 | EVE SSO OAuth2 (Ueberauth 커스텀 전략) | EVE SSO OAuth2 (자체 구현, 세션/쿠키) |
| 토큰 저장 | **Cloak Vault AES-GCM 암호화** (키 로테이션 fallback 지원) | MySQL 평문 저장 |
| ESI 캐싱 | Nebulex(로컬) + `@cacheable` 데코레이터 + Cachex 네임드 캐시 13개(TTL별) | F3 캐시(기본 파일, Redis 옵션) + PriorityCacheStore |
| HTTP 풀 | Finch 풀 4개 분리 (캐릭터 트래킹 100×4 / 일반 ESI 50×4 / 웹훅 / 기본) | cURL, 풀 분리 없음 |
| 배포 | 단일 릴리스 바이너리 + PostgreSQL | PHP-FPM + MySQL + Redis + (선택) WebSocket 데몬 |

**핵심 결론: 두 프로젝트는 코드를 한 줄도 공유할 수 없는 완전히 다른 스택.** 따라서 "wanderer 기능을 그대로 쓴다" = wanderer 코드베이스가 본체가 되고, pathfinder에서 가져올 것은 **UI/UX 설계(레이아웃, 색상, 상호작용 패턴)** 뿐이다. pathfinder 코드(PHP/jQuery)를 직접 이식하는 것은 비현실적이며, React로 재현하는 것이 유일하게 합리적인 경로.

---

## 2. Wanderer 백엔드 — 그대로 유지할 자산

### 2.1 인증/보안 (`lib/wanderer_app/ueberauth/`, `vault.ex`, `security_audit/`)
- Ueberauth 커스텀 EVE 전략: 기본/지갑(w=1)/관리자(admin=1) 스코프별 **OAuth 앱 다중 운영**, 트래킹 풀별 클라이언트 분리 (ESI rate limit 분산)
- OAuth `state`를 캐시에 저장(30분 TTL)해 콜백 검증, 초대 토큰(invite) 게이팅
- 리프레시/액세스 토큰은 **Cloak AES-GCM으로 DB 암호화 저장**, `FALLBACK_CLOAK_KEY`로 키 로테이션 지원
- 보안 감사 로그(SecurityAudit, 비동기 프로세서), ex_rated 레이트리밋, Sobelow 정적 분석

### 2.2 ESI 통합/캐싱 (`lib/wanderer_app/esi/api_client.ex` 948줄)
- Req + Finch, 용도별 커넥션 풀 분리로 폭주 방지
- `@decorate cacheable(cache: Cache, key: ..., ttl: ...)` 선언적 캐싱
- 애플리케이션 레벨 Cachex 캐시 13개: `api_cache`(1h), `esi_auth_cache`(30m), `system_static_info_cache`(4h), `character_cache`(1h), `map_state_cache`(2h) 등 TTL 차등
- 재시도(retry), 타임아웃, User-Agent 정책 내장

### 2.3 캐릭터 트래킹 (`lib/wanderer_app/character/` — tracker.ex 1,148줄)
- 캐릭터별 GenServer 트래커를 **풀(TrackerPool) + PartitionSupervisor**로 수평 관리
- ESI location / ship / online 폴링, 지갑 트랜잭션 트래커 별도

### 2.4 맵 도메인 (`lib/wanderer_app/map/`, `lib/wanderer_app/api/`)
- 맵마다 GenServer(MapPool) — 시스템/커넥션/시그니처/허브/핑 상태를 메모리에 유지, PubSub로 브로드캐스트
- Ash 리소스: map_system, map_connection, map_system_signature, map_system_structure, map_system_comment, map_ping, map_chain_passages(웜홀 질량 이력), ACL, invite, webhook 구독 등
- 부가 서비스: zKillboard 킬 피드(Kills.Supervisor), **Thera/Turnur 자동 커넥션(EVE-Scout)**, 경로 계산(route_builder), 맵 감사 로그, 구독/과금(corp wallet), 외부 이벤트(webhook/SSE), 공개 JSON API(OpenAPI v1)

---

## 3. Pathfinder UI — 재현할 대상 인벤토리

원본 프론트 규모: `js/app` 42,256줄(jQuery) + SASS 26,610줄. (참고: wanderer Mapper는 TS/TSX 27,348줄 / 461파일 + SCSS 10,342줄)

### 3.1 화면 구조
```
┌──────────────────────────────────────────────┐
│ 헤더: 활성 캐릭터, 캐릭터 전환, 서버 상태, 메뉴 │
├──────────────────────────────────────────────┤
│ 맵 탭바: 여러 맵을 탭으로 동시 오픈           │
├──────────────────────────────────────────────┤
│ 맵 캔버스 (jsPlumb 프리폼 그래프)             │
│  - 오버레이: 타이머, 로컬 캐릭터, 줌, 필터    │
├──────────────────────────────────────────────┤
│ 모듈 그리드 (sortable, 열 배치 커스텀 가능)   │
│  시그니처|라우트|킬보드|인텔|그래프|시스템정보 │
└──────────────────────────────────────────────┘
+ 좌우 slidebars 슬라이드 메뉴, 전체화면, 단축키
```

### 3.2 맵 캔버스 상호작용 (js/app/map/ — map.js 3,378줄)
- 시스템 노드: 보안등급 색상, 상태(friendly/hostile/empty…), 이펙트, 태그, 잠금, rally 포인트, 정적 웜홀 표기
- 커넥션: 스코프(웜홀/스타게이트/점프브리지/어비셜), **질량 상태 색상(fresh/reduced/critical), EOL 보라 점선**, 프리깃 사이즈, 잠금
- **엔드포인트에 시그니처 라벨** 표시 (시그니처↔커넥션 연결)
- 컨텍스트 메뉴 4종: 맵/시스템/커넥션/엔드포인트
- **Magnetizing**(farahey.js 자동 배치), 그리드 스냅, 시스템 일괄 선택/드래그
- `local.js`: 현재 체인의 로컬 캐릭터 오버레이

### 3.3 하단 모듈 (js/app/ui/module/)
| 모듈 | 기능 |
|---|---|
| system_signature | 시그니처 테이블, **클립보드 파싱(스캔 결과 붙여넣기)**, undo, 이력(SignatureHistory) |
| system_route | 허브 라우트 탐색, 커스텀 라우트 추가, 안전/최단 옵션 |
| system_killboard | zKillboard 최근 킬 피드 |
| system_intel | 구조물 인텔(소유 코프, 타이머), D-Scan 붙여넣기 |
| system_graph | 시스템 활동 그래프(jumps/kills, Morris 차트) |
| connection_info | 커넥션 질량 계산기 — 점프 로그 기반 통과 질량 누적 |
| global_thera | Thera 커넥션 목록(EVE-Scout) |
| system_info | 시스템 상세(설명 에디터, 정적정보, 효과) |

### 3.4 다이얼로그 (js/app/ui/dialog/)
map_settings(맵 생성/접근권한 공유), map_info, jump_info, stats(활동 통계 그래프), system_effects, shortcuts, account_settings, notification, changelog, credit, manual(도움말), delete_account

### 3.5 데이터 동기화 계약
- 기본: `/api/Map/updateData` + `/api/Map/updateUserData` **AJAX 폴링 루프**(수 초 간격)
- 선택: 외부 WebSocket 데몬(ZMQ pub) + SharedWorker(탭 간 소켓 공유)
- REST: `/api/rest/{Connection,Signature,Structure,System,Route,SystemGraph...}`

→ **이 계약은 재사용하지 않는다.** wanderer는 LiveView 이벤트 브리지(`pushEventAsync` ↔ `map_event`)가 이미 완비되어 있고 폴링보다 우월하므로, UI만 갈아입히고 데이터 흐름은 wanderer 방식 유지.

---

## 4. 기능 패리티 매핑 — pathfinder UI 요소별 wanderer 지원 현황

| Pathfinder UI 요소 | Wanderer 대응 | 격차/할 일 |
|---|---|---|
| 맵 캔버스(jsPlumb) | ReactFlow 11 기반 `Map.tsx` | 스타일·상호작용 재현 (노드/엣지 커스텀 렌더러 수정) |
| 시그니처 모듈 | `SystemSignatures` 위젯 (클립보드 파싱 있음) | UI 스킨 + undo/이력 UX 보강 |
| 라우트 모듈 | `RoutesWidget`/`WRoutesPublic`/`WRoutesUser` + route_builder | 스킨 |
| 킬보드 모듈 | `WSystemKills` + Kills.Supervisor(zkb) | 스킨 |
| 인텔(구조물) 모듈 | `SystemStructures` + structures.ex | D-Scan 파서 유무 확인, 타이머 UX |
| 시스템 정보 모듈 | `SystemInfo` + comments | 스킨 |
| 시스템 활동 그래프 | 백엔드에 zkb 데이터·jumps 있음, **전용 그래프 위젯 없음** | 신규 위젯 (소규모) |
| 커넥션 질량 계산기 | `map_chain_passages` + connection mass status 있음, **계산기 UI 없음** | 신규 위젯 (중규모) |
| Thera 모듈 | **백엔드 TheraDataFetcher/Turnur 이미 존재** | 위젯 노출 방식 확인/신규 |
| 시그니처↔커넥션 라벨 | `update_system_linked_sig_eve_id` 지원 | 엣지 라벨 렌더링 재현 |
| Magnetizing 자동배치 | `map_position_calculator`(서버측) | 클라 측 물리 배치는 신규 (선택 기능) |
| 로컬 캐릭터 오버레이 | `LocalCharacters` 위젯, `OnTheMap` | 오버레이 형태로 스킨 |
| 맵 탭 (다중 맵 동시) | 맵 전환은 있으나 **탭 동시 오픈 없음** (LiveView 당 1맵) | 탭바 UI + 맵 전환 라우팅 (백엔드는 멀티맵 이미 지원) |
| 모듈 그리드 배치 | 드래그 가능한 위젯 그리드 이미 있음 | 열 레이아웃/스킨 |
| 컨텍스트 메뉴 4종 | `MapContextMenu` 있음 | 메뉴 구성·계층 재현 |
| 다이얼로그(설정/통계 등) | MapSettings, CharacterActivity, TrackingDialog 등 | 스킨 + stats 그래프 |
| 단축키/전체화면/딥링크 | 일부 있음 | 프론트 재구현 (소규모) |
| 인게임 창 열기/웨이포인트 | `set_autopilot_waypoint` 있음 | UI 노출 |

**요약: 기능 격차는 생각보다 작다.** wanderer는 pathfinder의 기능 대부분을 이미 갖추고 있고(일부는 더 우월 — 핑, 웹훅, 공개 API, 감사 로그), 진짜 작업은 **look & feel과 상호작용 문법의 재현**이다. 순수 신규 기능은 ①활동 그래프 위젯 ②질량 계산기 위젯 ③맵 탭바 정도.

---

## 5. 통합 전략 (권장 로드맵)

### 방식: wanderer 프론트를 pathfinder 스킨/UX로 개조 (신규 프론트 작성 아님)
pathfinder의 jQuery 코드를 옮기는 게 아니라, wanderer의 React 컴포넌트 461개 위에서 **테마 → 레이아웃 → 인터랙션 → 신규 위젯** 순으로 단계적 개조.

| 단계 | 내용 | 규모 감 |
|---|---|---|
| 1. 테마 | pathfinder `_main-colorpallet.scss` 색상 체계를 wanderer SCSS/Tailwind 변수로 이식. 보안등급/상태/질량 색상 매핑 | 소 |
| 2. 레이아웃 | 상단 맵 + 하단 모듈 그리드 배치, 맵 탭바, slidebars식 메뉴, 헤더 | 중 |
| 3. 맵 인터랙션 | ReactFlow 커스텀 노드/엣지를 pathfinder 비주얼로: EOL 점선, 질량 색, 엔드포인트 시그니처 라벨, 컨텍스트 메뉴 구성, 상태 아이콘 | 중~대 |
| 4. 모듈 패리티 | 활동 그래프 위젯, 질량 계산기 위젯, Thera 위젯, stats 다이얼로그 | 중 |
| 5. 마감 | 단축키, 딥링크, 알림(pnotify식 토스트), 매그니타이저(선택) | 소 |

### 리스크/유의점
- **LiveView 이벤트 계약은 건드리지 않는 것이 핵심.** 이벤트 핸들러 11종(`map_*_event_handler.ex`)과 `useMapperHandlers` 브리지는 그대로 두고 표현 계층만 교체해야 wanderer 업스트림 추적이 유지됨
- wanderer 업스트림(wanderer-industries)을 계속 따라갈 계획이면, 테마/레이아웃 변경을 가능한 한 **분리된 SCSS/컴포넌트 오버라이드**로 유지 (머지 충돌 최소화)
- 라이선스: pathfinder는 MIT — 디자인/색상 차용 문제 없음. wanderer 라이선스(LICENSE 파일) 조건 준수 필요
- pathfinder의 "여러 맵 탭 동시 오픈"은 LiveView 세션 구조상 실제 동시 렌더가 아닌 **빠른 전환 탭**으로 구현하는 것이 현실적

---

## 6. 참고 경로

- Wanderer 맵 React 루트: `assets/js/hooks/Mapper/` (MapRoot.tsx → mapRootContent → map/, mapInterface/widgets/)
- Wanderer LiveView 이벤트: `lib/wanderer_app_web/live/map/map_event_handler.ex` + `event_handlers/`
- Wanderer 인증: `lib/wanderer_app/ueberauth/`, 토큰 암호화 `lib/wanderer_app/vault.ex`
- Wanderer ESI/캐시: `lib/wanderer_app/esi/api_client.ex`, `lib/wanderer_app/cache.ex`, `application.ex`(캐시 13개 정의)
- Pathfinder 원본(분석용 클론): `C:\Users\user\AppData\Local\Temp\claude\pf-orig`
  - 맵 UI: `js/app/map/map.js`, 모듈: `js/app/ui/module/`, 다이얼로그: `js/app/ui/dialog/`, 테마: `sass/`
