# hex-refinery (정련소)

## WHY

오프라인 전용 브라우저 게임. 네트워크 없이 굴러가는 것이 요구사항이므로
**어떤 형태의 네트워크 호출도 추가하지 않는다.** 외부 폰트, CDN, 분석 스크립트 모두 금지.

## WHAT

육각 격자 버블 슈터 + 등급 합체. 하단 발사구에서 타일을 쏘아 천장에 매달린
클러스터에 붙이고, 같은 등급 3개 이상이 인접하면 소멸하면서 한 등급 위로 승급한다.

## 스택

React 19 · TypeScript · Vite · vite-plugin-pwa. 상태관리 라이브러리 없음(useState/useRef).
스타일은 순수 CSS(`src/styles.css`), 보드는 SVG로 렌더한다.

## 명령어

```bash
npm run dev     # 개발 서버
npm run build   # tsc --noEmit + vite build (PWA 포함)
npm run sim     # 헤드리스 봇 밸런스 시뮬레이션 (밸런스 수정 후 반드시 실행)
npm run test    # vitest — 아직 테스트 파일이 없다. 추가하면 여기에 붙는다
npx vite build --config vite.single.config.ts   # 단일 HTML 빌드
```

## 아키텍처 규칙 (중요)

**1. `src/domain/`은 React를 모른다.**
게임 규칙은 전부 순수 함수다. import 문에 react가 들어가면 잘못된 것이다.
새 규칙을 추가할 때 컴포넌트 안에 로직을 쓰지 말고 domain에 함수로 넣는다.

**2. `applyShot(state, angle)` 는 최종 상태와 Phase 로그를 함께 돌려준다.**
`{ state, phases }` 형태이고, `phases`는 `travel → attach → clear → drop → descend → gameover`
순서의 이벤트 배열이다. UI(`src/state/useGame.ts`)는 이걸 시간축으로 재생만 한다.
새 규칙을 넣으면 **Phase 종류도 같이 추가**해야 애니메이션이 따라온다.
Phase를 거치지 않고 상태를 직접 바꾸면 화면이 순간이동한다.

**3. RNG는 순수하다.**
`rngState`가 `GameState` 안에 들어 있다. `Math.random()`을 domain에서 쓰면
세션 복구와 리플레이가 깨진다. `src/domain/rng.ts`의 함수만 쓴다.

**4. 밸런스 숫자는 `src/config/balance.ts`에만 있다.**
domain 코드에 숫자 리터럴을 직접 쓰지 않는다. 색은 `src/config/theme.ts`.

## 알려진 함정

**SVG transform-box.** SVG 요소는 `transform-box` 기본값이 `view-box`라서
`transform-origin: center`가 요소 자신이 아니라 뷰포트 중앙을 가리킨다.
타일 스케일 애니메이션에는 `transform-box: fill-box`가 반드시 필요하고,
발사구 회전처럼 로컬 원점을 써야 하는 곳은 `transform-origin: 0 0`으로 둔다.
이미 `styles.css`에 적용돼 있으니 지우지 말 것.

**MIN_MATCH와 MAX_TIER는 독립 변수가 아니다.**
3개를 모아 1개로 승급하므로 등급마다 자원이 3배씩 필요하다.
대략 `MAX_TIER ≈ log₃(한 판에 소비하는 타일 수)`. 초기 설계에서 MAX_TIER를 8로 뒀다가
2187개의 T1이 필요해 수학적으로 도달 불가능한 것을 시뮬레이션으로 발견해 6으로 낮췄다.
`MIN_MATCH`를 건드리면 `MAX_TIER`를 반드시 다시 계산하고 `npm run sim`으로 검증한다.

**좌표계는 offset 육각이다.**
`rowParity`가 "row 0이 오프셋 행인지"를 뜻하고, 천장이 내려올 때마다 뒤집힌다.
이웃 델타가 행의 오프셋 여부에 따라 달라지므로 `src/domain/hex.ts`의
`neighbors()`를 쓰고 직접 계산하지 않는다.

## 현재 밸런스 상태

봇 시뮬레이션(400발 상한) 기준 6판 중 5판이 상한까지 생존 — **압박이 부족하다.**
`SHOTS_PER_DESCENT`를 5에서 3~4로 낮추는 것이 다음 후보이나,
파라미터 미세조정은 손으로 플레이해본 뒤에 하는 것이 맞다.

## 다음 작업 후보

- 탄약 교체(스왑) 기능 — 원치 않는 등급이 들어왔을 때 빠져나갈 수단이 없다
- `src/domain/`에 vitest 테스트 추가 (특히 `hex.neighbors`, `floating`, `trajectory` 스냅)
- 사운드, 햅틱
- PWA 아이콘 (현재 manifest의 icons가 비어 있다)
