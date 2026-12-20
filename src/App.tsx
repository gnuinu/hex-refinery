import { useEffect, useState } from 'react';
import { COMBO_SHOW_FROM } from './config/balance';
import { comboMultiplier } from './domain/score';
import { useI18n } from './state/i18n';
import { isMuted, setMuted, unlockSfx } from './state/sfx';
import { useGame } from './state/useGame';
import { Board } from './ui/Board';
import { Help } from './ui/Help';
import { Hud } from './ui/Hud';
import { LangSwitch } from './ui/LangSwitch';
import { Title } from './ui/Title';

type Screen = 'title' | 'playing';

export default function App() {
  const { t } = useI18n();
  const { view, shoot, swap, reset, flightRef, boardRef, hasSession } = useGame();
  const [screen, setScreen] = useState<Screen>('title');
  const [help, setHelp] = useState(false);
  const [menuOpen, setMenuOpen] = useState(false);
  const [muted, setMutedState] = useState(() => isMuted());

  const startNew = () => {
    unlockSfx();
    setMenuOpen(false);
    reset();
    setScreen('playing');
  };

  const toggleMute = () => {
    const next = !muted;
    setMuted(next);
    setMutedState(next);
    if (!next) unlockSfx();
  };

  const goTitle = () => {
    setMenuOpen(false);
    setScreen('title');
  };

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key !== 'Escape') return;
      if (help) {
        setHelp(false);
      } else if (screen === 'playing' && view.status === 'playing') {
        setMenuOpen((open) => !open);
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [help, screen, view.status]);

  // 시작 화면, 설명, 인게임 메뉴가 떠 있는 동안은 뒤의 보드가 반응하면 안 된다.
  const paused = screen === 'title' || help || menuOpen;

  return (
    <main className="app">
      {/* 시작 화면에서는 0점짜리 HUD가 붙어 있어 봐야 어수선하기만 하다. */}
      {screen === 'playing' && (
        <Hud
          view={view}
          muted={muted}
          onToggleMute={toggleMute}
          onOpenMenu={() => setMenuOpen(true)}
        />
      )}

      <div className="stage">
        <Board
          view={view}
          onShoot={shoot}
          onSwap={swap}
          flightRef={flightRef}
          boardRef={boardRef}
          paused={paused}
        />

        {/* key를 콤보 수로 두면 숫자가 오를 때마다 튀어나오는 연출이 다시 돈다. */}
        {!paused && view.combo >= COMBO_SHOW_FROM && (
          <div className="combo-pop" key={view.combo}>
            <span className="combo-count">{view.combo}</span>
            <span className="combo-word">COMBO</span>
            <span className="combo-mult">×{comboMultiplier(view.combo)}</span>
          </div>
        )}

        {!paused && view.banner && (
          <div className="banner" key={view.banner}>
            {view.banner}
          </div>
        )}

        {screen === 'title' && (
          <Title
            best={view.best}
            hasSession={hasSession}
            onContinue={() => {
              unlockSfx();
              setScreen('playing');
            }}
            onNewGame={startNew}
            onHelp={() => setHelp(true)}
          />
        )}

        {screen === 'playing' && menuOpen && view.status === 'playing' && (
          <div className="overlay" role="dialog" aria-modal="true" aria-label={t('menu.dialogLabel')}>
            <p className="over-label">{t('menu.paused')}</p>
            <p className="over-score">{view.score.toLocaleString()}</p>
            <p className="over-best">{t('menu.best', { score: view.best.toLocaleString() })}</p>
            <div className="over-menu">
              <button type="button" className="btn btn-main" onClick={() => setMenuOpen(false)}>
                {t('menu.resume')}
              </button>
              <button type="button" className="btn" onClick={startNew}>
                {t('menu.restart')}
              </button>
              <button type="button" className="btn" onClick={goTitle}>
                {t('menu.title')}
              </button>
            </div>
            <LangSwitch />
          </div>
        )}

        {screen === 'playing' && view.status === 'over' && (
          <div className="overlay">
            <p className="over-label">{t('over.label')}</p>
            <p className="over-score">{view.score.toLocaleString()}</p>
            <p className="over-best">{t('over.best', { score: view.best.toLocaleString() })}</p>
            <div className="over-menu">
              <button type="button" className="btn btn-main" onClick={startNew}>
                {t('over.restart')}
              </button>
              <button type="button" className="btn" onClick={goTitle}>
                {t('over.title')}
              </button>
            </div>
          </div>
        )}

        {help && <Help onClose={() => setHelp(false)} />}
      </div>

      {screen === 'playing' && <p className="hint">{t('board.hint')}</p>}
    </main>
  );
}
