import { displayName, isolateIds } from '../characters/characterData';
import type { Expression } from '../characters/CharacterModel';
import type { SoundId } from '../audio/Audio';

export interface Line {
  speaker: string;            // character ID, NPC name, or '' for narration
  text: string;               // Egyptian Arabic
  expression?: Expression;
  sfx?: SoundId;
  /** Seconds to auto-advance after the text finishes. Omit to wait for the player. */
  auto?: number;
}
export interface ChoiceNode {
  choices: { text: string; then: Script; flag?: string }[];
}
export type Script = (Line | ChoiceNode)[];

const CHARS_PER_SEC = 38;

/** Plays scripts in the #dialogue box. Arabic shaping/RTL is handled by the browser's text engine. */
export class Dialogue {
  active = false;
  onLine?: (line: Line) => void;
  onBlip?: () => void;
  onFlag?: (flag: string) => void;
  private box = document.getElementById('dialogue')!;
  private nameEl = document.getElementById('dlg-name')!;
  private textEl = document.getElementById('dlg-text')!;
  private choicesEl = document.getElementById('dlg-choices')!;
  private hintEl = document.getElementById('dlg-hint')!;
  private full = '';
  private shown = 0;
  private autoLeft = -1;
  private resolveLine: (() => void) | null = null;
  private resolveChoice: ((i: number) => void) | null = null;
  private choiceCount = 0;

  async play(script: Script) {
    this.active = true;
    this.box.hidden = false;
    for (const node of script) {
      if ('choices' in node) {
        const i = await this.ask(node);
        const c = node.choices[i];
        if (c.flag) this.onFlag?.(c.flag);
        this.box.hidden = false;
        await this.play(c.then);
        this.active = true;
      } else await this.say(node);
    }
    this.box.hidden = true;
    this.active = false;
  }

  private say(line: Line) {
    this.onLine?.(line);
    this.nameEl.textContent = displayName(line.speaker);
    this.nameEl.hidden = !line.speaker;
    this.box.classList.toggle('narration', !line.speaker);
    this.full = isolateIds(line.text);
    this.shown = 0;
    this.textEl.textContent = '';
    this.autoLeft = line.auto ?? -1;
    this.choicesEl.innerHTML = '';
    this.hintEl.hidden = true;
    return new Promise<void>(r => (this.resolveLine = r));
  }

  private ask(node: ChoiceNode) {
    this.choicesEl.innerHTML = '';
    this.hintEl.hidden = true;
    this.choiceCount = node.choices.length;
    node.choices.forEach((c, i) => {
      const b = document.createElement('button');
      b.innerHTML = `<span class="key">${i + 1}</span> ${isolateIds(c.text)}`;
      b.onclick = () => this.choose(i);
      this.choicesEl.append(b);
    });
    return new Promise<number>(r => (this.resolveChoice = r));
  }

  private choose(i: number) {
    if (!this.resolveChoice || i >= this.choiceCount) return;
    const r = this.resolveChoice; this.resolveChoice = null;
    this.choicesEl.innerHTML = '';
    r(i);
  }

  /** Player pressed E / Space / click. */
  advance() {
    if (!this.resolveLine) return;
    if (this.shown < this.full.length) { this.shown = this.full.length; this.textEl.textContent = this.full; this.hintEl.hidden = false; return; }
    const r = this.resolveLine; this.resolveLine = null; r();
  }

  pickChoice(i: number) { this.choose(i); }
  get waitingForChoice() { return !!this.resolveChoice; }

  update(dt: number) {
    if (!this.resolveLine) return;
    if (this.shown < this.full.length) {
      const before = Math.floor(this.shown);
      this.shown = Math.min(this.full.length, this.shown + dt * CHARS_PER_SEC);
      if (Math.floor(this.shown) !== before && before % 3 === 0) this.onBlip?.();
      this.textEl.textContent = this.full.slice(0, Math.floor(this.shown));
      if (this.shown >= this.full.length) this.hintEl.hidden = this.autoLeft >= 0;
    } else if (this.autoLeft >= 0 && (this.autoLeft -= dt) <= 0) {
      this.advance();
    }
  }

  /** Seconds the current line will take to type out (for mouth animation). */
  static talkTime(text: string) { return text.length / CHARS_PER_SEC; }
}
