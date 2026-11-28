import { isolateIds } from '../characters/characterData';

// Base for full-screen-ish minigame panels (keypad texting, exams, video editing,
// the cinema). Keyboard-driven so pointer lock never gets in the way. While a
// minigame is open the world is frozen and Game routes keys here instead.

export abstract class Minigame<R = unknown> {
  static current: Minigame<unknown> | null = null;
  /** Set by Game: true while a menu/pause screen is up. */
  static paused: () => boolean = () => false;

  protected root: HTMLDivElement;
  private resolve!: (r: R) => void;

  constructor(className: string) {
    this.root = document.createElement('div');
    this.root.className = `minigame ${className}`;
    this.root.dir = 'rtl';
  }

  open(): Promise<R> {
    document.getElementById('minigame')!.append(this.root);
    document.getElementById('minigame')!.hidden = false;
    Minigame.current = this as Minigame<unknown>;
    this.render();
    return new Promise<R>(r => (this.resolve = r));
  }

  protected finish(result: R) {
    this.root.remove();
    document.getElementById('minigame')!.hidden = true;
    Minigame.current = null;
    this.resolve(result);
  }

  /** Text with character IDs isolated for RTL display. */
  protected t(s: string) { return isolateIds(s); }

  abstract render(): void;
  abstract update(dt: number): void;
  abstract key(code: string): void;
}

addEventListener('keydown', e => {
  const m = Minigame.current;
  if (!m || Minigame.paused() || e.code === 'Escape') return;
  m.key(e.code);
  e.preventDefault();
});
