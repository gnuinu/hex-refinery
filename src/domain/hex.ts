import { COLS, ROW_H, TILE_D, TILE_R } from '../config/balance';
import type { Cell, Point } from './types';

/**
 * 육각 배치를 offset 좌표로 다룬다.
 * 오프셋 행은 반 칸(TILE_R) 오른쪽으로 밀리고, 그만큼 칸이 하나 적다.
 *
 *   row 0 (비오프셋): ( )( )( )( )( )( )( )( )( )   COLS개
 *   row 1 (오프셋)  :   ( )( )( )( )( )( )( )( )     COLS-1개
 *
 * rowParity는 "row 0이 오프셋인지"를 뜻한다. 천장이 내려오면 뒤집힌다.
 */
export const isOffsetRow = (r: number, parity: 0 | 1): boolean =>
  (((r + parity) % 2) + 2) % 2 === 1;

export const rowWidth = (r: number, parity: 0 | 1): number =>
  isOffsetRow(r, parity) ? COLS - 1 : COLS;

export const inBounds = (cell: Cell, parity: 0 | 1): boolean =>
  cell.r >= 0 && cell.c >= 0 && cell.c < rowWidth(cell.r, parity);

export const key = (r: number, c: number): string => `${r},${c}`;
export const cellKey = (cell: Cell): string => key(cell.r, cell.c);

/** 비오프셋 행 기준 이웃 델타. 위/아래 행이 왼쪽으로 반 칸 어긋나 있다. */
const NEIGHBORS_EVEN: ReadonlyArray<readonly [number, number]> = [
  [0, -1], [0, 1],
  [-1, -1], [-1, 0],
  [1, -1], [1, 0],
];

/** 오프셋 행 기준 이웃 델타. 위/아래 행이 오른쪽으로 반 칸 어긋나 있다. */
const NEIGHBORS_ODD: ReadonlyArray<readonly [number, number]> = [
  [0, -1], [0, 1],
  [-1, 0], [-1, 1],
  [1, 0], [1, 1],
];

/** 경계 안쪽 이웃 6칸(가장자리는 그보다 적다). */
export function neighbors(cell: Cell, parity: 0 | 1): Cell[] {
  const deltas = isOffsetRow(cell.r, parity) ? NEIGHBORS_ODD : NEIGHBORS_EVEN;
  const out: Cell[] = [];
  for (const [dr, dc] of deltas) {
    const n = { r: cell.r + dr, c: cell.c + dc };
    if (inBounds(n, parity)) out.push(n);
  }
  return out;
}

/** 셀 중심의 논리 좌표. */
export function cellCenter(cell: Cell, parity: 0 | 1): Point {
  const offset = isOffsetRow(cell.r, parity) ? TILE_R : 0;
  return {
    x: cell.c * TILE_D + TILE_R + offset,
    y: cell.r * ROW_H + TILE_R,
  };
}

/** 임의의 점에서 가장 가까운 셀. 경계 밖일 수 있으므로 호출부에서 검증한다. */
export function pointToCell(p: Point, parity: 0 | 1): Cell {
  const r = Math.round((p.y - TILE_R) / ROW_H);
  const offset = isOffsetRow(r, parity) ? TILE_R : 0;
  const c = Math.round((p.x - TILE_R - offset) / TILE_D);
  return { r, c };
}

export const dist2 = (a: Point, b: Point): number => {
  const dx = a.x - b.x;
  const dy = a.y - b.y;
  return dx * dx + dy * dy;
};
