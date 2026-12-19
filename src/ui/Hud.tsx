import { COMBO_SHOW_FROM, SHOTS_PER_DESCENT } from '../config/balance';
import type { View } from '../state/useGame';

export function Hud({ view }: { view: View }) {
  const until = SHOTS_PER_DESCENT - (view.shotsFired % SHOTS_PER_DESCENT);
  const combo = view.combo >= COMBO_SHOW_FROM ? view.combo : 0;

  return (
    <header className="hud">
      <div className="hud-block">
        <span className="hud-label">점수</span>
        {/* key가 바뀌면 새로 마운트되면서 튀어오르는 연출이 다시 돈다. */}
        <span className="hud-value pop" key={view.score}>
          {view.score.toLocaleString()}
        </span>
      </div>

      {combo > 0 && (
        <div className="hud-block hud-combo">
          <span className="hud-label">콤보</span>
          <span className="hud-value">{combo}</span>
        </div>
      )}

      <div className="hud-right-group">
      <div className="hud-block hud-right">
        <span className="hud-label">최고</span>
        <span className="hud-value dim">{view.best.toLocaleString()}</span>
      </div>
      <div className="hud-block hud-right">
        <span className="hud-label">하강까지</span>
        <span className="hud-value dim">{until}발</span>
      </div>
      </div>
    </header>
  );
}
