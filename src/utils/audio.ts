let sharedCtx: AudioContext | null = null;

function getAudioContext(): AudioContext | null {
  if (typeof window === 'undefined') return null;
  const AudioCtx =
    window.AudioContext ||
    (window as unknown as { webkitAudioContext?: typeof AudioContext })
      .webkitAudioContext;
  if (!AudioCtx) return null;
  if (!sharedCtx) {
    sharedCtx = new AudioCtx();
  }
  if (sharedCtx.state === 'suspended') {
    sharedCtx.resume().catch(() => {});
  }
  return sharedCtx;
}

function playTone(
  frequency: number,
  duration: number,
  volume = 0.05,
  type: OscillatorType = 'sine',
  delay = 0,
  slideTo?: number
) {
  const ctx = getAudioContext();
  if (!ctx) return;
  const now = ctx.currentTime + delay;
  const osc = ctx.createOscillator();
  const gain = ctx.createGain();
  osc.type = type;
  osc.frequency.setValueAtTime(frequency, now);
  if (slideTo) {
    osc.frequency.exponentialRampToValueAtTime(slideTo, now + duration);
  }
  gain.gain.setValueAtTime(0.0001, now);
  gain.gain.linearRampToValueAtTime(volume, now + 0.02);
  gain.gain.exponentialRampToValueAtTime(0.0001, now + duration);
  osc.connect(gain);
  gain.connect(ctx.destination);
  osc.start(now);
  osc.stop(now + duration + 0.02);
}

export function playShootSound() {
  playTone(320, 0.14, 0.035, 'triangle', 0, 520);
}

export function playHitSound() {
  playTone(587.33, 0.22, 0.055, 'sine', 0);
  playTone(880, 0.28, 0.045, 'sine', 0.07);
}

export function playMissSound() {
  playTone(210, 0.16, 0.03, 'triangle', 0, 150);
}

export function playFlipSound() {
  playTone(460, 0.08, 0.025, 'sine', 0, 540);
}

export function playMatchSound() {
  playTone(523.25, 0.22, 0.05, 'sine', 0);
  playTone(659.25, 0.24, 0.05, 'sine', 0.08);
  playTone(783.99, 0.34, 0.045, 'sine', 0.16);
}

export function playSnapSound() {
  playTone(520, 0.12, 0.045, 'triangle', 0, 680);
  playTone(780, 0.18, 0.035, 'sine', 0.05);
}

export function playCompleteSound() {
  const notes = [523.25, 659.25, 783.99, 1046.5];
  notes.forEach((n, idx) => {
    playTone(n, 0.45, 0.045, 'sine', idx * 0.11);
  });
}

/**
 * Pengganti lembut (kotak musik sederhana) jika lagu.mp3 belum tersedia.
 */
class GentleMusicBox {
  private timer: number | null = null;
  private step = 0;
  private playing = false;

  // Arpeggio lembut dalam nada C mayor (F - G - Em - Am)
  private readonly melody = [
    349.23, 440.0, 523.25, 659.25,
    392.0, 493.88, 587.33, 659.25,
    329.63, 392.0, 493.88, 587.33,
    220.0, 329.63, 392.0, 523.25,
    349.23, 440.0, 523.25, 587.33,
    392.0, 493.88, 587.33, 783.99,
    329.63, 392.0, 523.25, 659.25,
    261.63, 329.63, 392.0, 523.25,
  ];

  start() {
    if (this.playing) return;
    getAudioContext();
    this.playing = true;
    const playStep = () => {
      if (!this.playing) return;
      const freq = this.melody[this.step % this.melody.length];
      playTone(freq, 1.35, 0.022, 'sine', 0);
      if (this.step % 4 === 0) {
        playTone(freq / 2, 2.0, 0.014, 'triangle', 0);
      }
      this.step += 1;
    };
    playStep();
    this.timer = window.setInterval(playStep, 560);
  }

  stop() {
    this.playing = false;
    if (this.timer !== null) {
      window.clearInterval(this.timer);
      this.timer = null;
    }
  }
}

export const musicBoxFallback = new GentleMusicBox();
