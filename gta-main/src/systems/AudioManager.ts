export class AudioManager {
  private ctx: AudioContext | null = null;
  private masterGain: GainNode | null = null;
  private engineOsc: OscillatorNode | null = null;
  private engineSubOsc: OscillatorNode | null = null;
  private engineGain: GainNode | null = null;
  private rainGain: GainNode | null = null;
  private windGain: GainNode | null = null;
  private marketGain: GainNode | null = null;
  private volume = 0.7;
  private muted = false;
  private footstepCooldown = 0;
  private natureTimer = 3.5;

  public unlock(): void {
    if (this.ctx) {
      if (this.ctx.state === 'suspended') {
        void this.ctx.resume();
      }
      return;
    }
    try {
      const AC = window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
      if (!AC) return;
      this.ctx = new AC();
      this.masterGain = this.ctx.createGain();
      this.masterGain.gain.value = this.muted ? 0 : this.volume;
      this.masterGain.connect(this.ctx.destination);

      // Dual-oscillator harmonic engine (distinct moto vs car/truck feel)
      this.engineOsc = this.ctx.createOscillator();
      this.engineOsc.type = 'sawtooth';
      this.engineOsc.frequency.value = 58;
      this.engineSubOsc = this.ctx.createOscillator();
      this.engineSubOsc.type = 'triangle';
      this.engineSubOsc.frequency.value = 29;
      const engineFilter = this.ctx.createBiquadFilter();
      engineFilter.type = 'lowpass';
      engineFilter.frequency.value = 260;
      this.engineGain = this.ctx.createGain();
      this.engineGain.gain.value = 0;
      this.engineOsc.connect(engineFilter);
      this.engineSubOsc.connect(engineFilter);
      engineFilter.connect(this.engineGain);
      this.engineGain.connect(this.masterGain);
      this.engineOsc.start();
      this.engineSubOsc.start();

      // Shared 2-second white noise buffer (single memory allocation for rain, wind & market)
      const bufferSize = this.ctx.sampleRate * 2;
      const noiseBuffer = this.ctx.createBuffer(1, bufferSize, this.ctx.sampleRate);
      const data = noiseBuffer.getChannelData(0);
      for (let i = 0; i < bufferSize; i++) {
        data[i] = Math.random() * 2 - 1;
      }

      // Rain loop
      const rainSrc = this.ctx.createBufferSource();
      rainSrc.buffer = noiseBuffer;
      rainSrc.loop = true;
      const rainFilter = this.ctx.createBiquadFilter();
      rainFilter.type = 'bandpass';
      rainFilter.frequency.value = 950;
      rainFilter.Q.value = 0.6;
      this.rainGain = this.ctx.createGain();
      this.rainGain.gain.value = 0;
      rainSrc.connect(rainFilter);
      rainFilter.connect(this.rainGain);
      this.rainGain.connect(this.masterGain);
      rainSrc.start();

      // Savanna wind bed (gentle low-pass noise)
      const windSrc = this.ctx.createBufferSource();
      windSrc.buffer = noiseBuffer;
      windSrc.loop = true;
      const windFilter = this.ctx.createBiquadFilter();
      windFilter.type = 'lowpass';
      windFilter.frequency.value = 240;
      this.windGain = this.ctx.createGain();
      this.windGain.gain.value = 0;
      windSrc.connect(windFilter);
      windFilter.connect(this.windGain);
      this.windGain.connect(this.masterGain);
      windSrc.start();

      // Grand Marché / village daytime bustle (distance-attenuated mid-band murmur)
      const marketSrc = this.ctx.createBufferSource();
      marketSrc.buffer = noiseBuffer;
      marketSrc.loop = true;
      const marketFilter = this.ctx.createBiquadFilter();
      marketFilter.type = 'bandpass';
      marketFilter.frequency.value = 540;
      marketFilter.Q.value = 0.9;
      this.marketGain = this.ctx.createGain();
      this.marketGain.gain.value = 0;
      marketSrc.connect(marketFilter);
      marketFilter.connect(this.marketGain);
      this.marketGain.connect(this.masterGain);
      marketSrc.start();
    } catch {
      // AudioContext unavailable in restricted environments
    }
  }

  public setVolume(volume: number, muted: boolean): void {
    this.volume = Math.max(0, Math.min(1, volume));
    this.muted = muted;
    if (this.masterGain && this.ctx) {
      this.masterGain.gain.setTargetAtTime(muted ? 0 : this.volume, this.ctx.currentTime, 0.05);
    }
  }

  public updateContinuous(
    dt: number,
    inVehicle: boolean,
    speed: number,
    isMoto: boolean,
    isRaining: boolean,
    paused: boolean,
    marketProximity = 0,
    isNight = false,
    indoors = false,
    hasEngineUpgrade = false
  ): void {
    if (!this.ctx || !this.engineGain || !this.engineOsc || !this.rainGain) return;
    const now = this.ctx.currentTime;
    if (this.footstepCooldown > 0) this.footstepCooldown -= dt;

    if (paused) {
      this.engineGain.gain.setTargetAtTime(0, now, 0.08);
      this.rainGain.gain.setTargetAtTime(0, now, 0.15);
      this.windGain?.gain.setTargetAtTime(0, now, 0.15);
      this.marketGain?.gain.setTargetAtTime(0, now, 0.15);
      return;
    }

    if (inVehicle) {
      const upgradeBoost = hasEngineUpgrade ? 1.09 : 1.0;
      const targetFreq = ((isMoto ? 76 : 48) + Math.abs(speed) * (isMoto ? 5.6 : 3.4)) * upgradeBoost;
      const targetGain = 0.032 + Math.min(0.06, Math.abs(speed) * 0.0022);
      this.engineOsc.frequency.setTargetAtTime(targetFreq, now, 0.06);
      this.engineSubOsc?.frequency.setTargetAtTime(targetFreq * (isMoto ? 1.5 : 0.5), now, 0.06);
      this.engineGain.gain.setTargetAtTime(targetGain, now, 0.08);
    } else {
      this.engineGain.gain.setTargetAtTime(0, now, 0.08);
    }

    this.rainGain.gain.setTargetAtTime(!indoors && isRaining ? 0.085 : 0, now, 0.4);
    this.windGain?.gain.setTargetAtTime(indoors ? 0.003 : isRaining ? 0.025 : 0.015, now, 0.6);
    const bustle = !indoors && !isNight && !isRaining ? Math.max(0, Math.min(1, marketProximity)) * 0.032 : 0;
    this.marketGain?.gain.setTargetAtTime(bustle, now, 0.45);

    // Light scheduled birds (day) or savanna crickets (night) — single voice at a time
    if (!indoors && !isRaining && !this.muted) {
      this.natureTimer -= dt;
      if (this.natureTimer <= 0) {
        this.natureTimer = isNight ? 2.4 + Math.random() * 2.2 : 4.2 + Math.random() * 4.5;
        this.playNatureCue(isNight);
      }
    }
  }

  private playNatureCue(isNight: boolean): void {
    if (!this.ctx || !this.masterGain || this.muted) return;
    const now = this.ctx.currentTime;
    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();
    if (isNight) {
      osc.type = 'sine';
      osc.frequency.setValueAtTime(3400 + Math.random() * 300, now);
      gain.gain.setValueAtTime(0.0005, now);
      gain.gain.linearRampToValueAtTime(0.006, now + 0.04);
      gain.gain.exponentialRampToValueAtTime(0.0005, now + 0.16);
      osc.connect(gain);
      gain.connect(this.masterGain);
      osc.start(now);
      osc.stop(now + 0.18);
    } else {
      osc.type = 'sine';
      const base = 1850 + Math.random() * 550;
      osc.frequency.setValueAtTime(base, now);
      osc.frequency.exponentialRampToValueAtTime(base * 1.38, now + 0.09);
      osc.frequency.exponentialRampToValueAtTime(base * 1.05, now + 0.17);
      gain.gain.setValueAtTime(0.0005, now);
      gain.gain.linearRampToValueAtTime(0.011, now + 0.03);
      gain.gain.exponentialRampToValueAtTime(0.0005, now + 0.19);
      osc.connect(gain);
      gain.connect(this.masterGain);
      osc.start(now);
      osc.stop(now + 0.21);
    }
  }

  public playFootstep(sprinting: boolean): void {
    if (!this.ctx || !this.masterGain || this.muted || this.footstepCooldown > 0) return;
    this.footstepCooldown = sprinting ? 0.28 : 0.44;
    const now = this.ctx.currentTime;
    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();
    osc.type = 'triangle';
    osc.frequency.setValueAtTime(95 + Math.random() * 25, now);
    osc.frequency.exponentialRampToValueAtTime(42, now + 0.06);
    gain.gain.setValueAtTime(sprinting ? 0.07 : 0.04, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.07);
    osc.connect(gain);
    gain.connect(this.masterGain);
    osc.start(now);
    osc.stop(now + 0.08);
  }

  public playHorn(isMoto: boolean): void {
    if (!this.ctx || !this.masterGain || this.muted) return;
    const now = this.ctx.currentTime;
    const freqs = isMoto ? [520] : [340, 425];
    freqs.forEach((f) => {
      const osc = this.ctx!.createOscillator();
      const gain = this.ctx!.createGain();
      osc.type = 'square';
      osc.frequency.setValueAtTime(f, now);
      gain.gain.setValueAtTime(0.04, now);
      gain.gain.setValueAtTime(0.04, now + 0.22);
      gain.gain.exponentialRampToValueAtTime(0.001, now + 0.28);
      const filter = this.ctx!.createBiquadFilter();
      filter.type = 'lowpass';
      filter.frequency.value = 1200;
      osc.connect(filter);
      filter.connect(gain);
      gain.connect(this.masterGain!);
      osc.start(now);
      osc.stop(now + 0.3);
    });
  }

  public playImpact(): void {
    if (!this.ctx || !this.masterGain || this.muted) return;
    const now = this.ctx.currentTime;
    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();
    osc.type = 'sawtooth';
    osc.frequency.setValueAtTime(110, now);
    osc.frequency.exponentialRampToValueAtTime(32, now + 0.16);
    gain.gain.setValueAtTime(0.11, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.18);
    osc.connect(gain);
    gain.connect(this.masterGain);
    osc.start(now);
    osc.stop(now + 0.2);
  }

  public playChime(type: 'pickup' | 'complete' | 'fail' | 'ui'): void {
    if (!this.ctx || !this.masterGain || this.muted) return;
    const now = this.ctx.currentTime;
    const notes =
      type === 'complete'
        ? [523.25, 659.25, 783.99, 1046.5]
        : type === 'pickup'
          ? [523.25, 698.46]
          : type === 'fail'
            ? [320, 240]
            : [620];
    notes.forEach((freq, i) => {
      const osc = this.ctx!.createOscillator();
      const gain = this.ctx!.createGain();
      osc.type = 'sine';
      const t = now + i * 0.09;
      osc.frequency.setValueAtTime(freq, t);
      gain.gain.setValueAtTime(0.001, t);
      gain.gain.linearRampToValueAtTime(0.075, t + 0.02);
      gain.gain.exponentialRampToValueAtTime(0.001, t + 0.28);
      osc.connect(gain);
      gain.connect(this.masterGain!);
      osc.start(t);
      osc.stop(t + 0.3);
    });
  }

  public dispose(): void {
    try {
      this.engineOsc?.stop();
      this.engineSubOsc?.stop();
      this.ctx?.close();
    } catch {
      // ignore
    }
    this.ctx = null;
  }
}
