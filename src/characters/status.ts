import type { CharacterId } from './characterData';

/**
 * Each friend has one comedic status meter (0-100). It is real state: it is
 * simulated, saved, and later missions will read it.
 */
export interface StatusDef {
  label: string;
  start: number;
  /** Change per second. controlled = player is this character; running = holding Shift while moving. */
  tick: (v: number, dt: number, controlled: boolean, running: boolean) => number;
  color: string;
}

export const STATUS: Record<CharacterId, StatusDef> = {
  Nasr: { label: 'الصبر', start: 70, color: '#f28c28', tick: v => v },
  '7at7ot': { label: 'البطارية', start: 34, color: '#2ecc71', tick: (v, dt) => Math.max(1, v - dt * 0.35) },
  Diablo: { label: 'المذاكرة', start: 3, color: '#e74c3c', tick: v => v },
  Feras: { label: 'الإجازة', start: 100, color: '#6b7a3a', tick: (v, dt) => Math.max(0, v - dt * 0.08) },
  bad: { label: 'الرندر', start: 12, color: '#74b9ff', tick: (v, dt) => Math.min(99, v + dt * 0.25) },
  // he drinks it constantly; refill at the kiosk
  Ablenkeno: { label: 'البيبسي', start: 80, color: '#1f4fbf', tick: (v, dt, c, run) => Math.max(0, v - dt * (c ? (run ? 1.2 : 0.5) : 0.1)) },
  // thoughts of Mindy creep in when he's not playing
  Abbasi: { label: 'التركيز', start: 60, color: '#27ae60', tick: (v, dt, c) => Math.max(5, v - dt * (c ? 0.05 : 0.15)) },
  AmrKhaled: { label: 'المشاهدات', start: 12, color: '#00a8ff', tick: v => v },
  Slavio: { label: 'الجنان', start: 85, color: '#fbc531', tick: (v, dt) => Math.min(100, v + dt * 0.3) },
  // the electric motorbike's battery: "it's about to die"
  Abdo: { label: 'بطارية الموتوسيكل', start: 41, color: '#e84118', tick: v => v },
  Moamen: { label: 'شقاوة زعتر', start: 50, color: '#9c88ff', tick: (v, dt) => Math.min(100, v + dt * 0.2) },
};
