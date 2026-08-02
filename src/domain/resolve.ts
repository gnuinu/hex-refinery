import {
  DEATH_ROW,
  INITIAL_ROWS,
  MIN_MATCH,
  SHOTS_PER_DESCENT,
} from '../config/balance';
import { buildOccupancy, maxRow } from './board';
import { findFloating } from './floating';
import { cellCenter } from './hex';
import { findGroup } from './match';
import { makeRow, pickAmmo } from './spawn';
import { clearScore, dropScore } from './score';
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
 *
 * 규칙은 하나다. 붙인 자리에서 같은 색이 MIN_MATCH개 이상 이어지면 전부 사라지고,
 * 그 결과 천장과 끊긴 덩어리는 통째로 떨어진다. 승급도 연쇄도 없다.
 */
export function applyShot(state: GameState, angle: number): ShotResult {
  if (state.status === 'over') return { state, phases: [] };

  const phases: Phase[] = [];
  let tiles = state.tiles;
  const parity = state.rowParity;
  let nextId = state.nextId;
  let score = state.score;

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
      const removedIds = new Set(group.map((t) => t.id));
      tiles = tiles.filter((t) => !removedIds.has(t.id));

      const gained = clearScore(group.length);
      score += gained;
      phases.push({
        kind: 'clear',
        removed: [...removedIds],
        color: attached.color,
        count: group.length,
        gained,
      });

      // 3) 밑동이 끊긴 덩어리 낙하
      const floating = findFloating(tiles, parity);
      if (floating.length > 0) {
        const ids = new Set(floating.map((t) => t.id));
        tiles = tiles.filter((t) => !ids.has(t.id));
        const dropped = dropScore(floating);
        score += dropped;
        phases.push({ kind: 'drop', ids: [...ids], gained: dropped });
      }
    }
  }

  // 4) 탄약 교대
  const [picked, rng] = pickAmmo(tiles, state.rngState);
  let out: GameState = {
    ...state,
    tiles,
    rowParity: parity,
    nextId,
    score,
    best: Math.max(state.best, score),
    current: state.next,
    next: picked,
    shotsFired: state.shotsFired + 1,
    rngState: rng,
  };

  // 5) 천장 하강
  if (out.shotsFired % SHOTS_PER_DESCENT === 0) {
    const d = descend(out);
    out = d.state;
    phases.push(d.phase);
  }

  // 6) 게임 오버
  if (maxRow(out.tiles) >= DEATH_ROW) {
    out = { ...out, status: 'over' };
    phases.push({ kind: 'gameover' });
  }

  return { state: out, phases };
}
