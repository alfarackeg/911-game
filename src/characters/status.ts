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
  Ablenkeno: { label: 'الفشار', start: 100, color: '#f1c40f', tick: (v, dt, c, run) => (c && run ? Math.max(0, v - dt * 3) : v) },
};
