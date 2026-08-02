import { CHAIN_MULT, DROP_MULT, MAX_TIER } from '../config/balance';
import type { Tile } from './types';

export const tierValue = (tier: number): number => 2 ** tier;

export const chainMultiplier = (chain: number): number =>
  CHAIN_MULT[Math.min(chain, CHAIN_MULT.length - 1)];

/** 최고 등급 소멸은 승급 보상이 없으므로 점수로 보상한다. */
const MAX_TIER_BONUS = 3;

export function clearScore(tier: number, count: number, chain: number): number {
  const base = tierValue(tier) * count * chainMultiplier(chain);
  return Math.round(tier >= MAX_TIER ? base * MAX_TIER_BONUS : base);
}

export function dropScore(tiles: Tile[]): number {
  return Math.round(
    tiles.reduce((sum, t) => sum + tierValue(t.tier), 0) * DROP_MULT,
  );
}
