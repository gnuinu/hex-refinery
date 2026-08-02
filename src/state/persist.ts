import type { GameState } from '../domain/types';

const KEY_SESSION = 'refinery.session.v1';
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
    return parsed.status === 'playing' ? parsed : null;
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
