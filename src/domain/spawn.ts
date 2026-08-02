import { COLOR_COUNT } from '../config/balance';

import { rowWidth } from './hex';
import { randomInt } from './rng';
import type { Tile } from './types';

/** 팔레트 전체에서 균등하게 하나. */
function anyColor(rngState: number): [color: number, next: number] {
  const [idx, next] = randomInt(rngState, COLOR_COUNT);
  return [idx + 1, next];
}

/**
 * 탄약 색을 뽑는다.
 * 보드에 없는 색을 주면 붙일 곳이 없어 그냥 버리는 한 발이 되므로,
 * 남아 있는 색 중에서만 균등하게 고른다.
 */
export function pickAmmo(tiles: Tile[], rngState: number): [color: number, next: number] {
  const present = new Set(tiles.map((t) => t.color));
  const candidates: number[] = [];
  for (let c = 1; c <= COLOR_COUNT; c++) if (present.has(c)) candidates.push(c);
  if (candidates.length === 0) return anyColor(rngState);

  const [idx, next] = randomInt(rngState, candidates.length);
  return [candidates[idx], next];
}

/** 천장에 붙일 새 행 한 줄. */
export function makeRow(
  r: number,
  parity: 0 | 1,
  startId: number,
  rngState: number,
): [tiles: Tile[], nextId: number, nextRng: number] {
  const width = rowWidth(r, parity);
  const out: Tile[] = [];
  let id = startId;
  let rng = rngState;
  for (let c = 0; c < width; c++) {
    const [color, next] = anyColor(rng);
    rng = next;
    out.push({ id: id++, color, r, c });
  }
  return [out, id, rng];
}
