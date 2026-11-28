import * as THREE from 'three';

export interface Interactable {
  position: () => THREE.Vector3;
  radius: number;
  prompt: () => string;
  action: () => void;
  enabled?: () => boolean;
}

/** Finds the closest usable thing in front of the player. */
export class Interaction {
  private items: Interactable[] = [];
  add(i: Interactable) { this.items.push(i); }

  nearest(pos: THREE.Vector3, heading: number): Interactable | null {
    const fwd = new THREE.Vector3(Math.sin(heading), 0, Math.cos(heading));
    let best: Interactable | null = null, bestScore = Infinity;
    for (const i of this.items) {
      if (i.enabled && !i.enabled()) continue;
      const to = i.position().clone().sub(pos).setY(0);
      const d = to.length();
      if (d > i.radius) continue;
      // prefer things you're facing
      const facing = d > 0.01 ? to.divideScalar(d).dot(fwd) : 1;
      const score = d - facing * 0.8;
      if (score < bestScore) { bestScore = score; best = i; }
    }
    return best;
  }
}
