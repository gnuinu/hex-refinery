import { describe, expect, it } from 'vitest';
import { DEATH_ROW, REFILL_ROWS, SHOTS_PER_DESCENT } from '../config/balance';
import { applyShot, createGame, fillIfEmpty, swapAmmo } from './resolve';
import type { GameState, Tile } from './types';

function makeState(overrides: Partial<GameState> = {}): GameState {
  return {
    tiles: [],
    rowParity: 0,
    nextId: 100,
    current: 1,
    next: 2,
    shotsFired: 0,
    combo: 0,
    score: 0,
    best: 0,
    status: 'playing',
    rngState: 12345,
    ...overrides,
  };
}

describe('resolve applyShot', () => {
  it('createGame은 일관된 초기 상태를 만든다', () => {
    const s = createGame(42, 500);
    expect(s.status).toBe('playing');
    expect(s.best).toBe(500);
    expect(s.shotsFired).toBe(0);
    expect(s.tiles.length).toBeGreaterThan(0);
    expect(s.tiles.some((t) => t.color === s.current)).toBe(true);
    expect(s.tiles.some((t) => t.color === s.next)).toBe(true);
  });

  it('같은 색 2개 이상이 붙으면 소멸하고 점수와 콤보가 오른다', () => {
    const tiles: Tile[] = [
      { id: 1, color: 1, r: 0, c: 4 },
      { id: 2, color: 3, r: 0, c: 0 },
    ];
    const s = makeState({ tiles, current: 1, next: 3 });
    const { state, phases } = applyShot(s, Math.PI / 2);

    expect(phases.some((p) => p.kind === 'clear')).toBe(true);
    expect(state.score).toBeGreaterThan(0);
    expect(state.combo).toBe(1);
    expect(state.tiles.some((t) => t.id === 1)).toBe(false);
    expect(state.tiles.some((t) => t.id === 2)).toBe(true);
  });

  it('last remaining color가 사라져 next가 보드에 없는 색이 되면 current를 재선정한다', () => {
    const tiles: Tile[] = [
      { id: 1, color: 2, r: 0, c: 4 },
      { id: 2, color: 3, r: 0, c: 0 },
    ];
    const s = makeState({ tiles, current: 2, next: 2 });
    const { state } = applyShot(s, Math.PI / 2);

    expect(state.tiles.length).toBeGreaterThan(0);
    expect(state.tiles.some((t) => t.color === state.current)).toBe(true);
    expect(state.current).toBe(3);
    expect(state.next).toBe(3);
  });

  it('천장과 연결이 끊긴 덩어리는 drop phase로 낙하한다', () => {
    const tiles: Tile[] = [
      { id: 1, color: 1, r: 0, c: 4 },
      { id: 2, color: 1, r: 0, c: 5 },
      { id: 3, color: 2, r: 1, c: 5 },
      { id: 4, color: 3, r: 0, c: 0 },
    ];
    const s = makeState({ tiles, current: 1, next: 3 });
    const { state, phases } = applyShot(s, Math.PI / 2);

    const dropPhase = phases.find((p) => p.kind === 'drop');
    expect(dropPhase).toBeDefined();
    expect(state.tiles.some((t) => t.id === 3)).toBe(false);
  });

  it('SHOTS_PER_DESCENT 발마다 천장이 내려오며 rowParity가 뒤집힌다', () => {
    const tiles: Tile[] = [{ id: 1, color: 3, r: 0, c: 0 }];
    const s = makeState({
      tiles,
      current: 1,
      next: 3,
      shotsFired: SHOTS_PER_DESCENT - 1,
      rowParity: 0,
    });
    const { state, phases } = applyShot(s, Math.PI / 2);

    expect(phases.some((p) => p.kind === 'descend')).toBe(true);
    expect(state.rowParity).toBe(1);
    expect(state.shotsFired).toBe(SHOTS_PER_DESCENT);
  });

  it('보드의 모든 타일을 비우면 allclear 뒤에 새 줄이 바로 깔린다', () => {
    const tiles: Tile[] = [{ id: 1, color: 1, r: 0, c: 4 }];
    const s = makeState({ tiles, current: 1, next: 1 });
    const { state, phases } = applyShot(s, Math.PI / 2);

    const kinds = phases.map((p) => p.kind);
    expect(kinds.slice(-2)).toEqual(['allclear', 'refill']);
    expect(new Set(state.tiles.map((t) => t.r)).size).toBe(REFILL_ROWS);
    expect(new Set(state.tiles.map((t) => t.id)).size).toBe(state.tiles.length);
    expect(state.tiles.some((t) => t.color === state.current)).toBe(true);
    expect(state.tiles.some((t) => t.color === state.next)).toBe(true);
    expect(state.status).toBe('playing');
  });

  it('새 줄이 깔린 발에는 천장이 또 내려오지 않는다', () => {
    const tiles: Tile[] = [{ id: 1, color: 1, r: 0, c: 4 }];
    const s = makeState({ tiles, current: 1, next: 1, shotsFired: SHOTS_PER_DESCENT - 1 });
    const { state, phases } = applyShot(s, Math.PI / 2);

    expect(phases.some((p) => p.kind === 'refill')).toBe(true);
    expect(phases.some((p) => p.kind === 'descend')).toBe(false);
    expect(state.rowParity).toBe(0);
  });

  it('빈 보드로 저장된 판은 이어할 때 새 줄을 깐다', () => {
    const filled = fillIfEmpty(makeState({ score: 900, rowParity: 1 }));
    expect(new Set(filled.tiles.map((t) => t.r)).size).toBe(REFILL_ROWS);
    expect(filled.score).toBe(900);
    expect(filled.rowParity).toBe(1);

    const running = createGame(7);
    expect(fillIfEmpty(running)).toBe(running);
  });

  it('DEATH_ROW 이상에 타일이 남으면 gameover 상태가 된다', () => {
    const tiles: Tile[] = [{ id: 1, color: 2, r: DEATH_ROW - 1, c: 4 }];
    const s = makeState({ tiles, current: 1, next: 2 });
    const { state, phases } = applyShot(s, Math.PI / 2);

    expect(state.status).toBe('over');
    expect(phases.some((p) => p.kind === 'gameover')).toBe(true);
    expect(applyShot(state, Math.PI / 2).phases).toEqual([]);
  });
});

describe('resolve swapAmmo', () => {
  it('진행 중이고 색이 다르면 current와 next를 교체한다', () => {
    const s = makeState({ current: 1, next: 3 });
    const swapped = swapAmmo(s);

    expect(swapped.current).toBe(3);
    expect(swapped.next).toBe(1);
    expect(swapped.shotsFired).toBe(s.shotsFired);
  });

  it('같은 색이거나 게임 종료 상태에서는 상태를 그대로 유지한다', () => {
    const same = makeState({ current: 2, next: 2 });
    expect(swapAmmo(same)).toBe(same);

    const over = makeState({ current: 1, next: 3, status: 'over' });
    expect(swapAmmo(over)).toBe(over);
  });
});
