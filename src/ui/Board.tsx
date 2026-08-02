import { useCallback, useMemo, useRef, useState } from 'react';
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
import { COLORS, tierStyle } from '../config/theme';
import { cellCenter } from '../domain/hex';
import { aimGuide } from '../domain/trajectory';
import type { View } from '../state/useGame';

const BOARD_H = CANNON.y + 46;
const DEATH_Y = DEATH_ROW * ROW_H + TILE_R;

interface Props {
  view: View;
  busy: boolean;
  onShoot: (angle: number) => void;
}

export function Board({ view, busy, onShoot }: Props) {
  const svgRef = useRef<SVGSVGElement>(null);
  const [angle, setAngle] = useState(Math.PI / 2);
  const [aiming, setAiming] = useState(false);

  const locked = busy || view.status === 'over';

  const toAngle = useCallback((clientX: number, clientY: number) => {
    const el = svgRef.current;
    if (!el) return Math.PI / 2;
    const box = el.getBoundingClientRect();
    const x = ((clientX - box.left) / box.width) * BOARD_W;
    const y = ((clientY - box.top) / box.height) * BOARD_H;
    const a = Math.atan2(CANNON.y - y, x - CANNON.x);
    return Math.min(MAX_ANGLE, Math.max(MIN_ANGLE, a));
  }, []);

  const guide = useMemo(
    () => aimGuide(view.tiles, view.parity, angle, AIM_BOUNCES),
    [view.tiles, view.parity, angle],
  );

  const handleMove = (e: React.PointerEvent) => {
    if (locked) return;
    setAngle(toAngle(e.clientX, e.clientY));
  };

  const handleDown = (e: React.PointerEvent) => {
    if (locked) return;
    svgRef.current?.setPointerCapture?.(e.pointerId);
    setAiming(true);
    setAngle(toAngle(e.clientX, e.clientY));
  };

  const handleUp = (e: React.PointerEvent) => {
    if (locked) return;
    setAiming(false);
    onShoot(toAngle(e.clientX, e.clientY));
  };

  const gaugeRatio = (view.shotsFired % SHOTS_PER_DESCENT) / SHOTS_PER_DESCENT;
  const cur = tierStyle(view.current);
  const nxt = tierStyle(view.next);

  return (
    <svg
      ref={svgRef}
      className="board"
      viewBox={`0 0 ${BOARD_W} ${BOARD_H}`}
      onPointerDown={handleDown}
      onPointerMove={handleMove}
      onPointerUp={handleUp}
      onPointerCancel={() => setAiming(false)}
      role="application"
      aria-label="정련 보드"
    >
      {/* 하강 게이지 — 천장이 얼마나 곧 내려올지 */}
      <rect x={0} y={0} width={BOARD_W} height={4} fill={COLORS.rail} />
      <rect
        x={0}
        y={0}
        width={BOARD_W * gaugeRatio}
        height={4}
        fill={COLORS.railLive}
        style={{ transition: 'width 200ms linear' }}
      />

      {/* 사망선 */}
      <line
        x1={0}
        y1={DEATH_Y}
        x2={BOARD_W}
        y2={DEATH_Y}
        stroke={COLORS.deathLine}
        strokeWidth={1.5}
        strokeDasharray="6 5"
        opacity={0.7}
      />

      {/* 조준 보조선 */}
      {!locked && (
        <polyline
          className={aiming ? 'aim aim-live' : 'aim'}
          points={guide.path.map((p) => `${p.x},${p.y}`).join(' ')}
          fill="none"
          stroke={COLORS.aim}
          strokeWidth={2}
          strokeDasharray="3 9"
          strokeLinecap="round"
        />
      )}

      {/* 타일 */}
      {view.tiles.map((t) => {
        const p = cellCenter(t, view.parity);
        const s = tierStyle(t.tier);
        const state = view.clearing.has(t.id)
          ? 'clearing'
          : view.dropping.has(t.id)
            ? 'dropping'
            : view.fresh.has(t.id)
              ? 'fresh'
              : '';
        return (
          <g key={t.id} style={{ transform: `translate(${p.x}px, ${p.y}px)` }} className="slot">
            <g className={`tile ${state}`}>
              {s.glow > 0 && (
                <circle r={TILE_R + 4} fill={s.ring} opacity={0.16 * s.glow} />
              )}
              <circle r={TILE_R - 2} fill={s.fill} stroke={s.ring} strokeWidth={2} />
              <text
                textAnchor="middle"
                dominantBaseline="central"
                fill={s.ink}
                fontSize={16}
                fontWeight={700}
                className="num"
              >
                {t.tier}
              </text>
            </g>
          </g>
        );
      })}

      {/* 발사구 */}
      <g style={{ transform: `translate(${CANNON.x}px, ${CANNON.y}px)` }}>
        <g className="barrel" style={{ transform: `rotate(${90 - (angle * 180) / Math.PI}deg)` }}>
          <rect x={-5} y={-30} width={10} height={30} rx={3} fill={COLORS.rail} />
        </g>
        <circle r={16} fill={COLORS.panel} stroke={COLORS.rail} strokeWidth={2} />
        {!view.flying && view.status === 'playing' && (
          <g className="tile fresh">
            <circle r={TILE_R - 4} fill={cur.fill} stroke={cur.ring} strokeWidth={2} />
            <text
              textAnchor="middle"
              dominantBaseline="central"
              fill={cur.ink}
              fontSize={15}
              fontWeight={700}
              className="num"
            >
              {view.current}
            </text>
          </g>
        )}
      </g>

      {/* 다음 탄 프리뷰 */}
      <g style={{ transform: `translate(${CANNON.x - 62}px, ${CANNON.y}px)` }} opacity={0.85}>
        <circle r={12} fill={nxt.fill} stroke={nxt.ring} strokeWidth={1.5} />
        <text
          textAnchor="middle"
          dominantBaseline="central"
          fill={nxt.ink}
          fontSize={11}
          fontWeight={700}
          className="num"
        >
          {view.next}
        </text>
        <text y={26} textAnchor="middle" fill={COLORS.textDim} fontSize={9} className="num">
          NEXT
        </text>
      </g>

      {/* 비행 중인 탄 */}
      {view.flying && (
        <g style={{ transform: `translate(${view.flying.p.x}px, ${view.flying.p.y}px)` }}>
          <circle
            r={TILE_R - 3}
            fill={tierStyle(view.flying.tier).fill}
            stroke={tierStyle(view.flying.tier).ring}
            strokeWidth={2}
          />
          <text
            textAnchor="middle"
            dominantBaseline="central"
            fill={tierStyle(view.flying.tier).ink}
            fontSize={15}
            fontWeight={700}
            className="num"
          >
            {view.flying.tier}
          </text>
        </g>
      )}
    </svg>
  );
}
