import type { CharacterId } from '../characters/characterData';
import type { CharacterState } from '../characters/Character';
import type { PrologueState } from '../missions/Prologue';
import type { WhState } from '../missions/WarehouseMission';

export interface Settings { sfx: number; music: number; sensitivity: number }
export const DEFAULT_SETTINGS: Settings = { sfx: 0.8, music: 0.35, sensitivity: 1 };

export interface SaveData {
  version: 1;
  savedAt: number;
  current: CharacterId;
  characters: Partial<Record<CharacterId, CharacterState & { status: number }>>;
  prologue: PrologueState;
  flags: string[];
  talks: Record<string, number>;
  /** @deprecated older saves; now inside `missions` */
  warehouse?: WhState;
  missions?: Record<string, unknown>;
}

const KEY = 'six-idiots.save.v1';
const SETTINGS_KEY = 'six-idiots.settings';

// localStorage can throw (private mode, blocked storage); the game must still run.
export const Save = {
  load(): SaveData | null {
    try { const raw = localStorage.getItem(KEY); return raw ? JSON.parse(raw) as SaveData : null; } catch { return null; }
  },
  write(data: SaveData) {
    try { localStorage.setItem(KEY, JSON.stringify(data)); return true; } catch { return false; }
  },
  clear() { try { localStorage.removeItem(KEY); } catch { /* ignore */ } },
  loadSettings(): Settings {
    try { return { ...DEFAULT_SETTINGS, ...JSON.parse(localStorage.getItem(SETTINGS_KEY) ?? '{}') }; } catch { return { ...DEFAULT_SETTINGS }; }
  },
  writeSettings(s: Settings) { try { localStorage.setItem(SETTINGS_KEY, JSON.stringify(s)); } catch { /* ignore */ } },
};
