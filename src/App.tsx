import { COMBO_SHOW_FROM } from './config/balance';
import { comboMultiplier } from './domain/score';
import { Board } from './ui/Board';
import { Hud } from './ui/Hud';
import { useGame } from './state/useGame';

export default function App() {
  const { view, shoot, reset, flightRef } = useGame();

  return (
    <main className="app">
      <Hud view={view} />

      <div className="stage">
        <Board view={view} onShoot={shoot} flightRef={flightRef} />

        {/* key를 콤보 수로 두면 숫자가 오를 때마다 튀어나오는 연출이 다시 돈다. */}
        {view.combo >= COMBO_SHOW_FROM && (
          <div className="combo-pop" key={view.combo}>
            <span className="combo-count">{view.combo}</span>
            <span className="combo-word">COMBO</span>
            <span className="combo-mult">×{comboMultiplier(view.combo)}</span>
          </div>
        )}

        {view.banner && (
          <div className="banner" key={view.banner}>
            {view.banner}
          </div>
        )}

        {view.status === 'over' && (
          <div className="overlay">
            <p className="over-label">게임 종료</p>
            <p className="over-score">{view.score.toLocaleString()}</p>
            <p className="over-best">최고 {view.best.toLocaleString()}</p>
            <button className="restart" onClick={reset}>
              다시 시작
            </button>
          </div>
        )}
      </div>

      <p className="hint">
        보드를 눌러 조준하고 떼면 발사됩니다. 같은 색 둘만 붙어도 사라지고,
        문양이 있는 구슬은 터질 때 특수 효과가 발동합니다.
      </p>
    </main>
  );
}
