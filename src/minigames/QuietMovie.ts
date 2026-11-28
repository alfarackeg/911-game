import { Minigame } from './Minigame';

// Ablenkeno in the cinema: eat popcorn and sip Pepsi (hold Space) only during
// LOUD scenes. Doing it in quiet scenes fills the "shhh" meter. Survive the
// film. (Whatever happens at the end happens regardless, and it is never shown.)

const SCENES = [
  { ar: '🎵 موسيقى عالية', loud: true },
  { ar: '🤫 مشهد رومانسي هادي', loud: false },
  { ar: '💥 انفجار', loud: true },
  { ar: '😶 صمت تام', loud: false },
  { ar: '🚗 مطاردة عربيات', loud: true },
  { ar: '💬 همس', loud: false },
  { ar: '🥁 الطبول', loud: true },
  { ar: '😢 مشهد حزين وساكت', loud: false },
];

export interface QuietResult { quiet: boolean; snacks: number }

export class QuietMovie extends Minigame<QuietResult> {
  private i = 0;
  private sceneT = 4;
  private hold = false;
  private snacks = 0;      // how much he ate/drank (needs ~10 to not starve)
  private shh = 0;
  private hunger = 0;
  private filmT = 32;
  private lastShh = 0;

  constructor(private onShh: () => void) { super('movie'); }

  key(code: string) { if (code === 'Space') this.hold = !this.hold; this.render(); }

  update(dt: number) {
    const scene = SCENES[this.i % SCENES.length];
    this.filmT -= dt; this.sceneT -= dt;
    if (this.sceneT <= 0) { this.i++; this.sceneT = 2.5 + Math.random() * 2.5; }
    if (this.hold) {
      this.snacks += dt;
      this.hunger = Math.max(0, this.hunger - dt * 25);
      if (!scene.loud) { this.shh += dt * 30; if (performance.now() - this.lastShh > 900) { this.lastShh = performance.now(); this.onShh(); } }
    } else this.hunger = Math.min(100, this.hunger + dt * 9);
    if (this.hunger >= 100) { this.hold = true; } // he can't help himself
    this.shh = Math.max(0, this.shh - dt * 2);
    if (this.shh >= 100 || this.filmT <= 0) return this.finish({ quiet: this.shh < 100, snacks: this.snacks });
    this.render();
  }

  render() {
    const scene = SCENES[this.i % SCENES.length];
    this.root.innerHTML = `
      <h2>🎬 "حب في الزنزانة" · صف G كرسي ٧</h2>
      <div class="screen ${scene.loud ? 'loud' : 'quiet'}">${scene.ar}</div>
      <div class="row">🍿🥤 بياكل/بيشرب: <b>${this.hold ? 'آه 😋 (مسافة للوقف)' : 'لأ (مسافة عشان ياكل)'}</b></div>
      <div class="row">جوعان <div class="meter"><i style="width:${this.hunger}%;background:#f1c40f"></i></div></div>
      <div class="row">"شششش!" من الناس <div class="meter"><i style="width:${this.shh}%;background:#e74c3c"></i></div></div>
      <div class="row">الفيلم <div class="meter"><i style="width:${100 - (this.filmT / 32) * 100}%;background:#6c5ce7"></i></div></div>
      <div class="hint"><kbd>مسافة</kbd> كُل وإشرب في المشاهد العالية بس. لو جعت أوي هياكل غصب عنه.</div>`;
  }
}
