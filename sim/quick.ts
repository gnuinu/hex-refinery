import { applyShot, createGame } from '../src/domain/resolve';
import { maxRow } from '../src/domain/board';
import { MAX_ANGLE, MIN_ANGLE } from '../src/config/balance';
import type { GameState } from '../src/domain/types';

/** 탐욕 봇: 점수는 챙기되 보드가 내려오는 것을 더 크게 싫어한다. */
function choose(s: GameState, k = 24): number {
  let ba = Math.PI / 2, bv = -1e9;
  for (let i = 0; i < k; i++) {
    const a = MIN_ANGLE + ((MAX_ANGLE - MIN_ANGLE) * (i + 0.5)) / k;
    const af = applyShot(s, a).state;
    const v = (af.score - s.score) - maxRow(af.tiles) * 12 - af.tiles.length * 2;
    if (v > bv) { bv = v; ba = a; }
  }
  return ba;
}

const N = Number(process.argv[2] ?? 8);
const CAP = 400;
const rows: number[] = [];

for (let g = 0; g < N; g++) {
  let s = createGame(g * 7919 + 13), n = 0, peak = 0, topCombo = 0, items = 0;
  while (s.status === 'playing' && n < CAP) {
    const before = s.tiles.filter((t) => t.item !== undefined).length;
    s = applyShot(s, choose(s)).state;
    const after = s.tiles.filter((t) => t.item !== undefined).length;
    if (after < before) items += before - after;
    peak = Math.max(peak, maxRow(s.tiles));
    topCombo = Math.max(topCombo, s.combo);
    n++;
  }
  rows.push(n);
  const per = n > 0 ? Math.round(s.score / n) : 0;
  console.log(
    `game ${g}  shots=${n}  score=${s.score}  score/shot=${per}  ` +
      `tiles=${s.tiles.length}  peakRow=${peak}  maxCombo=${topCombo}  items=${items}  status=${s.status}`,
  );
}

const avg = Math.round(rows.reduce((a, b) => a + b, 0) / rows.length);
const survived = rows.filter((n) => n >= CAP).length;
console.log(`\n평균 ${avg}발 · 상한(${CAP}발)까지 생존 ${survived}/${N}판`);
