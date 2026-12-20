import { memo, useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  AIM_BOUNCES,
  BOARD_W,
  CANNON,
  DEATH_ROW,
  MAX_ANGLE,
  MIN_ANGLE,
  ROW_H,
  SHOTS_PER_DESCENT,
  TILE_R,
} from '../config/balance';
import { COLORS, MARK, ORBS, orbStyle } from '../config/theme';
import { cellCenter } from '../domain/hex';
import { findMatchPreview } from '../domain/match';
import { aimGuide } from '../domain/trajectory';
import type { ItemKind, Tile } from '../domain/types';
import type { View } from '../state/useGame';

const BOARD_H = CANNON.y + 46;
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
  boardRef: React.RefObject<SVGSVGElement | null>;
  /** 시작 화면이나 설명/메뉴가 떠 있는 동안은 조준도 발사도 막는다. */
  paused: boolean;
}

/** 타일이 이 행까지 내려오면 화면에 붉은 경고를 깐다. */
const DANGER_FROM = DEATH_ROW - 2;

/**
 * 구체 하나. 원 세 장으로 만든다 —
 * 몸통(구면 그라디언트) · 광택 · 림라이트.
 * 필터(blur, drop-shadow)는 쓰지 않는다. 타일이 90개까지 늘어나므로
 * 프레임마다 필터를 다시 계산하면 그게 곧 끊김이 된다.
 */
function Orb({ color, r, item }: { color: number; r: number; item?: ItemKind }) {
  const s = orbStyle(color);
  return (
    <>
      <circle r={r} fill={`url(#orb-${color})`} />
      <circle r={r} fill="url(#orb-gloss)" />
      <circle r={r} fill="none" stroke={s.rim} strokeWidth={1.3} strokeOpacity={0.55} />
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
          <circle r={MARK_BASE_R * 0.64} fill={MARK.plate} />
          <path
            d={ITEM_PATH[item]}
            fill={MARK.glyph}
            stroke={MARK.glyphEdge}
            strokeWidth={0.9}
            strokeLinejoin="round"
          />
        </g>
      )}
    </>
  );
}

/** 그라디언트 정의. 색마다 한 번씩만 만들고 모든 타일이 참조한다. */
const Defs = memo(function Defs() {
  return (
    <defs>
      {ORBS.map((o, i) =>
        i === 0 ? null : (
          <radialGradient key={i} id={`orb-${i}`} cx="34%" cy="28%" r="76%">
            <stop offset="0%" stopColor={o.light} />
            <stop offset="52%" stopColor={o.base} />
            <stop offset="100%" stopColor={o.deep} />
          </radialGradient>
        ),
      )}

      {/* 위쪽에서 들어오는 빛. 모든 색이 공유한다. */}
      <radialGradient id="orb-gloss" cx="33%" cy="22%" r="45%">
        <stop offset="0%" stopColor="#FFFFFF" stopOpacity={0.5} />
        <stop offset="55%" stopColor="#FFFFFF" stopOpacity={0.07} />
        <stop offset="100%" stopColor="#FFFFFF" stopOpacity={0} />
      </radialGradient>

      <linearGradient id="barrel" x1="0" y1="0" x2="1" y2="0">
        <stop offset="0%" stopColor="#1B2E36" />
        <stop offset="45%" stopColor="#3D5B66" />
        <stop offset="100%" stopColor="#1B2E36" />
      </linearGradient>

      <radialGradient id="socket" cx="50%" cy="34%" r="70%">
        <stop offset="0%" stopColor="#1D323B" />
        <stop offset="100%" stopColor="#0B1418" />
      </radialGradient>

      {/*
        보드 바탕은 CSS가 아니라 SVG 안에 둔다.
        SVG는 뷰포트 비율이 맞지 않으면 그림을 가운데 정렬하고 남는 자리를 비우는데,
        배경을 CSS로 깔면 그 빈 자리까지 칠해져 위아래로 죽은 띠가 생긴다.
      */}
      <linearGradient id="board-bg" x1="0" y1="0" x2="0" y2="1">
        <stop offset="0%" stopColor="#16272F" />
        <stop offset="72%" stopColor={COLORS.bg} />
        <stop offset="100%" stopColor={COLORS.bg} />
      </linearGradient>

      <radialGradient id="board-glow" cx="50%" cy="0%" r="68%">
        <stop offset="0%" stopColor={COLORS.railLive} stopOpacity={0.1} />
        <stop offset="100%" stopColor={COLORS.railLive} stopOpacity={0} />
      </radialGradient>

      {/*
        SVG 요소는 뷰박스보다 크게 늘어나 있고 그 여백에도 그림이 그려진다.
        충격파나 떨어지는 타일이 보드 밖으로 삐져나가지 않게 잘라 낸다.
      */}
      <clipPath id="board-clip">
        <rect x={0} y={0} width={BOARD_W} height={BOARD_H} rx={10} />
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
  dropping: ReadonlySet<number>;
  fresh: ReadonlySet<number>;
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
  dropping,
  fresh,
}: LayerProps) {
  return (
    <g>
      {tiles.map((t) => {
        const p = cellCenter(t, parity);
        const state = clearing.has(t.id)
          ? 'clearing'
          : blasting.has(t.id)
            ? 'blasting'
            : dropping.has(t.id)
              ? 'dropping'
              : fresh.has(t.id)
                ? 'fresh'
                : '';
        // 낙하가 일제히 수직으로 떨어지면 판박이로 보인다. id로 좌우 흔들림을 준다.
        const drift = ((t.id * 37) % 23) - 11;
        return (
          <g key={t.id} className="slot" style={{ transform: `translate(${p.x}px, ${p.y}px)` }}>
            <g
              className={`orb ${state}`}
              style={
                { '--drift': `${drift}px`, '--spin': `${drift * 3}deg` } as React.CSSProperties
              }
            >
              <Orb color={t.color} r={ORB_R} item={t.item} />
            </g>
          </g>
        );
      })}
    </g>
  );
});

export function Board({ view, onShoot, onSwap, flightRef, boardRef, paused }: Props) {
  const svgRef = boardRef;
  const barrelRef = useRef<SVGGElement>(null);
  const activePointerId = useRef<number | null>(null);
  const [angle, setAngle] = useState(Math.PI / 2);
  const [aiming, setAiming] = useState(false);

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
    if (!el) return Math.PI / 2;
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
      y = ((clientY - box.top) / box.height) * BOARD_H;
    }
    const a = Math.atan2(CANNON.y - y, x - CANNON.x);
    return Math.min(MAX_ANGLE, Math.max(MIN_ANGLE, a));
  }, []);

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
      queueAngle(toAngle(e.clientX, e.clientY));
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
    setAiming(true);
    queueAngle(toAngle(e.clientX, e.clientY));
  };

  const handleUp = (e: React.PointerEvent) => {
    if (locked) return;
    if (activePointerId.current !== e.pointerId) return;
    activePointerId.current = null;
    setAiming(false);
    fire(toAngle(e.clientX, e.clientY));
  };

  const handleCancel = (e: React.PointerEvent) => {
    if (activePointerId.current !== e.pointerId) return;
    activePointerId.current = null;
    setAiming(false);
  };

  const handleSwapPointer = (e: React.PointerEvent) => {
    e.stopPropagation();
    if (locked) return;
    onSwap();
  };

  const gaugeRatio = (view.shotsFired % SHOTS_PER_DESCENT) / SHOTS_PER_DESCENT;
  const landing = guide.cell ? cellCenter(guide.cell, view.parity) : null;
  const flyingColor = view.flying ?? view.current;
  const danger = view.tiles.some((t) => t.r >= DANGER_FROM);
  const canSwap = !locked && view.current !== view.next;

  return (
    <svg
      ref={svgRef}
      className={`board${locked ? ' locked' : ''}`}
      viewBox={`0 0 ${BOARD_W} ${BOARD_H}`}
      onPointerDown={handleDown}
      onPointerUp={handleUp}
      onPointerCancel={handleCancel}
      role="application"
      aria-label="게임 보드"
    >
      <Defs />

      <rect x={0} y={0} width={BOARD_W} height={BOARD_H} rx={10} fill="url(#board-bg)" />
      <rect x={0} y={0} width={BOARD_W} height={BOARD_H} rx={10} fill="url(#board-glow)" />
      <rect
        x={0.5}
        y={0.5}
        width={BOARD_W - 1}
        height={BOARD_H - 1}
        rx={10}
        fill="none"
        stroke={COLORS.railLive}
        strokeOpacity={0.07}
      />

      {/* 하강 게이지 — 천장이 얼마나 곧 내려올지 */}
      <rect x={0} y={0} width={BOARD_W} height={4} fill={COLORS.rail} />
      <rect
        x={0}
        y={0}
        width={BOARD_W * gaugeRatio}
        height={4}
        fill={COLORS.railLive}
        className="gauge"
      />

      {/* 사망선. 타일이 가까워지면 같이 붉게 뛴다. */}
      <line
        className={danger ? 'death-line danger' : 'death-line'}
        x1={0}
        y1={DEATH_Y}
        x2={BOARD_W}
        y2={DEATH_Y}
        stroke={COLORS.deathLine}
        strokeWidth={1.5}
        strokeDasharray="6 5"
      />

      {/* 조준 보조선과 착지 예상 지점 */}
      {!locked && (
        <g className={aiming || fine ? 'aim aim-live' : 'aim'}>
          <polyline
            className="aim-line"
            points={guide.path.map((p) => `${p.x},${p.y}`).join(' ')}
            fill="none"
            stroke={COLORS.aim}
            strokeWidth={2}
            strokeDasharray="2 10"
            strokeLinecap="round"
          />
          {landing && (
            <circle
              className={preview.length > 0 ? 'aim-mark match' : 'aim-mark'}
              cx={landing.x}
              cy={landing.y}
              r={ORB_R - 2}
              fill={preview.length > 0 ? orbStyle(view.current).rim : 'none'}
              fillOpacity={preview.length > 0 ? 0.16 : 0}
              stroke={orbStyle(view.current).rim}
              strokeWidth={preview.length > 0 ? 2.2 : 1.6}
              strokeDasharray={preview.length > 0 ? undefined : '4 4'}
            />
          )}
          {preview.map((t) => {
            const p = cellCenter(t, view.parity);
            return (
              <circle
                key={t.id}
                className="aim-preview"
                cx={p.x}
                cy={p.y}
                r={ORB_R + 0.8}
                fill="none"
                stroke={orbStyle(view.current).rim}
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
          dropping={view.dropping}
          fresh={view.fresh}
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

      {/* 발사구 */}
      <g style={{ transform: `translate(${CANNON.x}px, ${CANNON.y}px)` }}>
        <g className="barrel" style={{ transform: `rotate(${90 - (angle * 180) / Math.PI}deg)` }}>
          {/* 반동은 회전과 섞이지 않도록 안쪽 노드에서 따로 움직인다. */}
          <g ref={barrelRef}>
            <rect x={-4.5} y={-34} width={9} height={30} rx={4.5} fill="url(#barrel)" />
          </g>
        </g>
        <circle r={17} fill="url(#socket)" stroke={COLORS.rail} strokeWidth={2} />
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
        aria-label="다음 탄과 교체"
      >
        <circle className="next-hit" r={22} fill="transparent" />
        <circle
          className="next-socket"
          r={15}
          fill="url(#socket)"
          stroke={COLORS.rail}
          strokeWidth={1.5}
        />
        <g opacity={0.9}>
          <Orb color={view.next} r={11} />
        </g>
        <text y={28} textAnchor="middle" fill={COLORS.textDim} fontSize={9} className="cap">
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
          rx={10}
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
          rx={10}
          fill="url(#allclear-glow)"
        />
      )}
    </svg>
  );
}
