import { cellKey, neighbors } from './hex';
import { buildOccupancy } from './board';
import type { Tile } from './types';

/**
 * row 0(천장)에 붙어 있지 않은 타일들을 찾는다.
 * 버블슈터의 시그니처 — 밑동을 끊으면 덩어리째 떨어진다.
 */
export function findFloating(tiles: Tile[], parity: 0 | 1): Tile[] {
  if (tiles.length === 0) return [];
  const occ = buildOccupancy(tiles);

  const anchored = new Set<string>();
  const queue: Tile[] = [];

  for (const t of tiles) {
    if (t.r === 0) {
      anchored.add(cellKey(t));
      queue.push(t);
    }
  }

  while (queue.length > 0) {
    const cur = queue.pop()!;
    for (const n of neighbors(cur, parity)) {
      const k = cellKey(n);
      if (anchored.has(k)) continue;
      const t = occ.get(k);
      if (!t) continue;
      anchored.add(k);
      queue.push(t);
    }
  }

  return tiles.filter((t) => !anchored.has(cellKey(t)));
}
