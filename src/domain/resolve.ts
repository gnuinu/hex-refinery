import {
  DEATH_ROW,
  INITIAL_ROWS,
  MIN_MATCH,
  SHOTS_PER_DESCENT,
} from '../config/balance';
import { buildOccupancy, maxRow } from './board';
import { findFloating } from './floating';
import { cellCenter } from './hex';
import { blastTargets } from './items';
import { findGroup } from './match';
import { makeRow, pickAmmo } from './spawn';
import { clearScore, comboMultiplier, dropScore, itemScore } from './score';
import { traceShot } from './trajectory';
import type { GameState, Phase, ShotResult, Tile } from './types';

export function createGame(seed: number, best = 0): GameState {
  let rng = seed | 0;
  let id = 1;
  let tiles: Tile[] = [];

  for (let r = 0; r < INITIAL_ROWS; r++) {
    const [row, nextId, nextRng] = makeRow(r, 0, id, rng);
    tiles = tiles.concat(row);
    id = nextId;
    rng = nextRng;
  }

  const [current, r1] = pickAmmo(tiles, rng);
  const [next, r2] = pickAmmo(tiles, r1);

  return {
    tiles,
    rowParity: 0,
    nextId: id,
    current,
    next,
    shotsFired: 0,
    combo: 0,
    score: 0,
    best,
    status: 'playing',
    rngState: r2,
  };
}

/** 현재 탄과 다음 탄을 교체한다. 순수 함수. */
export function swapAmmo(state: GameState): GameState {
  if (state.status !== 'playing') return state;
  if (state.current === state.next) return state;
  return {
    ...state,
    current: state.next,
    next: state.current,
  };
}

/** 천장을 한 줄 내린다. 기존 타일이 모두 한 행 내려가고 패리티가 뒤집힌다. */
function descend(state: GameState): { state: GameState; phase: Phase } {
  const parity: 0 | 1 = state.rowParity === 0 ? 1 : 0;
  const shifted = state.tiles.map((t) => ({ ...t, r: t.r + 1 }));
  const [added, nextId, rng] = makeRow(0, parity, state.nextId, state.rngState);

  return {
    state: {
      ...state,
      tiles: [...added, ...shifted],
      rowParity: parity,
      nextId,
      rngState: rng,
    },
    phase: { kind: 'descend', added },
  };
}

/**
 * 한 발을 쏜다. 순수 함수 — 새 state와 재생용 Phase 로그를 돌려준다.
 * angle: 라디안. 0 = 오른쪽, π/2 = 정면 위.
 *
 * 붙인 자리에서 같은 색이 MIN_MATCH개 이상 이어지면 전부 사라진다.
 * 그중 아이템을 지닌 타일이 있으면 차례로 터지고, 그 폭발이 또 다른 아이템을
 * 건드리면 계속 이어진다. 마지막으로 천장과 끊긴 덩어리가 통째로 떨어진다.
 */
export function applyShot(state: GameState, angle: number): ShotResult {
  if (state.status === 'over') return { state, phases: [] };

  const phases: Phase[] = [];
  let tiles = state.tiles;
  const parity = state.rowParity;
  let nextId = state.nextId;
  let score = state.score;
  /** 이번 발로 하나라도 지웠는가. 못 지우면 콤보가 끊긴다. */
  let cleared = false;
  let combo = state.combo;

  const trace = traceShot(tiles, parity, angle);

  if (trace.cell === null) {
    phases.push({ kind: 'travel', path: trace.path, color: state.current });
    phases.push({ kind: 'miss' });
  } else {
    const impact = trace.cell;

    // 탄이 멈추는 지점을 부착 셀의 중심으로 맞춘다.
    // 이게 없으면 마지막 프레임에서 탄이 사라지고 타일이 옆 칸에 나타나 튄다.
    const landing = cellCenter(impact, parity);
    phases.push({ kind: 'travel', path: [...trace.path, landing], color: state.current });

    // 1) 부착
    const attached: Tile = { id: nextId++, color: state.current, r: impact.r, c: impact.c };
    tiles = [...tiles, attached];
    phases.push({ kind: 'attach', tile: attached });

    // 2) 같은 색 덩어리 소멸
    const group = findGroup(buildOccupancy(tiles), impact, parity);
    if (group.length >= MIN_MATCH) {
      cleared = true;
      combo = state.combo + 1;
      const mult = comboMultiplier(combo);

      const removedIds = new Set(group.map((t) => t.id));
      tiles = tiles.filter((t) => !removedIds.has(t.id));

      const gained = Math.round(clearScore(group.length) * mult);
      score += gained;
      phases.push({
        kind: 'clear',
        removed: [...removedIds],
        color: attached.color,
        count: group.length,
        gained,
        combo,
      });

      // 3) 아이템 연쇄.
      // 터진 자리에서 또 아이템이 나오면 큐에 밀어 넣어 계속 이어간다.
      // 이미 사라진 타일은 tiles에서 빠져 있으므로 두 번 세지 않는다.
      const queue: Tile[] = group.filter((t) => t.item !== undefined);
      while (queue.length > 0) {
        const source = queue.shift()!;
        const targets = blastTargets(tiles, parity, source);
        const ids = new Set(targets.map((t) => t.id));
        tiles = tiles.filter((t) => !ids.has(t.id));

        const blasted = Math.round(itemScore(targets.length) * mult);
        score += blasted;
        phases.push({
          kind: 'item',
          item: source.item!,
          origin: { r: source.r, c: source.c },
          removed: [...ids],
          gained: blasted,
        });

        for (const t of targets) if (t.item !== undefined) queue.push(t);
      }

      // 4) 밑동이 끊긴 덩어리 낙하
      const floating = findFloating(tiles, parity);
      if (floating.length > 0) {
        const ids = new Set(floating.map((t) => t.id));
        tiles = tiles.filter((t) => !ids.has(t.id));
        const dropped = Math.round(dropScore(floating) * mult);
        score += dropped;
        phases.push({ kind: 'drop', ids: [...ids], gained: dropped });
      }

      // 5) 올클리어 — 보드의 모든 타일을 비웠다.
      if (tiles.length === 0) {
        phases.push({ kind: 'allclear' });
      }
    }
  }

  // 헛친 발은 콤보를 끊는다.
  if (!cleared) combo = 0;

  // 5) 탄약 교대
  let rng = state.rngState;
  let nextCurrent = state.next;
  if (tiles.length > 0 && !tiles.some((t) => t.color === nextCurrent)) {
    [nextCurrent, rng] = pickAmmo(tiles, rng);
  }
  const [picked, nextRng] = pickAmmo(tiles, rng);
  let out: GameState = {
    ...state,
    tiles,
    rowParity: parity,
    nextId,
    combo,
    score,
    best: Math.max(state.best, score),
    current: nextCurrent,
    next: picked,
    shotsFired: state.shotsFired + 1,
    rngState: nextRng,
  };

  // 6) 천장 하강
  if (out.shotsFired % SHOTS_PER_DESCENT === 0) {
    const d = descend(out);
    out = d.state;
    phases.push(d.phase);
  }

  // 7) 게임 오버
  if (maxRow(out.tiles) >= DEATH_ROW) {
    out = { ...out, status: 'over' };
    phases.push({ kind: 'gameover' });
  }

  return { state: out, phases };
}
