import { memo } from 'react';
import { BOARD_W, COMBO_MULT, SHOTS_PER_DESCENT } from '../config/balance';
import { COLORS, MACHINE } from '../config/theme';
import { useI18n } from '../state/i18n';

/** 천장 기계의 최소 높이. 하강 램프가 늘 보여야 하므로 이만큼은 어느 화면에서든 남긴다. */
export const HOUSING_MIN = 32;

const hexPoints = (r: number) =>
  Array.from({ length: 6 }, (_, i) => {
    const a = (Math.PI / 3) * i - Math.PI / 2;
    return `${(Math.cos(a) * r).toFixed(2)},${(Math.sin(a) * r).toFixed(2)}`;
  }).join(' ');

function Pipe({ x1, y1, x2, y2, w }: { x1: number; y1: number; x2: number; y2: number; w: number }) {
  const line = { x1, y1, x2, y2 };
  return (
    <>
      <line {...line} stroke={MACHINE.ink} strokeWidth={w + 2.5} />
      <line {...line} stroke={MACHINE.copperDark} strokeWidth={w} />
      <line {...line} stroke={MACHINE.copper} strokeWidth={w * 0.66} />
      <line {...line} stroke={MACHINE.copperLight} strokeOpacity={0.6} strokeWidth={w * 0.16} />
    </>
  );
}

/** 배관이 판에 박히는 자리의 이음쇠. */
function Flange({ x, y, w }: { x: number; y: number; w: number }) {
  return (
    <rect x={x - w / 2} y={y - 3} width={w} height={6} rx={1.5} fill={MACHINE.copper} stroke={MACHINE.ink} strokeWidth={0.8} />
  );
}

/**
 * 천장 기계. 하강까지 남은 발 수를 램프로 보여 준다 —
 * 숫자를 화면 귀퉁이에 두면 정작 줄이 내려오는 자리를 보고 있을 때 놓친다.
 */
export const Housing = memo(function Housing({ height, fired }: { height: number; fired: number }) {
  const { t } = useI18n();
  const used = fired % SHOTS_PER_DESCENT;
  const left = SHOTS_PER_DESCENT - used;
  const pipes = height - HOUSING_MIN;
  const mainY = -HOUSING_MIN - pipes * 0.56;
  const gap = 22;
  const panelW = 210;

  return (
    <g>
      <rect x={0} y={-height} width={BOARD_W} height={height} fill="url(#housing)" />

      {pipes > 24 && (
        <g>
          {[42, 104, 256, 318].map((x) => (
            <g key={x}>
              <Pipe x1={x} y1={mainY} x2={x} y2={-HOUSING_MIN} w={11} />
              <Flange x={x} y={-HOUSING_MIN - 3} w={19} />
            </g>
          ))}
          <Pipe x1={0} y1={mainY} x2={BOARD_W} y2={mainY} w={16} />
          <Flange x={9} y={mainY} w={9} />
          <Flange x={BOARD_W - 9} y={mainY} w={9} />
          {/* 한 발 쏠 때마다 밸브가 한 칸 돌아간다. */}
          <g style={{ transform: `translate(${BOARD_W / 2}px, ${mainY}px)` }}>
            <circle r={21} fill={MACHINE.steelDark} stroke={MACHINE.ink} strokeWidth={1.5} />
            <g className="valve" style={{ transform: `rotate(${fired * 60}deg)` }}>
              <polygon points={hexPoints(17)} fill="none" stroke={MACHINE.copper} strokeWidth={5} strokeLinejoin="round" />
              <path d="M0,-15V15M-13,-7.5L13,7.5M-13,7.5L13,-7.5" stroke={MACHINE.copper} strokeWidth={3} />
              <circle r={5} fill={MACHINE.copperLight} />
              <circle cy={-17} r={3} fill={MACHINE.copperLight} />
            </g>
          </g>
        </g>
      )}

      <rect x={0} y={-HOUSING_MIN} width={BOARD_W} height={HOUSING_MIN} fill="url(#plate)" />
      {[12, BOARD_W - 12].map((x) => (
        <polygon key={x} points={hexPoints(4)} transform={`translate(${x} ${-HOUSING_MIN / 2})`} fill={MACHINE.steelDark} stroke={MACHINE.steelLight} strokeWidth={0.8} />
      ))}

      <rect x={(BOARD_W - panelW) / 2} y={-27} width={panelW} height={22} rx={11} fill={MACHINE.ink} fillOpacity={0.72} />
      <text x={(BOARD_W - panelW) / 2 + 13} y={-15.6} dominantBaseline="middle" className="gauge-text" fill={COLORS.text}>
        {t('hud.descent')}
      </text>
      {Array.from({ length: SHOTS_PER_DESCENT }, (_, i) => {
        const lit = i < left;
        const x = (BOARD_W + panelW) / 2 - 15 - (SHOTS_PER_DESCENT - 1 - i) * gap;
        const color = left === 1 ? MACHINE.lampHot : MACHINE.lampOn;
        return (
          <g key={i} transform={`translate(${x} -16)`}>
            {lit && <circle r={9.5} fill={color} fillOpacity={0.22} className={left === 1 ? 'lamp-hot' : undefined} />}
            <polygon points={hexPoints(6.4)} fill={lit ? color : MACHINE.lampOff} stroke={MACHINE.steelLight} strokeWidth={0.8} />
          </g>
        );
      })}
      <title>{`${t('hud.descent')} ${t('hud.shots', { count: left })}`}</title>
    </g>
  );
});

/** 콤보 단계판. 지금 몇 배인지, 다음에 몇 배가 되는지 한 줄로 보인다. */
export const ComboDeck = memo(function ComboDeck({
  top,
  height,
  combo,
}: {
  top: number;
  height: number;
  combo: number;
}) {
  const { t } = useI18n();
  if (height < 46) return null;
  const label = height > 84;
  const y = top + height / 2 + (label ? 11 : 0);
  const step = 54;
  const x0 = BOARD_W / 2 - (step * (COMBO_MULT.length - 1)) / 2;
  const level = Math.min(combo, COMBO_MULT.length);

  return (
    <g>
      <rect x={0} y={top} width={BOARD_W} height={height} fill="url(#housing)" />
      <line x1={0} x2={BOARD_W} y1={top} y2={top} stroke={MACHINE.steelLight} strokeOpacity={0.5} />
      {label && (
        <text x={BOARD_W / 2} y={y - 34} textAnchor="middle" className="gauge-text" fill={COLORS.textDim}>
          {t('deck.combo')}
        </text>
      )}
      <Pipe x1={0} y1={y} x2={BOARD_W} y2={y} w={9} />
      {COMBO_MULT.map((mult, i) => {
        const lit = i < level;
        const now = i === level - 1;
        return (
          <g key={mult} transform={`translate(${x0 + step * i} ${y})`}>
            <polygon
              points={hexPoints(20)}
              fill={lit ? MACHINE.lampOn : MACHINE.steelDark}
              stroke={lit ? MACHINE.copperLight : MACHINE.steelLight}
              strokeWidth={now ? 2.6 : 1.3}
              strokeLinejoin="round"
              className={now ? 'cell-now' : undefined}
              key={now ? `now-${combo}` : 'cell'}
            />
            <text textAnchor="middle" dominantBaseline="central" className="cell-text" fill={lit ? MACHINE.ink : COLORS.textDim}>
              ×{mult}
            </text>
          </g>
        );
      })}
    </g>
  );
});
