import { describe, expect, it } from 'vitest';
import { findMatchPreview } from './match';
import type { Tile } from './types';

describe('match findMatchPreview', () => {
  it('같은 색이 인접해 MIN_MATCH 이상이 되면 터질 기존 타일만 반환한다', () => {
    const tiles: Tile[] = [
      { id: 1, color: 2, r: 0, c: 3 },
      { id: 2, color: 2, r: 0, c: 4 },
      { id: 3, color: 5, r: 0, c: 5 },
    ];
    const preview = findMatchPreview(tiles, { r: 1, c: 3 }, 2, 0);

    expect(preview.map((t) => t.id).sort((a, b) => a - b)).toEqual([1, 2]);
    expect(tiles).toHaveLength(3);
  });

  it('같은 색이 인접하지 않으면 빈 배열을 반환한다', () => {
    const tiles: Tile[] = [
      { id: 1, color: 3, r: 0, c: 4 },
      { id: 2, color: 5, r: 0, c: 5 },
    ];
    expect(findMatchPreview(tiles, { r: 1, c: 4 }, 1, 0)).toEqual([]);
  });

  it('이미 차 있는 셀을 지정하면 빈 배열을 반환한다', () => {
    const tiles: Tile[] = [{ id: 1, color: 2, r: 0, c: 4 }];
    expect(findMatchPreview(tiles, { r: 0, c: 4 }, 2, 0)).toEqual([]);
  });

  it('rowParity에 따라 올바른 인접 셀을 판정한다', () => {
    const tiles: Tile[] = [{ id: 1, color: 4, r: 0, c: 2 }];
    // parity 0에서 (1, 1)의 이웃은 (0, 1), (0, 2)
    expect(findMatchPreview(tiles, { r: 1, c: 1 }, 4, 0).map((t) => t.id)).toEqual([1]);
    // parity 1에서 (1, 1)의 이웃은 (0, 0), (0, 1)
    expect(findMatchPreview(tiles, { r: 1, c: 1 }, 4, 1)).toEqual([]);
  });
});
