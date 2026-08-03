import { buildOccupancy } from './board';
import { cellKey, neighbors } from './hex';
import type { Tile } from './types';

/**
 * 아이템이 터졌을 때 함께 사라지는 타일들.
 *
 * `tiles`는 이미 사라진 것들이 빠진 현재 보드여야 한다.
 * 그래야 연쇄가 같은 타일을 두 번 세지 않는다.
 * 터진 타일 자신은 결과에 넣지 않는다 — 이미 없어진 상태로 들어온다.
 */
export function blastTargets(tiles: Tile[], parity: 0 | 1, source: Tile): Tile[] {
  switch (source.item) {
    case 'bomb': {
      const occ = buildOccupancy(tiles);
      const out: Tile[] = [];
      for (const n of neighbors(source, parity)) {
        const t = occ.get(cellKey(n));
        if (t) out.push(t);
      }
      return out;
    }

    case 'line':
      return tiles.filter((t) => t.r === source.r);

    case 'color':
      return tiles.filter((t) => t.color === source.color);

    default:
      return [];
  }
}
