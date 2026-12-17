const MUTE_KEY = 'fanya_audio_muted_v1';

class SoundEngine {
  private ctx: AudioContext | null = null;
  private muted = false;

  constructor() {
    try {
      this.muted = localStorage.getItem(MUTE_KEY) === 'true';
    } catch {
      this.muted = false;
    }
  }

  public isMuted(): boolean {
    return this.muted;
  }

  public toggleMute(): boolean {
    this.muted = !this.muted;
    try {
      localStorage.setItem(MUTE_KEY, String(this.muted));
    } catch {
      // ignore
    }
    return this.muted;
  }

  private ensureContext(): AudioContext | null {
    if (this.muted || typeof window === 'undefined') return null;
    const Ctx = window.AudioContext || (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
    if (!Ctx) return null;
    if (!this.ctx) {
      this.ctx = new Ctx();
    }
    if (this.ctx.state === 'suspended') {
      this.ctx.resume().catch(() => {});
    }
    return this.ctx;
  }

  private tone(freq: number, endFreq: number, duration: number, type: OscillatorType = 'triangle', gainPeak = 0.08, delay = 0) {
    const ctx = this.ensureContext();
    if (!ctx) return;
    const now = ctx.currentTime + delay;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freq, now);
    osc.frequency.exponentialRampToValueAtTime(Math.max(40, endFreq), now + duration);

    gain.gain.setValueAtTime(0.0001, now);
    gain.gain.linearRampToValueAtTime(gainPeak, now + 0.015);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + duration);

    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start(now);
    osc.stop(now + duration + 0.02);
  }

  public playSlash() {
    this.tone(420, 120, 0.14, 'sawtooth', 0.06);
    this.tone(780, 260, 0.09, 'triangle', 0.05, 0.02);
  }

  public playSpell() {
    this.tone(320, 680, 0.22, 'sine', 0.07);
    this.tone(640, 960, 0.18, 'triangle', 0.04, 0.06);
  }

  public playShield() {
    this.tone(240, 360, 0.24, 'sine', 0.07);
    this.tone(480, 520, 0.2, 'triangle', 0.04, 0.04);
  }

  public playHit() {
    this.tone(160, 65, 0.12, 'square', 0.05);
  }

  public playLoot(isHighRarity = false) {
    this.tone(660, 880, 0.11, 'sine', 0.06);
    this.tone(880, 1320, 0.14, 'sine', 0.06, 0.08);
    if (isHighRarity) {
      this.tone(1320, 1760, 0.24, 'triangle', 0.07, 0.16);
    }
  }

  public playCraft() {
    this.tone(520, 260, 0.1, 'triangle', 0.07, 0);
    this.tone(620, 310, 0.1, 'triangle', 0.07, 0.11);
    this.tone(784, 1046, 0.25, 'sine', 0.08, 0.22);
  }

  public playLevelUp() {
    [440, 554, 659, 880].forEach((f, idx) => {
      this.tone(f, f * 1.02, 0.18, 'triangle', 0.07, idx * 0.08);
    });
  }

  public playCanonBell() {
    this.tone(528, 524, 0.45, 'sine', 0.08, 0);
    this.tone(792, 788, 0.4, 'sine', 0.04, 0.03);
  }
}

export const soundEngine = new SoundEngine();
