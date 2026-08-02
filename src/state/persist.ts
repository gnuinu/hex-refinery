import type { GameState } from '../domain/types';

/**
 * 타일이 등급(tier)에서 색(color)으로 바뀌면서 저장 형식이 달라졌다.
 * 옛 세션을 읽으면 색 없는 타일이 그려지므로 키를 올려 무시한다.
 */
const KEY_SESSION = 'refinery.session.v2';
const KEY_BEST = 'refinery.best.v1';

export function loadBest(): number {
  try {
    return Number(localStorage.getItem(KEY_BEST) ?? 0) || 0;
  } catch {
    return 0;
  }
}

export function saveBest(best: number): void {
  try {
    localStorage.setItem(KEY_BEST, String(best));
  } catch {
    /* 저장 실패는 무시 — 게임 진행에는 영향이 없다 */
  }
}

export function loadSession(): GameState | null {
  try {
    const raw = localStorage.getItem(KEY_SESSION);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as GameState;
    if (parsed.status !== 'playing') return null;
    if (!Array.isArray(parsed.tiles)) return null;
    if (parsed.tiles.some((t) => typeof t?.color !== 'number')) return null;
    return parsed;
  } catch {
    return null;
  }
}

export function saveSession(state: GameState): void {
  try {
    if (state.status === 'playing') {
      localStorage.setItem(KEY_SESSION, JSON.stringify(state));
    } else {
      localStorage.removeItem(KEY_SESSION);
    }
  } catch {
    /* noop */
  }
}
