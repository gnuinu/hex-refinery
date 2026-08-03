import { useState } from 'react';
import { COMBO_SHOW_FROM } from './config/balance';
import { comboMultiplier } from './domain/score';
import { Board } from './ui/Board';
import { Help } from './ui/Help';
import { Hud } from './ui/Hud';
import { Title } from './ui/Title';
import { useGame } from './state/useGame';

type Screen = 'title' | 'playing';

export default function App() {
  const { view, shoot, reset, flightRef, boardRef, hasSession } = useGame();
  const [screen, setScreen] = useState<Screen>('title');
  const [help, setHelp] = useState(false);

  const startNew = () => {
    reset();
    setScreen('playing');
  };

  // 시작 화면과 설명이 떠 있는 동안은 뒤의 보드가 반응하면 안 된다.
  const paused = screen === 'title' || help;

  return (
    <main className="app">
      {/* 시작 화면에서는 0점짜리 HUD가 붙어 있어 봐야 어수선하기만 하다. */}
      {screen === 'playing' && <Hud view={view} />}

      <div className="stage">
        <Board
          view={view}
          onShoot={shoot}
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
            onContinue={() => setScreen('playing')}
            onNewGame={startNew}
            onHelp={() => setHelp(true)}
          />
        )}

        {screen === 'playing' && view.status === 'over' && (
          <div className="overlay">
            <p className="over-label">게임 종료</p>
            <p className="over-score">{view.score.toLocaleString()}</p>
            <p className="over-best">최고 {view.best.toLocaleString()}</p>
            <div className="over-menu">
              <button className="btn btn-main" onClick={startNew}>
                다시 시작
              </button>
              <button className="btn" onClick={() => setScreen('title')}>
                처음 화면
              </button>
            </div>
          </div>
        )}

        {help && <Help onClose={() => setHelp(false)} />}
      </div>

      <p className="hint">
        {screen === 'title'
          ? '오프라인에서도 동작합니다. 홈 화면에 추가해 두면 앱처럼 열립니다.'
          : '누르거나 ← → 로 조준하고, 떼거나 스페이스로 발사합니다.'}
      </p>
    </main>
  );
}
