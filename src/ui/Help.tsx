import { useEffect } from 'react';
import { COMBO_MULT, MIN_MATCH, SHOTS_PER_DESCENT } from '../config/balance';
import { ITEM_NAME } from '../config/theme';

/** 설명에 쓰는 작은 문양. 보드에 그리는 것과 같은 모양을 축소해 쓴다. */
function Glyph({ kind }: { kind: 'bomb' | 'line' | 'color' }) {
  const paths = {
    bomb: 'M0,-9.8L2.2,-3.3L7.6,-6.3L5.2,-1L11,0L5.2,1L7.6,6.3L2.2,3.3L0,9.8L-2.2,3.3L-7.6,6.3L-5.2,1L-11,0L-5.2,-1L-7.6,-6.3L-2.2,-3.3Z',
    line: 'M-10,0L-4.5,-5.2L-4.5,-2L4.5,-2L4.5,-5.2L10,0L4.5,5.2L4.5,2L-4.5,2L-4.5,5.2Z',
    color: 'M0,-10L2.9,-3.1L10,-3.1L4.3,1.2L6.2,8.1L0,4L-6.2,8.1L-4.3,1.2L-10,-3.1L-2.9,-3.1Z',
  };
  return (
    <svg className="help-glyph" viewBox="-14 -14 28 28" aria-hidden="true">
      <circle r="13" fill="rgba(19,34,41,0.9)" stroke="rgba(127,232,210,0.28)" strokeWidth="1" />
      <path d={paths[kind]} fill="#fff" fillOpacity="0.95" />
    </svg>
  );
}

export function Help({ onClose }: { onClose: () => void }) {
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [onClose]);

  const topMult = COMBO_MULT[COMBO_MULT.length - 1];

  return (
    <div className="sheet" role="dialog" aria-modal="true" aria-label="게임 방법">
      <div className="sheet-body">
        <h2 className="sheet-title">게임 방법</h2>

        <section className="help-block">
          <h3>기본</h3>
          <p>
            아래 발사구에서 구슬을 쏘아 천장에 매달린 덩어리에 붙입니다. 같은 색이{' '}
            <b>{MIN_MATCH}개 이상</b> 이어지면 전부 터집니다.
          </p>
          <p>
            천장과의 연결이 끊긴 덩어리는 통째로 떨어지고, <b>떨어뜨린 덩어리가 클수록</b>{' '}
            점수가 크게 오릅니다. 색을 맞추는 것보다 밑동을 끊는 쪽이 훨씬 많이 남습니다.
          </p>
          <p>
            {SHOTS_PER_DESCENT}발마다 천장이 한 줄 내려옵니다. 붉은 선까지 닿으면 끝입니다.
          </p>
        </section>

        <section className="help-block">
          <h3>아이템</h3>
          <p>문양이 있는 구슬은 사라질 때 효과가 터지고, 그 효과가 또 다른 아이템을 건드리면 연쇄됩니다.</p>
          <ul className="help-items">
            <li>
              <Glyph kind="bomb" />
              <span>
                <b>{ITEM_NAME.bomb}</b> 맞닿은 6칸을 함께 없앱니다
              </span>
            </li>
            <li>
              <Glyph kind="line" />
              <span>
                <b>{ITEM_NAME.line}</b> 그 구슬이 있는 가로줄을 통째로 없앱니다
              </span>
            </li>
            <li>
              <Glyph kind="color" />
              <span>
                <b>{ITEM_NAME.color}</b> 보드에 남은 같은 색을 전부 없앱니다
              </span>
            </li>
          </ul>
        </section>

        <section className="help-block">
          <h3>콤보</h3>
          <p>
            연속으로 터뜨릴수록 그 발의 점수 전체에 배율이 붙습니다. 최대 ×{topMult}까지 오르고,
            한 발이라도 헛치면 처음으로 돌아갑니다.
          </p>
        </section>

        <section className="help-block">
          <h3>조작</h3>
          <p>화면을 눌러 조준하고 떼면 발사됩니다. 조준 중 같은 색 2개 이상이 이어지면 터질 구슬이 미리 표시됩니다.</p>
          <p>키보드는 ← → 로 조준, 스페이스 또는 엔터로 발사, S/↑/↓ 로 탄 교체, Esc 로 일시정지 메뉴를 엽니다.</p>
          <p>발사구 옆 NEXT 슬롯을 누르거나 클릭해도 현재 탄과 교체됩니다.</p>
        </section>

        <button className="btn btn-main sheet-close" onClick={onClose}>
          닫기
        </button>
      </div>
    </div>
  );
}
