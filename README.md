# hex-refinery — 버블 슈터

육각 격자 버블 슈터. 오프라인 전용, 네트워크 호출 0줄.

## 규칙

- 같은 색 타일이 **2개 이상** 인접하면 전부 소멸한다. 색이 곧 타일의 정체성이고, 화면에 글자는 없다
- 한 번에 길게 이을수록 타일당 점수가 오른다 (`GROUP_BONUS`)
- 천장과의 연결이 끊긴 덩어리는 통째로 낙하하고, **덩어리가 클수록 점수가 급격히 커진다** —
  색을 맞추는 것보다 매달린 구조를 읽는 쪽이 크게 남는다
- 색은 6가지. 팔레트는 색상각을 6등분하되 명도를 서로 어긋나게 잡아,
  색상이 뭉개져 보이는 경우에도 밝기로 구분되게 했다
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

## 배포

GitHub Pages에 올린다. `main`에 푸시하면 `.github/workflows/deploy.yml`이
빌드해서 게시하고, 주소는 `https://gnuinu.github.io/hex-refinery/`다.

처음 한 번은 저장소 **Settings → Pages → Source**를 `GitHub Actions`로 바꿔야 한다.
이걸 안 하면 워크플로가 마지막 `deploy` 단계에서 실패한다.

머지 전에 미리 보고 싶으면 Actions 탭에서 브랜치를 골라 수동 실행하면 된다
(`workflow_dispatch`). 다만 그렇게 하면 실제 주소가 그 브랜치 내용으로 덮이므로
확인이 끝나면 `main`에서 다시 한 번 돌린다.

주소가 루트가 아니라 `/hex-refinery/` 아래인데, `base: './'`라 그대로 뜬다.
서브패스에서 에셋·서비스워커·오프라인 재방문까지 확인했다.

**GitHub Pages는 응답 헤더를 건드릴 수 없다.** 그래서 CSP를 헤더가 아니라
`index.html`의 meta로 넣는다(`vite.config.ts`의 `cspMeta` 플러그인). 호스팅을
옮겨도 따라온다는 장점이 있다. 캐시 제어도 불가능하지만 Pages의 기본 TTL이
10분 수준이라, 서비스워커가 오래 캐시돼 옛 버전에 갇히는 문제는 생기지 않는다.

## 구조

```
src/config/balance.ts   튜닝 상수 (여기만 고치면 난이도가 바뀐다)
src/config/theme.ts     팔레트 — 구체 그라디언트 3색 + 림라이트
src/domain/             React를 모르는 순수 로직
  hex.ts                offset 육각 좌표, 이웃 6방, 픽셀 변환
  trajectory.ts         벽 반사 + 충돌 + 셀 스냅
  match.ts              동일 색 flood fill
  floating.ts           천장 미연결 클러스터 판정
  resolve.ts            applyShot() → { state, phases }
src/state/useGame.ts    Phase 로그를 시간축으로 재생
src/ui/                 SVG 보드, HUD
sim/quick.ts            탐욕 봇 시뮬레이터
```

핵심은 `applyShot(state, angle)`이 최종 상태가 아니라 **단계별 이벤트 로그**를 함께 돌려준다는 것.
UI는 `travel → attach → clear → drop → descend` 를 순서대로 재생만 하면 된다.

렌더에서 지키는 두 가지가 부드러움을 만든다.
비행 중인 탄의 좌표는 **React state에 넣지 않고** 노드에 직접 쓰고(`useGame`의 `flightRef`),
타일 레이어는 `memo`로 떼어 조준 각도가 바뀔 때 타일 전체를 다시 그리지 않는다.
둘 중 하나라도 어기면 발사할 때마다 프레임이 튄다.

RNG 상태까지 `GameState`에 들어 있어서, 상태 하나만 저장하면 이후 전개가 완전히 재현된다.
localStorage에 진행 중 세션이 통째로 저장되는 것도 이 덕분.

## 알려진 밸런스 상태

탐욕 봇 시뮬레이션(400발 상한) 기준: 10판 평균 228발, 3판이 상한까지 생존.
사람은 봇보다 잘 두므로 실플레이는 이보다 길다.

난이도를 쥐고 있는 것은 `COLOR_COUNT`와 `SHOTS_PER_DESCENT` 둘뿐이고,
**둘은 독립 변수가 아니다.** 하강 한 번은 8~9개를 얹는 반면 한 발이 지우는 기대값은
색 가짓수에 달려 있어서, 색을 하나 늘리면 하강 간격도 같이 늘려야 판이 성립한다.
실제로 6색에서는 4발 간격이면 평균 73발에 끝나고 5발 간격이면 228발로 뛴다 — 절벽이 가파르다.
둘 중 하나라도 건드리면 반드시 `npm run sim`으로 다시 잰다.
