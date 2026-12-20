import { COMBO_SHOW_FROM, SHOTS_PER_DESCENT } from '../config/balance';
import { useI18n } from '../state/i18n';
import type { View } from '../state/useGame';

interface Props {
  view: View;
  muted: boolean;
  onToggleMute: () => void;
  onOpenMenu: () => void;
}

export function Hud({ view, muted, onToggleMute, onOpenMenu }: Props) {
  const { t } = useI18n();
  const until = SHOTS_PER_DESCENT - (view.shotsFired % SHOTS_PER_DESCENT);
  const combo = view.combo >= COMBO_SHOW_FROM ? view.combo : 0;

  return (
    <header className="hud">
      <div className="hud-block">
        <span className="hud-label">{t('hud.score')}</span>
        {/* key가 바뀌면 새로 마운트되면서 튀어오르는 연출이 다시 돈다. */}
        <span className="hud-value pop" key={view.score}>
          {view.score.toLocaleString()}
        </span>
      </div>

      {combo > 0 && (
        <div className="hud-block hud-combo">
          <span className="hud-label">{t('hud.combo')}</span>
          <span className="hud-value">{combo}</span>
        </div>
      )}

      <div className="hud-right-group">
        <div className="hud-block hud-right">
          <span className="hud-label">{t('hud.best')}</span>
          <span className="hud-value dim">{view.best.toLocaleString()}</span>
        </div>
        <div className="hud-block hud-right">
          <span className="hud-label">{t('hud.descent')}</span>
          <span className="hud-value dim">{t('hud.shots', { count: until })}</span>
        </div>
        <div className="hud-actions">
          <button
            type="button"
            className="hud-btn"
            onClick={onToggleMute}
            aria-label={muted ? t('hud.unmute') : t('hud.mute')}
            aria-pressed={muted}
            title={muted ? t('hud.unmute') : t('hud.mute')}
          >
            <svg viewBox="0 0 24 24" width={16} height={16} fill="none" stroke="currentColor" strokeWidth={2} strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
              <path d="M11 5L6 9H2v6h4l5 4V5z" />
              {muted ? (
                <>
                  <line x1="22" y1="9" x2="16" y2="15" />
                  <line x1="16" y1="9" x2="22" y2="15" />
                </>
              ) : (
                <>
                  <path d="M15.54 8.46a5 5 0 0 1 0 7.07" />
                  <path d="M19.07 4.93a10 10 0 0 1 0 14.14" />
                </>
              )}
            </svg>
          </button>
          <button
            type="button"
            className="hud-btn"
            onClick={onOpenMenu}
            aria-label={t('hud.openMenu')}
            title={t('hud.menu')}
          >
            <svg viewBox="0 0 24 24" width={16} height={16} fill="none" stroke="currentColor" strokeWidth={2} strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
              <line x1="4" y1="7" x2="20" y2="7" />
              <line x1="4" y1="12" x2="20" y2="12" />
              <line x1="4" y1="17" x2="20" y2="17" />
            </svg>
          </button>
        </div>
      </div>
    </header>
  );
}
