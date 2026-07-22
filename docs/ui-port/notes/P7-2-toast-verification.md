# P7-2 Pathfinder toast 검증

검증일: 2026-07-20, 런타임 보강 2026-07-22

기준 커밋: `071333c1`

## 1. 현재 판정

| 구분 | 판정 | 근거 |
| --- | --- | --- |
| merged | PASS | `main`과 `origin/main`에 반영 |
| static | PASS | tsc 93, eslint 269로 기존 baseline 대비 신규 0; Vite build 성공 |
| unit | PASS | Jest 27 suites / 147 tests / 0 failures |
| runtime | PARTIAL PASS | 인증 브라우저에서 성공 toast, Pathfinder 스타일, Default round-trip, console error 0을 확인 |
| blocked | 유지 | 안전한 기존 info 발신 경로와 제한 권한 오류 세션이 없음 |

커밋 존재나 정적·단위 게이트만으로 runtime PASS를 선언하지 않는다.

## 2. 조사와 결정

- 공용 `ToastProvider`는 이미 PrimeReact Toast를 우상단에 렌더하고 `show(message)` 계약을
  제공한다. 서버 이벤트와 toast payload 계약은 변경하지 않는다.
- Pathfinder 원본의 정확한 toast CSS 수치와 전용 실물 관찰은 저장소에 없다. 계획에
  확정된 pnotify 특성인 어두운 카드와 타입별 좌측 border를 기존 Pathfinder 팔레트로
  구현한다.
- 의미 매핑은 success=`--pf-green`, error=`--pf-red`, info=`--pf-blue`,
  warn=`--pf-orange`다.
- 공용 Provider Toast에만 Pathfinder 활성 상태를 전달해
  `.pathfinder-theme.pathfinder-toast.p-toast` selector를 붙인다. 직접 `Toast ref`를
  사용하는 설정·ping 컴포넌트와 기존 이벤트는 이 태스크 범위 밖이다.
- Default에서는 두 class를 모두 제거하므로 기존 PrimeReact toast DOM·스타일을 유지한다.

## 3. 구현 경계

- `ToastProvider.tsx`: 기존 `toastRef`/`show`를 보존하고 내부 theme setter와 조건부 class 추가
- `MapRootContent.tsx`: 이미 계산한 Pathfinder theme 상태를 Provider에 동기화하고 cleanup
- `pathfinder-app-theme.scss`: 높은 specificity의 Pathfinder 전용 dark-card/type-border 규칙
- 전용 Provider 테스트와 기존 theme round-trip 테스트 확장

백엔드, 신규 이벤트, 신규 dependency, localStorage schema 변경은 없다.

## 4. 정적·단위 근거

| 게이트 | 결과 |
| --- | --- |
| TypeScript | 기존과 같은 93 errors — 변경 파일 신규 0 |
| ESLint | 기존과 같은 269 problems (207 errors, 62 warnings) — 신규 0 |
| Targeted Jest | 2 suites / 3 tests 통과 |
| 전체 Jest | 27 suites / 147 tests 전부 통과 |
| Vite production build | 성공, 1,896 modules transformed |
| diff whitespace | `git diff --check` 성공 |
| 독립 diff review | correctness·lifecycle·scope·specificity 추가 발견사항 없음 |

테스트는 우상단 위치 보존, Default 무스코프, Pathfinder class 적용과 제거,
success/error/info payload 전달, MapRoot의 Default → Pathfinder → Default 동기화를 잠근다.

## 5. 인증 브라우저 런타임

개인정보가 포함될 수 있는 toast 본문은 기록하지 않고 DOM marker와 computed style만
확인했다.

- Pathfinder에서 기존 안전한 복사 성공 경로를 실행했다. 공용 toast root는 우상단
  `top/right: 20px`, 투명 배경이었고, success card는 어두운 배경
  `rgb(29, 29, 29)`, 4px 초록 좌측 border `rgb(92, 184, 92)`, 회색 본문
  `rgb(173, 173, 173)`으로 렌더됐다.
- `.p-toast.pathfinder-toast`는 Pathfinder에서 1개였다. Default 전환 뒤 0개가 되고 기존
  `.p-toast:not(.pathfinder-toast)`가 1개로 유지돼 공용 Provider와 Default 스타일이
  보존됐다. Pathfinder 복귀도 정상이다.
- 최종 선택 상태를 해제한 뒤 인증 브라우저 console error는 0건이었다.
- 서버는 compose 서비스가 아닌 별도 detached exec로 기동돼 해당 구간의 독립 로그가
  compose 로그에 남지 않았다. 서버 error 0의 증거로 과장하지 않고 P7-5 제한으로 남긴다.

따라서 success와 Default 경계는 runtime PASS지만, 세 severity 전부를 요구하는 원 검수는
아래 조건 때문에 PARTIAL PASS다. 값을 조작해 승격하지 않는다.

## 6. BLOCKED / P7-5 이관

- Mapper에는 공용 Provider의 `info` toast를 안전하게 발신하는 기존 제품 경로가 없다.
- 제한 권한 계정이 없어 계획 예시의 권한 오류 toast를 실제 세션에서 유발할 수 없다.
- 실패를 만들기 위해 실제 설정·데이터를 고의로 훼손하지 않는다.

개인 데이터가 toast에 포함될 수 있으므로 캐릭터명·맵/시스템 식별값을 문서·스크린샷에
남기지 않는다.
