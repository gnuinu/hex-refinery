/**
 * 게임 밸런스 상수.
 * 여기 있는 값만 바꿔서 난이도를 조절한다. 도메인 로직에는 숫자를 직접 쓰지 않는다.
 */

/** 짝수(비오프셋) 행의 칸 수. 홀수(오프셋) 행은 이보다 1칸 적다. */
export const COLS = 9;

/** 타일 반지름(px 단위 논리값). 렌더 스케일은 UI에서 곱한다. */
export const TILE_R = 20;
export const TILE_D = TILE_R * 2;

/** 육각 배열의 행 간격. 정육각 배치이므로 지름 * sin(60°). */
export const ROW_H = TILE_D * Math.sqrt(3) / 2;

/** 보드 논리 폭. 오프셋 행이 반 칸 밀리므로 COLS 칸이 딱 들어간다. */
export const BOARD_W = COLS * TILE_D;

/** 이 행 이상으로 타일이 내려오면 게임 오버. */
export const DEATH_ROW = 11;

/** 발사구 위치 (보드 하단 중앙). */
export const CANNON = { x: BOARD_W / 2, y: DEATH_ROW * ROW_H + TILE_D };

/**
 * 색의 가짓수. 색이 곧 타일의 정체성이므로 이 값이 난이도의 핵심 축이다.
 * 늘리면 같은 색을 만나기 어려워 보드가 빨리 쌓인다.
 * 실제 색상값은 `src/config/theme.ts`의 ORBS 길이와 반드시 같아야 한다.
 */
export const COLOR_COUNT = 6;

/** 소멸에 필요한 최소 연결 개수. 같은 색 둘만 붙어도 사라진다. */
export const MIN_MATCH = 2;

/** 시작 시 채워둘 행 수. */
export const INITIAL_ROWS = 5;

/** 몇 발마다 천장이 한 줄 내려오는가. */
export const SHOTS_PER_DESCENT = 5;

/** 소멸 타일 하나의 기본 점수. */
export const CLEAR_BASE = 10;

/** MIN_MATCH를 넘긴 타일 하나당 붙는 가산 비율. 크게 터뜨릴수록 이득. */
export const GROUP_BONUS = 0.35;

/** 낙하(부유 클러스터) 타일 하나의 기본 점수. 조준 실력에 대한 보상. */
export const DROP_BASE = 15;

/** 낙하 덩어리가 커질수록 붙는 가산 비율. */
export const DROP_GROWTH = 0.25;

/** 투사체 시뮬레이션 스텝(px). 작을수록 정확하고 느리다. */
export const TRACE_STEP = TILE_R / 4;

/** 충돌 판정 거리. 지름보다 살짝 짧게 잡아 부착을 관대하게 만든다. */
export const HIT_DIST = TILE_D * 0.92;

/** 조준 보조선이 예측하는 벽 반사 횟수. */
export const AIM_BOUNCES = 1;

/** 발사각 제한. 너무 수평으로 쏘면 무한 반사가 되므로 잘라낸다. */
export const MIN_ANGLE = Math.PI * 0.1;
export const MAX_ANGLE = Math.PI * 0.9;
