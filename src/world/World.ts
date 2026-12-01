import * as THREE from 'three';

export interface Collider { minX: number; maxX: number; minZ: number; maxZ: number; top: number }

export type LocationId = 'ahwa' | 'warehouse' | 'base' | 'university' | 'cinema' | 'badHome' | 'kiosk'
  | 'pitch' | 'abbasiHome' | 'amrHome' | 'moamenHome' | 'pharmacy' | 'aleppo' | 'tata' | 'dukhan' | 'microbus' | 'tanta';

export interface Location {
  id: LocationId;
  name: string;      // Arabic display name
  door: THREE.Vector3; // interaction point
}

const lambert = (color: number) => new THREE.MeshLambertMaterial({ color, flatShading: true });

/** Canvas-text sign. Canvas uses the browser's text shaper, so Arabic joins and runs RTL correctly. */
/**
 * Canvas-text sign. Canvas uses the browser's text shaper, so Arabic joins and
 * runs RTL correctly. Text is shrunk to fit and wrapped onto several lines when
 * the sign is narrow (posters), so it is never cut off at the edges.
 */
export function makeSign(ar: string, en: string, bg: string, fg = '#fff', w = 4, h = 1.4): THREE.Mesh {
  const c = document.createElement('canvas');
  const scale = 1024 / Math.max(w, h);
  c.width = Math.round(w * scale); c.height = Math.round(h * scale);
  const g = c.getContext('2d')!;
  const W = c.width, H = c.height, pad = Math.min(W, H) * 0.08;
  g.fillStyle = bg; g.fillRect(0, 0, W, H);
  g.strokeStyle = fg; g.lineWidth = Math.max(6, Math.min(W, H) * 0.03); g.strokeRect(pad / 2, pad / 2, W - pad, H - pad);
  g.fillStyle = fg; g.textAlign = 'center'; g.textBaseline = 'middle';

  const maxW = W - pad * 2.4;
  const enH = en ? H * 0.16 : 0;
  const boxH = H - pad * 2 - enH * 1.3;
  // find the largest font size where the Arabic fits, wrapping by words if needed
  const words = ar.split(' ');
  let lines: string[] = [ar], size = boxH * 0.8;
  for (; size > 8; size *= 0.93) {
    g.font = `700 ${size}px Cairo, sans-serif`;
    lines = []; let cur = '';
    for (const word of words) {
      const next = cur ? cur + ' ' + word : word;
      if (g.measureText(next).width <= maxW || !cur) cur = next; else { lines.push(cur); cur = word; }
    }
    lines.push(cur);
    const widest = Math.max(...lines.map(l => g.measureText(l).width));
    if (widest <= maxW && lines.length * size * 1.25 <= boxH) break;
  }
  g.direction = 'rtl';
  g.font = `700 ${size}px Cairo, sans-serif`;
  const top = pad + (boxH - lines.length * size * 1.25) / 2 + size * 0.62;
  lines.forEach((l, i) => g.fillText(l, W / 2, top + i * size * 1.25));
  if (en) {
    g.direction = 'ltr';
    let es = enH;
    do { g.font = `600 ${es}px Cairo, sans-serif`; es *= 0.92; } while (g.measureText(en).width > maxW && es > 6);
    g.fillText(en, W / 2, H - pad - enH * 0.6);
  }
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 4;
  return new THREE.Mesh(new THREE.PlaneGeometry(w, h), new THREE.MeshBasicMaterial({ map: tex }));
}

export class World {
  readonly colliders: Collider[] = [];
  readonly locations: Location[] = [];
  readonly plaza = new THREE.Vector3(0, 0, 0);
  readonly plazaRadius = 9;
  readonly sun: THREE.DirectionalLight;
  private hemi: THREE.HemisphereLight;
  private dayT = -1;
  readonly bounds = 62;      // north/south edge
  readonly boundsX = 110;    // east/west edge (west: the pitch, east: التجمع and the road to Tanta)
  /** Battery-swap stations for Abdo's electric motorbike. */
  readonly swapStations: THREE.Vector3[] = [];
  /** Boxes the camera can't pass through (built from colliders + overhead decor). */
  readonly cameraBlockers: THREE.Box3[] = [];

  constructor(private scene: THREE.Scene) {
    scene.background = new THREE.Color(0x9fd3f0);
    scene.fog = new THREE.Fog(0xcfe6f0, 60, 140);
    this.hemi = new THREE.HemisphereLight(0xfff4e0, 0xa08a6a, 1.6);
    scene.add(this.hemi);
    this.sun = new THREE.DirectionalLight(0xffffff, 2.2);
    this.sun.position.set(30, 50, 20);
    this.sun.castShadow = true;
    this.sun.shadow.mapSize.set(2048, 2048);
    const sc = this.sun.shadow.camera;
    sc.left = sc.bottom = -30; sc.right = sc.top = 30; sc.near = 1; sc.far = 120;
    scene.add(this.sun, this.sun.target);
    this.build();
    for (const c of this.colliders) if (c.top < 90 && c.top > 1.5) this.cameraBlockers.push(new THREE.Box3(new THREE.Vector3(c.minX, 0, c.minZ), new THREE.Vector3(c.maxX, c.top, c.maxZ)));
    this.cameraBlockers.push(new THREE.Box3(new THREE.Vector3(-5.5, 3.15, -3.5), new THREE.Vector3(5.5, 3.45, 3.5))); // ahwa awning
  }

  /**
   * Time of day, 0 = morning, ~0.6 = sunset, 1 = night. The day gets later as the
   * friends finish their missions; the night out at the ahwa happens at 1.
   */
  setTimeOfDay(t: number) {
    t = THREE.MathUtils.clamp(t, 0, 1);
    if (Math.abs(t - this.dayT) < 0.001) return;
    this.dayT = t;
    //            sky       fog       hemi sky  hemi gnd  hemi  sun col   sun
    const keys = [
      [0.0, 0x9fd3f0, 0xcfe6f0, 0xfff4e0, 0xa08a6a, 1.6, 0xffffff, 2.2],
      [0.6, 0xf3a76b, 0xf0c39a, 0xffd9b0, 0x8a6a5a, 1.4, 0xffb070, 1.8],
      [1.0, 0x16203d, 0x1e2a4a, 0x8fa6e0, 0x3a3550, 1.15, 0xaac4ff, 0.75],
    ] as const;
    let i = 0;
    while (i < keys.length - 2 && t > keys[i + 1][0]) i++;
    const a = keys[i], b = keys[i + 1], k = (t - a[0]) / (b[0] - a[0]);
    const col = (x: number, y: number) => new THREE.Color(x).lerp(new THREE.Color(y), k);
    (this.scene.background as THREE.Color).copy(col(a[1], b[1]));
    (this.scene.fog as THREE.Fog).color.copy(col(a[2], b[2]));
    this.hemi.color.copy(col(a[3], b[3]));
    this.hemi.groundColor.copy(col(a[4], b[4]));
    this.hemi.intensity = THREE.MathUtils.lerp(a[5], b[5], k);
    this.sun.color.copy(col(a[6], b[6]));
    this.sun.intensity = THREE.MathUtils.lerp(a[7], b[7], k);
  }

  /** Keep the shadow frustum centred on the player so a small shadow map stays sharp. */
  followSun(p: THREE.Vector3) {
    this.sun.position.set(p.x + 30, 50, p.z + 20);
    this.sun.target.position.copy(p);
  }

  private add(mesh: THREE.Object3D, x: number, y: number, z: number) {
    mesh.position.set(x, y, z);
    mesh.traverse(o => { if ((o as THREE.Mesh).isMesh) { o.castShadow = true; o.receiveShadow = true; } });
    this.scene.add(mesh);
    return mesh;
  }

  /** Solid box with collider. y is the bottom. */
  private block(x: number, z: number, w: number, d: number, h: number, color: number, y = 0, solid = true) {
    const m = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), lambert(color));
    this.add(m, x, y + h / 2, z);
    if (solid) this.colliders.push({ minX: x - w / 2, maxX: x + w / 2, minZ: z - d / 2, maxZ: z + d / 2, top: y + h });
    return m;
  }

  private build() {
    // Ground, roads, sidewalks
    const ground = new THREE.Mesh(new THREE.PlaneGeometry(240, 160), lambert(0xd8c49a));
    ground.rotation.x = -Math.PI / 2; ground.receiveShadow = true; this.scene.add(ground);
    const road = (x: number, z: number, w: number, d: number) => {
      const r = new THREE.Mesh(new THREE.PlaneGeometry(w, d), lambert(0x4a4a4f));
      r.rotation.x = -Math.PI / 2; r.position.set(x, 0.01, z); r.receiveShadow = true; this.scene.add(r);
      // dashed centre line
      const long = w > d;
      for (let i = -Math.max(w, d) / 2 + 2; i < Math.max(w, d) / 2; i += 4) {
        const dash = new THREE.Mesh(new THREE.PlaneGeometry(long ? 1.6 : 0.2, long ? 0.2 : 1.6), lambert(0xf5f0e1));
        dash.rotation.x = -Math.PI / 2; dash.position.set(long ? x + i : x, 0.02, long ? z : z + i); this.scene.add(dash);
      }
    };
    road(0, -22, 224, 6); road(0, 22, 224, 6); road(-22, 0, 6, 110); road(22, 0, 6, 110);
    road(0, -40, 6, 30); road(0, 40, 6, 30);

    // Central plaza: the ahwa where all six meet
    const plaza = new THREE.Mesh(new THREE.CircleGeometry(this.plazaRadius + 2, 20), lambert(0xe9dcc0));
    plaza.rotation.x = -Math.PI / 2; plaza.position.y = 0.015; plaza.receiveShadow = true; this.scene.add(plaza);
    this.buildAhwa();

    // Character locations (exteriors for now; interiors arrive with each character's stage)
    this.building('warehouse', 'المخازن', 'WAREHOUSE', -40, -42, 18, 14, 9, 0x95a5a6, '#2c3e50', 'south');
    this.building('base', 'المعسكر', 'BASE (fictional)', 40, -42, 16, 12, 6, 0x7d8b5a, '#3d4a26', 'south');
    this.building('university', 'الجامعة', 'UNIVERSITY', -40, 42, 18, 14, 10, 0xe8d8b0, '#8e2b2b', 'north');
    this.building('cinema', 'سينما', 'CINEMA', 40, 42, 16, 14, 9, 0x6c3483, '#f1c40f', 'north');
    this.building('badHome', 'بيت باد', 'HOME', 0, 52, 12, 8, 14, 0xd4a373, '#5d4037', 'north');
    this.warehouseExtras(); this.baseExtras(); this.universityExtras(); this.cinemaExtras();

    // Residential houses
    const houseColors = [0xf6d6ad, 0xe8a87c, 0xd5e1df, 0xf2e3c6, 0xc8b6a6, 0xe6c79c];
    const spots: [number, number][] = [[-12, -34], [12, -34], [-34, -10], [-34, 10], [34, -10], [34, 10], [-12, 34], [12, 34], [64, -40], [-60, 48]];
    spots.forEach(([x, z], i) => {
      const h = 5 + (i % 3) * 3;
      this.block(x, z, 7, 7, h, houseColors[i % houseColors.length]);
      this.block(x, z, 7.4, 7.4, 0.4, 0x8d6e63, h, false); // roof lip
      for (let f = 1; f < h / 3; f++) for (const dx of [-1.8, 1.8]) {
        const win = new THREE.Mesh(new THREE.BoxGeometry(1, 1, 0.1), lambert(0x5dade2));
        const side = Math.sign(-z) || 1;
        this.add(win, x + dx, f * 3 - 0.5, z + side * 3.55);
      }
      // satellite dish, very Cairo rooftop
      if (i % 2 === 0) {
        const dish = new THREE.Mesh(new THREE.SphereGeometry(0.6, 6, 4, 0, Math.PI * 2, 0, Math.PI / 3), lambert(0xeeeeee));
        dish.rotation.x = Math.PI / 2.5; this.add(dish, x + 2, h + 0.8, z);
      }
    });

    this.buildKiosk();
    this.buildNewPlaces();
    for (const [x, z] of [[-26, -26], [26, 26], [-26, 26], [26, -26], [-8, -26], [8, 26], [-26, 8], [26, -8]]) this.palm(x, z);
    for (const [x, z, r] of [[-15, -19, 0], [17, 19, 0], [19, -14, Math.PI / 2], [-19, 14, Math.PI / 2]]) this.car(x, z, r, [0xe74c3c, 0xf1c40f, 0x3498db, 0xecf0f1][Math.abs(x) % 4]);
    for (let i = -96; i <= 96; i += 16) for (const s of [-1, 1]) this.lamp(i, s * 26);

    // invisible world edges
    const B = this.bounds, BX = this.boundsX;
    this.colliders.push({ minX: -BX - 5, maxX: -BX, minZ: -B, maxZ: B, top: 99 }, { minX: BX, maxX: BX + 5, minZ: -B, maxZ: B, top: 99 },
      { minX: -BX, maxX: BX, minZ: -B - 5, maxZ: -B, top: 99 }, { minX: -BX, maxX: BX, minZ: B, maxZ: B + 5, top: 99 });
  }

  private building(id: LocationId, ar: string, en: string, x: number, z: number, w: number, d: number, h: number,
    color: number, signBg: string, face: 'north' | 'south') {
    this.block(x, z, w, d, h, color);
    this.block(x, z, w + 0.6, d + 0.6, 0.5, 0x6d6d6d, h, false);
    const s = face === 'south' ? 1 : -1;
    const frontZ = z + s * (d / 2 + 0.05);
    const door = new THREE.Mesh(new THREE.BoxGeometry(2.4, 3.2, 0.2), lambert(0x4e342e));
    this.add(door, x, 1.6, frontZ);
    const sign = makeSign(ar, en, signBg, '#fff', 6, 1.8);
    sign.rotation.y = s > 0 ? 0 : Math.PI;
    this.add(sign, x, Math.min(h - 1.2, 5), frontZ + s * 0.06);
    this.locations.push({ id, name: ar, door: new THREE.Vector3(x, 0, frontZ + s * 1.5) });
  }

  /** Places for the five newer friends + restaurants and the vape shop. */
  private buildNewPlaces() {
    // --- west: Abbasi's world --------------------------------------------
    // 11-a-side pitch (x -95..-75, z -17..17) with goals at both ends
    const turf = new THREE.Mesh(new THREE.PlaneGeometry(22, 36), lambert(0x3aa655));
    turf.rotation.x = -Math.PI / 2; turf.position.set(-85, 0.02, 0); turf.receiveShadow = true; this.scene.add(turf);
    const line = (x: number, z: number, w: number, d: number) => {
      const l = new THREE.Mesh(new THREE.PlaneGeometry(w, d), new THREE.MeshBasicMaterial({ color: 0xffffff }));
      l.rotation.x = -Math.PI / 2; l.position.set(x, 0.03, z); this.scene.add(l);
    };
    line(-85, 0, 20, 0.15); line(-95, 0, 0.15, 34); line(-75, 0, 0.15, 34); line(-85, 17, 20, 0.15); line(-85, -17, 20, 0.15);
    const circle = new THREE.Mesh(new THREE.RingGeometry(2.9, 3.05, 32), new THREE.MeshBasicMaterial({ color: 0xffffff }));
    circle.rotation.x = -Math.PI / 2; circle.position.set(-85, 0.03, 0); this.scene.add(circle);
    for (const gz of [-17, 17]) {
      const g = Math.sign(gz);
      for (const gx of [-88, -82]) this.block(gx, gz + g * 0.4, 0.15, 0.15, 2.2, 0xffffff);
      this.block(-85, gz + g * 0.4, 6.15, 0.15, 0.15, 0xffffff, 2.2, false);
      this.block(-85, gz + g * 1.6, 6, 0.08, 2.2, 0xdddddd, 0, false); // net
    }
    for (const [x, z, w, d] of [[-85, -19.2, 24, 0.15], [-85, 19.2, 24, 0.15], [-97.2, 0, 0.15, 38.6], [-72.8, -11, 0.15, 16.6], [-72.8, 11, 0.15, 16.6]] as const)
      this.block(x, z, w, d, 3, 0x7f8c8d);
    const pitchSign = makeSign('الملعب', 'PITCH · 11 & 5-a-side', '#27ae60', '#fff', 4.4, 1.4);
    pitchSign.rotation.y = -Math.PI / 2; this.add(pitchSign, -72.6, 3.6, 0);
    this.locations.push({ id: 'pitch', name: 'الملعب', door: new THREE.Vector3(-71, 0, 0) });
    // the small 5-a-side cage next to it
    const cage = new THREE.Mesh(new THREE.PlaneGeometry(12, 8), lambert(0x2ecc71));
    cage.rotation.x = -Math.PI / 2; cage.position.set(-86, 0.02, 36); cage.receiveShadow = true; this.scene.add(cage);
    for (const [x, z, w, d] of [[-86, 32, 12, 0.1], [-86, 40, 12, 0.1], [-92, 36, 0.1, 8], [-80, 36, 0.1, 8]] as const) this.block(x, z, w, d, 2.6, 0x95a5a6);
    this.building('abbasiHome', 'بيت عباسي', 'ABBASI', -72, -46, 10, 8, 7, 0xc8b6a6, '#27ae60', 'south');

    // --- east: التجمع, Abdo's pharmacy, Amr's place, the road to Tanta -----
    const gate = makeSign('التجمع', 'NEW CAIRO', '#2c3e50', '#fff', 6, 1.6);
    gate.rotation.y = -Math.PI / 2; this.add(gate, 62, 6, -22);
    for (const gz of [-25.6, -18.4]) this.block(62, gz, 0.4, 0.4, 6.4, 0x2c3e50);
    this.building('pharmacy', 'أجزخانة', 'PHARMACY', 84, -12, 10, 8, 6, 0xecf0f1, '#16a085', 'south');
    this.building('amrHome', 'بيت عمرو خالد', 'BEHIND THE INJURY', 66, 52, 10, 8, 8, 0xdff9fb, '#00a8ff', 'north');
    for (const [x, z] of [[76, 30], [-6, -30], [-60, 30]] as const) {
      this.block(x, z, 1.6, 1.2, 2.2, 0x2f3640);
      const scr = makeSign('⚡ تبديل بطاريات', 'SWAP', '#e84118', '#fff', 1.4, 0.7);
      this.add(scr, x, 1.7, z + 0.62);
      this.swapStations.push(new THREE.Vector3(x, 0, z + 1.8));
    }
    // Tanta road: microbus stop at the far east end, and the stop near the ahwa
    this.block(98, 17.5, 4, 1.4, 0.2, 0x2f3640, 2.4, false);
    for (const dx of [-1.8, 1.8]) this.block(98 + dx, 17.5, 0.15, 0.15, 2.4, 0x2f3640);
    const tanta = makeSign('طنطا ←  موقف الميكروباص', 'TANTA', '#e1b12c', '#1d1b2f', 4, 1.1);
    tanta.rotation.y = -Math.PI / 2; this.add(tanta, 96, 2.8, 15.6);
    this.locations.push({ id: 'tanta', name: 'موقف طنطا', door: new THREE.Vector3(96, 0, 17) });
    this.block(-5, 17.5, 4, 1.4, 0.2, 0x2f3640, 2.4, false);
    for (const dx of [-1.8, 1.8]) this.block(-5 + dx, 17.5, 0.15, 0.15, 2.4, 0x2f3640);
    const stop = makeSign('موقف الميكروباص', 'MICROBUS', '#e1b12c', '#1d1b2f', 3, 0.9);
    this.add(stop, -5, 2.9, 18.25);
    this.locations.push({ id: 'microbus', name: 'موقف الميكروباص', door: new THREE.Vector3(-5, 0, 19) });

    // --- Moamen's house (next to bad's: that's where the tutoring happens) -
    this.building('moamenHome', 'بيت مؤمن (وزعتر)', 'MOAMEN & ZAATAR', -22, 54, 10, 8, 9, 0xf6e58d, '#9c88ff', 'north');

    // --- food and the vape shop ---------------------------------------------
    this.building('aleppo', 'حلب الشهباء', 'HALAB EL SHAHBAA', 50, 0, 10, 8, 6, 0xf5e6ca, '#b33939', 'south');
    this.building('tata', 'طأطأ', "TA'TA'", -50, 0, 10, 8, 6, 0xffeaa7, '#e17055', 'south');
    this.block(14, 11.5, 4, 3, 2.8, 0x2d3436);
    this.block(14, 11.5, 4.6, 3.6, 0.25, 0x6c5ce7, 2.8, false);
    const dukhan = makeSign('دخان', 'SMOKE · VAPE', '#6c5ce7', '#fff', 3, 0.9);
    this.add(dukhan, 14, 2.3, 13.06);
    this.locations.push({ id: 'dukhan', name: 'دخان', door: new THREE.Vector3(14, 0, 14.6) });
    // a bench outside, where 7at7ot spends his life
    this.block(11, 15.6, 2, 0.6, 0.45, 0x8d6e63);
  }

  private buildAhwa() {
    // Awning on four poles
    for (const [x, z] of [[-5, -3], [5, -3], [-5, 3], [5, 3]]) this.block(x, z, 0.25, 0.25, 3.2, 0x5d4037);
    const awning = new THREE.Mesh(new THREE.BoxGeometry(11, 0.25, 7), lambert(0x16a085));
    this.add(awning, 0, 3.3, 0);
    for (let i = -5; i <= 5; i += 2) {
      const stripe = new THREE.Mesh(new THREE.BoxGeometry(1, 0.27, 7.02), lambert(0xf5f5f5));
      this.add(stripe, i, 3.3, 0);
    }
    const sign = makeSign('قهوة الشلة', 'THE AHWA', '#16a085', '#fff', 5, 1.4);
    this.add(sign, 0, 4.3, 3.4);
    const back = sign.clone(); back.rotation.y = Math.PI; this.add(back, 0, 4.3, 3.38);
    // tables + chairs (low enough to jump onto)
    for (const [x, z] of [[-3, -1], [0, 1.2], [3, -1], [-2.5, 6], [2.5, 6]]) {
      this.block(x, z, 1.1, 1.1, 0.8, 0xbdc3c7);
      for (const [dx, dz] of [[0.95, 0], [-0.95, 0]]) this.block(x + dx, z + dz, 0.5, 0.5, 0.45, 0x8d6e63, 0, false);
      const tea = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.05, 0.14, 6), lambert(0xc0392b));
      this.add(tea, x + 0.2, 0.88, z);
    }
    // the counter where the waiter stands
    this.block(0, -5.5, 4, 1, 1.1, 0x8d6e63);
    const shisha = new THREE.Mesh(new THREE.CylinderGeometry(0.15, 0.25, 0.9, 6), lambert(0x2e86de));
    this.add(shisha, 4, 0.45, 2.5);
    this.locations.push({ id: 'ahwa', name: 'قهوة الشلة', door: new THREE.Vector3(0, 0, -4.3) });
  }

  private buildKiosk() {
    this.block(-14, 14, 3, 2.4, 2.6, 0xf39c12);
    this.block(-14, 14, 3.6, 3, 0.25, 0xc0392b, 2.6, false);
    for (let i = 0; i < 6; i++) {
      const can = new THREE.Mesh(new THREE.CylinderGeometry(0.1, 0.1, 0.25, 6), lambert([0xe74c3c, 0x3498db, 0x2ecc71][i % 3]));
      this.add(can, -15 + i * 0.4, 1.4, 15.25);
    }
    const sign = makeSign('كشك', 'KIOSK', '#c0392b', '#fff', 2.6, 0.8);
    this.add(sign, -14, 2.2, 15.22);
    this.locations.push({ id: 'kiosk', name: 'الكشك', door: new THREE.Vector3(-14, 0, 16.6) });
  }

  private warehouseExtras() {
    for (let i = 0; i < 3; i++) { // racks outside: Nasr's world
      const x = -50 + i * 3.2, z = -30;
      for (const dx of [-1.1, 1.1]) this.block(x + dx, z, 0.15, 0.15, 4, 0x2c62a8, 0, false);
      for (let lv = 0; lv < 4; lv++) this.block(x, z, 2.4, 1, 0.1, 0xe67e22, lv * 1.2 + 0.4, false);
      this.colliders.push({ minX: x - 1.2, maxX: x + 1.2, minZ: z - 0.5, maxZ: z + 0.5, top: 4 });
      this.block(x, z, 0.8, 0.6, 0.6, 0xb7893f, 1.7, false);
    }
    this.block(-28, -38, 3, 7, 3.2, 0xecf0f1); // truck box
    this.block(-28, -33, 2.8, 2.5, 2.4, 0x2980b9); // truck cab
    for (const [x, z] of [[-30, -28], [-31, -29.2], [-30.4, -27]]) this.block(x, z, 1.1, 1.1, 1.1, 0xb7893f);
  }

  private baseExtras() {
    // Fence with a gate gap around the base yard
    for (let x = 30; x <= 50; x += 2) if (Math.abs(x - 40) > 2) this.block(x, -32, 0.2, 0.2, 2.2, 0x7f8c8d);
    this.block(40 - 7, -32, 12, 0.1, 0.1, 0x7f8c8d, 2, false);
    this.block(36.5, -32, 3, 0.1, 0.1, 0x7f8c8d, 2, false);
    this.block(46, -32, 10, 0.1, 0.1, 0x7f8c8d, 2, false);
    this.block(52, -46, 2.5, 2.5, 7, 0x6b7a3a); // watch tower
    this.block(52, -46, 3.4, 3.4, 0.3, 0x3d4a26, 7, false);
    this.block(43, -29, 1.6, 1.6, 2.4, 0x556b2f); // guard booth
  }

  private universityExtras() {
    for (const x of [-47, -44, -36, -33]) this.block(x, 33.8, 0.8, 0.8, 8, 0xf5f5f0);
    this.block(-40, 33.8, 18, 1.4, 0.6, 0xf5f5f0, 8, false);
    for (const x of [-46, -34]) this.block(x, 28, 3, 1.2, 0.5, 0x8d6e63);
    const board = makeSign('النتيجة: قريبًا', 'RESULTS: SOON', '#1e272e', '#ffdd59', 3, 1.2);
    this.add(board, -30, 1.8, 33);
  }

  private cinemaExtras() {
    const poster = (x: number, title: string, en: string, bg: string) => {
      const p = makeSign(title, en, bg, '#fff', 2.2, 3); p.rotation.y = Math.PI; this.add(p, x, 2.2, 34.9);
    };
    poster(34, 'حب في الزنزانة', 'NOW SHOWING', '#c0392b');
    poster(46, 'الهروب الكبير', 'NOW SHOWING', '#2c3e50');
    this.block(46.5, 32, 3, 1, 1.2, 0xf1c40f); // ticket booth counter
    for (let i = 0; i < 8; i++) {
      const bulb = new THREE.Mesh(new THREE.SphereGeometry(0.12, 5, 4), new THREE.MeshBasicMaterial({ color: 0xfff6a0 }));
      this.add(bulb, 33 + i * 2, 8.4, 34.9);
    }
  }

  private palm(x: number, z: number) {
    this.block(x, z, 0.5, 0.5, 5, 0x8b6b43);
    for (let i = 0; i < 5; i++) {
      const leaf = new THREE.Mesh(new THREE.ConeGeometry(0.5, 3, 4), lambert(0x27ae60));
      leaf.rotation.set(1.1, (i / 5) * Math.PI * 2, 0, 'YXZ');
      leaf.position.set(x, 5, z);
      leaf.translateY(1.3);
      leaf.castShadow = true;
      this.scene.add(leaf);
    }
  }

  private car(x: number, z: number, rot: number, color: number) {
    const g = new THREE.Group();
    const body = new THREE.Mesh(new THREE.BoxGeometry(1.9, 0.8, 4), lambert(color)); body.position.y = 0.7; g.add(body);
    const top = new THREE.Mesh(new THREE.BoxGeometry(1.7, 0.7, 2.1), lambert(0x34495e)); top.position.set(0, 1.45, -0.2); g.add(top);
    for (const [dx, dz] of [[1, 1.3], [-1, 1.3], [1, -1.3], [-1, -1.3]]) {
      const w = new THREE.Mesh(new THREE.CylinderGeometry(0.38, 0.38, 0.3, 8), lambert(0x111111));
      w.rotation.z = Math.PI / 2; w.position.set(dx, 0.38, dz); g.add(w);
    }
    g.rotation.y = rot;
    this.add(g, x, 0, z);
    const [hw, hd] = rot ? [2, 0.95] : [0.95, 2];
    this.colliders.push({ minX: x - hw, maxX: x + hw, minZ: z - hd, maxZ: z + hd, top: 1.8 });
  }

  private lamp(x: number, z: number) {
    this.block(x, z, 0.15, 0.15, 4.5, 0x2c3e50, 0, false);
    const head = new THREE.Mesh(new THREE.BoxGeometry(0.5, 0.2, 0.5), new THREE.MeshBasicMaterial({ color: 0xfff3b0 }));
    this.add(head, x, 4.6, z);
  }

  /** Public: add a solid box (with collision + camera blocking), used by mission interiors. */
  solid(x: number, z: number, w: number, d: number, h: number, color: number, y = 0) {
    const m = this.block(x, z, w, d, h, color, y);
    if (h > 1.5) this.cameraBlockers.push(new THREE.Box3(new THREE.Vector3(x - w / 2, y, z - d / 2), new THREE.Vector3(x + w / 2, y + h, z + d / 2)));
    return m;
  }

  /** Public: decoration with no collision. */
  decor(x: number, z: number, w: number, d: number, h: number, color: number, y = 0) {
    return this.block(x, z, w, d, h, color, y, false);
  }

  /**
   * Push a circle (radius r) at pos out of solid boxes; return the ground height under it.
   * Boxes whose top is within step height below the feet are treated as floor.
   */
  resolve(pos: THREE.Vector3, r: number): number {
    let ground = 0;
    for (const c of this.colliders) {
      const cx = Math.max(c.minX, Math.min(pos.x, c.maxX));
      const cz = Math.max(c.minZ, Math.min(pos.z, c.maxZ));
      const dx = pos.x - cx, dz = pos.z - cz, d2 = dx * dx + dz * dz;
      if (d2 >= r * r) continue;
      if (pos.y >= c.top - 0.35) { ground = Math.max(ground, c.top); continue; }
      if (d2 > 1e-6) {
        const d = Math.sqrt(d2), push = r - d;
        pos.x += (dx / d) * push; pos.z += (dz / d) * push;
      } else {
        // centre inside box: push out along the shallowest axis
        const opts = [[c.minX - r - pos.x, 0], [c.maxX + r - pos.x, 0], [0, c.minZ - r - pos.z], [0, c.maxZ + r - pos.z]];
        opts.sort((a, b) => Math.abs(a[0] + a[1]) - Math.abs(b[0] + b[1]));
        pos.x += opts[0][0]; pos.z += opts[0][1];
      }
    }
    return ground;
  }
}
