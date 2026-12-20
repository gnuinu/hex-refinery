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
  tone(320, 0.08, 'triangle', 0.055, 520);
  haptic(8);
}

export function playSwap(): void {
  tone(420, 0.06, 'sine', 0.045, 540);
  haptic(6);
}

export function playClear(combo: number): void {
  const base = 360 + Math.min(combo, 8) * 38;
  tone(base, 0.12, 'sine', 0.065, base * 1.32);
  tone(base * 1.5, 0.1, 'triangle', 0.035, base * 1.7, 0.035);
  haptic(12);
}

export function playItem(): void {
  tone(260, 0.22, 'sawtooth', 0.055, 85);
  tone(520, 0.16, 'triangle', 0.045, 190, 0.03);
  haptic([16, 20, 20]);
}

export function playDrop(count: number): void {
  const boost = Math.min(count, 10) * 16;
  tone(440 + boost, 0.14, 'sine', 0.05, 220);
  haptic(10);
}

export function playDescend(): void {
  tone(160, 0.16, 'triangle', 0.05, 105);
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
