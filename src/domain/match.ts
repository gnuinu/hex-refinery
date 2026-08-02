import { cellKey, neighbors } from './hex';
import { buildOccupancy, tileAt, type Occupancy } from './board';
import type { Cell, Tile } from './types';

/**
 * 시작 셀과 같은 색으로 이어진 타일 전체를 찾는다.
 * 시작 셀이 비어 있으면 빈 배열.
 */
export function findGroup(occ: Occupancy, start: Cell, parity: 0 | 1): Tile[] {
  const origin = tileAt(occ, start);
  if (!origin) return [];

  const seen = new Set<string>([cellKey(start)]);
  const group: Tile[] = [origin];
  const queue: Cell[] = [start];

  while (queue.length > 0) {
    const cur = queue.pop()!;
    for (const n of neighbors(cur, parity)) {
      const k = cellKey(n);
      if (seen.has(k)) continue;
      const t = occ.get(k);
      if (!t || t.color !== origin.color) continue;
      seen.add(k);
      group.push(t);
      queue.push(n);
    }
  }
  return group;
}

export function findGroupInTiles(tiles: Tile[], start: Cell, parity: 0 | 1): Tile[] {
  return findGroup(buildOccupancy(tiles), start, parity);
}
