import { memo, useCallback, useEffect, useLayoutEffect, useMemo, useRef, useState } from 'react';
import {
  AIM_BOUNCES,
  BOARD_W,
  CANNON,
  DEATH_ROW,
  MAX_ANGLE,
  MIN_ANGLE,
  ROW_H,
  TILE_R,
} from '../config/balance';
import { COLORS, MACHINE, MARK, ORBS, orbStyle } from '../config/theme';
import { cellCenter } from '../domain/hex';
import { findMatchPreview } from '../domain/match';
import { aimGuide } from '../domain/trajectory';
import type { ItemKind, Tile } from '../domain/types';
import type { Fx } from '../state/fx';
import { useI18n } from '../state/i18n';
import type { View } from '../state/useGame';
import { ComboDeck, Housing, HOUSING_MIN } from './Machine';

const BOARD_H = CANNON.y + 46;
/** 손가락을 발사구 아래로 내려 떼면 쏘지 않는다. 조준을 물릴 유일한 방법이다. */
const CANCEL_Y = CANNON.y + 28;
/** 남는 세로 공간이 아주 커도 기계를 이 이상 늘리지 않는다. */
const EXTRA_MAX = 300;
const DEATH_Y = DEATH_ROW * ROW_H + TILE_R;

/** 구체 반지름. 타일 반지름보다 살짝 작아야 사이에 틈이 생겨 개수가 읽힌다. */
const ORB_R = TILE_R - 1.6;

/** 방향키를 누르고 있을 때의 회전 속도(rad/ms). */
const KEY_TURN_SPEED = 0.0016;

/** 아이템 문양은 이 반지름을 기준으로 그려 두고, 다른 크기에는 비례로 줄인다. */
const MARK_BASE_R = 18.4;

/** 꼭짓점이 points개인 별. 톱니 모양을 좌표로 직접 쓰는 것보다 읽기 쉽다. */
function starPath(points: number, outer: number, inner: number): string {
  const pts: string[] = [];
  for (let i = 0; i < points * 2; i++) {
    const r = i % 2 === 0 ? outer : inner;
    const a = -Math.PI / 2 + (Math.PI * i) / points;
    pts.push(`${(Math.cos(a) * r).toFixed(2)},${(Math.sin(a) * r).toFixed(2)}`);
  }
  return `M${pts.join('L')}Z`;
}

const ITEM_PATH: Record<ItemKind, string> = {
  /** 사방으로 터지는 모양. */
  bomb: starPath(8, 9.8, 4.6),
  /** 가로줄을 쓸어버린다는 뜻의 좌우 화살표. */
  line: 'M-10,0L-4.5,-5.2L-4.5,-2L4.5,-2L4.5,-5.2L10,0L4.5,5.2L4.5,2L-4.5,2L-4.5,5.2Z',
  /** 같은 색 싹쓸이. */
  color: starPath(5, 10, 4.3),
};

interface Props {
  view: View;
  onShoot: (angle: number) => void;
  onSwap: () => void;
  flightRef: React.Ref<SVGGElement>;
  boardRef: React.RefObject<HTMLDivElement | null>;
  fx: Fx;
  /** 시작 화면이나 설명/메뉴가 떠 있는 동안은 조준도 발사도 막는다. */
  paused: boolean;
}

/** 타일이 이 행까지 내려오면 화면에 붉은 경고를 깐다. */
const DANGER_FROM = DEATH_ROW - 2;

/**
 * 구체 하나. 다층 벡터 원·광택·내부 베벨로 입체감을 만든다.
 * 필터(blur, drop-shadow)는 쓰지 않는다 — 타일이 90개까지 늘어나므로
 * 프레임마다 필터를 다시 계산하면 그게 곧 끊김이 된다.
 */
function Orb({ color, r, item }: { color: number; r: number; item?: ItemKind }) {
  const s = orbStyle(color);
  return (
    <>
      <circle r={r} fill={`url(#orb-${color})`} />
      <circle r={r} fill="url(#orb-sheen)" />
      <circle r={r} fill="url(#orb-gloss)" />
      {/* 상단 좌측의 얇은 반사광 타원. 유리·세라믹 코어 질감을 살린다. */}
      <ellipse
        cx={-r * 0.28}
        cy={-r * 0.36}
        rx={r * 0.28}
        ry={r * 0.14}
        transform={`rotate(-28 ${(-r * 0.28).toFixed(2)} ${(-r * 0.36).toFixed(2)})`}
        fill="#FFFFFF"
        fillOpacity={0.34}
      />
      {/* 내부 림 베벨 + 외부 콘택트 엣지 */}
      <circle r={r - 1.15} fill="none" stroke="#FFFFFF" strokeWidth={0.7} strokeOpacity={0.18} />
      <circle r={r} fill="none" stroke={s.deep} strokeWidth={1.15} strokeOpacity={0.58} />
      <circle r={r - 0.35} fill="none" stroke={s.rim} strokeWidth={0.95} strokeOpacity={0.5} />
      {item !== undefined && (
        <g style={{ transform: `scale(${r / MARK_BASE_R})` }}>
          {/* 숨쉬듯 밝아지는 테두리. 아이템이 어디 있는지 한눈에 들어와야 한다. */}
          <circle
            className="item-ring"
            r={MARK_BASE_R - 1.2}
            fill="none"
            stroke={MARK.ring}
            strokeWidth={1.8}
          />
          <circle
            r={MARK_BASE_R * 0.66}
            fill={MARK.plate}
            stroke="#FFFFFF"
            strokeOpacity={0.42}
            strokeWidth={0.9}
          />
          <path
            d={ITEM_PATH[item]}
            fill={MARK.glyph}
            stroke={MARK.glyphEdge}
            strokeWidth={1}
            strokeLinejoin="round"
          />
        </g>
      )}
    </>
  );
}

/** 그라디언트·패턴 정의. 색마다 한 번씩만 만들고 모든 타일이 참조한다. */
const Defs = memo(function Defs() {
  return (
    <defs>
      {ORBS.map((o, i) =>
        i === 0 ? null : (
          <radialGradient key={i} id={`orb-${i}`} cx="33%" cy="27%" r="76%">
            <stop offset="0%" stopColor={o.light} />
            <stop offset="46%" stopColor={o.base} />
            <stop offset="84%" stopColor={o.deep} />
            <stop offset="100%" stopColor={o.base} stopOpacity={0.92} />
          </radialGradient>
        ),
      )}

      {/* 위쪽에서 들어오는 주 광원. 모든 색이 공유한다. */}
      <radialGradient id="orb-gloss" cx="32%" cy="21%" r="48%">
        <stop offset="0%" stopColor="#FFFFFF" stopOpacity={0.56} />
        <stop offset="48%" stopColor="#FFFFFF" stopOpacity={0.1} />
        <stop offset="100%" stopColor="#FFFFFF" stopOpacity={0} />
      </radialGradient>

      {/* 하단 반사광(bounce light). 바닥 빛을 받아 구슬 아래쪽이 은은히 살아난다. */}
      <radialGradient id="orb-sheen" cx="56%" cy="84%" r="52%">
        <stop offset="0%" stopColor="#FFFFFF" stopOpacity={0.22} />
        <stop offset="55%" stopColor="#FFFFFF" stopOpacity={0.04} />
        <stop offset="100%" stopColor="#FFFFFF" stopOpacity={0} />
      </radialGradient>

      {/* 발사대 포신 금속 그라디언트 */}
      <linearGradient id="barrel" x1="0" y1="0" x2="1" y2="0">
        <stop offset="0%" stopColor={MACHINE.copperDark} />
        <stop offset="30%" stopColor={MACHINE.copper} />
        <stop offset="46%" stopColor={MACHINE.copperLight} />
        <stop offset="70%" stopColor={MACHINE.copper} />
        <stop offset="100%" stopColor={MACHINE.copperDark} />
      </linearGradient>

      {/* 발사구/NEXT 슬롯 베젤 금속 링 */}
      <linearGradient id="bezel-ring" x1="0" y1="0" x2="0" y2="1">
        <stop offset="0%" stopColor="#5C828F" />
        <stop offset="45%" stopColor="#2A424C" />
        <stop offset="100%" stopColor="#122027" />
      </linearGradient>

      <radialGradient id="socket" cx="50%" cy="32%" r="72%">
        <stop offset="0%" stopColor="#213842" />
        <stop offset="70%" stopColor="#0E1A20" />
        <stop offset="100%" stopColor="#070E11" />
      </radialGradient>

      {/* 천장 기계와 발사대 아래 판의 강철 */}
      <linearGradient id="housing" x1="0" y1="0" x2="0" y2="1">
        <stop offset="0%" stopColor={MACHINE.steelDark} />
        <stop offset="100%" stopColor={MACHINE.steel} />
      </linearGradient>
      <linearGradient id="plate" x1="0" y1="0" x2="0" y2="1">
        <stop offset="0%" stopColor={MACHINE.steelLight} />
        <stop offset="18%" stopColor={MACHINE.steel} />
        <stop offset="100%" stopColor={MACHINE.steelDark} />
      </linearGradient>

      {/* 은은한 육각 격자 배경 텍스처 */}
      <pattern id="hex-grid" width="40" height="69.28" patternUnits="userSpaceOnUse">
        <path
          d="M20 0L40 11.55V34.64L20 46.19L0 34.64V11.55Z M40 34.64L60 46.19V69.28L40 80.83L20 69.28V46.19Z M0 34.64L20 46.19V69.28L0 80.83L-20 69.28V46.19Z"
          fill="none"
          stroke={COLORS.railLive}
          strokeOpacity={0.045}
          strokeWidth={0.9}
        />
      </pattern>

      {/*
        보드 바탕은 CSS가 아니라 SVG 안에 둔다.
        SVG는 뷰포트 비율이 맞지 않으면 그림을 가운데 정렬하고 남는 자리를 비우는데,
        배경을 CSS로 깔면 그 빈 자리까지 칠해져 위아래로 죽은 띠가 생긴다.
      */}
      <linearGradient id="board-bg" x1="0" y1="0" x2="0" y2="1">
        <stop offset="0%" stopColor="#182B34" />
        <stop offset="52%" stopColor="#101D23" />
        <stop offset="100%" stopColor={COLORS.bg} />
      </linearGradient>

      <radialGradient id="board-glow" cx="50%" cy="0%" r="68%">
        <stop offset="0%" stopColor={COLORS.railLive} stopOpacity={0.14} />
        <stop offset="100%" stopColor={COLORS.railLive} stopOpacity={0} />
      </radialGradient>

      {/*
        SVG 요소는 뷰박스보다 크게 늘어나 있고 그 여백에도 그림이 그려진다.
        충격파나 떨어지는 타일이 보드 밖으로 삐져나가지 않게 잘라 낸다.
      */}
      <clipPath id="board-clip">
        <rect x={0} y={0} width={BOARD_W} height={BOARD_H} />
      </clipPath>

      {/* 가운데는 비우고 가장자리만 붉게 — 화면을 가리지 않으면서 위험만 알린다. */}
      <radialGradient id="danger-glow" cx="50%" cy="50%" r="72%">
        <stop offset="55%" stopColor={COLORS.deathLine} stopOpacity={0} />
        <stop offset="100%" stopColor={COLORS.deathLine} stopOpacity={0.42} />
      </radialGradient>

      {/* 올클리어 순간 보드 중앙에서 부드럽게 퍼지는 축하 광원. */}
      <radialGradient id="allclear-glow" cx="50%" cy="46%" r="68%">
        <stop offset="0%" stopColor="#ffd166" stopOpacity={0.34} />
        <stop offset="55%" stopColor={COLORS.railLive} stopOpacity={0.18} />
        <stop offset="100%" stopColor={COLORS.railLive} stopOpacity={0} />
      </radialGradient>
    </defs>
  );
});

interface LayerProps {
  tiles: Tile[];
  parity: 0 | 1;
  clearing: ReadonlySet<number>;
  blasting: ReadonlySet<number>;
  fresh: ReadonlySet<number>;
  intro: boolean;
  over: boolean;
}

/**
 * 타일 레이어. 조준 각도가 바뀔 때마다 90개를 다시 그리면 조준이 뻑뻑해지므로
 * 보드가 실제로 변할 때만 다시 그리도록 떼어 둔다.
 */
const TileLayer = memo(function TileLayer({
  tiles,
  parity,
  clearing,
  blasting,
  fresh,
  intro,
  over,
}: LayerProps) {
  return (
    <g>
      {tiles.map((t) => {
        const p = cellCenter(t, parity);
        const state = clearing.has(t.id)
          ? 'clearing'
          : blasting.has(t.id)
            ? 'blasting'
            : over
              ? 'cold'
              : intro
                ? 'intro'
                : fresh.has(t.id)
                  ? 'fresh'
                  : '';
        // 처음 깔릴 때는 위에서부터, 끝날 때는 아래에서부터 한 줄씩 번진다.
        const wait = over ? (DEATH_ROW - t.r) * 45 : t.r * 55 + t.c * 14;
        return (
          <g key={t.id} className="slot" style={{ transform: `translate(${p.x}px, ${p.y}px)` }}>
            <g
              className={`orb ${state}`}
              style={{ '--wait': `${wait}ms` } as React.CSSProperties}
            >
              <Orb color={t.color} r={ORB_R} item={t.item} />
            </g>
          </g>
        );
      })}
    </g>
  );
});

export function Board({ view, onShoot, onSwap, flightRef, boardRef, fx, paused }: Props) {
  const { t } = useI18n();
  const svgRef = useRef<SVGSVGElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const barrelRef = useRef<SVGGElement>(null);
  const activePointerId = useRef<number | null>(null);
  const [angle, setAngle] = useState(Math.PI / 2);
  const [aiming, setAiming] = useState(false);
  const [cancel, setCancel] = useState(false);

  /**
   * 보드의 가로세로 비는 정해져 있어 긴 휴대폰에서는 위아래가 비었다.
   * 남는 만큼 뷰박스를 늘려 위에는 천장 기계, 아래에는 콤보 단계판을 그린다.
   */
  const [extra, setExtra] = useState(0);
  useLayoutEffect(() => {
    const host = boardRef.current;
    const canvas = canvasRef.current;
    const svg = svgRef.current;
    if (!host || !canvas || !svg) return;
    fx.attach(canvas);
    const fit = () => {
      const { clientWidth: w, clientHeight: h } = host;
      if (w === 0 || h === 0) return;
      const room = (h / w) * BOARD_W - BOARD_H - HOUSING_MIN;
      setExtra(Math.round(Math.min(EXTRA_MAX, Math.max(0, room))));
    };
    fit();
    const ro = new ResizeObserver(fit);
    ro.observe(host);
    return () => {
      ro.disconnect();
      fx.attach(null);
    };
  }, [boardRef, fx]);

  const housing = HOUSING_MIN + Math.round(extra * 0.42);
  const deck = extra - Math.round(extra * 0.42);
  const viewH = housing + BOARD_H + deck;

  useLayoutEffect(() => {
    const svg = svgRef.current;
    if (!svg) return;
    const fit = () => fx.resize(svg.clientWidth, svg.clientHeight, housing, BOARD_H + deck);
    fit();
    const ro = new ResizeObserver(fit);
    ro.observe(svg);
    return () => ro.disconnect();
  }, [fx, housing, deck]);

  /**
   * 마우스가 달린 기기인지. PC에서는 누르지 않아도 조준이 따라다녀야 하고
   * 조준선도 늘 진해야 한다 — 눌러야만 보이면 화면이 죽어 있는 것처럼 느껴진다.
   */
  const [fine, setFine] = useState(false);
  useEffect(() => {
    setFine(window.matchMedia?.('(pointer: fine)').matches ?? false);
  }, []);

  const over = view.status === 'over';
  const locked = over || paused;

  const toAngle = useCallback((clientX: number, clientY: number) => {
    const el = svgRef.current;
    if (!el) return { angle: Math.PI / 2, below: false };
    let x: number;
    let y: number;
    const ctm = el.getScreenCTM?.();
    if (ctm) {
      const pt = el.createSVGPoint();
      pt.x = clientX;
      pt.y = clientY;
      const local = pt.matrixTransform(ctm.inverse());
      x = local.x;
      y = local.y;
    } else {
      const box = el.getBoundingClientRect();
      x = ((clientX - box.left) / box.width) * BOARD_W;
      y = ((clientY - box.top) / box.height) * viewH - housing;
    }
    // 발사구보다 아래를 가리키면 각도가 음수로 돌아 왼쪽 아래가 오른쪽 끝으로 붙는다.
    // 높이를 0에서 막으면 가리킨 쪽 끝으로 붙는다.
    const a = Math.atan2(Math.max(0, CANNON.y - y), x - CANNON.x);
    return { angle: Math.min(MAX_ANGLE, Math.max(MIN_ANGLE, a)), below: y > CANCEL_Y };
  }, [housing, viewH]);

  /**
   * 포인터 이벤트는 화면 주사율보다 촘촘히 들어온다(120Hz 이상도 흔하다).
   * 들어오는 족족 setState를 하면 한 프레임에 궤적 추적을 여러 번 돌리게 되므로
   * 프레임당 한 번으로 모아 준다.
   */
  const pendingAngle = useRef<number | null>(null);
  const rafId = useRef(0);

  useEffect(
    () => () => {
      if (rafId.current) cancelAnimationFrame(rafId.current);
    },
    [],
  );

  const queueAngle = useCallback((a: number) => {
    pendingAngle.current = a;
    if (rafId.current) return;
    rafId.current = requestAnimationFrame(() => {
      rafId.current = 0;
      if (pendingAngle.current !== null) setAngle(pendingAngle.current);
    });
  }, []);

  const guide = useMemo(
    () => aimGuide(view.tiles, view.parity, angle, AIM_BOUNCES),
    [view.tiles, view.parity, angle],
  );
  const preview = useMemo(
    () =>
      !locked && guide.cell
        ? findMatchPreview(view.tiles, guide.cell, view.current, view.parity)
        : [],
    [locked, guide.cell, view.tiles, view.current, view.parity],
  );

  // 키보드 조준. 눌린 동안 매 프레임 조금씩 돌려야 마우스와 같은 감각이 된다.
  const angleRef = useRef(angle);
  angleRef.current = angle;
  const shootRef = useRef(onShoot);
  shootRef.current = onShoot;
  const swapRef = useRef(onSwap);
  swapRef.current = onSwap;
  const lockedRef = useRef(locked);
  lockedRef.current = locked;

  /** 발사할 때 포신이 뒤로 밀렸다 돌아온다. 쐈다는 감각을 만든다. */
  const recoil = useCallback(() => {
    const el = barrelRef.current;
    if (!el) return;
    if (window.matchMedia?.('(prefers-reduced-motion: reduce)').matches) return;
    el.animate(
      [{ transform: 'translateY(0px)' }, { transform: 'translateY(7px)' }, { transform: 'translateY(0px)' }],
      { duration: 170, easing: 'ease-out' },
    );
  }, []);

  const fire = useCallback(
    (a: number) => {
      if (lockedRef.current) return;
      recoil();
      shootRef.current(a);
    },
    [recoil],
  );
  const fireRef = useRef(fire);
  fireRef.current = fire;

  /**
   * PC에서는 마우스가 보드 밖에 있어도 조준이 따라와야 한다.
   * 보드 폭이 460px이라 넓은 화면에서는 대부분이 보드 밖이고,
   * 거기서 조준이 멈추면 게임이 죽은 것처럼 느껴진다.
   */
  useEffect(() => {
    const onMove = (e: PointerEvent) => {
      if (lockedRef.current) return;
      if (activePointerId.current !== null && e.pointerId !== activePointerId.current) return;
      const at = toAngle(e.clientX, e.clientY);
      queueAngle(at.angle);
      if (activePointerId.current !== null) setCancel(at.below);
    };
    window.addEventListener('pointermove', onMove);
    return () => window.removeEventListener('pointermove', onMove);
  }, [queueAngle, toAngle]);

  useEffect(() => {
    const held = new Set<string>();
    let raf = 0;
    let last = 0;

    const tick = (now: number) => {
      const dt = Math.min(50, now - last);
      last = now;
      const dir = (held.has('ArrowLeft') ? 1 : 0) - (held.has('ArrowRight') ? 1 : 0);
      if (dir !== 0) {
        setAngle((a) =>
          Math.min(MAX_ANGLE, Math.max(MIN_ANGLE, a + dir * KEY_TURN_SPEED * dt)),
        );
      }
      raf = held.size > 0 ? requestAnimationFrame(tick) : 0;
    };

    const onDown = (e: KeyboardEvent) => {
      if (lockedRef.current) return;
      // 키보드로 버튼을 고른 상태라면 스페이스와 엔터는 그 버튼의 것이다.
      const onButton = document.activeElement?.matches('button:focus-visible') ?? false;
      if (onButton && (e.key === ' ' || e.key === 'Enter')) return;
      if (e.key === 'ArrowLeft' || e.key === 'ArrowRight') {
        e.preventDefault();
        if (held.has(e.key)) return;
        held.add(e.key);
        if (!raf) {
          last = performance.now();
          raf = requestAnimationFrame(tick);
        }
      } else if (e.key === ' ' || e.key === 'Enter') {
        e.preventDefault();
        if (e.repeat) return;
        fireRef.current(angleRef.current);
      } else if (e.key === 's' || e.key === 'S' || e.key === 'ArrowUp' || e.key === 'ArrowDown') {
        e.preventDefault();
        if (e.repeat) return;
        swapRef.current();
      }
    };

    const onBlur = () => held.clear();
    const onUp = (e: KeyboardEvent) => held.delete(e.key);

    window.addEventListener('keydown', onDown);
    window.addEventListener('keyup', onUp);
    window.addEventListener('blur', onBlur);
    return () => {
      window.removeEventListener('keydown', onDown);
      window.removeEventListener('keyup', onUp);
      window.removeEventListener('blur', onBlur);
      if (raf) cancelAnimationFrame(raf);
    };
  }, []);

  const handleDown = (e: React.PointerEvent) => {
    if (locked) return;
    if (activePointerId.current !== null) return;
    activePointerId.current = e.pointerId;
    svgRef.current?.setPointerCapture?.(e.pointerId);
    const at = toAngle(e.clientX, e.clientY);
    setAiming(true);
    setCancel(at.below);
    queueAngle(at.angle);
  };

  const handleUp = (e: React.PointerEvent) => {
    if (locked) return;
    if (activePointerId.current !== e.pointerId) return;
    activePointerId.current = null;
    setAiming(false);
    setCancel(false);
    const at = toAngle(e.clientX, e.clientY);
    if (!at.below) fire(at.angle);
  };

  const handleCancel = (e: React.PointerEvent) => {
    if (activePointerId.current !== e.pointerId) return;
    activePointerId.current = null;
    setAiming(false);
    setCancel(false);
  };

  const handleSwapPointer = (e: React.PointerEvent) => {
    e.stopPropagation();
    if (locked) return;
    onSwap();
  };

  const landing = guide.cell ? cellCenter(guide.cell, view.parity) : null;
  const flyingColor = view.flying ?? view.current;
  const danger = view.tiles.some((t) => t.r >= DANGER_FROM);
  const canSwap = !locked && view.current !== view.next;
  const aimPoints = guide.path.map((p) => `${p.x},${p.y}`).join(' ');

  return (
    <div className="board-wrap" ref={boardRef}>
    <svg
      ref={svgRef}
      className={`board${locked ? ' locked' : ''}`}
      viewBox={`0 ${-housing} ${BOARD_W} ${viewH}`}
      style={{ aspectRatio: `${BOARD_W} / ${viewH}` }}
      onPointerDown={handleDown}
      onPointerUp={handleUp}
      onPointerCancel={handleCancel}
      role="application"
      aria-label={t('board.ariaLabel')}
    >
      <Defs />

      {/* 보드 바탕 + 육각 격자 텍스처 + 외곽 베젤 */}
      <rect x={0} y={0} width={BOARD_W} height={BOARD_H} fill="url(#board-bg)" />
      <rect x={0} y={0} width={BOARD_W} height={BOARD_H} fill="url(#hex-grid)" />
      <rect x={0} y={0} width={BOARD_W} height={BOARD_H} fill="url(#board-glow)" />

      {/* 천장 기계와 콤보 단계판 */}
      <Housing height={housing} fired={view.shotsFired} />
      <ComboDeck top={BOARD_H} height={deck} combo={view.combo} />

      {/* 사망선 + 양 끝 기준 마커. 타일이 가까워지면 같이 붉게 뛴다. */}
      <g className={danger ? 'death-line danger' : 'death-line'}>
        <line
          x1={0}
          y1={DEATH_Y}
          x2={BOARD_W}
          y2={DEATH_Y}
          stroke={COLORS.deathLine}
          strokeWidth={1.4}
          strokeDasharray="6 5"
        />
        <path d={`M0,${DEATH_Y - 4}L6,${DEATH_Y}L0,${DEATH_Y + 4}Z`} fill={COLORS.deathLine} />
        <path
          d={`M${BOARD_W},${DEATH_Y - 4}L${BOARD_W - 6},${DEATH_Y}L${BOARD_W},${DEATH_Y + 4}Z`}
          fill={COLORS.deathLine}
        />
      </g>

      {/* 조준 보조선과 착지 예상 지점 */}
      {!locked && (
        <g className={cancel ? 'aim aim-off' : aiming || fine ? 'aim aim-live' : 'aim'}>
          <polyline
            className="aim-line-bg"
            points={aimPoints}
            fill="none"
            stroke="#060E12"
            strokeOpacity={0.45}
            strokeWidth={4.5}
            strokeLinecap="round"
            strokeLinejoin="round"
          />
          <polyline
            className="aim-line"
            points={aimPoints}
            fill="none"
            stroke={preview.length > 0 ? orbStyle(view.current).light : COLORS.aim}
            strokeWidth={2}
            strokeDasharray="2.5 9.5"
            strokeLinecap="round"
          />
          {landing && (
            <g>
              {preview.length > 0 && (
                <circle
                  cx={landing.x}
                  cy={landing.y}
                  r={ORB_R + 1.5}
                  fill="none"
                  stroke={orbStyle(view.current).light}
                  strokeOpacity={0.35}
                  strokeWidth={1.2}
                />
              )}
              <circle
                className={preview.length > 0 ? 'aim-mark match' : 'aim-mark'}
                cx={landing.x}
                cy={landing.y}
                r={ORB_R - 2}
                fill={preview.length > 0 ? orbStyle(view.current).rim : 'none'}
                fillOpacity={preview.length > 0 ? 0.18 : 0}
                stroke={orbStyle(view.current).rim}
                strokeWidth={preview.length > 0 ? 2.2 : 1.6}
                strokeDasharray={preview.length > 0 ? undefined : '4 4'}
              />
            </g>
          )}
          {preview.map((tile) => {
            const p = cellCenter(tile, view.parity);
            return (
              <circle
                key={tile.id}
                className="aim-preview"
                cx={p.x}
                cy={p.y}
                r={ORB_R + 1}
                fill="none"
                stroke={orbStyle(view.current).light}
                strokeWidth={2}
              />
            );
          })}
        </g>
      )}

      <g clipPath="url(#board-clip)">
        <TileLayer
          tiles={view.tiles}
          parity={view.parity}
          clearing={view.clearing}
          blasting={view.blasting}
          fresh={view.fresh}
          intro={view.intro}
          over={over}
        />

        {/* 아이템이 터진 자리의 충격파. key를 바꿔 애니메이션을 매번 처음부터 돌린다. */}
        {view.blast && (
          <g
            key={view.blast.key}
            className={`shock shock-${view.blast.item}`}
            style={{ transform: `translate(${view.blast.x}px, ${view.blast.y}px)` }}
          >
            {view.blast.item === 'line' ? (
              <rect x={-BOARD_W / 2} y={-ORB_R} width={BOARD_W} height={ORB_R * 2} rx={ORB_R} />
            ) : (
              <circle r={ORB_R} />
            )}
          </g>
        )}
      </g>

      {/* 발사구 베이스 데크 + 런처 */}
      <g style={{ transform: `translate(${CANNON.x}px, ${CANNON.y}px)` }}>
        {/* 하단 금속 가이드 아크 */}
        <path
          d="M-30,6 A30,30 0 0,1 30,6"
          fill="none"
          stroke={COLORS.railLive}
          strokeOpacity={0.18}
          strokeWidth={1.2}
        />
        <g className="barrel" style={{ transform: `rotate(${90 - (angle * 180) / Math.PI}deg)` }}>
          {/* 반동은 회전과 섞이지 않도록 안쪽 노드에서 따로 움직인다. */}
          <g ref={barrelRef}>
            <rect x={-5.5} y={-35} width={11} height={31} rx={5} fill="url(#barrel)" stroke="#0B1418" strokeWidth={0.8} />
            <rect x={-6.5} y={-36} width={13} height={5} rx={2} fill="url(#bezel-ring)" />
            <line x1={0} y1={-31} x2={0} y2={-16} stroke={orbStyle(view.current).light} strokeOpacity={0.9} strokeWidth={1.6} strokeLinecap="round" />
          </g>
        </g>
        <circle r={20} fill="url(#bezel-ring)" stroke="#0A1317" strokeWidth={1} />
        <circle r={17} fill="url(#socket)" stroke={COLORS.railLive} strokeOpacity={0.22} strokeWidth={1} />
        {!view.flying && !over && <Orb color={view.current} r={TILE_R - 4.5} />}
      </g>

      {/* 다음 탄 프리뷰 (누르거나 S/↑/↓로 현재 탄과 교체) */}
      <g
        className={`next-slot${canSwap ? ' can-swap' : ''}`}
        style={{ transform: `translate(${CANNON.x - 64}px, ${CANNON.y}px)` }}
        onPointerDown={handleSwapPointer}
        onPointerUp={(e) => e.stopPropagation()}
        onPointerCancel={(e) => e.stopPropagation()}
        role="button"
        aria-label={t('board.swapNext')}
      >
        <circle className="next-hit" r={23} fill="transparent" />
        <circle className="next-bezel" r={17.5} fill="url(#bezel-ring)" stroke="#0A1317" strokeWidth={0.8} />
        <circle
          className="next-socket"
          r={14.5}
          fill="url(#socket)"
          stroke={COLORS.rail}
          strokeWidth={1.2}
        />
        <g opacity={0.95}>
          <Orb color={view.next} r={10.8} />
        </g>
        {canSwap && (
          <path
            className="swap-badge"
            d="M-33,-5 L-24,-5 M-27.5,-8.5 L-24,-5 L-27.5,-1.5 M-24,5 L-33,5 M-29.5,1.5 L-33,5 L-29.5,8.5"
            fill="none"
            stroke={COLORS.railLive}
            strokeWidth={1.7}
            strokeLinecap="round"
            strokeLinejoin="round"
          />
        )}
        <text y={31} textAnchor="middle" fill={COLORS.textDim} fontSize={10.5} className="cap">
          NEXT
        </text>
      </g>

      {/*
        비행 중인 탄. 항상 마운트해 두고 좌표만 바깥에서 직접 쓴다.
        발사할 때마다 붙였다 떼면 첫 프레임이 비어 탄이 깜빡인다.
      */}
      <g ref={flightRef} className={view.flying !== null ? 'flight on' : 'flight'}>
        <Orb color={flyingColor} r={TILE_R - 2.5} />
      </g>

      {/* 사망선이 코앞이면 화면 가장자리가 붉게 뛴다. */}
      {danger && (
        <rect
          className="danger-veil"
          x={0}
          y={0}
          width={BOARD_W}
          height={BOARD_H}
          fill="url(#danger-glow)"
        />
      )}

      {/* 올클리어 전환 피드백 */}
      {view.allClear > 0 && (
        <rect
          key={view.allClear}
          className="allclear-veil"
          x={0}
          y={0}
          width={BOARD_W}
          height={BOARD_H}
          fill="url(#allclear-glow)"
        />
      )}

      {cancel && (
        <text x={BOARD_W / 2} y={CANNON.y - 58} textAnchor="middle" className="cancel-text" fill={COLORS.text}>
          {t('board.cancel')}
        </text>
      )}
    </svg>
    <canvas ref={canvasRef} className="fx" aria-hidden="true" />
    </div>
  );
}
