import * as THREE from 'three';
import type { Input } from '../input/Input';

/** Orbit camera behind the player with mouse look, wheel zoom and smoothing. */
export class ThirdPersonCamera {
  yaw = Math.PI;
  pitch = 0.35;
  distance = 7;
  sensitivity = 1;
  private focus = new THREE.Vector3();
  private curPitch = 0.35;
  private curDist = 7;
  private dialogueTarget: THREE.Vector3 | null = null;
  private dialogueDist = 5;
  private dialoguePitch = 0.18;

  constructor(readonly camera: THREE.PerspectiveCamera) {}

  /** Frame two speakers during dialogue; pass null to release. */
  setDialogueFocus(p: THREE.Vector3 | null, dist = 5, pitch = 0.18) { this.dialogueTarget = p; this.dialogueDist = dist; this.dialoguePitch = pitch; }

  /** blockers: boxes the camera must not pass through (pulled in towards the player instead). */
  update(dt: number, target: THREE.Vector3, input: Input, blockers: THREE.Box3[] = []) {
    this.yaw -= input.mouseDX * 0.0025 * this.sensitivity;
    this.pitch = THREE.MathUtils.clamp(this.pitch + input.mouseDY * 0.0025 * this.sensitivity, -0.2, 1.2);
    this.distance = THREE.MathUtils.clamp(this.distance + input.wheel * 0.8, 3, 16);

    const want = (this.dialogueTarget ?? target).clone().setY(target.y + 1.7);
    this.focus.lerp(want, 1 - Math.exp(-10 * dt));
    // ease into/out of the dialogue framing instead of snapping
    const k = 1 - Math.exp(-6 * dt);
    this.curPitch += ((this.dialogueTarget ? this.dialoguePitch : this.pitch) - this.curPitch) * (this.dialogueTarget ? k : Math.max(k, 0.25));
    this.curDist += ((this.dialogueTarget ? Math.max(Math.min(this.distance, this.dialogueDist), this.dialogueDist === 5 ? 0 : this.dialogueDist) : this.distance) - this.curDist) * k;
    let dist = this.curDist;
    const pitch = this.curPitch;
    const dir = new THREE.Vector3(Math.sin(this.yaw) * Math.cos(pitch), Math.sin(pitch), Math.cos(this.yaw) * Math.cos(pitch));
    const ray = new THREE.Ray(this.focus, dir), hit = new THREE.Vector3();
    for (const b of blockers) {
      if (b.containsPoint(this.focus)) continue;
      if (ray.intersectBox(b, hit)) dist = Math.min(dist, Math.max(0.8, hit.distanceTo(this.focus) - 0.35));
    }
    const pos = this.focus.clone().addScaledVector(dir, dist);
    pos.y = Math.max(pos.y, 0.4);
    this.camera.position.lerp(pos, 1 - Math.exp(-14 * dt));
    this.camera.lookAt(this.focus);
  }

  /** Forward/right on the ground plane, for camera-relative movement. */
  basis() {
    const f = new THREE.Vector3(-Math.sin(this.yaw), 0, -Math.cos(this.yaw));
    const r = new THREE.Vector3(-f.z, 0, f.x);
    return { forward: f, right: r };
  }

  snapTo(target: THREE.Vector3) {
    this.focus.copy(target).setY(target.y + 1.7);
    this.curPitch = this.pitch; this.curDist = this.distance;
  }
}
