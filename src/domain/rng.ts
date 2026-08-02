/**
 * mulberry32. state를 인자로 받고 새 state를 돌려주는 순수 형태로 감싼다.
 * 덕분에 GameState만 저장하면 이후 전개가 완전히 재현된다.
 */
export function nextRandom(state: number): [value: number, next: number] {
  let t = (state + 0x6d2b79f5) | 0;
  let x = t;
  x = Math.imul(x ^ (x >>> 15), x | 1);
  x ^= x + Math.imul(x ^ (x >>> 7), x | 61);
  const value = ((x ^ (x >>> 14)) >>> 0) / 4294967296;
  return [value, t];
}

export function randomInt(state: number, maxExclusive: number): [number, number] {
  const [v, next] = nextRandom(state);
  return [Math.floor(v * maxExclusive), next];
}

/** 가중치 배열에서 인덱스 하나를 뽑는다. */
export function weightedPick(state: number, weights: number[]): [number, number] {
  const total = weights.reduce((a, b) => a + b, 0);
  const [v, next] = nextRandom(state);
  let acc = v * total;
  for (let i = 0; i < weights.length; i++) {
    acc -= weights[i];
    if (acc <= 0) return [i, next];
  }
  return [weights.length - 1, next];
}
