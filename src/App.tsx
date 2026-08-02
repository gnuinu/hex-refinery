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

        {view.banner && (
          <div className="banner" key={view.banner}>
            {view.banner}
          </div>
        )}

        {view.status === 'over' && (
          <div className="overlay">
            <p className="over-label">정련 종료</p>
            <p className="over-score">{view.score.toLocaleString()}</p>
            <p className="over-best">최고 {view.best.toLocaleString()}</p>
            <button className="restart" onClick={reset}>
              다시 시작
            </button>
          </div>
        )}
      </div>

      <p className="hint">
        보드를 눌러 조준하고 떼면 발사됩니다. 같은 색 둘만 붙어도 사라집니다.
      </p>
    </main>
  );
}
