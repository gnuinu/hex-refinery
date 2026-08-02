import { AMMO_DECAY, DESCEND_MAX_TIER, MAX_TIER } from '../config/balance';

import { rowWidth } from './hex';
import { weightedPick } from './rng';
import type { Tile } from './types';

/**
 * 탄약 등급을 뽑는다.
 * 보드에 없는 등급을 주면 쏠 곳이 없으므로, 존재하는 등급 중에서만 고른다.
 * 낮은 등급일수록 가중치가 높다 — 고등급은 합쳐서 만드는 것이 정상 경로.
 */
export function pickAmmo(tiles: Tile[], rngState: number): [tier: number, next: number] {
  const present = new Set(tiles.map((t) => t.tier));
  const candidates: number[] = [];
  for (let t = 1; t <= MAX_TIER; t++) if (present.has(t)) candidates.push(t);
  if (candidates.length === 0) return [1, rngState];

  const weights = candidates.map((t) => AMMO_DECAY ** (t - 1));
  const [idx, next] = weightedPick(rngState, weights);
  return [candidates[idx], next];
}

function pickLowTier(rngState: number): [number, number] {
  const weights: number[] = [];
  for (let t = 1; t <= DESCEND_MAX_TIER; t++) weights.push(AMMO_DECAY ** (t - 1));
  const [idx, next] = weightedPick(rngState, weights);
  return [idx + 1, next];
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
    const [tier, next] = pickLowTier(rng);
    rng = next;
    out.push({ id: id++, tier, r, c });
  }
  return [out, id, rng];
}
