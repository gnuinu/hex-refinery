import { useCallback, useEffect, useRef, useState } from 'react';
import { applyShot, createGame } from '../domain/resolve';
import type { GameState, Phase, Point, Status, Tile } from '../domain/types';
import { loadBest, loadSession, saveBest, saveSession } from './persist';

/** 화면에 그릴 상태. 논리 상태와 달리 재생 중간값을 가진다. */
export interface View {
  tiles: Tile[];
  parity: 0 | 1;
  score: number;
  best: number;
  current: number;
  next: number;
  shotsFired: number;
  status: Status;
  flying: { tier: number; p: Point } | null;
  clearing: Set<number>;
  dropping: Set<number>;
  fresh: Set<number>;
  banner: string | null;
}

const T = { attach: 70, clear: 250, settle: 90, drop: 340, descend: 230 };
const SPEED = 2.1; // px per ms

const baseView = (s: GameState): View => ({
  tiles: s.tiles,
  parity: s.rowParity,
  score: s.score,
  best: s.best,
  current: s.current,
  next: s.next,
  shotsFired: s.shotsFired,
  status: s.status,
  flying: null,
  clearing: new Set(),
  dropping: new Set(),
  fresh: new Set(),
  banner: null,
});

function segments(path: Point[]): { len: number; total: number[] } {
  const lens: number[] = [];
  let total = 0;
  for (let i = 1; i < path.length; i++) {
    const d = Math.hypot(path[i].x - path[i - 1].x, path[i].y - path[i - 1].y);
    lens.push(d);
    total += d;
  }
  return { len: total, total: lens };
}

function pointAt(path: Point[], lens: number[], dist: number): Point {
  let d = dist;
  for (let i = 0; i < lens.length; i++) {
    if (d <= lens[i] || i === lens.length - 1) {
      const k = lens[i] === 0 ? 0 : Math.min(1, d / lens[i]);
      return {
        x: path[i].x + (path[i + 1].x - path[i].x) * k,
        y: path[i].y + (path[i + 1].y - path[i].y) * k,
      };
    }
    d -= lens[i];
  }
  return path[path.length - 1];
}

export function useGame() {
  const initial = useRef<GameState>(
    loadSession() ?? createGame(Date.now() >>> 0, loadBest()),
  );
  const logical = useRef<GameState>(initial.current);
  const [view, setView] = useState<View>(() => baseView(initial.current));
  const [busy, setBusy] = useState(false);
  const token = useRef(0);

  const patch = useCallback((p: Partial<View>) => {
    setView((v) => ({ ...v, ...p }));
  }, []);

  const sleep = (ms: number) => new Promise<void>((r) => setTimeout(r, ms));

  const travel = useCallback(
    (path: Point[], tier: number, my: number) =>
      new Promise<void>((resolve) => {
        const { len, total } = segments(path);
        const dur = Math.max(110, len / SPEED);
        const t0 = performance.now();
        const step = () => {
          if (my !== token.current) return resolve();
          const k = Math.min(1, (performance.now() - t0) / dur);
          patch({ flying: { tier, p: pointAt(path, total, k * len) } });
          if (k < 1) requestAnimationFrame(step);
          else resolve();
        };
        requestAnimationFrame(step);
      }),
    [patch],
  );

  const replay = useCallback(
    async (phases: Phase[], from: GameState, to: GameState, my: number) => {
      let tiles = from.tiles;
      let parity = from.rowParity;
      let score = from.score;

      for (const ph of phases) {
        if (my !== token.current) return;
        switch (ph.kind) {
          case 'travel':
            await travel(ph.path, ph.tier, my);
            patch({ flying: null });
            break;

          case 'attach':
            tiles = [...tiles, ph.tile];
            patch({ tiles, fresh: new Set([ph.tile.id]) });
            await sleep(T.attach);
            break;

          case 'clear': {
            patch({
              clearing: new Set(ph.removed),
              banner: ph.chain > 0 ? `${ph.chain + 1}연쇄 ×${ph.gained}` : null,
            });
            await sleep(T.clear);
            const gone = new Set(ph.removed);
            tiles = tiles.filter((t) => !gone.has(t.id));
            if (ph.promoted) tiles = [...tiles, ph.promoted];
            score += ph.gained;
            patch({
              tiles,
              score,
              clearing: new Set(),
              fresh: ph.promoted ? new Set([ph.promoted.id]) : new Set(),
            });
            await sleep(T.settle);
            break;
          }

          case 'drop': {
            patch({ dropping: new Set(ph.ids) });
            await sleep(T.drop);
            const gone = new Set(ph.ids);
            tiles = tiles.filter((t) => !gone.has(t.id));
            score += ph.gained;
            patch({ tiles, score, dropping: new Set(), banner: `낙하 +${ph.gained}` });
            break;
          }

          case 'descend':
            parity = parity === 0 ? 1 : 0;
            tiles = [...ph.added, ...tiles.map((t) => ({ ...t, r: t.r + 1 }))];
            patch({ tiles, parity, fresh: new Set(ph.added.map((t) => t.id)) });
            await sleep(T.descend);
            break;

          case 'gameover':
            patch({ status: 'over' });
            break;

          case 'miss':
            break;
        }
      }

      if (my !== token.current) return;
      patch({
        current: to.current,
        next: to.next,
        shotsFired: to.shotsFired,
        score: to.score,
        best: to.best,
        status: to.status,
        fresh: new Set(),
        banner: null,
      });
    },
    [patch, travel],
  );

  const shoot = useCallback(
    async (angle: number) => {
      if (busy) return;
      const from = logical.current;
      if (from.status !== 'playing') return;

      const { state: to, phases } = applyShot(from, angle);
      logical.current = to;
      setBusy(true);
      const my = ++token.current;
      await replay(phases, from, to, my);
      if (my === token.current) {
        setBusy(false);
        saveSession(to);
        saveBest(to.best);
      }
    },
    [busy, replay],
  );

  const reset = useCallback(() => {
    token.current++;
    const fresh = createGame(Date.now() >>> 0, logical.current.best);
    logical.current = fresh;
    setView(baseView(fresh));
    setBusy(false);
    saveSession(fresh);
  }, []);

  useEffect(() => {
    saveSession(logical.current);
  }, []);

  return { view, busy, shoot, reset };
}
