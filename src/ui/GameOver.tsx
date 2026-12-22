import { useEffect, useRef } from 'react';
import { useI18n } from '../state/i18n';
import type { View } from '../state/useGame';
import { useShare } from './useShare';

interface Props {
  view: View;
  onRestart: () => void;
  onTitle: () => void;
}

export function GameOver({ view, onRestart, onTitle }: Props) {
  const { t } = useI18n();
  const { share, toast } = useShare();
  const { run, score } = view;
  const record = score > 0 && score > run.startBest;
  const panel = useRef<HTMLDivElement>(null);

  // 화면 낭독기와 키보드가 새로 뜬 결과로 바로 오게 한다.
  useEffect(() => panel.current?.focus(), []);

  const rows: [string, number][] = [
    [t('over.popped'), run.popped],
    [t('over.maxCombo'), run.maxCombo],
    [t('over.maxDrop'), run.maxDrop],
  ];

  return (
    <div className="overlay over" role="dialog" aria-modal="true" aria-label={t('over.label')} tabIndex={-1} ref={panel}>
      <p className="over-label">{t('over.label')}</p>
      <p className="over-score">{score.toLocaleString()}</p>
      {record ? (
        <p className="over-record">{t('over.record')}</p>
      ) : (
        <p className="over-best">{t('over.best', { score: view.best.toLocaleString() })}</p>
      )}

      <dl className="over-stats">
        {rows.map(([label, value]) => (
          <div key={label}>
            <dt>{label}</dt>
            <dd>{value.toLocaleString()}</dd>
          </div>
        ))}
      </dl>

      <div className="over-menu">
        <button type="button" className="btn btn-main" onClick={onRestart}>
          {t('over.restart')}
        </button>
        <button
          type="button"
          className="btn"
          onClick={() => void share(t('over.shareText', { score: score.toLocaleString() }), true)}
        >
          {t('over.share')}
        </button>
        <button type="button" className="btn btn-quiet" onClick={onTitle}>
          {t('over.title')}
        </button>
      </div>
      {toast && <div className="toast" role="status">{toast}</div>}
    </div>
  );
}
