import { describe, expect, it } from 'vitest';
import { BOARD_W, MAX_ANGLE, MIN_ANGLE, TILE_R } from '../config/balance';
import { aimGuide, traceShot } from './trajectory';
import type { Tile } from './types';

describe('trajectory 궤적 추적', () => {
  it('빈 보드에서 정면 위로 쏘면 천장 row 0 중앙에 부착된다', () => {
    const res = traceShot([], 0, Math.PI / 2);
    expect(res.cell).not.toBeNull();
    expect(res.cell?.r).toBe(0);
    expect(res.cell?.c).toBe(4);
    expect(res.path.length).toBeGreaterThanOrEqual(2);
    expect(res.path[res.path.length - 1].y).toBeLessThanOrEqual(TILE_R + 1e-6);
  });

  it('낮은 각도로 쏘면 좌우 벽에서 반사해 천장에 도달한다', () => {
    const resRight = traceShot([], 0, MIN_ANGLE + 0.05);
    expect(resRight.cell).not.toBeNull();
    expect(resRight.cell?.r).toBe(0);
    // 최소 한 번 이상 오른쪽 벽(BOARD_W - TILE_R)을 터치한다.
    expect(resRight.path.some((p) => Math.abs(p.x - (BOARD_W - TILE_R)) < 1e-6)).toBe(true);

    const resLeft = traceShot([], 0, MAX_ANGLE - 0.05);
    expect(resLeft.cell).not.toBeNull();
    expect(resLeft.cell?.r).toBe(0);
    expect(resLeft.path.some((p) => Math.abs(p.x - TILE_R) < 1e-6)).toBe(true);
  });

  it('aimGuide는 maxBounces를 넘으면 벽에서 끊고 cell을 null로 반환한다', () => {
    const res = aimGuide([], 0, MIN_ANGLE, 0);
    expect(res.cell).toBeNull();
    expect(res.path).toHaveLength(2);
  });

  it('기존 타일과 충돌하면 빈 인접 셀에 부착된다', () => {
    const tiles: Tile[] = [{ id: 1, color: 1, r: 0, c: 4 }];
    const res = traceShot(tiles, 0, Math.PI / 2);
    expect(res.cell).not.toBeNull();
    expect(res.cell).not.toEqual({ r: 0, c: 4 });
    expect(res.cell!.r).toBeGreaterThanOrEqual(0);
  });
});
