import { cellKey, inBounds, neighbors } from './hex';
import type { Cell, Tile } from './types';

/** tiles는 배열이 원본이고, 격자 조회는 필요할 때 파생시킨다. */
export type Occupancy = Map<string, Tile>;

export function buildOccupancy(tiles: Tile[]): Occupancy {
  const map: Occupancy = new Map();
  for (const t of tiles) map.set(cellKey(t), t);
  return map;
}

export const tileAt = (occ: Occupancy, cell: Cell): Tile | undefined =>
  occ.get(cellKey(cell));

export const isEmpty = (occ: Occupancy, cell: Cell, parity: 0 | 1): boolean =>
  inBounds(cell, parity) && !occ.has(cellKey(cell));

/** 대상 셀 주변의 빈 이웃 칸들. 부착 지점 후보. */
export function emptyNeighbors(occ: Occupancy, cell: Cell, parity: 0 | 1): Cell[] {
  return neighbors(cell, parity).filter((n) => !occ.has(cellKey(n)));
}

export const maxRow = (tiles: Tile[]): number =>
  tiles.reduce((m, t) => (t.r > m ? t.r : m), -1);

/** 보드에 남아 있는 색의 가짓수. 적을수록 정리가 잘 된 판이다. */
export const colorsPresent = (tiles: Tile[]): number =>
  new Set(tiles.map((t) => t.color)).size;
