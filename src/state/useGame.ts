import { useCallback, useEffect, useRef, useState } from 'react';
import { COLORS } from '../config/theme';
import { cellCenter } from '../domain/hex';
import { applyShot, createGame, fillIfEmpty, swapAmmo } from '../domain/resolve';
import type { GameState, ItemKind, Phase, Point, Status, Tile } from '../domain/types';
import { createFx } from './fx';
import { t, type MessageKey } from './i18n';
import {
  loadBest,
  loadRun,
  loadSession,
  newRun,
  saveBest,
  saveRun,
  saveSession,
  type RunStats,
} from './persist';
import {
  playAllClear,
  playClear,
  playDescend,
  playDrop,
  playGameOver,
  playItem,
  playLand,
  playShoot,
  playSwap,
  unlockSfx,
} from './sfx';

const ITEM_KEY: Record<ItemKind, MessageKey> = {
  bomb: 'item.bomb',
  line: 'item.line',
  color: 'item.color',
};

/**
 * 빈 집합은 하나를 돌려 쓴다.
 * 매번 새로 만들면 참조가 달라져 타일 레이어의 memo가 통째로 깨진다.
 */
const EMPTY: ReadonlySet<number> = new Set();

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
  /**
   * 비행 중인 탄의 색. null이면 발사구에 장전돼 있다.
   * 좌표는 여기 없다 — 매 프레임 setState를 돌리면 보드 전체가 다시 그려져
   * 그게 곧 끊김이 된다. 위치는 flightRef가 가리키는 노드에 직접 쓴다.
   */
  flying: number | null;
  clearing: ReadonlySet<number>;
  /** 아이템 폭발로 사라지는 중인 타일. 소멸과 다른 연출을 준다. */
  blasting: ReadonlySet<number>;
  fresh: ReadonlySet<number>;
  /** 아이템이 터진 자리의 충격파. key가 바뀌면 애니메이션이 다시 돈다. */
  blast: { x: number; y: number; item: ItemKind; key: number } | null;
  /** 연속 소멸 횟수. */
  combo: number;
  /** 올클리어 플래시 트리거. 값이 바뀔 때마다 애니메이션을 다시 돈다. */
  allClear: number;
  banner: string | null;
  /** 새 판이 막 깔렸는가. 구슬이 위에서 차례로 내려오는 연출에만 쓴다. */
  intro: boolean;
  run: RunStats;
}

/** 단계별 체류 시간(ms). 짧게 유지해야 연사가 답답하지 않다. */
const T = { attach: 45, clear: 185, settle: 40, item: 210, drop: 150, allClear: 420, refill: 600, descend: 185 };

/** 탄속(px/ms)과 최소 비행 시간. 가까운 표적도 순간이동처럼 보이지 않게 한다. */
const SPEED = 2.6;
const MIN_TRAVEL = 90;

/** 이 개수부터 화면이 흔들린다. 두 개짜리 소멸까지 흔들면 멀미가 난다. */
const SHAKE_FROM = 4;

const baseView = (s: GameState, run: RunStats, intro = false): View => ({
  tiles: s.tiles,
  parity: s.rowParity,
  score: s.score,
  best: s.best,
  current: s.current,
  next: s.next,
  shotsFired: s.shotsFired,
  status: s.status,
  flying: null,
  clearing: EMPTY,
  blasting: EMPTY,
  fresh: EMPTY,
  blast: null,
  combo: s.combo,
  allClear: 0,
  banner: null,
  intro,
  run,
});

/** 여러 구슬의 가운데. 점수 글자를 띄울 자리다. */
function centroid(tiles: Tile[], parity: 0 | 1): Point {
  let x = 0;
  let y = 0;
  for (const tile of tiles) {
    const p = cellCenter(tile, parity);
    x += p.x;
    y += p.y;
  }
  const n = Math.max(1, tiles.length);
  return { x: x / n, y: y / n };
}

/** 이번 발의 결과를 판 기록에 더한다. */
function tally(run: RunStats, phases: Phase[]): RunStats {
  const out = { ...run };
  for (const ph of phases) {
    if (ph.kind === 'clear') {
      out.popped += ph.removed.length;
      out.maxCombo = Math.max(out.maxCombo, ph.combo);
    } else if (ph.kind === 'item') {
      out.popped += ph.removed.length;
    } else if (ph.kind === 'drop') {
      out.maxDrop = Math.max(out.maxDrop, ph.ids.length);
    }
  }
  return out;
}

/** 꺾인 경로의 구간 길이와 총 길이. */
function segments(path: Point[]): { total: number; lens: number[] } {
  const lens: number[] = [];
  let total = 0;
  for (let i = 1; i < path.length; i++) {
    const d = Math.hypot(path[i].x - path[i - 1].x, path[i].y - path[i - 1].y);
    lens.push(d);
    total += d;
  }
  return { total, lens };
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

function restoreSession(): GameState | null {
  const saved = loadSession();
  return saved && fillIfEmpty(saved);
}

export function useGame() {
  /** 저장된 판이 있으면 시작 화면에 '이어하기'를 띄운다. */
  const restored = useRef<GameState | null>(restoreSession());
  const initial = useRef<GameState>(
    restored.current ?? createGame(Date.now() >>> 0, loadBest()),
  );
  const logical = useRef<GameState>(initial.current);
  const run = useRef<RunStats>(
    restored.current ? loadRun(restored.current.best) : newRun(initial.current.best),
  );
  const [view, setView] = useState<View>(() => baseView(initial.current, run.current));
  const [busy, setBusy] = useState(false);
  const token = useRef(0);

  /** 비행 중인 탄 노드. 좌표는 React를 거치지 않고 여기에 직접 쓴다. */
  const flightRef = useRef<SVGGElement | null>(null);

  /** 충격파를 매번 새로 그리게 하는 카운터. */
  const blastKey = useRef(0);
  const allClearKey = useRef(0);

  /** 화면을 흔들 대상. 보드만 흔들어 HUD는 붙잡아 둔다. */
  const boardRef = useRef<HTMLDivElement | null>(null);

  /** 파편과 떨어지는 구슬. 게임 진행과 따로 움직인다. */
  const [fx] = useState(createFx);

  /**
   * 화면 흔들기. state를 거치지 않고 노드에 직접 애니메이션을 건다 —
   * 흔들자고 리렌더를 일으키면 흔들리는 동안 프레임이 깎인다.
   */
  const shake = useCallback((count: number) => {
    const el = boardRef.current;
    if (!el) return;
    if (window.matchMedia?.('(prefers-reduced-motion: reduce)').matches) return;

    const s = Math.min(10, 1.5 + count * 0.4);
    el.animate(
      [
        { transform: 'translate(0px, 0px)' },
        { transform: `translate(${s}px, ${-s * 0.6}px)` },
        { transform: `translate(${-s * 0.85}px, ${s * 0.5}px)` },
        { transform: `translate(${s * 0.5}px, ${s * 0.35}px)` },
        { transform: `translate(${-s * 0.25}px, 0px)` },
        { transform: 'translate(0px, 0px)' },
      ],
      { duration: 200 + s * 14, easing: 'ease-out' },
    );
  }, []);

  const patch = useCallback((p: Partial<View>) => {
    setView((v) => ({ ...v, ...p }));
  }, []);

  const sleep = (ms: number) => new Promise<void>((r) => setTimeout(r, ms));

  const place = useCallback((p: Point) => {
    const el = flightRef.current;
    if (el) el.style.transform = `translate(${p.x}px, ${p.y}px)`;
  }, []);

  /**
   * 탄이 경로를 따라 등속으로 난다.
   * 프레임마다 하는 일은 transform 문자열 하나 쓰는 것뿐이라 리렌더가 없다.
   */
  const travel = useCallback(
    (path: Point[], color: number, my: number) =>
      new Promise<void>((resolve) => {
        const { total, lens } = segments(path);
        const dur = Math.max(MIN_TRAVEL, total / SPEED);

        // 먼저 출발점에 세워 두고 나서 보이게 한다. 순서가 바뀌면 직전 탄이
        // 사라진 자리에서 한 프레임 깜빡인다.
        place(path[0]);
        patch({ flying: color });

        const t0 = performance.now();
        const step = () => {
          if (my !== token.current) return resolve();
          const k = Math.min(1, (performance.now() - t0) / dur);
          const at = pointAt(path, lens, k * total);
          place(at);
          fx.trail(at, color);
          if (k < 1) requestAnimationFrame(step);
          else resolve();
        };
        requestAnimationFrame(step);
      }),
    [fx, patch, place],
  );

  const replay = useCallback(
    async (phases: Phase[], from: GameState, to: GameState, my: number) => {
      let tiles = from.tiles;
      let parity = from.rowParity;
      let score = from.score;
      patch({ intro: false });

      for (const ph of phases) {
        if (my !== token.current) return;
        switch (ph.kind) {
          case 'travel':
            await travel(ph.path, ph.color, my);
            break;

          case 'attach':
            // 탄을 감추는 것과 타일을 놓는 것이 같은 커밋이어야 한다.
            // 나누면 그 사이 한 프레임 동안 아무것도 없는 자리가 보인다.
            tiles = [...tiles, ph.tile];
            playLand();
            patch({ tiles, fresh: new Set([ph.tile.id]), flying: null });
            await sleep(T.attach);
            break;

          // 점수는 애니메이션이 끝날 때가 아니라 시작할 때 올린다.
          // 배너에 +380이 떠 있는데 HUD가 아직 0이면 그 시차가 그대로 보인다.
          case 'clear': {
            score += ph.gained;
            playClear(ph.combo, ph.count);
            if (ph.count >= SHAKE_FROM) shake(ph.count);
            const gone = new Set(ph.removed);
            const popped = tiles.filter((tile) => gone.has(tile.id));
            for (const tile of popped) fx.pop(cellCenter(tile, parity), tile.color, Math.min(3, ph.count / 3));
            fx.label(centroid(popped, parity), `+${ph.gained}`, Math.min(34, 19 + ph.count * 1.6));
            patch({
              clearing: new Set(ph.removed),
              score,
              combo: ph.combo,
              fresh: EMPTY,
            });
            await sleep(T.clear);
            tiles = tiles.filter((tile) => !gone.has(tile.id));
            patch({ tiles, clearing: EMPTY });
            await sleep(T.settle);
            break;
          }

          case 'item': {
            score += ph.gained;
            playItem();
            // 아이템은 몇 개를 지웠든 한 번은 흔든다. 터졌다는 사실 자체가 사건이다.
            shake(Math.max(SHAKE_FROM, ph.removed.length));
            const at = cellCenter(ph.origin, parity);
            const gone = new Set(ph.removed);
            for (const tile of tiles) {
              if (gone.has(tile.id)) fx.pop(cellCenter(tile, parity), tile.color, 1.6);
            }
            // 지울 게 없는 아이템이 터지면 0점이다. '+0'은 고장난 것처럼 보이니 띄우지 않는다.
            if (ph.gained > 0) {
              fx.label(at, t('banner.item', { item: t(ITEM_KEY[ph.item]), gained: ph.gained }), 23, '#FFFFFF');
            }
            patch({
              blasting: new Set(ph.removed),
              blast: { x: at.x, y: at.y, item: ph.item, key: ++blastKey.current },
              score,
              fresh: EMPTY,
            });
            await sleep(T.item);
            tiles = tiles.filter((tile) => !gone.has(tile.id));
            patch({ tiles, blasting: EMPTY, blast: null });
            break;
          }

          case 'drop': {
            score += ph.gained;
            playDrop(ph.ids.length);
            if (ph.ids.length >= SHAKE_FROM) shake(ph.ids.length);
            const gone = new Set(ph.ids);
            const loose = tiles.filter((tile) => gone.has(tile.id));
            tiles = tiles.filter((tile) => !gone.has(tile.id));
            // 떨어지는 구슬은 캔버스가 넘겨받는다. 바닥에서 튀는 동안에도 다음 발을 쏠 수 있다.
            fx.drop(loose.map((tile) => ({ at: cellCenter(tile, parity), color: tile.color })));
            const mid = centroid(loose, parity);
            fx.label(
              { x: mid.x, y: mid.y + 34 },
              t('banner.drop', { count: ph.ids.length, gained: ph.gained }),
              Math.min(30, 19 + ph.ids.length),
              COLORS.aim,
            );
            patch({ tiles, score });
            await sleep(T.drop);
            break;
          }

          case 'allclear':
            playAllClear();
            shake(SHAKE_FROM + 4);
            patch({
              allClear: ++allClearKey.current,
              banner: t('banner.allClear'),
            });
            await sleep(T.allClear);
            break;

          // 새 판을 깔 때와 같은 연출. 마지막 구슬이 자리 잡을 때까지 기다린다.
          case 'refill':
            playDescend();
            tiles = ph.added;
            patch({ tiles, fresh: EMPTY, intro: true });
            await sleep(T.refill);
            break;

          case 'descend':
            playDescend();
            parity = parity === 0 ? 1 : 0;
            tiles = [...ph.added, ...tiles.map((tile) => ({ ...tile, r: tile.r + 1 }))];
            patch({ tiles, parity, fresh: new Set(ph.added.map((tile) => tile.id)) });
            await sleep(T.descend);
            break;

          case 'gameover':
            playGameOver();
            patch({ status: 'over' });
            break;

          case 'miss':
            patch({ flying: null });
            break;
        }
      }

      if (my !== token.current) return;
      patch({
        current: to.current,
        next: to.next,
        shotsFired: to.shotsFired,
        combo: to.combo,
        score: to.score,
        best: to.best,
        status: to.status,
        flying: null,
        fresh: EMPTY,
        blast: null,
        banner: null,
        run: run.current,
      });
    },
    [fx, patch, shake, travel],
  );

  /**
   * 재생 중에 들어온 발사는 버리지 않고 한 발까지 물고 있다가 이어서 쏜다.
   * 입력이 씹히면 그 자체가 끊기는 느낌이 된다.
   */
  const busyRef = useRef(false);
  const queued = useRef<number | null>(null);
  const shootRef = useRef<(angle: number) => void>(() => {});

  const shoot = useCallback(
    async (angle: number) => {
      if (busyRef.current) {
        queued.current = angle;
        return;
      }
      const from = logical.current;
      if (from.status !== 'playing') return;

      unlockSfx();
      playShoot();
      const { state: to, phases } = applyShot(from, angle);
      logical.current = to;
      run.current = tally(run.current, phases);
      busyRef.current = true;
      setBusy(true);
      const my = ++token.current;
      await replay(phases, from, to, my);
      if (my !== token.current) return;

      busyRef.current = false;
      setBusy(false);
      saveSession(to);
      saveRun(run.current);
      saveBest(to.best);

      const q = queued.current;
      queued.current = null;
      if (q !== null && to.status === 'playing') shootRef.current(q);
    },
    [replay],
  );

  const swap = useCallback(() => {
    if (busyRef.current) return;
    const from = logical.current;
    const next = swapAmmo(from);
    if (next === from) return;
    unlockSfx();
    playSwap();
    logical.current = next;
    patch({ current: next.current, next: next.next });
    saveSession(next);
  }, [patch]);

  useEffect(() => {
    shootRef.current = shoot;
  }, [shoot]);

  const reset = useCallback(() => {
    token.current++;
    queued.current = null;
    busyRef.current = false;
    const fresh = createGame(Date.now() >>> 0, logical.current.best);
    logical.current = fresh;
    run.current = newRun(fresh.best);
    fx.clear();
    setView(baseView(fresh, run.current, true));
    setBusy(false);
    saveSession(fresh);
    saveRun(run.current);
  }, [fx]);

  useEffect(() => {
    saveSession(logical.current);
  }, []);

  const hasSession = view.status === 'playing' && view.shotsFired > 0;
  return { view, busy, shoot, swap, reset, flightRef, boardRef, fx, hasSession };
}
