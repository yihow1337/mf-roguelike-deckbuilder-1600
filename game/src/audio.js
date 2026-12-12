// A small WebAudio voice box: short synthesised blips for selecting, striking, guarding, ending a
// turn and dying. No audio files ship with the game; every sound is two oscillators and an
// envelope, built on the first key or click so no browser blocks it.

const VOICES = {
  select: { type: 'triangle', from: 520, to: 660, time: 0.07, gain: 0.05 },
  deny: { type: 'square', from: 180, to: 110, time: 0.12, gain: 0.05 },
  attack: { type: 'sawtooth', from: 320, to: 90, time: 0.2, gain: 0.09, noise: true },
  skill: { type: 'sine', from: 680, to: 980, time: 0.16, gain: 0.07 },
  endturn: { type: 'sine', from: 300, to: 180, time: 0.22, gain: 0.07 },
  take: { type: 'triangle', from: 740, to: 1180, time: 0.18, gain: 0.07 },
  reward: { type: 'sine', from: 560, to: 1240, time: 0.3, gain: 0.07 },
  fight: { type: 'sawtooth', from: 150, to: 70, time: 0.4, gain: 0.08 },
  boss: { type: 'square', from: 110, to: 48, time: 0.7, gain: 0.09 },
  win: { type: 'triangle', from: 440, to: 1320, time: 0.6, gain: 0.08 },
  lose: { type: 'sine', from: 260, to: 60, time: 0.8, gain: 0.09 },
};

export class Audio {
  constructor() {
    this.ctx = null;
    this.muted = false;
    this.ready = false;
  }

  /** Called from the first real user gesture: browsers refuse to start audio before one. */
  unlock() {
    if (this.ctx || this.muted) return;
    const Ctor = globalThis.AudioContext ?? globalThis.webkitAudioContext;
    if (!Ctor) {
      this.muted = true;
      return;
    }
    try {
      this.ctx = new Ctor();
      this.ready = true;
    } catch {
      this.muted = true;
    }
  }

  toggleMute() {
    this.muted = !this.muted;
    return this.muted;
  }

  play(name) {
    if (this.muted || !this.ctx) return;
    const voice = VOICES[name];
    if (!voice) return;
    const now = this.ctx.currentTime;
    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();
    osc.type = voice.type;
    osc.frequency.setValueAtTime(voice.from, now);
    osc.frequency.exponentialRampToValueAtTime(Math.max(20, voice.to), now + voice.time);
    gain.gain.setValueAtTime(voice.gain, now);
    gain.gain.exponentialRampToValueAtTime(0.0008, now + voice.time);
    osc.connect(gain).connect(this.ctx.destination);
    osc.start(now);
    osc.stop(now + voice.time + 0.02);
    if (voice.noise) this.crack(now, voice.time * 0.6);
  }

  /** A burst of filtered noise, so a strike has some grit behind the tone. */
  crack(at, length) {
    const frames = Math.floor(this.ctx.sampleRate * length);
    const buffer = this.ctx.createBuffer(1, Math.max(1, frames), this.ctx.sampleRate);
    const data = buffer.getChannelData(0);
    let value = 0;
    for (let i = 0; i < frames; i += 1) {
      value = (value + (Math.random() * 2 - 1) * 0.5) * 0.86;
      data[i] = value * (1 - i / frames);
    }
    const source = this.ctx.createBufferSource();
    const gain = this.ctx.createGain();
    gain.gain.setValueAtTime(0.06, at);
    source.buffer = buffer;
    source.connect(gain).connect(this.ctx.destination);
    source.start(at);
  }
}
