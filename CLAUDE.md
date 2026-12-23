# hex-refinery (버블 슈터)

## WHY

오프라인 전용 브라우저 게임. 네트워크 없이 굴러가는 것이 요구사항이므로
**어떤 형태의 네트워크 호출도 추가하지 않는다.** 외부 폰트, CDN, 분석 스크립트 모두 금지.
빌드 산출물에는 CSP가 박혀 있어서, 외부 요청을 넣으면 배포본에서 바로 막힌다.

## WHAT

육각 격자 버블 슈터. 하단 발사구에서 타일을 쏘아 천장에 매달린 클러스터에 붙이고,
같은 색이 2개 이상 인접하면 전부 소멸한다. 승급은 없다 —
**색이 기본 정보이고 타일에 글자를 그리지 않는다.**
문양을 얹는 것은 아이템뿐이고, 그것도 글자가 아니라 도형이다.

천장과 끊긴 덩어리가 통째로 떨어질 때 점수가 가장 크게 나고,
아이템 연쇄와 콤보 배율이 그 위에 얹힌다.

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
`{ state, phases }` 형태이고, `phases`는 `travel → attach → clear → item* → drop → allclear → refill → descend → gameover`
순서의 이벤트 배열이다. `item`은 연쇄가 이어지는 만큼 여러 번 들어간다. UI(`src/state/useGame.ts`)는 이걸 시간축으로 재생만 한다.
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

**난이도 상수 넷은 서로 얽혀 있다.**
`COLOR_COUNT` · `SHOTS_PER_DESCENT` · `COLOR_RUN_MIN/MAX` · `ITEM_CHANCE`.
하강 한 번은 8~9개를 얹는데, 한 발이 지우는 양은 색 가짓수와 뭉침 길이가 정하고
아이템은 그 위에 한 번에 8~20개를 얹는다. 절벽이 가파르다 —
색 뭉침과 아이템을 넣자 5발 간격에서 봇이 8판 중 8판을 끝까지 살아남아
3발 간격에 사망선을 10행으로 당겨서야 맞춰졌고, 2발 간격은 평균 43발로 무너진다.
하나라도 건드리면 반드시 `npm run sim`으로 다시 잰다.

**아이템 연쇄는 이미 사라진 타일을 다시 세면 안 된다.**
`resolve.ts`의 큐는 `tiles`에서 제거한 뒤에 다음 대상을 찾는다.
`blastTargets`에 옛 배열을 넘기면 같은 타일을 두 번 세서 점수가 부풀고
낙하 판정도 어긋난다.

**연출은 state가 아니라 노드에 직접 건다.**
화면 흔들기(`useGame`의 `shake`)와 발사 반동(`Board`의 `recoil`)은
`element.animate()`로 처리한다. 흔들자고 리렌더를 일으키면 흔들리는 동안
프레임이 깎여서 연출이 오히려 역효과가 난다. `prefers-reduced-motion`도
CSS가 아니라 여기서 직접 확인해야 한다.

**PC와 터치는 조작 설계가 다르다.**
`pointer: fine`이면 누르지 않아도 조준이 따라가고 조준선도 늘 진하다.
터치는 늘 누른 채 조준하므로 누를 때만 진해진다. 또 PC에서는 창 전체에서
`pointermove`를 받는다 — 보드가 460px이라 넓은 화면에서는 보드 밖이 대부분이고,
거기서 조준이 멈추면 게임이 죽은 것처럼 느껴진다.
"PC가 더 끊긴다"는 신고가 실제로는 프레임 문제가 아니라 이것이었다
(1920×1080에서도 median 16.7ms로 멀쩡했다).

**매 프레임 setState를 하면 그게 곧 끊김이다.**
비행 중인 탄의 좌표는 View에 없다. `useGame`이 `flightRef`가 가리키는 노드에
transform을 직접 쓴다. 타일 레이어도 `memo`로 떼어 두어 조준 각도만 바뀔 때는
다시 그리지 않는다. 편하다고 `flying: {x, y}`를 state로 되돌리면
보드 전체가 프레임마다 재조정되면서 원래의 뚝뚝 끊기는 화면으로 돌아간다.
빈 집합(`EMPTY`)을 돌려 쓰는 것도 같은 이유다 — 매번 `new Set()`을 만들면 memo가 깨진다.

**CSP는 빌드에만 넣는다.**
`vite.config.ts`의 `cspMeta` 플러그인이 `apply: 'build'`인 데는 이유가 있다.
개발 서버는 HMR용 인라인 스크립트를 끼워 넣기 때문에 `script-src 'self'`에 걸려
아무것도 안 뜬다. 편하다고 `index.html`에 직접 meta를 박으면 `npm run dev`가 죽는다.

**보드 바탕은 SVG 안에서 그린다.**
SVG는 뷰포트 비율이 뷰박스와 다르면 그림을 가운데 정렬하고 남는 자리를 비운다.
`.board`에 CSS background를 깔면 그 빈 자리까지 칠해져 위아래로 죽은 띠가 생긴다.
`Board.tsx`의 `board-bg` rect가 그 역할이니 CSS로 되돌리지 말 것.
남는 세로 공간은 `Board.tsx`가 뷰박스를 늘려 천장 기계와 콤보 단계판(`Machine.tsx`)으로 채운다.
그래서 보드 좌표의 y는 음수(천장 기계)에서 시작한다. 화면 좌표를 바꿀 때는 `toAngle`처럼 CTM을 쓸 것.

파편, 떨어지는 구슬, 점수 글자는 `state/fx.ts`의 캔버스가 그린다. 게임 진행이 기다리지 않는 움직임만 여기에 둔다.

**좌표계는 offset 육각이다.**
`rowParity`가 "row 0이 오프셋 행인지"를 뜻하고, 천장이 내려올 때마다 뒤집힌다.
이웃 델타가 행의 오프셋 여부에 따라 달라지므로 `src/domain/hex.ts`의
`neighbors()`를 쓰고 직접 계산하지 않는다.

## 현재 밸런스 상태

6색 · 3발마다 하강 · 사망선 10행 · 아이템 4.5% · 색 뭉침 2~3개.
올클리어하면 새 줄 2개가 바로 깔린다(`REFILL_ROWS`). 3줄부터는 다 비운 쪽이 손해가 될 만큼 어려워진다.
탐욕 봇 시뮬레이션(400발 상한) 60판 평균 227발, 25판이 상한까지 생존.
봇은 1수만 보는 탐욕이라 사람이 더 오래 버틴다. 손으로 플레이해본 뒤에 미세조정하는 것이 맞다.

## 다음 작업 후보

- 탄약 교체(스왑) 기능 — 원치 않는 색이 들어왔을 때 빠져나갈 수단이 없다
- 아이템을 탄약으로도 주기 — 지금은 보드에 깔린 것만 터뜨릴 수 있다
- `src/domain/`에 vitest 테스트 추가 (특히 `hex.neighbors`, `floating`, `trajectory` 스냅)
- 사운드, 햅틱
- PWA 아이콘 (현재 manifest의 icons가 비어 있다)
