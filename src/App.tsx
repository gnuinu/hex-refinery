import { useEffect } from 'react';
import { MAX_ANGLE, MIN_ANGLE } from './config/balance';
import { Board } from './ui/Board';
import { Hud } from './ui/Hud';
import { useGame } from './state/useGame';

export default function App() {
  const { view, busy, shoot, reset } = useGame();

  // 키보드 조작: 좌우로 조준, 스페이스로 발사
  useEffect(() => {
    let angle = Math.PI / 2;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'ArrowLeft') angle = Math.min(MAX_ANGLE, angle + 0.04);
      else if (e.key === 'ArrowRight') angle = Math.max(MIN_ANGLE, angle - 0.04);
      else if (e.key === ' ' || e.key === 'Enter') {
        e.preventDefault();
        shoot(angle);
      } else return;
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [shoot]);

  return (
    <main className="app">
      <Hud view={view} />

      <div className="stage">
        <Board view={view} busy={busy} onShoot={shoot} />

        {view.banner && <div className="banner">{view.banner}</div>}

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

      <p className="hint">보드를 눌러 조준하고 떼면 발사됩니다. 같은 등급 3개가 붙으면 합쳐집니다.</p>
    </main>
  );
}
