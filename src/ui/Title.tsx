import { useState } from 'react';
import { useI18n } from '../state/i18n';
import { HomeLink } from './HomeLink';
import { LangSwitch } from './LangSwitch';

interface Props {
  best: number;
  /** 저장된 판이 있으면 이어하기를 띄운다. */
  hasSession: boolean;
  onContinue: () => void;
  onNewGame: () => void;
  onHelp: () => void;
}

export function Title({ best, hasSession, onContinue, onNewGame, onHelp }: Props) {
  const { t } = useI18n();
  const [toast, setToast] = useState<string | null>(null);

  /**
   * 공유. 모바일은 시스템 공유 시트를 쓰고, 없으면 주소를 복사한다.
   * 둘 다 네트워크를 쓰지 않으므로 오프라인 원칙과 CSP에 걸리지 않는다.
   */
  const share = async () => {
    const url = window.location.href;
    const text = t('app.tagline');

    if (navigator.share) {
      try {
        await navigator.share({ title: t('app.title'), text, url });
        return;
      } catch {
        // 사용자가 공유를 취소한 경우도 여기로 온다. 복사로 넘어가지 않고 끝낸다.
        return;
      }
    }

    try {
      await navigator.clipboard.writeText(url);
      setToast(t('title.copied'));
    } catch {
      setToast(t('title.copyFailed'));
    }
    window.setTimeout(() => setToast(null), 1800);
  };

  return (
    <div className="title">
      <HomeLink className="title-home" />

      <div className="title-mark" aria-hidden="true">
        <svg className="title-hex" viewBox="0 0 120 110">
          <polygon
            points="60,4 110,30 110,80 60,106 10,80 10,30"
            fill="rgba(19, 34, 41, 0.72)"
            stroke="rgba(127, 232, 210, 0.28)"
            strokeWidth={1.5}
          />
          <polygon
            points="60,11 103,34 103,76 60,99 17,76 17,34"
            fill="none"
            stroke="rgba(127, 232, 210, 0.1)"
            strokeWidth={1}
          />
        </svg>
        <span className="title-orb o1" />
        <span className="title-orb o2" />
        <span className="title-orb o3" />
      </div>

      <h1 className="title-name">{t('app.title')}</h1>
      <p className="title-sub">{t('app.tagline')}</p>

      {best > 0 && <p className="title-best">{t('title.best', { score: best.toLocaleString() })}</p>}

      <div className="title-menu">
        {hasSession && (
          <button className="btn btn-main" onClick={onContinue}>
            {t('title.continue')}
          </button>
        )}
        <button className={hasSession ? 'btn' : 'btn btn-main'} onClick={onNewGame}>
          {hasSession ? t('title.newGame') : t('title.start')}
        </button>
        <button className="btn" onClick={onHelp}>
          {t('title.help')}
        </button>
        <button className="btn" onClick={share}>
          {t('title.share')}
        </button>
      </div>

      <LangSwitch />

      <p className="title-foot">{t('app.installHint')}</p>

      {toast && <div className="toast">{toast}</div>}
    </div>
  );
}
