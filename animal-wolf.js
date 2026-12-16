// Wolf patrol predator. Quaternius wolf rig + shared canine driver (animal-canine.js).
// State read: speed (m/s: 0.87 patrol, 1.87 chase), alert (0..1), look (0..1), rest (0..1).
import { WOLF } from './animals/data-wolf.js'
import { createCanine } from './animal-canine.js'

export const SCALE = 0.30
// Paw-contact ground speeds measured from the clips (model units/s at timeScale 1):
// Walk 2.0, Gallop 6.0.
export const cfg = {
  name: 'wolf',
  data: WOLF,
  scale: SCALE,
  walkUnit: 2.0 * SCALE,
  gallopUnit: 6.0 * SCALE,
  walkBand: [1.08, 1.55],
  walkTs: [0.55, 2.2],
  gallopTs: [0.8, 2.6],
  gaitRate: 7,
  idleRate: 2.2,
  tailEnv: [0.35, 0.6, 0.8, 0.95, 1.05, 1.1, 1.05, 0.95],
  tailWag: 0.035,
  tailLift: 0.45,
  tailLiftAlert: 0.1,
  // A single snap on the rising edge of alert while standing still (never when fleeing).
  attackCue: { alert: 0.75, maxSpeed: 0.95, cooldown: 2.6 }
}
export function create(parent, opts = {}) {
  return createCanine(cfg, parent, opts)
}
export const presets = {
  chase: { speed: 1.87, alert: 1 },
  stand: { alert: 0.8, look: 1 }
}
