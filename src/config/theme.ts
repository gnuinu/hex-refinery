/**
 * 천장에 매달린 구슬을 쏘아 맞혀 같은 색끼리 붙이면 터진다.
 *
 * 타일에는 글자가 없다. 색 자체가 유일한 정보이므로 팔레트는 두 가지를 지킨다.
 *   1) 색상환을 6등분해 인접 색끼리도 색상각이 최소 50° 떨어지게 둔다.
 *   2) 명도를 색마다 어긋나게 잡는다 — 색각 이상에서 색상이 뭉개져도
 *      밝기 차이로 구분할 수 있어야 한다.
 */

export const COLORS = {
  bg: '#0C1519',
  panel: '#132229',
  rail: '#294049',
  railLive: '#7FE8D2',
  deathLine: '#F2545B',
  text: '#E4EFF1',
  textDim: '#7A929B',
  aim: '#9FF3E2',
} as const;

/** 천장 배관과 콤보 단계판의 색. 구슬 여섯 색과 헷갈리지 않게 구리와 강철만 쓴다. */
export const MACHINE = {
  ink: '#081014',
  steelLight: '#3B5560',
  steel: '#22363F',
  steelDark: '#111F26',
  copperLight: '#F0B68C',
  copper: '#B87048',
  copperDark: '#5A301D',
  lampOn: '#FFD166',
  lampHot: '#FF7A5C',
  lampOff: '#1A2B33',
} as const;

export interface OrbStyle {
  /** 구체 중심의 하이라이트 쪽 색. */
  light: string;
  /** 기본 색. */
  base: string;
  /** 가장자리로 갈수록 어두워지는 끝 색. */
  deep: string;
  /** 테두리 림라이트. */
  rim: string;
  /** 스크린리더 · 접근성용 이름. */
  name: string;
}

/**
 * 색 인덱스는 1부터 시작한다(0은 미사용).
 * 길이는 `COLOR_COUNT + 1`이어야 한다.
 */
export const ORBS: OrbStyle[] = [
  { light: '#000000', base: '#000000', deep: '#000000', rim: '#000000', name: '' },
  { light: '#FF9BB0', base: '#FF4D74', deep: '#A81840', rim: '#FF89A3', name: '장미' },
  { light: '#FFC978', base: '#FF9520', deep: '#A85400', rim: '#FFBE68', name: '호박' },
  { light: '#C6F08E', base: '#7FD13B', deep: '#3D7A1C', rim: '#A8E572', name: '라임' },
  { light: '#8DF0E5', base: '#16CFC0', deep: '#0A776E', rim: '#6BE5D9', name: '청록' },
  { light: '#9BC7FF', base: '#3E93FF', deep: '#15499C', rim: '#86BAFF', name: '하늘' },
  { light: '#D3AAFF', base: '#A55CFF', deep: '#5E239F', rim: '#C097FF', name: '보라' },
];

export const orbStyle = (color: number): OrbStyle =>
  ORBS[Math.max(1, Math.min(ORBS.length - 1, color))];

/** 아이템 표시에 쓰는 색. 어떤 구슬 색 위에 올려도 읽혀야 한다. */
export const MARK = {
  /** 문양 뒤에 까는 어두운 원판. 밝은 구슬에서도 흰 문양이 보이게 한다. */
  plate: 'rgba(9, 16, 20, 0.36)',
  glyph: '#FFFFFF',
  glyphEdge: 'rgba(8, 14, 17, 0.55)',
  ring: '#FFFFFF',
} as const;

/** 화면에 띄우는 아이템 이름. */
export const ITEM_NAME = {
  bomb: '폭탄',
  line: '번개',
  color: '별',
} as const;
