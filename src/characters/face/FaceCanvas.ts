import * as THREE from 'three';

/**
 * A hand-painted face texture on a UV sphere head (equirectangular layout).
 * Features are placed in "face degrees": ax = degrees left/right of the face
 * centre (+ = character's left, screen right), ay = degrees below the equator.
 * Horizontal distances are corrected for latitude so shapes keep their size on
 * the sphere. The static layer (skin, beard, hair fade) is painted once; eyes,
 * brows and mouth are repainted only when the face state changes.
 */
export const TEX_W = 2048, TEX_H = 1024;

export function fx(ax: number, ay: number) {
  const lat = (ay * Math.PI) / 180;
  const lon = ax / Math.max(0.2, Math.cos(lat));
  // three's SphereGeometry puts the +Z front at u = 0.25; +X (character's left) is at u = 0.5
  return { x: (0.25 + lon / 360) * TEX_W, y: (0.5 + ay / 180) * TEX_H };
}

export type Ctx = CanvasRenderingContext2D;

/** Path through face-space points (closed polygon or open polyline). */
export function poly(g: Ctx, pts: [number, number][], close = true) {
  g.beginPath();
  pts.forEach(([a, b], i) => { const p = fx(a, b); if (i) g.lineTo(p.x, p.y); else g.moveTo(p.x, p.y); });
  if (close) g.closePath();
}

/** Smooth closed/open curve through points (Catmull-Rom → Bezier). */
export function smooth(g: Ctx, pts: [number, number][], close = true) {
  const P = pts.map(([a, b]) => fx(a, b));
  const n = P.length;
  g.beginPath(); g.moveTo(P[0].x, P[0].y);
  const last = close ? n : n - 1;
  for (let i = 0; i < last; i++) {
    const p0 = P[(i - 1 + n) % n], p1 = P[i], p2 = P[(i + 1) % n], p3 = P[(i + 2) % n];
    const a0 = close || i > 0 ? p0 : p1, a3 = close || i < n - 2 ? p3 : p2;
    g.bezierCurveTo(p1.x + (p2.x - a0.x) / 6, p1.y + (p2.y - a0.y) / 6, p2.x - (a3.x - p1.x) / 6, p2.y - (a3.y - p1.y) / 6, p2.x, p2.y);
  }
  if (close) g.closePath();
}

export function ellipse(g: Ctx, ax: number, ay: number, rx: number, ry: number, rot = 0) {
  const pts: [number, number][] = [];
  for (let i = 0; i < 40; i++) {
    const t = (i / 40) * Math.PI * 2, x = Math.cos(t) * rx, y = Math.sin(t) * ry;
    pts.push([ax + x * Math.cos(rot) - y * Math.sin(rot), ay + x * Math.sin(rot) + y * Math.cos(rot)]);
  }
  poly(g, pts);
}

/** Deterministic random, so painted hair strokes are identical every time. */
export function rng(seed: number) {
  return () => ((seed = (seed * 16807) % 2147483647) - 1) / 2147483646;
}

/** Short hair strokes inside the current clip region. */
export function strokes(g: Ctx, rand: () => number, n: number, box: [number, number, number, number], colors: string[], len = 2.2, width = 2, angle = Math.PI / 2) {
  const [x0, y0, x1, y1] = box;
  g.lineCap = 'round'; g.lineWidth = width;
  for (let i = 0; i < n; i++) {
    const ax = x0 + rand() * (x1 - x0), ay = y0 + rand() * (y1 - y0);
    const a = angle + (rand() - 0.5) * 0.9, l = len * (0.6 + rand() * 0.8);
    const p = fx(ax, ay), q = fx(ax + Math.cos(a) * l, ay + Math.sin(a) * l);
    g.strokeStyle = colors[Math.floor(rand() * colors.length)];
    g.beginPath(); g.moveTo(p.x, p.y); g.lineTo(q.x, q.y); g.stroke();
  }
}

export interface FaceState { expr: string; mouthOpen: boolean; blink: boolean }

/**
 * Region of the face texture that changes (eyes, brows, mouth), in face degrees.
 * Only this small patch is repainted and re-uploaded on blinks/talking/expressions;
 * the rest of the head texture is static.
 */
export const FACE_LON = 56, FACE_LAT_TOP = -27, FACE_LAT_BOTTOM = 45;
const X0 = (0.25 - FACE_LON / 360) * TEX_W, X1 = (0.25 + FACE_LON / 360) * TEX_W;
const Y0 = (0.5 + FACE_LAT_TOP / 180) * TEX_H, Y1 = (0.5 + FACE_LAT_BOTTOM / 180) * TEX_H;

/** Sphere-segment parameters for the overlay mesh that shows the dynamic patch. */
export const FACE_SEGMENT = {
  phiStart: (X0 / TEX_W) * Math.PI * 2, phiLength: ((X1 - X0) / TEX_W) * Math.PI * 2,
  thetaStart: (Y0 / TEX_H) * Math.PI, thetaLength: ((Y1 - Y0) / TEX_H) * Math.PI,
};

export class FaceTexture {
  /** Static head texture: skin, hair, beard, nose shading. Uploaded once. */
  readonly texture: THREE.CanvasTexture;
  /** Small transparent texture with eyes, brows and mouth. Updated on state changes. */
  readonly overlay: THREE.CanvasTexture;
  private base = document.createElement('canvas');
  private dyn = document.createElement('canvas');
  private key = '';

  /** scale < 1 gives a lighter texture (NPCs); painters always work in full-size coordinates. */
  constructor(paintStatic: (g: Ctx) => void, private paintDynamic: (g: Ctx, s: FaceState) => void, private scale = 1) {
    this.base.width = TEX_W * scale; this.base.height = TEX_H * scale;
    this.dyn.width = Math.ceil((X1 - X0) * scale); this.dyn.height = Math.ceil((Y1 - Y0) * scale);
    const b = this.base.getContext('2d')!;
    b.setTransform(scale, 0, 0, scale, 0, 0);
    paintStatic(b);
    this.texture = new THREE.CanvasTexture(this.base);
    this.overlay = new THREE.CanvasTexture(this.dyn);
    for (const t of [this.texture, this.overlay]) { t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4; }
    this.set({ expr: 'neutral', mouthOpen: false, blink: false });
  }

  set(s: FaceState) {
    const key = `${s.expr}|${s.mouthOpen}|${s.blink}`;
    if (key === this.key) return;
    this.key = key;
    const g = this.dyn.getContext('2d')!;
    g.setTransform(1, 0, 0, 1, 0, 0);
    g.clearRect(0, 0, this.dyn.width, this.dyn.height);
    g.setTransform(this.scale, 0, 0, this.scale, -X0 * this.scale, -Y0 * this.scale);
    this.paintDynamic(g, s);
    this.overlay.needsUpdate = true;
  }
}
