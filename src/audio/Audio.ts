/**
 * Tiny synthesized audio system. Every sound is a named entry in SOUNDS, so a
 * recorded file can replace any of them later without touching game code.
 */
export type SoundId = 'step' | 'jump' | 'land' | 'interact' | 'blip' | 'ring' | 'success' | 'switch' | 'door' | 'clank' | 'tape' | 'fail';

type Synth = (a: AudioContext, out: AudioNode, t: number) => void;

function tone(a: AudioContext, out: AudioNode, t: number, freq: number, dur: number, type: OscillatorType = 'square', vol = 0.15, slideTo?: number) {
  const o = a.createOscillator(), g = a.createGain();
  o.type = type; o.frequency.setValueAtTime(freq, t);
  if (slideTo) o.frequency.exponentialRampToValueAtTime(slideTo, t + dur);
  g.gain.setValueAtTime(vol, t); g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
  o.connect(g).connect(out); o.start(t); o.stop(t + dur + 0.02);
}

function noise(a: AudioContext, out: AudioNode, t: number, dur: number, vol: number, freq: number) {
  const buf = a.createBuffer(1, Math.ceil(a.sampleRate * dur), a.sampleRate);
  const d = buf.getChannelData(0);
  for (let i = 0; i < d.length; i++) d[i] = (Math.random() * 2 - 1) * (1 - i / d.length);
  const s = a.createBufferSource(), f = a.createBiquadFilter(), g = a.createGain();
  s.buffer = buf; f.type = 'lowpass'; f.frequency.value = freq; g.gain.value = vol;
  s.connect(f).connect(g).connect(out); s.start(t);
}

const SOUNDS: Record<SoundId, Synth> = {
  step: (a, o, t) => noise(a, o, t, 0.07, 0.25, 600 + Math.random() * 300),
  jump: (a, o, t) => tone(a, o, t, 260, 0.18, 'square', 0.08, 620),
  land: (a, o, t) => noise(a, o, t, 0.12, 0.4, 300),
  interact: (a, o, t) => { tone(a, o, t, 660, 0.06, 'triangle', 0.15); tone(a, o, t + 0.06, 990, 0.08, 'triangle', 0.15); },
  blip: (a, o, t) => tone(a, o, t, 420 + Math.random() * 120, 0.03, 'square', 0.03),
  ring: (a, o, t) => { for (let i = 0; i < 6; i++) tone(a, o, t + i * 0.09, i % 2 ? 1320 : 1760, 0.08, 'sine', 0.12); },
  success: (a, o, t) => [523, 659, 784, 1046].forEach((f, i) => tone(a, o, t + i * 0.1, f, 0.25, 'triangle', 0.15)),
  switch: (a, o, t) => tone(a, o, t, 300, 0.25, 'sawtooth', 0.06, 900),
  door: (a, o, t) => { noise(a, o, t, 0.25, 0.4, 200); tone(a, o, t, 90, 0.2, 'sine', 0.2); },
  // metal on metal: two detuned pings + a thud (rack beams, warehouse ambience)
  clank: (a, o, t) => { tone(a, o, t, 1240, 0.35, 'triangle', 0.1, 1100); tone(a, o, t, 1710, 0.25, 'square', 0.04); noise(a, o, t, 0.08, 0.5, 900); },
  // tape measure: a fast zip
  tape: (a, o, t) => { for (let i = 0; i < 8; i++) tone(a, o, t + i * 0.025, 2200 + i * 60, 0.02, 'square', 0.03); },
  fail: (a, o, t) => { tone(a, o, t, 300, 0.25, 'sawtooth', 0.08, 150); tone(a, o, t + 0.25, 200, 0.4, 'sawtooth', 0.08, 90); },
};

// A light, bouncy loop in an Arabic-flavoured scale (Hijaz on D) for the street.
const HIJAZ = [293.7, 311.1, 370, 392, 440, 466.2, 523.3, 587.3];
const MELODY = [0, 2, 3, 2, 1, 0, -1, 0, 4, 3, 2, 3, 1, 2, 0, -1, 0, 2, 4, 5, 4, 3, 2, 1, 2, 3, 2, 1, 0, -1, 0, -1];

export class Audio {
  private ctx: AudioContext | null = null;
  private sfx!: GainNode;
  private music!: GainNode;
  private musicTimer = 0;
  private beat = 0;
  sfxVolume = 0.8;
  musicVolume = 0.35;

  /** Must be called from a user gesture (browser autoplay rules). */
  unlock() {
    if (this.ctx) { this.ctx.resume(); return; }
    this.ctx = new AudioContext();
    this.sfx = this.ctx.createGain(); this.sfx.connect(this.ctx.destination);
    this.music = this.ctx.createGain(); this.music.connect(this.ctx.destination);
    this.applyVolumes();
  }

  applyVolumes() {
    if (!this.ctx) return;
    this.sfx.gain.value = this.sfxVolume;
    this.music.gain.value = this.musicVolume * 0.5;
  }

  play(id: SoundId) {
    if (!this.ctx) return;
    SOUNDS[id](this.ctx, this.sfx, this.ctx.currentTime);
  }

  /** Schedules the music loop a little ahead of time; call every frame. */
  update() {
    if (!this.ctx || this.musicVolume <= 0) return;
    const a = this.ctx, step = 60 / 112 / 2;
    if (this.musicTimer < a.currentTime) this.musicTimer = a.currentTime + 0.05;
    while (this.musicTimer < a.currentTime + 0.3) {
      const t = this.musicTimer, i = this.beat % MELODY.length, n = MELODY[i];
      if (n >= 0 && i % 2 === 0) tone(a, this.music, t, HIJAZ[n], step * 1.8, 'triangle', 0.12);
      // doumbek-ish: doum on 1, tek on 3 and the off-beats
      const bar = this.beat % 8;
      if (bar === 0 || bar === 5) tone(a, this.music, t, 110, 0.18, 'sine', 0.5, 50);
      if (bar === 2 || bar === 6 || bar === 7) noise(a, this.music, t, 0.05, 0.25, 4000);
      if (bar % 4 === 0) tone(a, this.music, t, HIJAZ[0] / 2, step * 3, 'sine', 0.12);
      this.musicTimer += step; this.beat++;
    }
  }
}
