/**
 * 디자인 방향: 정련소(refinery).
 * 천장에 매달린 원광 덩어리를 쏘아 맞혀 합치면 더 조밀한 합금이 된다.
 * 등급은 색이 아니라 '온도'로 읽히게 한다 — 높을수록 차가운 쇳빛에서
 * 달아오른 백열로 옮겨가므로, 색상 자체가 진행도 정보를 담는다.
 */

export const COLORS = {
  bg: '#0C1519',
  panel: '#132229',
  rail: '#294049',
  railLive: '#7FE8D2',
  deathLine: '#F2545B',
  text: '#E4EFF1',
  textDim: '#7A929B',
  aim: '#7FE8D2',
} as const;

export interface TierStyle {
  fill: string;
  ring: string;
  ink: string;
  glow: number;
}

/** 냉철 → 백열. 6단계. */
export const TIERS: TierStyle[] = [
  { fill: '#000000', ring: '#000000', ink: '#000000', glow: 0 }, // 0: 미사용
  { fill: '#48606B', ring: '#61808E', ink: '#CFE0E5', glow: 0 },
  { fill: '#2F8C8F', ring: '#4FBFC0', ink: '#04211F', glow: 0 },
  { fill: '#B08A1E', ring: '#E4BC46', ink: '#231A02', glow: 0.25 },
  { fill: '#D2652A', ring: '#F59B57', ink: '#2A1103', glow: 0.5 },
  { fill: '#E8434C', ring: '#FF8A8F', ink: '#2A0407', glow: 0.75 },
  { fill: '#FBE7C4', ring: '#FFFFFF', ink: '#3A2A06', glow: 1 },
];

export const tierStyle = (tier: number): TierStyle =>
  TIERS[Math.max(1, Math.min(TIERS.length - 1, tier))];
