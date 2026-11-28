import { CHARACTERS, CHARACTER_IDS, NAMES, isolateIds, type CharacterId } from '../characters/characterData';
import { STATUS } from '../characters/status';
import type { Settings } from '../save/Save';

export type Screen = 'menu' | 'pause' | 'settings' | 'help' | 'switcher' | null;
export type UIAction = 'continue' | 'new' | 'resume' | 'switch' | 'save' | 'load' | 'menu';

/** Quick-switch keys shown on the switcher cards (1-9, 0, -). */
export const SWITCH_KEYS = ['1', '2', '3', '4', '5', '6', '7', '8', '9', '0', '-'];

const $ = <T extends HTMLElement = HTMLElement>(id: string) => document.getElementById(id) as T;

export class UI {
  screen: Screen = 'menu';
  private returnTo: Screen = 'menu';
  private toastTimer = 0;
  private lastObjective = '';
  onAction?: (a: UIAction) => void;
  onSwitch?: (id: CharacterId) => void;
  onSettings?: (s: Settings) => void;

  constructor(settings: Settings) {
    document.querySelectorAll<HTMLButtonElement>('[data-action]').forEach(b => {
      b.addEventListener('click', e => { e.stopPropagation(); this.handle(b.dataset.action!); });
    });
    const bind = (id: string, key: keyof Settings) => {
      const el = $<HTMLInputElement>(id);
      el.value = String(settings[key]);
      el.addEventListener('input', () => { settings[key] = Number(el.value); this.onSettings?.(settings); });
    };
    bind('set-sfx', 'sfx'); bind('set-music', 'music'); bind('set-sens', 'sensitivity');

    const cards = $('switch-cards');
    CHARACTER_IDS.forEach((id, i) => {
      const def = CHARACTERS[id];
      const b = document.createElement('button');
      b.className = 'char-card'; b.dataset.id = id;
      b.innerHTML = `<span class="swatch" style="background:#${def.shirt.toString(16).padStart(6, '0')}"></span>
        <span class="cid">${NAMES[id]}</span><span class="crole">${def.role}</span><span class="num">${SWITCH_KEYS[i] ?? ''}</span>`;
      b.onclick = e => { e.stopPropagation(); this.onSwitch?.(id); };
      cards.append(b);
    });
  }

  private handle(action: string) {
    if (action === 'settings' || action === 'help') { this.returnTo = this.screen; this.show(action); return; }
    if (action === 'back') { this.show(this.returnTo); return; }
    this.onAction?.(action as UIAction);
  }

  show(screen: Screen) {
    this.screen = screen;
    for (const s of ['menu', 'pause', 'settings', 'help', 'switcher']) $(s).hidden = s !== screen;
  }

  /** Esc / back from a sub-screen. Returns true if it closed something. */
  back(): boolean {
    if (this.screen === 'settings' || this.screen === 'help') { this.show(this.returnTo); return true; }
    return false;
  }

  setContinueEnabled(on: boolean) { $<HTMLButtonElement>('btn-continue').disabled = !on; }
  setHud(on: boolean) { $('hud').hidden = !on; }
  setClickHint(on: boolean) { $('click-hint').hidden = !on; }

  setCharacter(id: CharacterId) {
    $('who-name').textContent = NAMES[id];
    $('who-role').textContent = CHARACTERS[id].role;
    $('status-label').textContent = STATUS[id].label;
    $('status-fill').style.background = STATUS[id].color;
    document.querySelectorAll<HTMLElement>('.char-card').forEach(c => c.classList.toggle('current', c.dataset.id === id));
  }

  setStatus(v: number) {
    $('status-fill').style.width = `${v}%`;
    $('status-val').textContent = `${Math.round(v)}%`;
  }

  setPrompt(text: string | null) {
    $('prompt').hidden = !text;
    if (text) $('prompt-text').textContent = isolateIds(text);
  }

  setObjective(o: { title: string; items: { label: string; done: boolean }[] } | null) {
    $('objective').hidden = !o;
    if (!o) return;
    $('obj-title').textContent = isolateIds(o.title);
    const ul = $('obj-items');
    const html = o.items.map(i => `<li class="${i.done ? 'done' : ''}" dir="auto">${isolateIds(i.label)}</li>`).join('');
    if (this.lastObjective !== html) { ul.innerHTML = html; this.lastObjective = html; }
  }

  toast(text: string, seconds = 2.2) {
    $('toast').textContent = isolateIds(text);
    $('toast').hidden = false;
    this.toastTimer = seconds;
  }

  update(dt: number) {
    if (this.toastTimer > 0 && (this.toastTimer -= dt) <= 0) $('toast').hidden = true;
  }
}
