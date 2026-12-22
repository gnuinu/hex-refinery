import { useEffect } from 'react';
import { orbStyle } from '../config/theme';
import { COMBO_MULT, MIN_MATCH, SHOTS_PER_DESCENT } from '../config/balance';
import { useI18n } from '../state/i18n';

/** 설명에 쓰는 작은 문양. 보드에 그리는 것과 같은 모양을 축소해 쓴다. */
function Glyph({ kind }: { kind: 'bomb' | 'line' | 'color' }) {
  const paths = {
    bomb: 'M0,-9.8L2.2,-3.3L7.6,-6.3L5.2,-1L11,0L5.2,1L7.6,6.3L2.2,3.3L0,9.8L-2.2,3.3L-7.6,6.3L-5.2,1L-11,0L-5.2,-1L-7.6,-6.3L-2.2,-3.3Z',
    line: 'M-10,0L-4.5,-5.2L-4.5,-2L4.5,-2L4.5,-5.2L10,0L4.5,5.2L4.5,2L-4.5,2L-4.5,5.2Z',
    color: 'M0,-10L2.9,-3.1L10,-3.1L4.3,1.2L6.2,8.1L0,4L-6.2,8.1L-4.3,1.2L-10,-3.1L-2.9,-3.1Z',
  };
  return (
    <svg className="help-glyph" viewBox="-14 -14 28 28" aria-hidden="true">
      <circle r="13" fill="rgba(19,34,41,0.9)" stroke="rgba(127,232,210,0.28)" strokeWidth="1" />
      <path d={paths[kind]} fill="#fff" fillOpacity="0.95" />
    </svg>
  );
}

/** 규칙 그림에 쓰는 납작한 구슬. */
function Dot({ x, y, color, faded }: { x: number; y: number; color: number; faded?: boolean }) {
  const s = orbStyle(color);
  return (
    <g transform={`translate(${x} ${y})`} opacity={faded ? 0.28 : 1}>
      <circle r={9.4} fill={s.base} stroke={s.deep} strokeWidth={1.2} />
      <ellipse cx={-2.8} cy={-3.8} rx={2.8} ry={1.5} transform="rotate(-28 -2.8 -3.8)" fill="#fff" fillOpacity={0.5} />
    </g>
  );
}

const ARROW = 'M0,-8V8M-4.5,3.5L0,8L4.5,3.5';

/** 같은 색 둘이 붙어 터지는 그림. */
function MatchArt() {
  const glow = orbStyle(1).light;
  return (
    <svg className="help-art" viewBox="0 0 120 74" aria-hidden="true">
      <Dot x={30} y={14} color={5} />
      <Dot x={50} y={14} color={1} />
      <Dot x={70} y={14} color={3} />
      <Dot x={90} y={14} color={3} />
      <Dot x={60} y={31.3} color={1} />
      <circle cx={50} cy={14} r={11.6} fill="none" stroke={glow} strokeWidth={1.8} />
      <circle cx={60} cy={31.3} r={11.6} fill="none" stroke={glow} strokeWidth={1.8} />
      <path d={ARROW} transform="translate(60 57) rotate(180)" fill="none" stroke={glow} strokeWidth={2.4} strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  );
}

/** 위가 끊긴 덩어리가 떨어지는 그림. */
function DropArt() {
  return (
    <svg className="help-art" viewBox="0 0 120 74" aria-hidden="true">
      <Dot x={30} y={14} color={5} />
      <Dot x={90} y={14} color={3} />
      <Dot x={50} y={14} color={1} faded />
      <Dot x={70} y={14} color={1} faded />
      <Dot x={50} y={42} color={2} />
      <Dot x={70} y={42} color={6} />
      <path d={ARROW} transform="translate(50 63)" fill="none" stroke="#9FF3E2" strokeWidth={2.4} strokeLinecap="round" strokeLinejoin="round" />
      <path d={ARROW} transform="translate(70 63)" fill="none" stroke="#9FF3E2" strokeWidth={2.4} strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  );
}

export function Help({ onClose }: { onClose: () => void }) {
  const { t } = useI18n();

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [onClose]);

  const topMult = COMBO_MULT[COMBO_MULT.length - 1];

  return (
    <div className="sheet" role="dialog" aria-modal="true" aria-label={t('help.title')}>
      <div className="sheet-body">
        <h2 className="sheet-title">{t('help.title')}</h2>

        <section className="help-block">
          <h3>{t('help.basic.heading')}</h3>
          <div className="help-rule">
          <MatchArt />
          <p>
            {t('help.basic.p1a')}
            <b>{t('help.basic.p1b', { min: MIN_MATCH })}</b>
            {t('help.basic.p1c')}
          </p>
          </div>
          <div className="help-rule">
          <DropArt />
          <p>
            {t('help.basic.p2a')}
            <b>{t('help.basic.p2b')}</b>
            {t('help.basic.p2c')}
          </p>
          </div>
          <p>{t('help.basic.p3', { descent: SHOTS_PER_DESCENT })}</p>
        </section>

        <section className="help-block">
          <h3>{t('help.items.heading')}</h3>
          <p>{t('help.items.lead')}</p>
          <ul className="help-items">
            <li>
              <Glyph kind="bomb" />
              <span>
                <b>{t('item.bomb')}</b> {t('help.items.bomb')}
              </span>
            </li>
            <li>
              <Glyph kind="line" />
              <span>
                <b>{t('item.line')}</b> {t('help.items.line')}
              </span>
            </li>
            <li>
              <Glyph kind="color" />
              <span>
                <b>{t('item.color')}</b> {t('help.items.color')}
              </span>
            </li>
          </ul>
        </section>

        <section className="help-block">
          <h3>{t('help.combo.heading')}</h3>
          <p>{t('help.combo.body', { mult: topMult })}</p>
        </section>

        <section className="help-block">
          <h3>{t('help.controls.heading')}</h3>
          <p>{t('help.controls.p1')}</p>
          <p>{t('help.controls.p2')}</p>
          <p>{t('help.controls.p3')}</p>
          <p>{t('help.controls.p4')}</p>
        </section>

        <button className="btn btn-main sheet-close" onClick={onClose}>
          {t('help.close')}
        </button>
      </div>
    </div>
  );
}
