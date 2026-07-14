# Local-only Pathfinder references

실제 운용 중인 Pathfinder 인스턴스의 스크린샷을 이 폴더에 넣는다.

**이 폴더의 이미지 파일은 git에 올라가지 않는다** — `.gitignore`의 `*` 규칙이
이 README와 `.gitignore`를 제외한 전부를 무시한다. 실제 게임플레이 화면에는
개인정보(파일럿/맵/콥 이름)가 포함되므로 의도된 동작이다.

## 파일명 규칙

`real-<주제>.png` 형식을 권장한다. 예:
- `real-full-layout.png` — 전체 레이아웃
- `real-connection-mass.png` — 커넥션 질량 모듈
- `real-node-details.png` — 노드 렌더링 클로즈업
- `real-routes-strip.png` — 라우트 모듈

## 이미지 ↔ 관찰 카탈로그

이미지는 로컬에만 있으므로, 다른 세션/머신에서도 참조할 수 있도록 **관찰한 UI
세부는 커밋되는 카탈로그** [`../REAL-UI-OBSERVATIONS.md`](../REAL-UI-OBSERVATIONS.md)
에 기록한다. 새 이미지를 넣으면 카탈로그에도 항목을 추가할 것.
