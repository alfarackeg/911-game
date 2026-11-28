// The six official character IDs. Use these exact spellings everywhere.
export const CHARACTER_IDS = ['Nasr', 'Feras', 'Diablo', 'Ablenkeno', '7at7ot', 'bad'] as const;
export type CharacterId = (typeof CHARACTER_IDS)[number];

export type Prop = 'hardhat' | 'phone' | 'backpack' | 'cap' | 'headphones' | 'popcorn';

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
}

export const CHARACTERS: Record<CharacterId, CharacterDef> = {
  Nasr: {
    id: 'Nasr', role: 'بيركّب رفوف المخازن', shirt: 0xf28c28, pants: 0x34495e, skin: 0xc68a5e, hair: 0x2b1d14,
    height: 1.05, width: 1.15, prop: 'hardhat', spawn: [-34, -30], reference: 'nasr-reference',
  },
  Feras: {
    id: 'Feras', role: 'في الجيش', shirt: 0x6b7a3a, pants: 0x4a5530, skin: 0xb9805a, hair: 0x1a1410,
    height: 1.0, width: 1.05, prop: 'cap', spawn: [40, -27], reference: 'feras-reference',
  },
  Diablo: {
    id: 'Diablo', role: 'طالب في الجامعة', shirt: 0xc0392b, pants: 0x2c3e50, skin: 0xc99a72, hair: 0x15100c,
    height: 0.98, width: 0.95, prop: 'backpack', spawn: [-34, 30], reference: 'diablo-reference',
  },
  Ablenkeno: {
    id: 'Ablenkeno', role: 'رايح السينما', shirt: 0x8e44ad, pants: 0x1f2a36, skin: 0xbf8b63, hair: 0x231811,
    height: 1.02, width: 1.0, prop: 'popcorn', spawn: [34, 30], reference: 'ablenkeno-reference',
  },
  '7at7ot': {
    id: '7at7ot', role: 'على التليفون مع حبيبته', shirt: 0xe84393, pants: 0x2d3436, skin: 0xc4926b, hair: 0x1b130e,
    height: 0.96, width: 1.0, prop: 'phone', spawn: [6, 14], reference: '7at7ot-reference',
  },
  bad: {
    id: 'bad', role: 'مونتير قاعد في البيت', shirt: 0x2d3436, pants: 0x636e72, skin: 0xc79b74, hair: 0x120d0a,
    height: 1.0, width: 1.0, prop: 'headphones', spawn: [0, 42], reference: 'bad-reference',
  },
};

const ID_PATTERN = new RegExp(`(${CHARACTER_IDS.join('|')})`, 'g');

/** Wrap Latin character IDs in Unicode bidi isolates so they don't scramble inside Arabic RTL text. */
export function isolateIds(text: string): string {
  return text.replace(ID_PATTERN, '⁦$1⁩');
}
