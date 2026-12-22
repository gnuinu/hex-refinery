import { useI18n } from '../state/i18n';
import { HomeLink } from './HomeLink';
import { LangSwitch } from './LangSwitch';
import { useShare } from './useShare';

interface Props {
  best: number;
  /** 저장된 판이 있으면 이어하기를 띄운다. */
  hasSession: boolean;
  onContinue: () => void;
  onNewGame: () => void;
  onHelp: () => void;
}

/** 시작 화면. 뒤의 보드를 가리지 않고 아래쪽 절반만 쓴다 — 무슨 게임인지는 구슬이 말한다. */
export function Title({ best, hasSession, onContinue, onNewGame, onHelp }: Props) {
  const { t } = useI18n();
  const { share, toast } = useShare();

  return (
    <div className="title">
      <HomeLink className="title-home" />

      <h1 className="title-name">{t('app.title')}</h1>
      <p className="title-sub">{t('app.tagline')}</p>
      {best > 0 && <p className="title-best">{t('title.best', { score: best.toLocaleString() })}</p>}

      <div className="title-menu">
        <button type="button" className="btn btn-main" onClick={hasSession ? onContinue : onNewGame}>
          {hasSession ? t('title.continue') : t('title.start')}
        </button>
        <div className="title-row">
          {hasSession && (
            <button type="button" className="btn" onClick={onNewGame}>
              {t('title.newGame')}
            </button>
          )}
          <button type="button" className="btn" onClick={onHelp}>
            {t('title.help')}
          </button>
          <button type="button" className="btn" onClick={() => void share(t('app.tagline'))}>
            {t('title.share')}
          </button>
        </div>
      </div>

      <LangSwitch />
      <p className="title-foot">{t('app.installHint')}</p>

      {toast && <div className="toast" role="status">{toast}</div>}
    </div>
  );
}
