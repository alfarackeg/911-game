import { CHARACTER_IDS, type CharacterId } from '../characters/characterData';
import type { Character } from '../characters/Character';
import type { World } from '../world/World';

export type PrologueStage = 'intro' | 'gather' | 'finale' | 'done';
export interface PrologueState { stage: PrologueStage }

/** Prologue: "A normal day". Get all six friends to the ahwa. Forces the player to use character switching. */
export class Prologue {
  state: PrologueState = { stage: 'intro' };
  present = new Set<CharacterId>();

  update(chars: Map<CharacterId, Character>, world: World): boolean {
    this.present.clear();
    for (const id of CHARACTER_IDS) {
      const c = chars.get(id)!;
      if (c.position.distanceTo(world.plaza) < world.plazaRadius + 1.5) this.present.add(id);
    }
    return this.state.stage === 'gather' && this.present.size === CHARACTER_IDS.length;
  }

  objective(): { title: string; items: { label: string; done: boolean }[] } | null {
    switch (this.state.stage) {
      case 'gather':
        return {
          title: `لمّ الشلة على القهوة (${this.present.size}/${CHARACTER_IDS.length})`,
          items: CHARACTER_IDS.map(id => ({ label: id, done: this.present.has(id) })),
        };
      case 'done':
        return { title: 'المهمة الجاية: مخزن Nasr (قريبًا)', items: [{ label: 'لف في المدينة واتكلم مع الناس', done: false }] };
      default: return null;
    }
  }
}
