import { applyShot, createGame } from '../src/domain/resolve';
import { maxRow, maxTier } from '../src/domain/board';
import type { GameState } from '../src/domain/types';

function choose(s: GameState, k = 20): number {
  let ba = Math.PI / 2, bv = -1e9;
  for (let i = 0; i < k; i++) {
    const a = (Math.PI * (i + 0.5)) / k;
    const af = applyShot(s, a).state;
    const v = (af.score - s.score) - maxRow(af.tiles) * 12;
    if (v > bv) { bv = v; ba = a; }
  }
  return ba;
}
const N = Number(process.argv[2] ?? 8);
for (let g = 0; g < N; g++) {
  let s = createGame(g * 7919 + 13), n = 0, top = 0;
  while (s.status === 'playing' && n < 400) {
    s = applyShot(s, choose(s)).state;
    top = Math.max(top, maxTier(s.tiles));
    n++;
  }
  console.log(`game ${g}  shots=${n}  score=${s.score}  topTier=${top}  status=${s.status}`);
}
