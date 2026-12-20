import { useState } from 'react';

interface Props {
  best: number;
  /** 저장된 판이 있으면 이어하기를 띄운다. */
  hasSession: boolean;
  onContinue: () => void;
  onNewGame: () => void;
  onHelp: () => void;
}

const SHARE_TEXT = '같은 색 둘만 붙어도 터지는 육각 버블 슈터';

export function Title({ best, hasSession, onContinue, onNewGame, onHelp }: Props) {
  const [toast, setToast] = useState<string | null>(null);

  /**
   * 공유. 모바일은 시스템 공유 시트를 쓰고, 없으면 주소를 복사한다.
   * 둘 다 네트워크를 쓰지 않으므로 오프라인 원칙과 CSP에 걸리지 않는다.
   */
  const share = async () => {
    const url = window.location.href;

    if (navigator.share) {
      try {
        await navigator.share({ title: 'Hex Refinery', text: SHARE_TEXT, url });
        return;
      } catch {
        // 사용자가 공유를 취소한 경우도 여기로 온다. 복사로 넘어가지 않고 끝낸다.
        return;
      }
    }

    try {
      await navigator.clipboard.writeText(url);
      setToast('주소를 복사했습니다');
    } catch {
      setToast('주소를 복사하지 못했습니다');
    }
    window.setTimeout(() => setToast(null), 1800);
  };

  return (
    <div className="title">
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

      <h1 className="title-name">Hex Refinery</h1>
      <p className="title-sub">{SHARE_TEXT}</p>

      {best > 0 && <p className="title-best">최고 {best.toLocaleString()}</p>}

      <div className="title-menu">
        {hasSession && (
          <button className="btn btn-main" onClick={onContinue}>
            이어하기
          </button>
        )}
        <button className={hasSession ? 'btn' : 'btn btn-main'} onClick={onNewGame}>
          {hasSession ? '새 게임' : '게임 시작'}
        </button>
        <button className="btn" onClick={onHelp}>
          게임 방법
        </button>
        <button className="btn" onClick={share}>
          공유하기
        </button>
      </div>

      <p className="title-foot">설치하면 인터넷 없이도 즐길 수 있습니다</p>

      {toast && <div className="toast">{toast}</div>}
    </div>
  );
}
