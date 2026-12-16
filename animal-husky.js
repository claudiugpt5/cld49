// Mica the sled dog. Quaternius husky rig + shared canine driver (animal-canine.js).
// State read: speed (m/s), mode ('home'|'stay'|'lost'|'dig'|'search'|'follow'|...),
// petting (0/1), rest, look, alert, optional nap (0..1, overrides the >7 s still-at-home rule).
import { HUSKY } from './animals/data-husky.js'
import { createCanine } from './animal-canine.js'

export const SCALE = 0.37
// Paw-contact ground speeds measured from the clips (model units/s at timeScale 1):
// Walk 2.0, Gallop 5.0. Scaled to metres/s below; timeScale = clamp(speed / unit, min, max).
export const cfg = {
  name: 'husky',
  data: HUSKY,
  scale: SCALE,
  walkUnit: 2.0 * SCALE,
  gallopUnit: 5.0 * SCALE,
  walkBand: [1.55, 2.35],
  walkTs: [0.55, 2.3],
  gallopTs: [0.85, 2.8],
  gaitRate: 8,
  idleRate: 2.2,
  digRate: 8,
  lowMid: 1.7, lowHalf: 0.28,
  eatMid: 1.3, eatHalf: 0.42,
  tailEnv: [0.5, 0.8, 0.95, 1.05, 1.05, 0.9],
  tailWag: 0.045,
  tailLift: 0,
  husky: true
}
export function create(parent, opts = {}) {
  return createCanine(cfg, parent, opts)
}
export const presets = {
  nap: { mode: 'home', nap: 1 },
  sit: { mode: 'home' },
  pant: { mode: 'follow', speed: 3.05 }
}
