import { COMBO_SHOW_FROM, SHOTS_PER_DESCENT } from '../config/balance';
import type { View } from '../state/useGame';

export function Hud({ view }: { view: View }) {
  const until = SHOTS_PER_DESCENT - (view.shotsFired % SHOTS_PER_DESCENT);
  const combo = view.combo >= COMBO_SHOW_FROM ? view.combo : 0;

  return (
    <header className="hud">
      <div className="hud-block">
        <span className="hud-label">점수</span>
        <span className="hud-value">{view.score.toLocaleString()}</span>
      </div>

      {combo > 0 && (
        <div className="hud-block hud-combo">
          <span className="hud-label">콤보</span>
          <span className="hud-value">{combo}</span>
        </div>
      )}

      <div className="hud-block hud-right">
        <span className="hud-label">최고</span>
        <span className="hud-value dim">{view.best.toLocaleString()}</span>
      </div>
      <div className="hud-block hud-right">
        <span className="hud-label">하강까지</span>
        <span className="hud-value dim">{until}발</span>
      </div>
    </header>
  );
}
