# hex-refinery — 정련소

육각 격자 버블 슈터 + 등급 합체. 오프라인 전용, 네트워크 호출 0줄.

## 규칙

- 같은 등급 타일이 **3개 이상** 인접하면 소멸하고, 충돌 지점에 **한 등급 위** 타일이 생긴다
- 승급 타일이 다시 조건을 만족하면 연쇄 (배율 1 → 1.5 → 2 → 3 → 5 → 8)
- 천장과의 연결이 끊긴 덩어리는 통째로 낙하 (점수 2배)
- **낙하한 타일 중 최고 등급이 다음 탄약으로 회수된다** — 조준 실력이 진행도로 환원되는 핵심 훅
- 최고 등급(6) 3개가 모이면 승급할 곳이 없으므로 전부 소멸 + 3배 보너스
- 5발마다 천장이 한 줄 내려온다. 11행에 닿으면 종료

## 실행

Node 22 LTS 기준이다 (`.nvmrc` 참고). nvm을 쓴다면:

```bash
nvm install   # .nvmrc의 22를 읽는다
nvm use
```

24 이상도 동작한다. 20.19~20.x는 vite는 통과하지만 `engines`에서 빼 뒀고,
23.x는 vitest가 지원하지 않으니 쓰지 않는다.

```bash
npm install
npm run dev      # 개발 서버
npm run build    # 프로덕션 빌드 (PWA 포함)
npm run sim      # 헤드리스 봇 밸런스 시뮬레이션
```

`refinery-playable.html`은 설치 없이 브라우저로 바로 열 수 있는 단일 파일 빌드다.
단일 파일 빌드를 다시 만들려면 `npx vite build --config vite.single.config.ts`.

## 구조

```
src/config/balance.ts   튜닝 상수 (여기만 고치면 난이도가 바뀐다)
src/config/theme.ts     색 토큰 — 등급을 '온도'로 표현
src/domain/             React를 모르는 순수 로직
  hex.ts                offset 육각 좌표, 이웃 6방, 픽셀 변환
  trajectory.ts         벽 반사 + 충돌 + 셀 스냅
  match.ts              동일 등급 flood fill
  floating.ts           천장 미연결 클러스터 판정
  resolve.ts            applyShot() → { state, phases }
src/state/useGame.ts    Phase 로그를 시간축으로 재생
src/ui/                 SVG 보드, HUD
sim/quick.ts            탐욕 봇 시뮬레이터
```

핵심은 `applyShot(state, angle)`이 최종 상태가 아니라 **단계별 이벤트 로그**를 함께 돌려준다는 것.
UI는 `travel → attach → clear → drop → descend` 를 순서대로 재생만 하면 되고,
연쇄가 몇 단이든 로직은 그대로다.

RNG 상태까지 `GameState`에 들어 있어서, 상태 하나만 저장하면 이후 전개가 완전히 재현된다.
localStorage에 진행 중 세션이 통째로 저장되는 것도 이 덕분.

## 알려진 밸런스 상태

봇 시뮬레이션(400발 상한) 기준: 6게임 중 5게임이 상한까지 생존, 최고 등급 4~5 도달.
아직 **압박이 부족**하다. `SHOTS_PER_DESCENT`를 3~4로 낮추는 것이 다음 후보.

`MIN_MATCH`와 `MAX_TIER`는 독립 변수가 아니다. 3개를 모아 1개로 승급하므로
등급 하나마다 자원이 3배씩 필요하고, 대략 `MAX_TIER ≈ log₃(한 판에 소비하는 타일 수)` 관계로 묶인다.
`MIN_MATCH`를 건드리면 `MAX_TIER`도 반드시 다시 계산해야 한다.
