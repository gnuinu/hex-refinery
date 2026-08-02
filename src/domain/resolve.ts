import {
  DEATH_ROW,
  INITIAL_ROWS,
  RECOVER_DROPPED_AMMO,
  MAX_TIER,
  MIN_MATCH,
  SHOTS_PER_DESCENT,
} from '../config/balance';
import { buildOccupancy, maxRow } from './board';
import { findFloating } from './floating';
import { findGroup } from './match';
import { makeRow, pickAmmo } from './spawn';
import { clearScore, dropScore } from './score';
import { traceShot } from './trajectory';
import type { Cell, GameState, Phase, ShotResult, Tile } from './types';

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
    score: 0,
    best,
    status: 'playing',
    rngState: r2,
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
 */
export function applyShot(state: GameState, angle: number): ShotResult {
  if (state.status === 'over') return { state, phases: [] };

  const phases: Phase[] = [];
  let tiles = state.tiles;
  let parity = state.rowParity;
  let nextId = state.nextId;
  let score = state.score;
  /** 이번 턴에 떨어진 타일 중 최고 등급. 다음 탄약으로 회수된다. */
  let recovered = 0;

  const trace = traceShot(tiles, parity, angle);
  phases.push({ kind: 'travel', path: trace.path, tier: state.current });

  if (trace.cell === null) {
    phases.push({ kind: 'miss' });
  } else {
    // 1) 부착
    let impact: Cell = trace.cell;
    const attached: Tile = { id: nextId++, tier: state.current, r: impact.r, c: impact.c };
    tiles = [...tiles, attached];
    phases.push({ kind: 'attach', tile: attached });

    // 2) 매치 → 승급 → 연쇄
    let chain = 0;
    for (;;) {
      const occ = buildOccupancy(tiles);
      const group = findGroup(occ, impact, parity);
      if (group.length < MIN_MATCH) break;

      const tier = group[0].tier;
      const removedIds = new Set(group.map((t) => t.id));
      tiles = tiles.filter((t) => !removedIds.has(t.id));

      let promoted: Tile | null = null;
      if (tier < MAX_TIER) {
        promoted = { id: nextId++, tier: tier + 1, r: impact.r, c: impact.c };
        tiles = [...tiles, promoted];
      }

      const gained = clearScore(tier, group.length, chain);
      score += gained;
      phases.push({
        kind: 'clear',
        removed: [...removedIds],
        promoted,
        tier,
        chain,
        gained,
      });

      // 3) 밑동이 끊긴 덩어리 낙하
      const floating = findFloating(tiles, parity);
      if (floating.length > 0) {
        const ids = new Set(floating.map((t) => t.id));
        tiles = tiles.filter((t) => !ids.has(t.id));
        for (const f of floating) if (f.tier > recovered) recovered = f.tier;
        const dropped = dropScore(floating);
        score += dropped;
        phases.push({ kind: 'drop', ids: [...ids], gained: dropped });
      }

      if (!promoted || !tiles.some((t) => t.id === promoted!.id)) break;
      impact = { r: promoted.r, c: promoted.c };
      chain++;
    }
  }

  // 4) 탄약 교대 (회수 훅 우선)
  const [picked, rng] = pickAmmo(tiles, state.rngState);
  const newNext = RECOVER_DROPPED_AMMO && recovered > 0 ? recovered : picked;
  let out: GameState = {
    ...state,
    tiles,
    rowParity: parity,
    nextId,
    score,
    best: Math.max(state.best, score),
    current: state.next,
    next: newNext,
    shotsFired: state.shotsFired + 1,
    rngState: rng,
  };

  // 5) 천장 하강
  if (out.shotsFired % SHOTS_PER_DESCENT === 0) {
    const d = descend(out);
    out = d.state;
    phases.push(d.phase);
    parity = out.rowParity;
  }

  // 6) 게임 오버
  if (maxRow(out.tiles) >= DEATH_ROW) {
    out = { ...out, status: 'over' };
    phases.push({ kind: 'gameover' });
  }

  return { state: out, phases };
}
