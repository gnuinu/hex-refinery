import { describe, expect, it } from 'vitest';
import { COLS, ROW_H, TILE_D, TILE_R } from '../config/balance';
import {
  cellCenter,
  inBounds,
  isOffsetRow,
  neighbors,
  pointToCell,
  rowWidth,
} from './hex';

describe('hex 좌표계', () => {
  it('rowParity에 따라 오프셋 행과 행 폭이 바뀐다', () => {
    expect(isOffsetRow(0, 0)).toBe(false);
    expect(isOffsetRow(1, 0)).toBe(true);
    expect(rowWidth(0, 0)).toBe(COLS);
    expect(rowWidth(1, 0)).toBe(COLS - 1);

    expect(isOffsetRow(0, 1)).toBe(true);
    expect(isOffsetRow(1, 1)).toBe(false);
    expect(rowWidth(0, 1)).toBe(COLS - 1);
    expect(rowWidth(1, 1)).toBe(COLS);
  });

  it('내부 셀은 parity와 무관하게 6개의 이웃을 갖고 모든 이웃이 경계 안에 있다', () => {
    for (const parity of [0, 1] as const) {
      const center = { r: 3, c: 3 };
      const ns = neighbors(center, parity);
      expect(ns).toHaveLength(6);
      for (const n of ns) {
        expect(inBounds(n, parity)).toBe(true);
        // 역방향 이웃 관계가 성립해야 한다.
        expect(neighbors(n, parity)).toContainEqual(center);
      }
    }
  });

  it('cellCenter와 pointToCell이 왕복 일치한다', () => {
    for (const parity of [0, 1] as const) {
      for (let r = 0; r < 6; r++) {
        for (let c = 0; c < rowWidth(r, parity); c++) {
          const p = cellCenter({ r, c }, parity);
          expect(pointToCell(p, parity)).toEqual({ r, c });
        }
      }
    }
  });

  it('오프셋 행 중심 x는 비오프셋 행보다 TILE_R만큼 밀리고 행 간격은 ROW_H다', () => {
    const p0 = cellCenter({ r: 0, c: 0 }, 0);
    const p1 = cellCenter({ r: 1, c: 0 }, 0);
    expect(p0).toEqual({ x: TILE_R, y: TILE_R });
    expect(p1.x - p0.x).toBeCloseTo(TILE_R);
    expect(p1.y - p0.y).toBeCloseTo(ROW_H);
    expect(cellCenter({ r: 0, c: 1 }, 0).x - p0.x).toBeCloseTo(TILE_D);
  });
});
