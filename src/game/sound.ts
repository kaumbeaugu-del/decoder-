import { WeaponId } from './types';

class SoundEngine {
  private ctx: AudioContext | null = null;
  private noiseBuffer: AudioBuffer | null = null;
  public muted = false;

  private ensureContext(): AudioContext | null {
    if (this.muted) return null;
    if (!this.ctx && typeof window !== 'undefined') {
      const AudioCtx =
        window.AudioContext ||
        (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
      if (!AudioCtx) return null;
      this.ctx = new AudioCtx();
    }
    if (this.ctx && this.ctx.state === 'suspended') {
      this.ctx.resume().catch(() => {});
    }
    if (this.ctx && !this.noiseBuffer) {
      const sr = this.ctx.sampleRate;
      const buf = this.ctx.createBuffer(1, sr * 0.6, sr);
      const data = buf.getChannelData(0);
      for (let i = 0; i < data.length; i++) {
        data[i] = Math.random() * 2 - 1;
      }
      this.noiseBuffer = buf;
    }
    return this.ctx;
  }

  unlock(): void {
    this.ensureContext();
  }

  setMuted(m: boolean): void {
    this.muted = m;
  }

  playShot(weaponId: WeaponId, volumeScale = 1): void {
    const ctx = this.ensureContext();
    if (!ctx || !this.noiseBuffer || volumeScale <= 0.04) return;
    const t = ctx.currentTime;
    const vol = Math.min(1, volumeScale);

    const cfg: Record<WeaponId, { freq: number; endFreq: number; dur: number; gain: number; hp: number }> = {
      g18: { freq: 240, endFreq: 80, dur: 0.08, gain: 0.14, hp: 900 },
      mp40: { freq: 310, endFreq: 110, dur: 0.06, gain: 0.11, hp: 1400 },
      scar: { freq: 195, endFreq: 68, dur: 0.11, gain: 0.17, hp: 700 },
      ak47: { freq: 165, endFreq: 55, dur: 0.14, gain: 0.22, hp: 500 },
      m1887: { freq: 120, endFreq: 38, dur: 0.24, gain: 0.28, hp: 320 },
      awm: { freq: 140, endFreq: 32, dur: 0.36, gain: 0.34, hp: 280 },
    };
    const c = cfg[weaponId];

    // Noise burst
    const noise = ctx.createBufferSource();
    noise.buffer = this.noiseBuffer;
    const filter = ctx.createBiquadFilter();
    filter.type = 'bandpass';
    filter.frequency.setValueAtTime(c.hp * 1.4, t);
    filter.Q.value = weaponId === 'awm' ? 0.6 : 0.9;
    const nGain = ctx.createGain();
    nGain.gain.setValueAtTime(c.gain * vol, t);
    nGain.gain.exponentialRampToValueAtTime(0.001, t + c.dur);
    noise.connect(filter).connect(nGain).connect(ctx.destination);
    noise.start(t);
    noise.stop(t + c.dur + 0.02);

    // Body punch
    const osc = ctx.createOscillator();
    osc.type = weaponId === 'awm' || weaponId === 'm1887' ? 'sawtooth' : 'triangle';
    osc.frequency.setValueAtTime(c.freq, t);
    osc.frequency.exponentialRampToValueAtTime(c.endFreq, t + c.dur * 0.8);
    const oGain = ctx.createGain();
    oGain.gain.setValueAtTime(c.gain * 0.7 * vol, t);
    oGain.gain.exponentialRampToValueAtTime(0.001, t + c.dur * 0.9);
    osc.connect(oGain).connect(ctx.destination);
    osc.start(t);
    osc.stop(t + c.dur);
  }

  playHit(crit: boolean): void {
    const ctx = this.ensureContext();
    if (!ctx) return;
    const t = ctx.currentTime;
    const osc = ctx.createOscillator();
    osc.type = crit ? 'sine' : 'triangle';
    osc.frequency.setValueAtTime(crit ? 1480 : 920, t);
    osc.frequency.exponentialRampToValueAtTime(crit ? 880 : 420, t + (crit ? 0.11 : 0.05));
    const gain = ctx.createGain();
    gain.gain.setValueAtTime(crit ? 0.16 : 0.09, t);
    gain.gain.exponentialRampToValueAtTime(0.001, t + (crit ? 0.12 : 0.06));
    osc.connect(gain).connect(ctx.destination);
    osc.start(t);
    osc.stop(t + (crit ? 0.13 : 0.07));
  }

  playKill(): void {
    const ctx = this.ensureContext();
    if (!ctx) return;
    const t = ctx.currentTime;
    const notes = [523.25, 659.25, 783.99];
    notes.forEach((freq, idx) => {
      const osc = ctx.createOscillator();
      osc.type = 'triangle';
      osc.frequency.setValueAtTime(freq, t + idx * 0.055);
      const gain = ctx.createGain();
      gain.gain.setValueAtTime(0.11, t + idx * 0.055);
      gain.gain.exponentialRampToValueAtTime(0.001, t + idx * 0.055 + 0.24);
      osc.connect(gain).connect(ctx.destination);
      osc.start(t + idx * 0.055);
      osc.stop(t + idx * 0.055 + 0.25);
    });
  }

  playReload(): void {
    const ctx = this.ensureContext();
    if (!ctx) return;
    const t = ctx.currentTime;
    const osc = ctx.createOscillator();
    osc.type = 'square';
    osc.frequency.setValueAtTime(320, t);
    osc.frequency.setValueAtTime(510, t + 0.07);
    const gain = ctx.createGain();
    gain.gain.setValueAtTime(0.05, t);
    gain.gain.exponentialRampToValueAtTime(0.001, t + 0.14);
    osc.connect(gain).connect(ctx.destination);
    osc.start(t);
    osc.stop(t + 0.15);
  }

  playPickup(): void {
    const ctx = this.ensureContext();
    if (!ctx) return;
    const t = ctx.currentTime;
    const osc = ctx.createOscillator();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(520, t);
    osc.frequency.exponentialRampToValueAtTime(840, t + 0.08);
    const gain = ctx.createGain();
    gain.gain.setValueAtTime(0.08, t);
    gain.gain.exponentialRampToValueAtTime(0.001, t + 0.09);
    osc.connect(gain).connect(ctx.destination);
    osc.start(t);
    osc.stop(t + 0.1);
  }

  playGlooDeploy(): void {
    const ctx = this.ensureContext();
    if (!ctx) return;
    const t = ctx.currentTime;
    const osc = ctx.createOscillator();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(190, t);
    osc.frequency.exponentialRampToValueAtTime(620, t + 0.16);
    const gain = ctx.createGain();
    gain.gain.setValueAtTime(0.18, t);
    gain.gain.exponentialRampToValueAtTime(0.001, t + 0.24);
    osc.connect(gain).connect(ctx.destination);
    osc.start(t);
    osc.stop(t + 0.25);

    const chime = ctx.createOscillator();
    chime.type = 'triangle';
    chime.frequency.setValueAtTime(1120, t + 0.04);
    chime.frequency.exponentialRampToValueAtTime(1560, t + 0.18);
    const cGain = ctx.createGain();
    cGain.gain.setValueAtTime(0.07, t + 0.04);
    cGain.gain.exponentialRampToValueAtTime(0.001, t + 0.2);
    chime.connect(cGain).connect(ctx.destination);
    chime.start(t + 0.04);
    chime.stop(t + 0.22);
  }

  playHeal(): void {
    const ctx = this.ensureContext();
    if (!ctx) return;
    const t = ctx.currentTime;
    [440, 554.37, 659.25].forEach((f, i) => {
      const osc = ctx.createOscillator();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(f, t + i * 0.06);
      const gain = ctx.createGain();
      gain.gain.setValueAtTime(0.08, t + i * 0.06);
      gain.gain.exponentialRampToValueAtTime(0.001, t + i * 0.06 + 0.22);
      osc.connect(gain).connect(ctx.destination);
      osc.start(t + i * 0.06);
      osc.stop(t + i * 0.06 + 0.24);
    });
  }

  playZoneTick(): void {
    const ctx = this.ensureContext();
    if (!ctx) return;
    const t = ctx.currentTime;
    const osc = ctx.createOscillator();
    osc.type = 'sawtooth';
    osc.frequency.setValueAtTime(98, t);
    const filter = ctx.createBiquadFilter();
    filter.type = 'lowpass';
    filter.frequency.value = 260;
    const gain = ctx.createGain();
    gain.gain.setValueAtTime(0.07, t);
    gain.gain.exponentialRampToValueAtTime(0.001, t + 0.18);
    osc.connect(filter).connect(gain).connect(ctx.destination);
    osc.start(t);
    osc.stop(t + 0.2);
  }

  playVictory(): void {
    const ctx = this.ensureContext();
    if (!ctx) return;
    const t = ctx.currentTime;
    const notes = [523.25, 659.25, 783.99, 1046.5];
    notes.forEach((f, i) => {
      const osc = ctx.createOscillator();
      osc.type = 'triangle';
      osc.frequency.setValueAtTime(f, t + i * 0.1);
      const gain = ctx.createGain();
      gain.gain.setValueAtTime(0.14, t + i * 0.1);
      gain.gain.exponentialRampToValueAtTime(0.001, t + i * 0.1 + 0.55);
      osc.connect(gain).connect(ctx.destination);
      osc.start(t + i * 0.1);
      osc.stop(t + i * 0.1 + 0.58);
    });
  }

  playDefeat(): void {
    const ctx = this.ensureContext();
    if (!ctx) return;
    const t = ctx.currentTime;
    const notes = [330, 277.18, 220];
    notes.forEach((f, i) => {
      const osc = ctx.createOscillator();
      osc.type = 'triangle';
      osc.frequency.setValueAtTime(f, t + i * 0.14);
      const gain = ctx.createGain();
      gain.gain.setValueAtTime(0.11, t + i * 0.14);
      gain.gain.exponentialRampToValueAtTime(0.001, t + i * 0.14 + 0.4);
      osc.connect(gain).connect(ctx.destination);
      osc.start(t + i * 0.14);
      osc.stop(t + i * 0.14 + 0.42);
    });
  }
}

export const sound = new SoundEngine();
