const MUTE_KEY = 'refinery.muted.v1';

type AudioCtor = typeof AudioContext;

let ctx: AudioContext | null = null;
let muted = readMuted();

function readMuted(): boolean {
  try {
    return localStorage.getItem(MUTE_KEY) === '1';
  } catch {
    return false;
  }
}

export function isMuted(): boolean {
  return muted;
}

export function setMuted(next: boolean): void {
  muted = next;
  try {
    localStorage.setItem(MUTE_KEY, next ? '1' : '0');
  } catch {
    /* 저장소 접근 불가 환경에서도 메모리 상태는 유지한다 */
  }
}

function getContext(): AudioContext | null {
  if (typeof window === 'undefined') return null;
  if (!ctx) {
    const Ctor = (window.AudioContext ??
      (window as unknown as { webkitAudioContext?: AudioCtor }).webkitAudioContext) as
      | AudioCtor
      | undefined;
    if (!Ctor) return null;
    try {
      ctx = new Ctor();
    } catch {
      return null;
    }
  }
  if (ctx.state === 'suspended') {
    void ctx.resume().catch(() => {});
  }
  return ctx;
}

function tone(
  freq: number,
  duration: number,
  type: OscillatorType = 'sine',
  gain = 0.06,
  endFreq?: number,
  delay = 0,
): void {
  if (muted) return;
  const ac = getContext();
  if (!ac) return;

  const t0 = ac.currentTime + delay;
  const osc = ac.createOscillator();
  const amp = ac.createGain();
  osc.type = type;
  osc.frequency.setValueAtTime(freq, t0);
  if (endFreq !== undefined) {
    osc.frequency.exponentialRampToValueAtTime(Math.max(40, endFreq), t0 + duration);
  }
  amp.gain.setValueAtTime(0.0001, t0);
  amp.gain.linearRampToValueAtTime(gain, t0 + 0.012);
  amp.gain.exponentialRampToValueAtTime(0.0001, t0 + duration);

  osc.connect(amp);
  amp.connect(ac.destination);
  osc.start(t0);
  osc.stop(t0 + duration + 0.02);
}

/** 유리가 깨지는 짧은 소리. 음만으로는 구슬이 아니라 버튼처럼 들린다. */
let noiseBuffer: AudioBuffer | null = null;
function crackle(duration: number, freq: number, gain: number, delay = 0): void {
  if (muted) return;
  const ac = getContext();
  if (!ac) return;
  if (!noiseBuffer) {
    noiseBuffer = ac.createBuffer(1, Math.floor(ac.sampleRate * 0.4), ac.sampleRate);
    const data = noiseBuffer.getChannelData(0);
    for (let i = 0; i < data.length; i++) data[i] = Math.random() * 2 - 1;
  }
  const t0 = ac.currentTime + delay;
  const src = ac.createBufferSource();
  const band = ac.createBiquadFilter();
  const amp = ac.createGain();
  src.buffer = noiseBuffer;
  band.type = 'bandpass';
  band.frequency.value = freq;
  band.Q.value = 2.4;
  amp.gain.setValueAtTime(gain, t0);
  amp.gain.exponentialRampToValueAtTime(0.0001, t0 + duration);
  src.connect(band);
  band.connect(amp);
  amp.connect(ac.destination);
  src.start(t0, Math.random() * 0.1);
  src.stop(t0 + duration + 0.02);
}

function haptic(pattern: number | number[]): void {
  if (muted) return;
  try {
    navigator.vibrate?.(pattern);
  } catch {
    /* 미지원 기기 무시 */
  }
}

/** 사용자 제스처 시점에 오디오 컨텍스트 잠금을 해제한다. */
export function unlockSfx(): void {
  if (muted) return;
  getContext();
}

export function playShoot(): void {
  tone(150, 0.09, 'sine', 0.09, 70);
  tone(320, 0.08, 'triangle', 0.045, 520);
  haptic(8);
}

/** 구슬이 붙는 '톡'. 못 터뜨린 발에도 소리가 있어야 맞았다는 걸 안다. */
export function playLand(): void {
  tone(620, 0.045, 'sine', 0.04, 380);
}

export function playSwap(): void {
  tone(420, 0.06, 'sine', 0.045, 540);
  haptic(6);
}

export function playClear(combo: number, count = 2): void {
  const base = 360 + Math.min(combo, 8) * 38;
  tone(base, 0.12, 'sine', 0.065, base * 1.32);
  // 터진 개수만큼 음이 계단처럼 올라간다. 여섯 음이면 충분히 길게 들린다.
  const notes = Math.min(count, 6);
  for (let i = 1; i < notes + 1; i++) {
    tone(base * (1 + i * 0.25), 0.09, 'triangle', 0.032, undefined, i * 0.032);
    crackle(0.07, 2600 + i * 420, 0.05, i * 0.032);
  }
  haptic(12);
}

export function playItem(): void {
  tone(260, 0.22, 'sawtooth', 0.045, 85);
  crackle(0.3, 900, 0.16);
  tone(520, 0.16, 'triangle', 0.045, 190, 0.03);
  haptic([16, 20, 20]);
}

export function playDrop(count: number): void {
  const boost = Math.min(count, 10) * 16;
  tone(440 + boost, 0.14, 'sine', 0.05, 220);
  // 바닥에 닿아 튀는 소리. 떨어지는 데 걸리는 시간만큼 늦춘다.
  for (let i = 0; i < Math.min(count, 5); i++) {
    tone(300 + ((i * 67) % 180), 0.06, 'triangle', 0.035, 180, 0.42 + i * 0.05);
  }
  haptic(10);
}

export function playDescend(): void {
  tone(120, 0.2, 'triangle', 0.07, 70);
  crackle(0.12, 480, 0.09);
}

export function playAllClear(): void {
  tone(523.25, 0.14, 'triangle', 0.065, 587.33, 0);
  tone(659.25, 0.16, 'triangle', 0.065, 783.99, 0.07);
  tone(1046.5, 0.28, 'sine', 0.07, 1174.66, 0.15);
  haptic([14, 24, 18, 24, 28]);
}

export function playGameOver(): void {
  tone(280, 0.22, 'triangle', 0.06, 180);
  tone(180, 0.32, 'sine', 0.06, 110, 0.12);
  haptic([24, 30, 32]);
}
