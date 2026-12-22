import type { GameState } from '../domain/types';

/**
 * 저장 형식이 바뀔 때마다 키를 올린다. 옛 세션을 그대로 읽으면
 * 없는 필드가 undefined로 들어와 점수가 NaN이 되는 식으로 조용히 망가진다.
 *   v2 — 타일이 등급(tier)에서 색(color)으로 바뀜
 *   v3 — 콤보와 아이템 추가
 */
const KEY_SESSION = 'refinery.session.v3';
const KEY_BEST = 'refinery.best.v1';
const KEY_RUN = 'refinery.run.v1';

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
    if (typeof parsed.combo !== 'number') return null;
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

/** 한 판의 기록. 끝났을 때 보여 주기만 하고 규칙에는 쓰지 않으므로 GameState 밖에 둔다. */
export interface RunStats {
  /** 판을 시작할 때의 최고 점수. 이걸 넘으면 새 기록이다. */
  startBest: number;
  popped: number;
  maxCombo: number;
  maxDrop: number;
}

export const newRun = (startBest: number): RunStats => ({
  startBest,
  popped: 0,
  maxCombo: 0,
  maxDrop: 0,
});

export function loadRun(fallbackBest: number): RunStats {
  try {
    const run = JSON.parse(localStorage.getItem(KEY_RUN) ?? 'null') as RunStats | null;
    const ok =
      run !== null &&
      [run.startBest, run.popped, run.maxCombo, run.maxDrop].every((n) => Number.isFinite(n));
    return ok ? run : newRun(fallbackBest);
  } catch {
    return newRun(fallbackBest);
  }
}

export function saveRun(run: RunStats): void {
  try {
    localStorage.setItem(KEY_RUN, JSON.stringify(run));
  } catch {
    /* noop */
  }
}
