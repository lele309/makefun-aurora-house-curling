// Generated rink sounds with WebAudio: stone rumble, granite clicks, brush
// swish and a soft chime when an end is scored. No audio files are loaded.

export class SoundEngine {
  constructor() {
    this.context = null;
    this.muted = false;
    this.rumbleGain = null;
    this.brushGain = null;
  }

  ensureStarted() {
    if (this.context || typeof window === 'undefined') return;
    const AudioCtor = window.AudioContext || window.webkitAudioContext;
    if (!AudioCtor) return;
    this.context = new AudioCtor();
    this.master = this.context.createGain();
    this.master.gain.value = 0.5;
    this.master.connect(this.context.destination);
    this.rumbleGain = this.makeNoiseLoop(90, 0);
    this.brushGain = this.makeNoiseLoop(2400, 0);
  }

  makeNoiseLoop(filterFrequency, initialGain) {
    const ctx = this.context;
    const buffer = ctx.createBuffer(1, ctx.sampleRate, ctx.sampleRate);
    const data = buffer.getChannelData(0);
    for (let i = 0; i < data.length; i++) data[i] = Math.random() * 2 - 1;
    const source = ctx.createBufferSource();
    source.buffer = buffer;
    source.loop = true;
    const filter = ctx.createBiquadFilter();
    filter.type = filterFrequency < 500 ? 'lowpass' : 'bandpass';
    filter.frequency.value = filterFrequency;
    const gain = ctx.createGain();
    gain.gain.value = initialGain;
    source.connect(filter).connect(gain).connect(this.master);
    source.start();
    return gain;
  }

  setRumble(level) {
    if (!this.context || this.muted) return;
    this.rumbleGain.gain.setTargetAtTime(level, this.context.currentTime, 0.08);
  }

  setBrush(level) {
    if (!this.context || this.muted) return;
    this.brushGain.gain.setTargetAtTime(level, this.context.currentTime, 0.05);
  }

  silenceLoops() {
    this.setRumble(0);
    this.setBrush(0);
  }

  click(power) {
    if (!this.context || this.muted) return;
    const ctx = this.context;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = 'triangle';
    osc.frequency.setValueAtTime(620 + Math.min(500, power * 2), ctx.currentTime);
    osc.frequency.exponentialRampToValueAtTime(180, ctx.currentTime + 0.09);
    gain.gain.setValueAtTime(Math.min(0.5, 0.08 + power / 420), ctx.currentTime);
    gain.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + 0.12);
    osc.connect(gain).connect(this.master);
    osc.start();
    osc.stop(ctx.currentTime + 0.14);
  }

  release() {
    if (!this.context || this.muted) return;
    const ctx = this.context;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(240, ctx.currentTime);
    osc.frequency.exponentialRampToValueAtTime(420, ctx.currentTime + 0.16);
    gain.gain.setValueAtTime(0.12, ctx.currentTime);
    gain.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + 0.2);
    osc.connect(gain).connect(this.master);
    osc.start();
    osc.stop(ctx.currentTime + 0.22);
  }

  chime(happy) {
    if (!this.context || this.muted) return;
    const notes = happy ? [523, 659, 784] : [392, 330, 262];
    notes.forEach((frequency, index) => {
      const ctx = this.context;
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      const start = ctx.currentTime + index * 0.13;
      osc.type = 'sine';
      osc.frequency.value = frequency;
      gain.gain.setValueAtTime(0.16, start);
      gain.gain.exponentialRampToValueAtTime(0.001, start + 0.5);
      osc.connect(gain).connect(this.master);
      osc.start(start);
      osc.stop(start + 0.55);
    });
  }

  toggleMute() {
    this.muted = !this.muted;
    if (this.muted) this.silenceLoops();
    return this.muted;
  }
}
