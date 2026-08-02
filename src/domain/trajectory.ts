import {
  BOARD_W,
  CANNON,
  HIT_DIST,
  TILE_R,
  TRACE_STEP,
} from '../config/balance';
import { buildOccupancy, emptyNeighbors, type Occupancy } from './board';
import { cellCenter, cellKey, dist2, inBounds, neighbors, pointToCell, rowWidth } from './hex';
import type { Cell, Point, Tile } from './types';

export interface TraceResult {
  /** 애니메이션용 꺾인 점들(시작 · 반사점들 · 도착). */
  path: Point[];
  /** 부착될 셀. 부착 불가(빈 칸 없음)면 null. */
  cell: Cell | null;
}

const HIT_DIST2 = HIT_DIST * HIT_DIST;
const MAX_STEPS = 4000;

/** 해당 점 주변에 이미 붙어 있는 타일이 있으면 반환. */
function collidingTile(occ: Occupancy, p: Point, parity: 0 | 1): Tile | null {
  const base = pointToCell(p, parity);
  const around: Cell[] = [base, ...neighbors(base, parity)];
  let best: Tile | null = null;
  let bestD = HIT_DIST2;

  for (const cell of around) {
    const t = occ.get(cellKey(cell));
    if (!t) continue;
    const d = dist2(p, cellCenter(t, parity));
    if (d < bestD) {
      bestD = d;
      best = t;
    }
  }
  return best;
}

/** 후보 셀 중 기준점에 가장 가까운 것. */
function nearestCell(candidates: Cell[], p: Point, parity: 0 | 1): Cell | null {
  let best: Cell | null = null;
  let bestD = Infinity;
  for (const c of candidates) {
    const d = dist2(p, cellCenter(c, parity));
    if (d < bestD) {
      bestD = d;
      best = c;
    }
  }
  return best;
}

/**
 * 발사각(라디안, 0 = 오른쪽 / π/2 = 정면 위)으로 탄을 쏘고 부착 셀을 구한다.
 * maxBounces를 낮추면 조준 보조선용 부분 궤적이 된다.
 */
export function traceShot(
  tiles: Tile[],
  parity: 0 | 1,
  angle: number,
  maxBounces = Infinity,
): TraceResult {
  const occ = buildOccupancy(tiles);
  const dir = { x: Math.cos(angle), y: -Math.sin(angle) };
  const path: Point[] = [{ ...CANNON }];

  let p: Point = { ...CANNON };
  let bounces = 0;

  for (let step = 0; step < MAX_STEPS; step++) {
    const nx = p.x + dir.x * TRACE_STEP;
    const ny = p.y + dir.y * TRACE_STEP;

    // 좌우 벽 반사
    if (nx < TILE_R || nx > BOARD_W - TILE_R) {
      if (bounces >= maxBounces) {
        path.push({ ...p });
        return { path, cell: null };
      }
      dir.x = -dir.x;
      bounces++;
      path.push({ x: nx < TILE_R ? TILE_R : BOARD_W - TILE_R, y: ny });
      p = { x: nx < TILE_R ? TILE_R : BOARD_W - TILE_R, y: ny };
      continue;
    }

    const next: Point = { x: nx, y: ny };

    // 천장 도달
    if (next.y <= TILE_R) {
      path.push(next);
      const row0: Cell[] = [];
      for (let c = 0; c < rowWidth(0, parity); c++) {
        const cell = { r: 0, c };
        if (!occ.has(cellKey(cell))) row0.push(cell);
      }
      return { path, cell: nearestCell(row0, next, parity) };
    }

    // 기존 타일과 충돌
    const hit = collidingTile(occ, next, parity);
    if (hit) {
      path.push({ ...p });
      const candidates = emptyNeighbors(occ, hit, parity).filter((c) => inBounds(c, parity));
      const direct = pointToCell(p, parity);
      if (inBounds(direct, parity) && !occ.has(cellKey(direct))) candidates.push(direct);
      return { path, cell: nearestCell(candidates, p, parity) };
    }

    p = next;
  }

  path.push({ ...p });
  return { path, cell: null };
}

/** 조준 보조선. 실제 발사와 같은 물리를 쓰되 반사 횟수만 제한한다. */
export function aimGuide(
  tiles: Tile[],
  parity: 0 | 1,
  angle: number,
  maxBounces: number,
): TraceResult {
  return traceShot(tiles, parity, angle, maxBounces);
}
