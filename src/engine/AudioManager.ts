export class AudioManager {
  private ctx: AudioContext | null = null;
  private masterGain: GainNode | null = null;
  public isMuted: boolean = false;
  public isUnlocked: boolean = false;

  // Yeniden kullanılan gürültü tamponu (Sıfır GC / Sıfır bellek sızıntısı)
  private noiseBuffer: AudioBuffer | null = null;

  // Ses çalma frekans sınırlayıcıları (Throttling)
  private lastShootTime: number = 0;
  private lastHitTime: number = 0;
  private lastXpTime: number = 0;

  constructor() {
    const unlock = () => {
      this.init();
      if (this.ctx && this.ctx.state === 'suspended') {
        this.ctx.resume().catch(() => {});
      }
      this.isUnlocked = true;
      window.removeEventListener('pointerdown', unlock);
      window.removeEventListener('keydown', unlock);
      window.removeEventListener('touchstart', unlock);
    };

    window.addEventListener('pointerdown', unlock, { once: true });
    window.addEventListener('keydown', unlock, { once: true });
    window.addEventListener('touchstart', unlock, { once: true });
  }

  public init(): void {
    if (this.ctx) {
      if (this.ctx.state === 'suspended') {
        this.ctx.resume().catch(() => {});
      }
      return;
    }

    try {
      const AudioCtx = window.AudioContext || (window as any).webkitAudioContext;
      if (AudioCtx) {
        this.ctx = new AudioCtx();
        this.masterGain = this.ctx.createGain();
        this.masterGain.gain.setValueAtTime(0.2, this.ctx.currentTime);
        this.masterGain.connect(this.ctx.destination);

        // Tek bir 100ms gürültü tamponu oluştur ve sakla
        const bufferSize = Math.floor(this.ctx.sampleRate * 0.1);
        this.noiseBuffer = this.ctx.createBuffer(1, bufferSize, this.ctx.sampleRate);
        const data = this.noiseBuffer.getChannelData(0);
        for (let i = 0; i < bufferSize; i++) {
          data[i] = Math.random() * 2 - 1;
        }
      }
    } catch (e) {
      console.warn('Web Audio API başlatılamadı:', e);
    }
  }

  public setVolume(vol: number): void {
    if (!this.masterGain || !this.ctx) return;
    this.masterGain.gain.setValueAtTime(Math.max(0, Math.min(1, vol)), this.ctx.currentTime);
  }

  public toggleMute(): boolean {
    this.isMuted = !this.isMuted;
    if (this.masterGain && this.ctx) {
      this.masterGain.gain.setValueAtTime(this.isMuted ? 0 : 0.2, this.ctx.currentTime);
    }
    return this.isMuted;
  }

  // 1. Atış Sesi (En fazla 50ms'de bir)
  public playShoot(pitchMod: number = 1.0, isHeavy: boolean = false): void {
    if (!this.ctx || !this.masterGain || this.isMuted) return;
    const now = performance.now();
    if (now - this.lastShootTime < 45) return;
    this.lastShootTime = now;

    try {
      const t = this.ctx.currentTime;
      const osc = this.ctx.createOscillator();
      const gain = this.ctx.createGain();

      osc.type = isHeavy ? 'square' : 'sawtooth';
      const startFreq = (isHeavy ? 400 : 750) * pitchMod;
      const endFreq = (isHeavy ? 70 : 110) * pitchMod;
      const duration = isHeavy ? 0.15 : 0.08;

      osc.frequency.setValueAtTime(startFreq, t);
      osc.frequency.exponentialRampToValueAtTime(endFreq, t + duration);

      gain.gain.setValueAtTime(isHeavy ? 0.25 : 0.15, t);
      gain.gain.exponentialRampToValueAtTime(0.001, t + duration);

      osc.connect(gain);
      gain.connect(this.masterGain);

      osc.start(t);
      osc.stop(t + duration);
    } catch {
      // Audio error ignore
    }
  }

  // 2. Darbe/Vuruş Sesi (Hazır buffer ile)
  public playHit(): void {
    if (!this.ctx || !this.masterGain || this.isMuted || !this.noiseBuffer) return;
    const now = performance.now();
    if (now - this.lastHitTime < 60) return;
    this.lastHitTime = now;

    try {
      const t = this.ctx.currentTime;
      const duration = 0.08;

      const noise = this.ctx.createBufferSource();
      noise.buffer = this.noiseBuffer;

      const filter = this.ctx.createBiquadFilter();
      filter.type = 'lowpass';
      filter.frequency.setValueAtTime(1000, t);
      filter.frequency.exponentialRampToValueAtTime(60, t + duration);

      const gain = this.ctx.createGain();
      gain.gain.setValueAtTime(0.2, t);
      gain.gain.exponentialRampToValueAtTime(0.001, t + duration);

      noise.connect(filter);
      filter.connect(gain);
      gain.connect(this.masterGain);

      noise.start(t);
      noise.stop(t + duration);
    } catch {
      // Audio error ignore
    }
  }

  // 3. Seviye Atlama Sesi
  public playLevelUp(): void {
    if (!this.ctx || !this.masterGain || this.isMuted) return;
    try {
      const t = this.ctx.currentTime;
      const notes = [523.25, 659.25, 783.99, 1046.5];
      const noteDuration = 0.07;

      notes.forEach((freq, idx) => {
        const startTime = t + idx * noteDuration;
        const osc = this.ctx!.createOscillator();
        const gain = this.ctx!.createGain();

        osc.type = 'triangle';
        osc.frequency.setValueAtTime(freq, startTime);

        gain.gain.setValueAtTime(0.01, startTime);
        gain.gain.linearRampToValueAtTime(0.25, startTime + 0.015);
        gain.gain.exponentialRampToValueAtTime(0.001, startTime + noteDuration * 1.5);

        osc.connect(gain);
        gain.connect(this.masterGain!);

        osc.start(startTime);
        osc.stop(startTime + noteDuration * 1.5);
      });
    } catch {
      // Audio error ignore
    }
  }

  // 4. XP Toplama / Şekil Kırma
  public playXPPickup(): void {
    if (!this.ctx || !this.masterGain || this.isMuted) return;
    const now = performance.now();
    if (now - this.lastXpTime < 70) return;
    this.lastXpTime = now;

    try {
      const t = this.ctx.currentTime;
      const osc = this.ctx.createOscillator();
      const gain = this.ctx.createGain();

      osc.type = 'sine';
      osc.frequency.setValueAtTime(1100, t);
      osc.frequency.exponentialRampToValueAtTime(1500, t + 0.06);

      gain.gain.setValueAtTime(0.12, t);
      gain.gain.exponentialRampToValueAtTime(0.001, t + 0.06);

      osc.connect(gain);
      gain.connect(this.masterGain);

      osc.start(t);
      osc.stop(t + 0.06);
    } catch {
      // Audio error ignore
    }
  }

  // 5. Patlama Sesi
  public playExplosion(): void {
    if (!this.ctx || !this.masterGain || this.isMuted) return;
    try {
      const t = this.ctx.currentTime;
      const duration = 0.25;

      const osc = this.ctx.createOscillator();
      const gain = this.ctx.createGain();

      osc.type = 'sawtooth';
      osc.frequency.setValueAtTime(160, t);
      osc.frequency.exponentialRampToValueAtTime(25, t + duration);

      gain.gain.setValueAtTime(0.35, t);
      gain.gain.exponentialRampToValueAtTime(0.001, t + duration);

      osc.connect(gain);
      gain.connect(this.masterGain);

      osc.start(t);
      osc.stop(t + duration);
    } catch {
      // Audio error ignore
    }
  }

  // 6. Oyuncu Ölüm Sesi
  public playDeath(): void {
    if (!this.ctx || !this.masterGain || this.isMuted) return;
    try {
      const t = this.ctx.currentTime;
      const duration = 0.45;

      const osc = this.ctx.createOscillator();
      const gain = this.ctx.createGain();

      osc.type = 'sawtooth';
      osc.frequency.setValueAtTime(320, t);
      osc.frequency.exponentialRampToValueAtTime(35, t + duration);

      gain.gain.setValueAtTime(0.35, t);
      gain.gain.exponentialRampToValueAtTime(0.001, t + duration);

      osc.connect(gain);
      gain.connect(this.masterGain);

      osc.start(t);
      osc.stop(t + duration);
    } catch {
      // Audio error ignore
    }
  }
}
