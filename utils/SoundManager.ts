// ==========================================
// RETRO CHIPTUNE SOUND MANAGER
// 8-bit style audio inspired by classic arcade games
// ==========================================

class SoundManager {
  private ctx: AudioContext | null = null;
  private sfxGainNode: GainNode | null = null;
  private readonly SFX_VOLUME = 0.6;
  private activeSoundCount = 0;
  private readonly MAX_CONCURRENT_SOUNDS = 6;
  private sfxMuted: boolean = false;

  init() {
    if (this.ctx) return;
    try {
      this.ctx = new (window.AudioContext || (window as any).webkitAudioContext)();
      this.sfxGainNode = this.ctx.createGain();
      this.sfxGainNode.gain.value = this.sfxMuted ? 0 : this.SFX_VOLUME;
      this.sfxGainNode.connect(this.ctx.destination);
    } catch (e) {
      console.warn("AudioContext not supported");
    }
  }

  private trackSound(duration: number) {
    this.activeSoundCount++;
    setTimeout(() => {
      this.activeSoundCount = Math.max(0, this.activeSoundCount - 1);
    }, duration * 1000);
  }

  toggleSfx(isMuted: boolean) {
    this.sfxMuted = isMuted;
    if (this.sfxGainNode) {
      this.sfxGainNode.gain.value = isMuted ? 0 : this.SFX_VOLUME;
    }
    if (this.ctx && this.ctx.state === 'suspended' && !isMuted) {
      this.ctx.resume();
    }
  }

  // Helper to create 8-bit style square wave oscillator
  private createChipOsc(type: OscillatorType, freq: number, duration: number, vol: number, delay: number = 0) {
    if (!this.ctx || this.sfxMuted) return;
    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();

    osc.type = type;
    osc.frequency.setValueAtTime(freq, this.ctx.currentTime + delay);

    gain.gain.setValueAtTime(0, this.ctx.currentTime + delay);
    gain.gain.linearRampToValueAtTime(vol, this.ctx.currentTime + delay + 0.01);
    gain.gain.setValueAtTime(vol, this.ctx.currentTime + delay + duration * 0.7);
    gain.gain.exponentialRampToValueAtTime(0.001, this.ctx.currentTime + delay + duration);

    osc.connect(gain);
    gain.connect(this.sfxGainNode || this.ctx.destination);

    osc.start(this.ctx.currentTime + delay);
    osc.stop(this.ctx.currentTime + delay + duration);
  }

  // Retro "pew" shooting sound - quick descending square wave
  playShoot() {
    if (!this.ctx || this.sfxMuted) return;
    const t = this.ctx.currentTime;
    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();

    // Classic 8-bit "pew" - square wave descending
    osc.type = 'square';
    osc.frequency.setValueAtTime(880, t);
    osc.frequency.exponentialRampToValueAtTime(220, t + 0.08);

    gain.gain.setValueAtTime(0.15, t);
    gain.gain.exponentialRampToValueAtTime(0.001, t + 0.1);

    osc.connect(gain);
    gain.connect(this.sfxGainNode || this.ctx.destination);
    osc.start();
    osc.stop(t + 0.12);
  }

  // Satisfying 8-bit pop sound - quick ascending blip
  playPop(pitchModifier: number = 0) {
    if (!this.ctx || this.sfxMuted) return;
    const t = this.ctx.currentTime;
    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();

    // Classic bubble pop - square wave with pitch bend
    osc.type = 'square';
    const baseFreq = 300 + (pitchModifier * 80);
    osc.frequency.setValueAtTime(baseFreq, t);
    osc.frequency.exponentialRampToValueAtTime(baseFreq * 2.5, t + 0.04);
    osc.frequency.exponentialRampToValueAtTime(baseFreq * 0.5, t + 0.08);

    gain.gain.setValueAtTime(0.2, t);
    gain.gain.linearRampToValueAtTime(0.15, t + 0.03);
    gain.gain.exponentialRampToValueAtTime(0.001, t + 0.1);

    osc.connect(gain);
    gain.connect(this.sfxGainNode || this.ctx.destination);
    osc.start();
    osc.stop(t + 0.12);

    // Add a small "tick" for crunch (noise-like effect)
    const tick = this.ctx.createOscillator();
    const tickGain = this.ctx.createGain();
    tick.type = 'square';
    tick.frequency.setValueAtTime(1200 + pitchModifier * 100, t);
    tick.frequency.exponentialRampToValueAtTime(400, t + 0.02);
    tickGain.gain.setValueAtTime(0.08, t);
    tickGain.gain.exponentialRampToValueAtTime(0.001, t + 0.03);
    tick.connect(tickGain);
    tickGain.connect(this.sfxGainNode || this.ctx.destination);
    tick.start(t);
    tick.stop(t + 0.04);
  }

  playClick() {
    this.createChipOsc('square', 1000, 0.04, 0.1);
  }

  playSwap() {
    if (!this.ctx || this.sfxMuted) return;
    this.createChipOsc('square', 440, 0.05, 0.1, 0);
    this.createChipOsc('square', 660, 0.05, 0.1, 0.05);
  }

  playWin() {
    if (!this.ctx || this.sfxMuted) return;
    const notes = [523.25, 659.25, 783.99, 1046.50];
    const duration = 0.15;

    notes.forEach((freq, i) => {
      this.createChipOsc('square', freq, duration, 0.08, i * 0.12);
      this.createChipOsc('triangle', freq * 0.5, duration, 0.05, i * 0.12);
    });

    setTimeout(() => {
      if (!this.ctx || this.sfxMuted) return;
      const t = this.ctx.currentTime;
      [523.25, 659.25, 783.99].forEach(freq => {
        const osc = this.ctx!.createOscillator();
        const gain = this.ctx!.createGain();
        osc.type = 'triangle';
        osc.frequency.value = freq;
        gain.gain.setValueAtTime(0.05, t);
        gain.gain.exponentialRampToValueAtTime(0.001, t + 0.5);
        osc.connect(gain);
        gain.connect(this.sfxGainNode || this.ctx!.destination);
        osc.start();
        osc.stop(t + 0.6);
      });
    }, notes.length * 120);
  }

  playGameOver() {
    if (!this.ctx || this.sfxMuted) return;
    const notes = [392, 329.63, 261.63, 196];
    const duration = 0.2;

    notes.forEach((freq, i) => {
      this.createChipOsc('sawtooth', freq, duration, 0.06, i * 0.18);
    });

    setTimeout(() => {
      if (!this.ctx || this.sfxMuted) return;
      const t = this.ctx.currentTime;
      const osc = this.ctx.createOscillator();
      const gain = this.ctx.createGain();
      osc.type = 'sawtooth';
      osc.frequency.setValueAtTime(80, t);
      osc.frequency.linearRampToValueAtTime(40, t + 0.8);
      gain.gain.setValueAtTime(0.08, t);
      gain.gain.linearRampToValueAtTime(0, t + 0.8);
      osc.connect(gain);
      gain.connect(this.sfxGainNode || this.ctx.destination);
      osc.start();
      osc.stop(t + 1);
    }, notes.length * 180);
  }

  playCombo(comboCount: number) {
    if (!this.ctx || this.sfxMuted) return;
    const baseFreq = 440 + (comboCount * 50);
    const maxFreq = Math.min(baseFreq, 1200);
    this.createChipOsc('square', maxFreq, 0.08, 0.12);
    this.createChipOsc('square', maxFreq * 1.5, 0.06, 0.08, 0.04);
  }

  playPowerup() {
    if (!this.ctx || this.sfxMuted) return;
    const notes = [330, 440, 550, 660, 880];
    notes.forEach((freq, i) => {
      this.createChipOsc('square', freq, 0.06, 0.1, i * 0.04);
    });
  }

  playCoin() {
    if (!this.ctx || this.sfxMuted) return;
    this.createChipOsc('square', 988, 0.05, 0.1);
    this.createChipOsc('square', 1319, 0.08, 0.1, 0.05);
  }

  playError() {
    if (!this.ctx || this.sfxMuted) return;
    this.createChipOsc('square', 150, 0.1, 0.15);
    this.createChipOsc('square', 120, 0.15, 0.12, 0.08);
  }

  suspend() {
    if (this.ctx && this.ctx.state === 'running') {
      this.ctx.suspend();
    }
  }

  resume() {
    if (this.ctx && this.ctx.state === 'suspended') {
      this.ctx.resume();
    }
  }
}

export const soundManager = new SoundManager();
