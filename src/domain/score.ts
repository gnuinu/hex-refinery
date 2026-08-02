import { CLEAR_BASE, DROP_BASE, DROP_GROWTH, GROUP_BONUS, MIN_MATCH } from '../config/balance';
import type { Tile } from './types';

/**
 * 소멸 점수. 최소 개수만 맞춰 터뜨리면 기본값이고,
 * 한 번에 더 길게 이을수록 타일당 단가가 올라간다.
 */
export function clearScore(count: number): number {
  const extra = Math.max(0, count - MIN_MATCH);
  return Math.round(CLEAR_BASE * count * (1 + extra * GROUP_BONUS));
}

/**
 * 낙하 점수. 밑동을 끊어 떨어뜨린 덩어리가 클수록 급격히 커진다 —
 * 색을 맞추는 것보다 매달린 구조를 읽는 쪽이 더 큰 보상이다.
 */
export function dropScore(tiles: Tile[]): number {
  const n = tiles.length;
  if (n === 0) return 0;
  return Math.round(DROP_BASE * n * (1 + (n - 1) * DROP_GROWTH));
}
