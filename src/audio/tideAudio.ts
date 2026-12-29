/** Original Web Audio jade chime + soft coastal tide soundscape */
class TideAudio {
  private ctx: AudioContext | null = null;
  private enabled = false;
  private tideStop: (() => void) | null = null;
  private lastChime = 0;

  private ensure(): AudioContext | null {
    if (typeof window === 'undefined') return null;
    if (!this.ctx) {
      const AC =
        window.AudioContext ||
        (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
      if (!AC) return null;
      this.ctx = new AC();
    }
    if (this.ctx.state === 'suspended') this.ctx.resume().catch(() => {});
    return this.ctx;
  }

  public isEnabled(): boolean {
    return this.enabled;
  }

  public toggle(): boolean {
    this.enabled = !this.enabled;
    if (this.enabled) {
      this.startTideBed();
      this.playJadeChime(0.1);
    } else {
      this.stopTideBed();
    }
    return this.enabled;
  }

  private startTideBed(): void {
    this.stopTideBed();
    const ctx = this.ensure();
    if (!ctx) return;
    const len = ctx.sampleRate * 4;
    const buf = ctx.createBuffer(1, len, ctx.sampleRate);
    const d = buf.getChannelData(0);
    for (let i = 0; i < len; i++) d[i] = Math.random() * 2 - 1;

    const src = ctx.createBufferSource();
    src.buffer = buf;
    src.loop = true;

    const filter = ctx.createBiquadFilter();
    filter.type = 'lowpass';
    filter.frequency.value = 340;
    filter.Q.value = 0.7;

    const lfo = ctx.createOscillator();
    const lfoGain = ctx.createGain();
    lfo.frequency.value = 0.11;
    lfoGain.gain.value = 180;
    lfo.connect(lfoGain);
    lfoGain.connect(filter.frequency);

    const g = ctx.createGain();
    g.gain.setValueAtTime(0.0001, ctx.currentTime);
    g.gain.linearRampToValueAtTime(0.055, ctx.currentTime + 1.2);

    src.connect(filter);
    filter.connect(g);
    g.connect(ctx.destination);
    src.start();
    lfo.start();

    this.tideStop = () => {
      try {
        g.gain.setTargetAtTime(0.0001, ctx.currentTime, 0.25);
        window.setTimeout(() => {
          try { src.stop(); lfo.stop(); } catch { /* noop */ }
        }, 550);
      } catch {
        /* noop */
      }
    };
  }

  private stopTideBed(): void {
    this.tideStop?.();
    this.tideStop = null;
  }

  /** Crisp celadon jade pendant harmonic chime */
  public playJadeChime(volume = 0.12): void {
    const nowMs = Date.now();
    if (!this.enabled || nowMs - this.lastChime < 200) return;
    this.lastChime = nowMs;
    const ctx = this.ensure();
    if (!ctx) return;
    const now = ctx.currentTime;
    [587.33, 880, 1318.5].forEach((freq, i) => {
      const osc = ctx.createOscillator();
      const g = ctx.createGain();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(freq, now);
      g.gain.setValueAtTime(0.0001, now);
      g.gain.linearRampToValueAtTime(volume / (i + 1.15), now + 0.012);
      g.gain.exponentialRampToValueAtTime(0.0001, now + 2.2 - i * 0.45);
      osc.connect(g);
      g.connect(ctx.destination);
      osc.start(now);
      osc.stop(now + 2.3);
    });
  }

  /** Gentle pentatonic shimmer for antler blossom bloom */
  public playFrostShake(): void {
    if (!this.enabled) return;
    const ctx = this.ensure();
    if (!ctx) return;
    const now = ctx.currentTime;
    [523.25, 659.25, 783.99, 987.77, 1174.66].forEach((f, idx) => {
      const osc = ctx.createOscillator();
      const g = ctx.createGain();
      osc.type = 'triangle';
      osc.frequency.setValueAtTime(f, now + idx * 0.06);
      g.gain.setValueAtTime(0.0001, now + idx * 0.06);
      g.gain.linearRampToValueAtTime(0.055, now + idx * 0.06 + 0.02);
      g.gain.exponentialRampToValueAtTime(0.0001, now + idx * 0.06 + 1.8);
      osc.connect(g);
      g.connect(ctx.destination);
      osc.start(now + idx * 0.06);
      osc.stop(now + idx * 0.06 + 1.9);
    });
  }
}

export const tideAudio = new TideAudio();
