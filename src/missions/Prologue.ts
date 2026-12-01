import { CHARACTER_IDS, type CharacterId } from '../characters/characterData';
import type { Character } from '../characters/Character';
import type { World } from '../world/World';

// 'gather' / 'finale' are from older saves (the day used to open with a gathering); they load as 'done'.
export type PrologueStage = 'intro' | 'gather' | 'finale' | 'done';
export interface PrologueState { stage: PrologueStage }

/**
 * The day's frame: a short group chat opens it ("we meet at the ahwa tonight"),
 * then each friend does their own thing and walks to the ahwa when they're done.
 * Tracks who is standing at the ahwa right now.
 */
export class Prologue {
  state: PrologueState = { stage: 'intro' };
  present = new Set<CharacterId>();

  update(chars: Map<CharacterId, Character>, world: World) {
    this.present.clear();
    for (const id of CHARACTER_IDS) {
      const c = chars.get(id)!;
      if (c.position.distanceTo(world.plaza) < world.plazaRadius + 1.5) this.present.add(id);
    }
  }
}
