import { MIN_MATCH } from '../config/balance';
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

/**
 * 조준 착지 셀에 color 탄을 붙였을 때 함께 터질 기존 타일들을 반환한다.
 * 연결 개수가 MIN_MATCH 미만이면 빈 배열. 원본 tiles는 변경하지 않는다.
 */
export function findMatchPreview(
  tiles: Tile[],
  cell: Cell,
  color: number,
  parity: 0 | 1,
): Tile[] {
  const occ = buildOccupancy(tiles);
  const key = cellKey(cell);
  if (occ.has(key)) return [];

  const virtualId = -1;
  occ.set(key, { id: virtualId, color, r: cell.r, c: cell.c });
  const group = findGroup(occ, cell, parity);
  if (group.length < MIN_MATCH) return [];
  return group.filter((t) => t.id !== virtualId);
}
