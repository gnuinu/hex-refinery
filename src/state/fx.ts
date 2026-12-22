import { BOARD_W, CANNON, TILE_R } from '../config/balance';
import { MACHINE, orbStyle } from '../config/theme';
import type { Point } from '../domain/types';

/**
 * 파편, 떨어지는 구슬, 점수 글자를 그리는 캔버스 레이어.
 *
 * 한 번에 수십 개가 움직이므로 React도 SVG도 거치지 않는다. 게임 진행을 기다리게 하지도 않는다 —
 * 구슬이 바닥에서 튀는 동안 다음 발을 쏠 수 있어야 연사가 끊기지 않는다.
 * 좌표는 전부 보드 논리 좌표다. 화면 크기는 resize에서만 다룬다.
 */

interface Shard {
  x: number; y: number; vx: number; vy: number;
  life: number; max: number; size: number; color: string; rot: number; spin: number;
}
interface Faller {
  x: number; y: number; vx: number; vy: number;
  color: number; wait: number; bounced: number; fade: number;
}
interface Label {
  x: number; y: number; text: string; color: string; size: number; life: number;
}
interface Trail { x: number; y: number; color: string; life: number }

const GRAVITY = 0.0026;
const LABEL_MS = 950;
const TRAIL_MS = 190;
/** 큰 연쇄에서 파편이 수백 개로 불어나 느려지는 것을 막는다. */
const MAX_SHARDS = 220;

const reduced = () =>
  typeof window !== 'undefined' &&
  (window.matchMedia?.('(prefers-reduced-motion: reduce)').matches ?? false);

export interface Fx {
  attach: (canvas: HTMLCanvasElement | null) => void;
  resize: (cssW: number, cssH: number, top: number, floor: number) => void;
  pop: (at: Point, color: number, power: number) => void;
  drop: (orbs: { at: Point; color: number }[]) => void;
  label: (at: Point, text: string, size: number, color?: string) => void;
  trail: (at: Point, color: number) => void;
  clear: () => void;
}

export function createFx(): Fx {
  let canvas: HTMLCanvasElement | null = null;
  let ctx: CanvasRenderingContext2D | null = null;
  let scale = 1;
  let top = 0;
  let floor = CANNON.y + 46;
  let raf = 0;
  let last = 0;
  let shards: Shard[] = [];
  let fallers: Faller[] = [];
  let labels: Label[] = [];
  let trails: Trail[] = [];
  let sprites = new Map<number, HTMLCanvasElement>();

  /** 구슬 그림은 색마다 한 번만 그려 두고 찍는다. 매번 그라디언트를 만들면 느리다. */
  const sprite = (color: number): HTMLCanvasElement => {
    const hit = sprites.get(color);
    if (hit) return hit;
    const s = orbStyle(color);
    const r = (TILE_R - 1.6) * scale;
    const c = document.createElement('canvas');
    c.width = c.height = Math.ceil(r * 2) + 2;
    const g = c.getContext('2d')!;
    const m = c.width / 2;
    const body = g.createRadialGradient(m - r * 0.34, m - r * 0.46, 0, m - r * 0.34, m - r * 0.46, r * 1.52);
    body.addColorStop(0, s.light);
    body.addColorStop(0.46, s.base);
    body.addColorStop(0.9, s.deep);
    body.addColorStop(1, s.base);
    g.fillStyle = body;
    g.beginPath();
    g.arc(m, m, r, 0, Math.PI * 2);
    g.fill();
    g.fillStyle = 'rgba(255,255,255,0.4)';
    g.beginPath();
    g.ellipse(m - r * 0.3, m - r * 0.42, r * 0.3, r * 0.15, -0.5, 0, Math.PI * 2);
    g.fill();
    sprites.set(color, c);
    return c;
  };

  const step = (now: number) => {
    raf = 0;
    const dt = Math.min(34, now - last);
    last = now;

    for (const s of shards) {
      s.life -= dt;
      s.vy += GRAVITY * 0.55 * dt;
      s.vx *= 0.985;
      s.x += s.vx * dt;
      s.y += s.vy * dt;
      s.rot += s.spin * dt;
    }
    shards = shards.filter((s) => s.life > 0);

    for (const f of fallers) {
      if (f.wait > 0) {
        f.wait -= dt;
        continue;
      }
      f.vy += GRAVITY * dt;
      f.x += f.vx * dt;
      f.y += f.vy * dt;
      if (f.x < TILE_R || f.x > BOARD_W - TILE_R) {
        f.vx *= -0.7;
        f.x = Math.min(BOARD_W - TILE_R, Math.max(TILE_R, f.x));
      }
      if (f.y > floor - TILE_R && f.vy > 0) {
        f.y = floor - TILE_R;
        f.vy *= -0.46;
        f.vx *= 0.8;
        f.bounced++;
      }
      if (f.bounced > 0) f.fade -= dt / 420;
    }
    fallers = fallers.filter((f) => f.fade > 0);

    for (const l of labels) l.life -= dt;
    labels = labels.filter((l) => l.life > 0);
    for (const t of trails) t.life -= dt;
    trails = trails.filter((t) => t.life > 0);

    paint();
    if (shards.length + fallers.length + labels.length + trails.length > 0) {
      raf = requestAnimationFrame(step);
    }
  };

  const paint = () => {
    if (!ctx || !canvas) return;
    ctx.setTransform(1, 0, 0, 1, 0, 0);
    ctx.clearRect(0, 0, canvas.width, canvas.height);
    ctx.setTransform(scale, 0, 0, scale, 0, top * scale);

    for (const t of trails) {
      const k = t.life / TRAIL_MS;
      ctx.globalAlpha = k * 0.34;
      ctx.fillStyle = t.color;
      ctx.beginPath();
      ctx.arc(t.x, t.y, (TILE_R - 4) * (0.35 + k * 0.6), 0, Math.PI * 2);
      ctx.fill();
    }

    const r = TILE_R - 1.6;
    for (const f of fallers) {
      ctx.globalAlpha = Math.max(0, Math.min(1, f.fade));
      ctx.drawImage(sprite(f.color), f.x - r, f.y - r, r * 2, r * 2);
    }

    for (const s of shards) {
      const k = s.life / s.max;
      const z = s.size * (0.35 + k * 0.65);
      const cos = Math.cos(s.rot) * z;
      const sin = Math.sin(s.rot) * z;
      ctx.globalAlpha = Math.min(1, k * 1.7);
      ctx.fillStyle = s.color;
      ctx.beginPath();
      ctx.moveTo(s.x + cos, s.y + sin);
      ctx.lineTo(s.x - sin * 0.8, s.y + cos * 0.8);
      ctx.lineTo(s.x - cos * 0.7, s.y - sin * 0.7);
      ctx.closePath();
      ctx.fill();
    }

    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.lineJoin = 'round';
    for (const l of labels) {
      const k = 1 - l.life / LABEL_MS;
      const grow = reduced() ? 1 : k < 0.12 ? 0.6 + (k / 0.12) * 0.55 : 1.15 - Math.min(0.15, (k - 0.12) * 1.2);
      const rise = reduced() ? 0 : k * 24;
      ctx.globalAlpha = k > 0.68 ? (1 - k) / 0.32 : 1;
      ctx.font = `800 ${(l.size * grow).toFixed(1)}px -apple-system, BlinkMacSystemFont, 'Segoe UI', system-ui, sans-serif`;
      ctx.lineWidth = l.size * 0.26;
      ctx.strokeStyle = MACHINE.ink;
      ctx.strokeText(l.text, l.x, l.y - rise);
      ctx.fillStyle = l.color;
      ctx.fillText(l.text, l.x, l.y - rise);
    }
    ctx.globalAlpha = 1;
  };

  /** 첫 장면은 바로 그린다. 다음 프레임까지 기다리면 SVG 구슬이 사라진 뒤 한 번 깜빡인다. */
  const wake = () => {
    if (raf || !ctx) return;
    last = performance.now();
    paint();
    raf = requestAnimationFrame(step);
  };

  return {
    attach(el) {
      canvas = el;
      ctx = el?.getContext('2d') ?? null;
      if (!el && raf) {
        cancelAnimationFrame(raf);
        raf = 0;
      }
    },

    resize(cssW, cssH, nextTop, nextFloor) {
      if (!canvas) return;
      const dpr = Math.min(2, window.devicePixelRatio || 1);
      canvas.width = Math.round(cssW * dpr);
      canvas.height = Math.round(cssH * dpr);
      scale = canvas.width / BOARD_W;
      top = nextTop;
      floor = nextFloor;
      sprites = new Map();
      paint();
    },

    pop(at, color, power) {
      if (reduced()) return;
      const s = orbStyle(color);
      const room = MAX_SHARDS - shards.length;
      const n = Math.min(room, Math.round(7 + power * 3));
      for (let i = 0; i < n; i++) {
        const a = (Math.PI * 2 * i) / n + Math.random() * 0.7;
        const v = (0.07 + Math.random() * 0.17) * (0.8 + power * 0.35);
        const max = 340 + Math.random() * 300;
        shards.push({
          x: at.x + Math.cos(a) * 8,
          y: at.y + Math.sin(a) * 8,
          vx: Math.cos(a) * v,
          vy: Math.sin(a) * v - 0.07,
          life: max,
          max,
          size: 2.6 + Math.random() * 3.6,
          color: i % 3 === 0 ? s.light : i % 3 === 1 ? s.base : s.rim,
          rot: a,
          spin: (Math.random() - 0.5) * 0.02,
        });
      }
      wake();
    },

    drop(orbs) {
      if (reduced()) return;
      const cx = orbs.reduce((sum, o) => sum + o.at.x, 0) / Math.max(1, orbs.length);
      for (const o of orbs) {
        fallers.push({
          x: o.at.x,
          y: o.at.y,
          vx: (o.at.x - cx) * 0.0009 + (Math.random() - 0.5) * 0.09,
          vy: -0.05 - Math.random() * 0.08,
          color: o.color,
          wait: Math.random() * 70,
          bounced: 0,
          fade: 1,
        });
      }
      wake();
    },

    label(at, text, size, color = MACHINE.lampOn) {
      const half = text.length * size * 0.3;
      labels.push({
        x: Math.min(BOARD_W - half - 6, Math.max(half + 6, at.x)),
        y: Math.max(size + 24, at.y),
        text,
        color,
        size,
        life: LABEL_MS,
      });
      wake();
    },

    trail(at, color) {
      if (reduced()) return;
      trails.push({ x: at.x, y: at.y, color: orbStyle(color).base, life: TRAIL_MS });
      wake();
    },

    clear() {
      shards = [];
      fallers = [];
      labels = [];
      trails = [];
      paint();
    },
  };
}
