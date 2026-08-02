/** 셀 좌표 (offset 좌표계: r = 행, c = 행 내 열). */
export interface Cell {
  r: number;
  c: number;
}

export interface Point {
  x: number;
  y: number;
}

/**
 * 렌더링 시 id를 유지해야 이동/소멸 애니메이션이 끊기지 않는다.
 * color는 1..COLOR_COUNT 범위의 팔레트 인덱스이고, 타일의 정체성 그 자체다.
 */
export interface Tile extends Cell {
  id: number;
  color: number;
}

export type Status = 'playing' | 'over';

export interface GameState {
  tiles: Tile[];
  /** row 0이 오프셋 행인지 여부. 천장이 내려올 때마다 뒤집힌다. */
  rowParity: 0 | 1;
  nextId: number;
  /** 장전된 탄약 색. */
  current: number;
  /** 다음 탄약 색(프리뷰). */
  next: number;
  shotsFired: number;
  score: number;
  best: number;
  status: Status;
  /** 순수 함수로 유지하기 위해 RNG 상태도 state에 둔다. 리플레이 가능. */
  rngState: number;
}

/**
 * 한 턴의 진행을 단계별로 쪼갠 이벤트 로그.
 * UI는 이 배열을 순서대로 재생하기만 하면 된다.
 */
export type Phase =
  | { kind: 'travel'; path: Point[]; color: number }
  | { kind: 'attach'; tile: Tile }
  | {
      kind: 'clear';
      /** 소멸한 타일 id */
      removed: number[];
      color: number;
      /** 소멸한 개수. 클수록 점수 가산이 붙는다. */
      count: number;
      gained: number;
    }
  | { kind: 'drop'; ids: number[]; gained: number }
  | { kind: 'descend'; added: Tile[] }
  | { kind: 'gameover' }
  | { kind: 'miss' };

export interface ShotResult {
  state: GameState;
  phases: Phase[];
}
