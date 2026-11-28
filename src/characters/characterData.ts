// Character IDs used in code and save files (Latin, never shown to the player).
// The player sees the Arabic NAMES below.
export const CHARACTER_IDS = ['Nasr', 'Feras', 'Diablo', 'Ablenkeno', '7at7ot', 'bad', 'Abbasi', 'AmrKhaled', 'Slavio', 'Abdo', 'Moamen'] as const;
export type CharacterId = (typeof CHARACTER_IDS)[number];

export type Prop = 'hardhat' | 'phone' | 'backpack' | 'cap' | 'headphones' | 'popcorn' | 'none';

export interface CharacterDef {
  id: CharacterId;
  /** Arabic one-line role, shown in the switcher. */
  role: string;
  /** Placeholder look until the real model is built from a reference photo. */
  shirt: number;
  pants: number;
  skin: number;
  hair: number;
  height: number; // scale multiplier
  width: number;
  prop: Prop;
  /** Where the character starts the day. */
  spawn: [number, number];
  /** Reference photo file name (without extension). */
  reference: string;
  /** Temporary look details until the real model is built from a photo. */
  npc?: { hairStyle?: 'short' | 'curly' | 'bald' | 'long' | 'grey'; mustache?: boolean; beard?: boolean; glasses?: boolean; seed?: number };
}

export const CHARACTERS: Record<CharacterId, CharacterDef> = {
  Nasr: {
    id: 'Nasr', role: 'بيركّب رفوف المخازن', shirt: 0xf28c28, pants: 0x34495e, skin: 0xc68a5e, hair: 0x2b1d14,
    height: 1, width: 1, prop: 'hardhat', spawn: [-34, -30], reference: 'nasr-reference',
  },
  Feras: {
    id: 'Feras', role: 'في الجيش', shirt: 0x6b7a3a, pants: 0x4a5530, skin: 0xb9805a, hair: 0x1a1410,
    height: 1, width: 1, prop: 'cap', spawn: [40, -27], reference: 'feras-reference',
  },
  Diablo: {
    id: 'Diablo', role: 'طالب في الجامعة', shirt: 0xc0392b, pants: 0x2c3e50, skin: 0xc99a72, hair: 0x15100c,
    height: 1, width: 1, prop: 'backpack', spawn: [-34, 30], reference: 'diablo-reference',
  },
  Ablenkeno: {
    id: 'Ablenkeno', role: 'رايح السينما ومعاه بيبسي', shirt: 0x8e44ad, pants: 0x1f2a36, skin: 0xbf8b63, hair: 0x231811,
    height: 1, width: 1, prop: 'popcorn', spawn: [34, 30], reference: 'ablenkeno-reference',
  },
  '7at7ot': {
    id: '7at7ot', role: 'على التليفون مع حبيبته', shirt: 0xe84393, pants: 0x2d3436, skin: 0xc4926b, hair: 0x1b130e,
    height: 1, width: 1, prop: 'phone', spawn: [12, 16.6], reference: '7at7ot-reference',
  },
  bad: {
    id: 'bad', role: 'مونتير قاعد في البيت', shirt: 0x2d3436, pants: 0x636e72, skin: 0xc79b74, hair: 0x120d0a,
    height: 1, width: 1, prop: 'headphones', spawn: [0, 42], reference: 'bad-reference',
  },
  Abbasi: {
    id: 'Abbasi', role: 'بيلعب كورة… وبلايستيشن', shirt: 0x27ae60, pants: 0xffffff, skin: 0xc68a5e, hair: 0x1b130e,
    height: 1, width: 1, prop: 'none', spawn: [-72, -36], reference: 'abbasi-reference', npc: { hairStyle: 'short', seed: 501 },
  },
  AmrKhaled: {
    id: 'AmrKhaled', role: 'طالب علاج طبيعي (مش مدلكاتي)', shirt: 0x00a8ff, pants: 0x2f3640, skin: 0xc99a72, hair: 0x1b130e,
    height: 1, width: 1, prop: 'none', spawn: [66, 43], reference: 'amrkhaled-reference', npc: { hairStyle: 'short', beard: true, seed: 502 },
  },
  Slavio: {
    id: 'Slavio', role: 'جاي من طنطا بالميكروباص', shirt: 0xfbc531, pants: 0x353b48, skin: 0xbf8b63, hair: 0x1b130e,
    height: 1, width: 1, prop: 'none', spawn: [93, 18], reference: 'slavio-reference', npc: { hairStyle: 'curly', mustache: true, seed: 503 },
  },
  Abdo: {
    id: 'Abdo', role: 'ديليفري أجزخانة بالموتوسيكل الكهربا', shirt: 0xe84118, pants: 0x2d3436, skin: 0xb9805a, hair: 0x15100c,
    height: 1, width: 1, prop: 'none', spawn: [80, -4], reference: 'abdo-reference', npc: { hairStyle: 'short', beard: true, seed: 504 },
  },
  Moamen: {
    id: 'Moamen', role: 'ديزاينر… وصاحب زعتر', shirt: 0x9c88ff, pants: 0x2f3640, skin: 0xd1a07a, hair: 0x1b130e,
    height: 1, width: 1, prop: 'none', spawn: [-22, 45], reference: 'moamen-reference', npc: { hairStyle: 'curly', glasses: true, seed: 505 },
  },
};

/** What the player sees: Arabic names. */
export const NAMES: Record<CharacterId, string> = {
  Nasr: 'نصر', Feras: 'فراس', Diablo: 'ديابلو', Ablenkeno: 'ابلنيكينو', '7at7ot': 'حتحوت', bad: 'باد',
  Abbasi: 'عباسي', AmrKhaled: 'عمرو خالد', Slavio: 'سلافيو', Abdo: 'عبدو', Moamen: 'مؤمن',
};
export const displayName = (id: string) => (NAMES as Record<string, string>)[id] ?? id;

const ID_PATTERN = new RegExp(`(?<![A-Za-z0-9_])(${[...CHARACTER_IDS].sort((a, b) => b.length - a.length).join('|')})(?![A-Za-z0-9_])`, 'g');

/** Replace character IDs in any player-facing text with their Arabic names. */
export function isolateIds(text: string): string {
  return text.replace(ID_PATTERN, id => displayName(id));
}
