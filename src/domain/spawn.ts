import {
  COLOR_COUNT,
  COLOR_RUN_MAX,
  COLOR_RUN_MIN,
  ITEM_CHANCE,
  ITEM_TABLE,
} from '../config/balance';

import { rowWidth } from './hex';
import { nextRandom, randomInt, weightedPick } from './rng';
import type { ItemKind, Tile } from './types';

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

/** 아이템을 지닐지 굴린다. 대부분은 아무것도 나오지 않는다. */
function rollItem(rngState: number): [item: ItemKind | undefined, next: number] {
  const [v, r1] = nextRandom(rngState);
  if (v >= ITEM_CHANCE) return [undefined, r1];

  const [idx, r2] = weightedPick(
    r1,
    ITEM_TABLE.map((e) => e.weight),
  );
  return [ITEM_TABLE[idx].kind, r2];
}

/**
 * 천장에 붙일 새 행 한 줄.
 * 색은 칸마다 새로 뽑지 않고 COLOR_RUN_MIN~MAX개씩 이어 붙인다.
 */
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

  let color = 0;
  let runLeft = 0;

  for (let c = 0; c < width; c++) {
    if (runLeft === 0) {
      const [picked, r1] = anyColor(rng);
      const [span, r2] = randomInt(r1, COLOR_RUN_MAX - COLOR_RUN_MIN + 1);
      color = picked;
      runLeft = COLOR_RUN_MIN + span;
      rng = r2;
    }
    runLeft--;

    const [item, r3] = rollItem(rng);
    rng = r3;
    out.push(item ? { id: id++, color, r, c, item } : { id: id++, color, r, c });
  }

  return [out, id, rng];
}
