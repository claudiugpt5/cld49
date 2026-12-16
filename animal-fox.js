// Red fox. Quaternius fox rig + shared canine driver (animal-canine.js).
// State read: speed (m/s: ~1.04 roam, up to 4.7 flee), alert (0..1+; 2.45 means startled),
// look (0..1), rest (0..1).
import { FOX } from './animals/data-fox.js'
import { createCanine } from './animal-canine.js'

export const SCALE = 0.185
// Paw-contact ground speeds measured from the clips (model units/s at timeScale 1):
// Walk 2.1, Gallop 6.4.
export const cfg = {
  name: 'fox',
  data: FOX,
  scale: SCALE,
  walkUnit: 2.1 * SCALE,
  gallopUnit: 6.4 * SCALE,
  walkBand: [1.15, 1.75],
  walkTs: [0.55, 3.0],
  gallopTs: [0.8, 3.2],
  gaitRate: 8,
  idleRate: 2.4,
  tailEnv: [0.3, 0.5, 0.7, 0.85, 0.95, 1.0, 1.0, 0.9],
  tailWag: 0.04,
  tailLift: 0.35,
  tailLiftAlert: 0.12
}
export function create(parent, opts = {}) {
  return createCanine(cfg, parent, opts)
}
export const presets = {
  flee: { speed: 4.7, alert: 1 },
  startle: { speed: 0.4, alert: 2.45, look: 1 }
}
