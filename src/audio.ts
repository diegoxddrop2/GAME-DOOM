/**
 * Retro Web Audio Synthesizer for 90s FPS
 * Synthesizes classic sound effects in real-time
 */

class RetroAudio {
  private ctx: AudioContext | null = null;
  private masterVolume: GainNode | null = null;

  init() {
    if (this.ctx) return;
    try {
      // @ts-ignore
      const AudioContextClass = window.AudioContext || window.webkitAudioContext;
      this.ctx = new AudioContextClass();
      this.masterVolume = this.ctx.createGain();
      this.masterVolume.gain.setValueAtTime(0.3, this.ctx.currentTime); // standard comfortable volume
      this.masterVolume.connect(this.ctx.destination);
    } catch (e) {
      console.warn("Web Audio API not supported", e);
    }
  }

  private resume() {
    this.init();
    if (this.ctx && this.ctx.state === "suspended") {
      this.ctx.resume();
    }
  }

  playShotgun() {
    this.resume();
    if (!this.ctx || !this.masterVolume) return;

    const now = this.ctx.currentTime;

    // --- BLAST (Noise) ---
    const bufferSize = this.ctx.sampleRate * 0.3; // 0.3s blast
    const buffer = this.ctx.createBuffer(1, bufferSize, this.ctx.sampleRate);
    const data = buffer.getChannelData(0);
    for (let i = 0; i < bufferSize; i++) {
      data[i] = Math.random() * 2 - 1;
    }

    const noiseSource = this.ctx.createBufferSource();
    noiseSource.buffer = buffer;

    const noiseFilter = this.ctx.createBiquadFilter();
    noiseFilter.type = "bandpass";
    noiseFilter.frequency.setValueAtTime(1000, now);
    noiseFilter.frequency.exponentialRampToValueAtTime(100, now + 0.3);

    const noiseGain = this.ctx.createGain();
    noiseGain.gain.setValueAtTime(1.5, now);
    noiseGain.gain.exponentialRampToValueAtTime(0.01, now + 0.25);

    noiseSource.connect(noiseFilter);
    noiseFilter.connect(noiseGain);
    noiseGain.connect(this.masterVolume);
    noiseSource.start(now);

    // --- BASS BOOM ---
    const osc = this.ctx.createOscillator();
    osc.type = "sawtooth";
    osc.frequency.setValueAtTime(180, now);
    osc.frequency.exponentialRampToValueAtTime(40, now + 0.2);

    const oscGain = this.ctx.createGain();
    oscGain.gain.setValueAtTime(1.0, now);
    oscGain.gain.exponentialRampToValueAtTime(0.01, now + 0.2);

    osc.connect(oscGain);
    oscGain.connect(this.masterVolume);
    osc.start(now);
    osc.stop(now + 0.25);

    // --- PUMP ACTION RELOAD (Mechanical Click-Clack) ---
    // Clack 1 (backwards) at 0.4s
    const click1Osc = this.ctx.createOscillator();
    click1Osc.type = "triangle";
    click1Osc.frequency.setValueAtTime(120, now + 0.4);
    click1Osc.frequency.setValueAtTime(300, now + 0.45);

    const click1Gain = this.ctx.createGain();
    click1Gain.gain.setValueAtTime(0, now);
    click1Gain.gain.setValueAtTime(0.3, now + 0.4);
    click1Gain.gain.exponentialRampToValueAtTime(0.01, now + 0.48);

    click1Osc.connect(click1Gain);
    click1Gain.connect(this.masterVolume);
    click1Osc.start(now + 0.4);
    click1Osc.stop(now + 0.5);

    // Clack 2 (forwards) at 0.6s
    const click2Osc = this.ctx.createOscillator();
    click2Osc.type = "triangle";
    click2Osc.frequency.setValueAtTime(250, now + 0.6);
    click2Osc.frequency.setValueAtTime(100, now + 0.65);

    const click2Gain = this.ctx.createGain();
    click2Gain.gain.setValueAtTime(0, now);
    click2Gain.gain.setValueAtTime(0.3, now + 0.6);
    click2Gain.gain.exponentialRampToValueAtTime(0.01, now + 0.68);

    click2Osc.connect(click2Gain);
    click2Gain.connect(this.masterVolume);
    click2Osc.start(now + 0.6);
    click2Osc.stop(now + 0.7);
  }

  playEnemyHurt() {
    this.resume();
    if (!this.ctx || !this.masterVolume) return;

    const now = this.ctx.currentTime;
    const osc = this.ctx.createOscillator();
    osc.type = "sawtooth";
    osc.frequency.setValueAtTime(90, now);
    osc.frequency.linearRampToValueAtTime(40, now + 0.25);

    // Distortion / Wave shaper effect simulation via bandpass filter
    const filter = this.ctx.createBiquadFilter();
    filter.type = "peaking";
    filter.Q.setValueAtTime(10, now);
    filter.frequency.setValueAtTime(300, now);

    const gain = this.ctx.createGain();
    gain.gain.setValueAtTime(0.6, now);
    gain.gain.exponentialRampToValueAtTime(0.01, now + 0.25);

    osc.connect(filter);
    filter.connect(gain);
    gain.connect(this.masterVolume);

    osc.start(now);
    osc.stop(now + 0.26);
  }

  playEnemyDeath() {
    this.resume();
    if (!this.ctx || !this.masterVolume) return;

    const now = this.ctx.currentTime;

    // 1. Bass rumbling explosion
    const osc = this.ctx.createOscillator();
    osc.type = "sawtooth";
    osc.frequency.setValueAtTime(70, now);
    osc.frequency.exponentialRampToValueAtTime(20, now + 0.5);

    const filter = this.ctx.createBiquadFilter();
    filter.type = "lowpass";
    filter.frequency.setValueAtTime(150, now);

    const oscGain = this.ctx.createGain();
    oscGain.gain.setValueAtTime(1.2, now);
    oscGain.gain.exponentialRampToValueAtTime(0.01, now + 0.5);

    osc.connect(filter);
    filter.connect(oscGain);
    oscGain.connect(this.masterVolume);
    osc.start(now);
    osc.stop(now + 0.55);

    // 2. Crunchy noise explosion
    const bufferSize = this.ctx.sampleRate * 0.6;
    const buffer = this.ctx.createBuffer(1, bufferSize, this.ctx.sampleRate);
    const data = buffer.getChannelData(0);
    for (let i = 0; i < bufferSize; i++) {
      data[i] = Math.random() * 2 - 1;
    }

    const noise = this.ctx.createBufferSource();
    noise.buffer = buffer;

    const noiseFilter = this.ctx.createBiquadFilter();
    noiseFilter.type = "lowpass";
    noiseFilter.frequency.setValueAtTime(400, now);
    noiseFilter.frequency.exponentialRampToValueAtTime(60, now + 0.6);

    const noiseGain = this.ctx.createGain();
    noiseGain.gain.setValueAtTime(1.5, now);
    noiseGain.gain.exponentialRampToValueAtTime(0.01, now + 0.6);

    noise.connect(noiseFilter);
    noiseFilter.connect(noiseGain);
    noiseGain.connect(this.masterVolume);

    noise.start(now);
  }

  playPlayerHurt() {
    this.resume();
    if (!this.ctx || !this.masterVolume) return;

    const now = this.ctx.currentTime;
    const osc = this.ctx.createOscillator();
    osc.type = "triangle";
    osc.frequency.setValueAtTime(150, now);
    osc.frequency.linearRampToValueAtTime(80, now + 0.15);

    const gain = this.ctx.createGain();
    gain.gain.setValueAtTime(0.8, now);
    gain.gain.exponentialRampToValueAtTime(0.01, now + 0.15);

    osc.connect(gain);
    gain.connect(this.masterVolume);

    osc.start(now);
    osc.stop(now + 0.16);
  }

  playItemPickup() {
    this.resume();
    if (!this.ctx || !this.masterVolume) return;

    const now = this.ctx.currentTime;
    const notes = [330, 440, 550, 660]; // Retro chime arpeggio (E, A, C#, E)
    
    notes.forEach((freq, idx) => {
      const osc = this.ctx!.createOscillator();
      const gain = this.ctx!.createGain();
      
      osc.type = "sine";
      osc.frequency.setValueAtTime(freq, now + idx * 0.05);
      
      gain.gain.setValueAtTime(0, now);
      gain.gain.setValueAtTime(0.3, now + idx * 0.05);
      gain.gain.exponentialRampToValueAtTime(0.01, now + idx * 0.05 + 0.15);
      
      osc.connect(gain);
      gain.connect(this.masterVolume!);
      
      osc.start(now + idx * 0.05);
      osc.stop(now + idx * 0.05 + 0.2);
    });
  }

  playLevelClear() {
    this.resume();
    if (!this.ctx || !this.masterVolume) return;

    const now = this.ctx.currentTime;
    const victoryNotes = [
      { f: 261.63, d: 0.15 }, // C4
      { f: 329.63, d: 0.15 }, // E4
      { f: 392.00, d: 0.15 }, // G4
      { f: 523.25, d: 0.30 }, // C5
      { f: 392.00, d: 0.15 }, // G4
      { f: 523.25, d: 0.60 }, // C5
    ];

    let timeAccumulator = 0;
    victoryNotes.forEach((note) => {
      const osc = this.ctx!.createOscillator();
      const gain = this.ctx!.createGain();
      
      osc.type = "square"; // Chiptune square wave!
      osc.frequency.setValueAtTime(note.f, now + timeAccumulator);
      
      gain.gain.setValueAtTime(0, now);
      gain.gain.setValueAtTime(0.2, now + timeAccumulator);
      gain.gain.exponentialRampToValueAtTime(0.01, now + timeAccumulator + note.d - 0.02);
      
      osc.connect(gain);
      gain.connect(this.masterVolume!);
      
      osc.start(now + timeAccumulator);
      osc.stop(now + timeAccumulator + note.d);
      
      timeAccumulator += note.d;
    });
  }
}

export const retroAudio = new RetroAudio();
