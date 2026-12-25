// Tiny 1-sample silent WAV to unlock iOS/mobile Safari playback route on user gesture
const SILENT_WAV_URI =
  'data:audio/wav;base64,UklGRigAAABXQVZFZm10IBIAAAABAAEARKwAAIhYAQACABAAAABkYXRhAgAAAAEA';

export class CozyAudio {
  private ctx: AudioContext | null = null;
  private masterGain: GainNode | null = null;
  private compressor: DynamicsCompressorNode | null = null;
  private enabled = true;
  private noiseBuf: AudioBuffer | null = null;
  private iosMediaUnlocked = false;

  public setEnabled(on: boolean) {
    this.enabled = on;
  }

  private ensureAudioSessionPlayback() {
    try {
      const nav = navigator as unknown as { audioSession?: { type: string } };
      if (nav && nav.audioSession && nav.audioSession.type !== 'playback') {
        nav.audioSession.type = 'playback';
      }
    } catch {
      // ignore unsupported audioSession API
    }
  }

  private ensureMasterBus(ctx: AudioContext): AudioNode {
    if (!this.masterGain || !this.compressor) {
      const comp = ctx.createDynamicsCompressor();
      comp.threshold.setValueAtTime(-14, ctx.currentTime);
      comp.knee.setValueAtTime(18, ctx.currentTime);
      comp.ratio.setValueAtTime(4, ctx.currentTime);
      comp.attack.setValueAtTime(0.003, ctx.currentTime);
      comp.release.setValueAtTime(0.15, ctx.currentTime);

      const master = ctx.createGain();
      master.gain.setValueAtTime(1.55, ctx.currentTime);

      master.connect(comp);
      comp.connect(ctx.destination);
      this.masterGain = master;
      this.compressor = comp;
    }
    return this.masterGain;
  }

  public unlock(force = false) {
    if ((!force && !this.enabled) || typeof window === 'undefined') return;
    this.ensureAudioSessionPlayback();

    if (!this.iosMediaUnlocked) {
      this.iosMediaUnlocked = true;
      try {
        const el = new Audio(SILENT_WAV_URI);
        el.setAttribute('playsinline', 'true');
        el.volume = 0.01;
        const p = el.play();
        if (p && typeof p.catch === 'function') {
          p.catch(() => {
            this.iosMediaUnlocked = false;
          });
        }
      } catch {
        // ignore if blocked
      }
    }

    const AudioCtx =
      window.AudioContext ||
      (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
    if (!AudioCtx) return;

    if (!this.ctx) {
      this.ctx = new AudioCtx();
    }
    const ctx = this.ctx;
    this.ensureMasterBus(ctx);

    // Play a 1-sample silent buffer synchronously within the gesture to unlock iOS/Android WebKit
    try {
      const buf = ctx.createBuffer(1, 1, 22050);
      const src = ctx.createBufferSource();
      src.buffer = buf;
      src.connect(ctx.destination);
      src.start(0);
    } catch {
      // ignore
    }

    if (ctx.state !== 'running') {
      void ctx.resume().catch(() => {});
    }
  }

  private withRunningCtx(force: boolean, fn: (ctx: AudioContext, dest: AudioNode) => void) {
    if (!force && !this.enabled) return;
    this.unlock(force);
    const ctx = this.ctx;
    if (!ctx) return;
    const dest = this.ensureMasterBus(ctx);

    if (ctx.state === 'running') {
      fn(ctx, dest);
    } else {
      void ctx
        .resume()
        .then(() => {
          if (this.ctx === ctx && ctx.state === 'running') {
            fn(ctx, dest);
          }
        })
        .catch(() => {});
    }
  }

  private getNoiseBuffer(ctx: AudioContext): AudioBuffer {
    if (this.noiseBuf && this.noiseBuf.sampleRate === ctx.sampleRate) {
      return this.noiseBuf;
    }
    const len = Math.floor(ctx.sampleRate * 2.5);
    const buf = ctx.createBuffer(1, len, ctx.sampleRate);
    const data = buf.getChannelData(0);
    for (let i = 0; i < len; i++) {
      data[i] = Math.random() * 2 - 1;
    }
    this.noiseBuf = buf;
    return buf;
  }

  private tone(
    ctx: AudioContext,
    dest: AudioNode,
    baseTime: number,
    startOffset: number,
    freq: number,
    type: OscillatorType,
    peakGain: number,
    dur: number,
    freqEnd?: number
  ) {
    const t0 = baseTime + startOffset;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freq, t0);
    if (freqEnd !== undefined) {
      osc.frequency.exponentialRampToValueAtTime(Math.max(40, freqEnd), t0 + dur);
    }
    gain.gain.setValueAtTime(0.0001, t0);
    gain.gain.exponentialRampToValueAtTime(Math.max(0.0005, peakGain), t0 + 0.01);
    gain.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
    osc.connect(gain);
    gain.connect(dest);
    osc.start(t0);
    osc.stop(t0 + dur + 0.03);
  }

  public playBell(style: number, force = false) {
    this.withRunningCtx(force, (ctx, dest) => {
      const baseTime = ctx.currentTime + 0.012;
      const s = ((Math.floor(style) % 18) + 18) % 18;
      switch (s) {
        case 0: // 0: Cloche cristal
          this.tone(ctx, dest, baseTime, 0, 1318.5, 'sine', 0.19, 1.35);
          this.tone(ctx, dest, baseTime, 0, 2637.0, 'sine', 0.085, 0.9);
          this.tone(ctx, dest, baseTime, 0.01, 3951.0, 'triangle', 0.045, 0.6);
          break;
        case 1: // 1: Cloche d'or
          this.tone(ctx, dest, baseTime, 0, 880, 'sine', 0.2, 1.55);
          this.tone(ctx, dest, baseTime, 0, 1760, 'triangle', 0.08, 1.0);
          this.tone(ctx, dest, baseTime, 0, 2640, 'sine', 0.05, 0.7);
          break;
        case 2: // 2: Grelots de traineau
          for (let k = 0; k < 5; k++) {
            const dt = k * 0.055;
            const base = 2400 + k * 210 + (k % 2) * 320;
            this.tone(ctx, dest, baseTime, dt, base, 'sine', 0.09, 0.24);
            this.tone(ctx, dest, baseTime, dt, base * 1.48, 'triangle', 0.045, 0.18);
          }
          break;
        case 3: // 3: Carillon givre
          [1568, 1975.5, 2349.3, 3136].forEach((f, i) => {
            this.tone(ctx, dest, baseTime, i * 0.065, f, 'sine', 0.105, 1.05);
          });
          break;
        case 4: // 4: Boite a musique
          [1046.5, 1318.5, 1567.98, 2093].forEach((f, i) => {
            this.tone(ctx, dest, baseTime, i * 0.095, f, 'triangle', 0.11, 0.72);
          });
          break;
        case 5: // 5: Cloche cathedrale
          this.tone(ctx, dest, baseTime, 0, 440, 'sine', 0.22, 2.1);
          this.tone(ctx, dest, baseTime, 0, 659.25, 'sine', 0.11, 1.6);
          this.tone(ctx, dest, baseTime, 0, 880, 'triangle', 0.08, 1.3);
          this.tone(ctx, dest, baseTime, 0, 1320, 'sine', 0.04, 0.9);
          break;
        case 6: // 6: Clochette feerique
          [1760, 2217.5, 2637, 3520].forEach((f, i) => {
            this.tone(ctx, dest, baseTime, i * 0.048, f, 'sine', 0.09, 0.85, f * 1.02);
          });
          break;
        case 7: // 7: Cloche alpine
          this.tone(ctx, dest, baseTime, 0, 698.46, 'triangle', 0.17, 1.4);
          this.tone(ctx, dest, baseTime, 0, 1046.5, 'sine', 0.11, 1.15);
          this.tone(ctx, dest, baseTime, 0, 1567.98, 'sine', 0.055, 0.75);
          break;
        case 8: // 8: Carillon de Noel
          [
            { dt: 0, f: 659.25, d: 0.36 },
            { dt: 0.14, f: 659.25, d: 0.36 },
            { dt: 0.28, f: 659.25, d: 0.45 },
            { dt: 0.46, f: 783.99, d: 0.4 },
            { dt: 0.6, f: 523.25, d: 0.4 },
            { dt: 0.74, f: 587.33, d: 0.42 },
            { dt: 0.88, f: 659.25, d: 0.95 },
          ].forEach((n) => {
            this.tone(ctx, dest, baseTime, n.dt, n.f * 2, 'sine', 0.115, n.d);
            this.tone(ctx, dest, baseTime, n.dt, n.f * 4, 'triangle', 0.045, n.d * 0.65);
          });
          break;
        case 9: // 9: Boule a neige (celesta shimmer)
          [1046.5, 1567.98, 2093, 2637, 3136].forEach((f, i) => {
            this.tone(ctx, dest, baseTime, i * 0.055, f, 'sine', 0.085 - i * 0.008, 1.45 - i * 0.08);
            this.tone(ctx, dest, baseTime, i * 0.055 + 0.02, f * 1.5, 'sine', 0.028, 0.85);
          });
          break;
        case 10: // 10: Clochette d'argent
          this.tone(ctx, dest, baseTime, 0, 2093, 'sine', 0.16, 1.25);
          this.tone(ctx, dest, baseTime, 0, 4186, 'sine', 0.075, 0.85);
          this.tone(ctx, dest, baseTime, 0.008, 6279, 'triangle', 0.035, 0.52);
          this.tone(ctx, dest, baseTime, 0.075, 2349.3, 'sine', 0.05, 0.9);
          break;
        case 11: // 11: Double ding-dong
          this.tone(ctx, dest, baseTime, 0, 659.25, 'sine', 0.2, 1.05);
          this.tone(ctx, dest, baseTime, 0, 1318.5, 'triangle', 0.08, 0.72);
          this.tone(ctx, dest, baseTime, 0, 1975.5, 'sine', 0.04, 0.5);
          this.tone(ctx, dest, baseTime, 0.34, 523.25, 'sine', 0.21, 1.35);
          this.tone(ctx, dest, baseTime, 0.34, 1046.5, 'triangle', 0.085, 0.95);
          this.tone(ctx, dest, baseTime, 0.34, 1567.98, 'sine', 0.045, 0.65);
          break;
        case 12: // 12: Bourdon polaire
          this.tone(ctx, dest, baseTime, 0, 220, 'sine', 0.24, 2.25);
          this.tone(ctx, dest, baseTime, 0, 330, 'sine', 0.13, 1.85);
          this.tone(ctx, dest, baseTime, 0, 440, 'triangle', 0.09, 1.55);
          this.tone(ctx, dest, baseTime, 0, 660, 'sine', 0.05, 1.15);
          this.tone(ctx, dest, baseTime, 0.012, 880, 'sine', 0.025, 0.8);
          break;
        case 13: // 13: Harpe glacee
          [523.25, 587.33, 659.25, 783.99, 880, 1046.5, 1318.5].forEach((f, i) => {
            this.tone(ctx, dest, baseTime, i * 0.055, f * 2, 'sine', 0.085, 1.25);
            this.tone(ctx, dest, baseTime, i * 0.055, f * 3, 'triangle', 0.028, 0.7);
          });
          break;
        case 14: // 14: Eglise de village
          this.tone(ctx, dest, baseTime, 0, 392, 'sine', 0.2, 2.0);
          this.tone(ctx, dest, baseTime, 0, 395.5, 'sine', 0.13, 1.85);
          this.tone(ctx, dest, baseTime, 0, 587.33, 'triangle', 0.08, 1.35);
          this.tone(ctx, dest, baseTime, 0, 783.99, 'sine', 0.055, 1.1);
          break;
        case 15: // 15: Train polaire (double brass bell)
          [0, 0.28].forEach((dt) => {
            this.tone(ctx, dest, baseTime, dt, 1174.66, 'triangle', 0.18, 0.85);
            this.tone(ctx, dest, baseTime, dt, 2349.32, 'sine', 0.095, 0.62);
            this.tone(ctx, dest, baseTime, dt, 3524, 'sine', 0.045, 0.38);
          });
          break;
        case 16: // 16: Etoile celeste (major-7th shimmer)
          [698.46, 880, 1046.5, 1318.5, 1760].forEach((f, i) => {
            this.tone(ctx, dest, baseTime, i * 0.042, f, 'sine', 0.092, 1.85, f * 1.006);
            this.tone(ctx, dest, baseTime, i * 0.042 + 0.015, f * 2, 'sine', 0.028, 1.25);
          });
          break;
        default: // 17: Cloche de lutin (playful triple jingle)
          [0, 0.11, 0.22].forEach((dt, idx) => {
            const pitch = 1760 + idx * 290;
            this.tone(ctx, dest, baseTime, dt, pitch, 'sine', 0.115, 0.28);
            this.tone(ctx, dest, baseTime, dt, pitch * 1.5, 'triangle', 0.055, 0.2);
          });
          this.tone(ctx, dest, baseTime, 0.35, 2960, 'sine', 0.1, 0.55);
          this.tone(ctx, dest, baseTime, 0.35, 3951, 'triangle', 0.045, 0.4);
          break;
      }
    });
  }

  public playWindSleigh() {
    this.withRunningCtx(false, (ctx, dest) => {
      const t0 = ctx.currentTime + 0.012;

      // Gentle wintry wind swell
      const src = ctx.createBufferSource();
      src.buffer = this.getNoiseBuffer(ctx);
      const filter = ctx.createBiquadFilter();
      filter.type = 'bandpass';
      filter.Q.setValueAtTime(2.6, t0);
      filter.frequency.setValueAtTime(280, t0);
      filter.frequency.exponentialRampToValueAtTime(680, t0 + 1.05);
      filter.frequency.exponentialRampToValueAtTime(240, t0 + 2.3);

      const windGain = ctx.createGain();
      windGain.gain.setValueAtTime(0.0001, t0);
      windGain.gain.exponentialRampToValueAtTime(0.085, t0 + 0.65);
      windGain.gain.exponentialRampToValueAtTime(0.0001, t0 + 2.35);

      src.connect(filter);
      filter.connect(windGain);
      windGain.connect(dest);
      src.start(t0);
      src.stop(t0 + 2.4);

      // Light sleigh jingles passing across the sky
      for (let k = 0; k < 7; k++) {
        const dt = 0.25 + k * 0.24;
        const f = 2700 + (k % 3) * 380;
        this.tone(ctx, dest, t0, dt, f, 'sine', 0.04, 0.19);
      }
    });
  }

  public playFireworkLaunch() {
    this.withRunningCtx(false, (ctx, dest) => {
      const t0 = ctx.currentTime + 0.01;

      // Gift box pop thump
      this.tone(ctx, dest, t0, 0, 155, 'sine', 0.14, 0.12, 54);

      // Rising propellant hiss / whoosh
      const src = ctx.createBufferSource();
      src.buffer = this.getNoiseBuffer(ctx);
      const bp = ctx.createBiquadFilter();
      bp.type = 'bandpass';
      bp.Q.setValueAtTime(1.8, t0);
      bp.frequency.setValueAtTime(650, t0);
      bp.frequency.exponentialRampToValueAtTime(2400, t0 + 0.42);
      bp.frequency.exponentialRampToValueAtTime(1100, t0 + 0.65);

      const nGain = ctx.createGain();
      nGain.gain.setValueAtTime(0.001, t0);
      nGain.gain.exponentialRampToValueAtTime(0.11, t0 + 0.04);
      nGain.gain.exponentialRampToValueAtTime(0.0001, t0 + 0.65);

      src.connect(bp);
      bp.connect(nGain);
      nGain.connect(dest);
      src.start(t0);
      src.stop(t0 + 0.68);

      // Subtle rising sky rocket whistle
      this.tone(ctx, dest, t0, 0.02, 880, 'sine', 0.022, 0.44, 1780);
    });
  }

  public playFireworkBurst(crackle = false) {
    this.withRunningCtx(false, (ctx, dest) => {
      const t0 = ctx.currentTime + 0.012;

      // Deep aerial mortar boom + sub thump
      this.tone(ctx, dest, t0, 0, 128, 'sine', 0.24, 0.34, 40);

      // Low-pass air-pressure shock rumble
      const boomSrc = ctx.createBufferSource();
      boomSrc.buffer = this.getNoiseBuffer(ctx);
      const lp = ctx.createBiquadFilter();
      lp.type = 'lowpass';
      lp.frequency.setValueAtTime(520, t0);
      lp.frequency.exponentialRampToValueAtTime(110, t0 + 0.48);
      const bGain = ctx.createGain();
      bGain.gain.setValueAtTime(0.24, t0);
      bGain.gain.exponentialRampToValueAtTime(0.0001, t0 + 0.52);
      boomSrc.connect(lp);
      lp.connect(bGain);
      bGain.connect(dest);
      boomSrc.start(t0);
      boomSrc.stop(t0 + 0.55);

      // Wide pyrotechnic sparkle tail
      const tailSrc = ctx.createBufferSource();
      tailSrc.buffer = this.getNoiseBuffer(ctx);
      const hp = ctx.createBiquadFilter();
      hp.type = 'bandpass';
      hp.frequency.setValueAtTime(3200, t0);
      hp.Q.setValueAtTime(0.95, t0);
      const nGain = ctx.createGain();
      nGain.gain.setValueAtTime(0.001, t0);
      nGain.gain.exponentialRampToValueAtTime(0.11, t0 + 0.03);
      nGain.gain.exponentialRampToValueAtTime(0.0001, t0 + 0.72);
      tailSrc.connect(hp);
      hp.connect(nGain);
      nGain.connect(dest);
      tailSrc.start(t0);
      tailSrc.stop(t0 + 0.75);

      // Crackle / strobe sub-pops
      const popCount = crackle ? 14 : 6;
      for (let k = 0; k < popCount; k++) {
        const dt = (crackle ? 0.16 : 0.09) + k * (crackle ? 0.052 : 0.07) + Math.random() * 0.05;
        const f = 1800 + Math.random() * 2800;
        this.tone(ctx, dest, t0, dt, f, 'triangle', crackle ? 0.048 : 0.028, 0.055);
      }
    });
  }

  public playFirework() {
    this.playFireworkBurst(false);
  }

  public playElfGiggle() {
    this.withRunningCtx(false, (ctx, dest) => {
      const t0 = ctx.currentTime + 0.01;
      const notes = [880, 1175, 1397, 1568, 1760];
      for (let i = 0; i < notes.length; i++) {
        const pitch = notes[i] * (0.96 + Math.random() * 0.08);
        this.tone(ctx, dest, t0, i * 0.058, pitch, 'sine', 0.095, 0.14, pitch * 1.12);
        this.tone(ctx, dest, t0, i * 0.058 + 0.01, pitch * 2, 'triangle', 0.032, 0.09);
      }
    });
  }

  public playSantaHoHoHo() {
    this.withRunningCtx(false, (ctx, dest) => {
      const t0 = ctx.currentTime + 0.01;
      // Warm jovial "Ho! Ho! Ho!" baritone rhythm + sleigh jingles
      const laughs = [
        { dt: 0, f: 165, to: 142 },
        { dt: 0.24, f: 152, to: 130 },
        { dt: 0.48, f: 138, to: 112 },
      ];
      for (const l of laughs) {
        this.tone(ctx, dest, t0, l.dt, l.f, 'triangle', 0.16, 0.2, l.to);
        this.tone(ctx, dest, t0, l.dt + 0.01, l.f * 2, 'sine', 0.055, 0.14, l.to * 2);
      }
      for (let k = 0; k < 4; k++) {
        this.tone(ctx, dest, t0, 0.06 + k * 0.16, 2860 + (k % 2) * 420, 'sine', 0.045, 0.18);
      }
    });
  }

  public playReindeerTurbo() {
    this.withRunningCtx(false, (ctx, dest) => {
      const t0 = ctx.currentTime + 0.01;
      // Sparkly sleigh bell burst + brisk wind turbo whoosh
      for (let k = 0; k < 6; k++) {
        const dt = k * 0.065;
        const f = 2600 + k * 210;
        this.tone(ctx, dest, t0, dt, f, 'sine', 0.06, 0.2);
      }
      const src = ctx.createBufferSource();
      src.buffer = this.getNoiseBuffer(ctx);
      const bp = ctx.createBiquadFilter();
      bp.type = 'bandpass';
      bp.Q.setValueAtTime(1.6, t0);
      bp.frequency.setValueAtTime(520, t0);
      bp.frequency.exponentialRampToValueAtTime(1850, t0 + 0.28);
      bp.frequency.exponentialRampToValueAtTime(420, t0 + 0.65);

      const nGain = ctx.createGain();
      nGain.gain.setValueAtTime(0.001, t0);
      nGain.gain.exponentialRampToValueAtTime(0.14, t0 + 0.08);
      nGain.gain.exponentialRampToValueAtTime(0.0001, t0 + 0.68);

      src.connect(bp);
      bp.connect(nGain);
      nGain.connect(dest);
      src.start(t0);
      src.stop(t0 + 0.7);
    });
  }

  public playCableCreak() {
    this.withRunningCtx(false, (ctx, dest) => {
      const t0 = ctx.currentTime + 0.008;
      // Subtle taut frosty steel cable creak
      const f0 = 210 + Math.random() * 55;
      this.tone(ctx, dest, t0, 0, f0, 'sawtooth', 0.018, 0.09, f0 * 1.18);
      this.tone(ctx, dest, t0, 0.02, f0 * 2.4, 'triangle', 0.012, 0.07, f0 * 2.1);
    });
  }

  public playCableTwang(slingshot = false) {
    this.withRunningCtx(false, (ctx, dest) => {
      const t0 = ctx.currentTime + 0.008;
      // Elastic "guitar string" twang scaled up when slingshotting a rider
      const baseF = slingshot ? 96 : 128;
      const peak = slingshot ? 0.14 : 0.085;
      const dur = slingshot ? 0.68 : 0.46;
      this.tone(ctx, dest, t0, 0, baseF * 1.38, 'triangle', peak, dur, baseF * 0.92);
      this.tone(ctx, dest, t0, 0, baseF * 2.02, 'sine', peak * 0.55, dur * 0.75, baseF * 1.85);
      this.tone(ctx, dest, t0, 0, baseF * 3.04, 'sine', peak * 0.25, dur * 0.45, baseF * 2.9);

      if (slingshot) {
        const src = ctx.createBufferSource();
        src.buffer = this.getNoiseBuffer(ctx);
        const bp = ctx.createBiquadFilter();
        bp.type = 'bandpass';
        bp.Q.setValueAtTime(1.5, t0);
        bp.frequency.setValueAtTime(420, t0);
        bp.frequency.exponentialRampToValueAtTime(1550, t0 + 0.16);
        bp.frequency.exponentialRampToValueAtTime(360, t0 + 0.36);
        const g = ctx.createGain();
        g.gain.setValueAtTime(0.001, t0);
        g.gain.exponentialRampToValueAtTime(0.11, t0 + 0.03);
        g.gain.exponentialRampToValueAtTime(0.0001, t0 + 0.38);
        src.connect(bp);
        bp.connect(g);
        g.connect(dest);
        src.start(t0);
        src.stop(t0 + 0.4);
      }
    });
  }

  public playSnowThump(heavy = false) {
    this.withRunningCtx(false, (ctx, dest) => {
      const t0 = ctx.currentTime + 0.008;
      this.tone(ctx, dest, t0, 0, heavy ? 95 : 130, 'sine', heavy ? 0.22 : 0.15, heavy ? 0.32 : 0.18, 40);
      const src = ctx.createBufferSource();
      src.buffer = this.getNoiseBuffer(ctx);
      const lp = ctx.createBiquadFilter();
      lp.type = 'lowpass';
      lp.frequency.setValueAtTime(heavy ? 760 : 520, t0);
      lp.frequency.exponentialRampToValueAtTime(140, t0 + (heavy ? 0.42 : 0.22));
      const g = ctx.createGain();
      g.gain.setValueAtTime(heavy ? 0.16 : 0.09, t0);
      g.gain.exponentialRampToValueAtTime(0.0001, t0 + (heavy ? 0.44 : 0.24));
      src.connect(lp);
      lp.connect(g);
      g.connect(dest);
      src.start(t0);
      src.stop(t0 + (heavy ? 0.46 : 0.26));
    });
  }

  public playParachuteTear() {
    this.withRunningCtx(false, (ctx, dest) => {
      const t0 = ctx.currentTime + 0.005;
      const noiseBuf = this.getNoiseBuffer(ctx);

      // 1. Crisp ripstop nylon tear burst (high bandpass rip)
      const rip = ctx.createBufferSource();
      rip.buffer = noiseBuf;
      const ripBp = ctx.createBiquadFilter();
      ripBp.type = 'bandpass';
      ripBp.Q.setValueAtTime(2.6, t0);
      ripBp.frequency.setValueAtTime(2600, t0);
      ripBp.frequency.exponentialRampToValueAtTime(1100, t0 + 0.14);
      const ripG = ctx.createGain();
      ripG.gain.setValueAtTime(0.001, t0);
      ripG.gain.linearRampToValueAtTime(0.24, t0 + 0.014);
      ripG.gain.exponentialRampToValueAtTime(0.0001, t0 + 0.16);
      rip.connect(ripBp);
      ripBp.connect(ripG);
      ripG.connect(dest);
      rip.start(t0);
      rip.stop(t0 + 0.18);

      // 2. Pressurized escaping air hiss / deflation whoosh
      const hiss = ctx.createBufferSource();
      hiss.buffer = noiseBuf;
      const hissBp = ctx.createBiquadFilter();
      hissBp.type = 'bandpass';
      hissBp.Q.setValueAtTime(1.1, t0 + 0.03);
      hissBp.frequency.setValueAtTime(2200, t0 + 0.03);
      hissBp.frequency.exponentialRampToValueAtTime(420, t0 + 0.72);
      const hissG = ctx.createGain();
      hissG.gain.setValueAtTime(0.001, t0 + 0.02);
      hissG.gain.linearRampToValueAtTime(0.14, t0 + 0.06);
      hissG.gain.exponentialRampToValueAtTime(0.0001, t0 + 0.76);
      hiss.connect(hissBp);
      hissBp.connect(hissG);
      hissG.connect(dest);
      hiss.start(t0 + 0.02);
      hiss.stop(t0 + 0.78);

      // 3. Soft falling deflation pitch cue
      this.tone(ctx, dest, t0 + 0.04, 0, 520, 'triangle', 0.055, 0.42, 130);
    });
  }
}
