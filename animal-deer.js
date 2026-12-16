// Quaternius doe (CC0). Contract: create(parent, opts) -> { root, pose(state, t, dt) }.
// Reads state: speed (m/s), alert (0..1), grazing (0..1), look (0..1), rest (0..1).
// opts: { tint?: hex RGB multiplier for coat/antlers (0xffffff = natural),
//         scale?: multiplier on top of the default doe scale }
import { DEER } from './animals/data-deer.js'
import { createHoofed } from './animal-hoofed.js'

// Raw model: 4.40 long, back 3.04, skull top 4.16, ear tips 4.30.
// 0.36 x/z, 0.30 y -> 1.58 m nose-to-tail, 0.91 m back, 1.25 m skull / 1.29 m ear tips.
export const SCALE = 0.36
export const Y_SCALE = 0.30
const CFG = { scale: SCALE, yScale: Y_SCALE / SCALE, ears: true }

export function create(parent, opts = {}) {
  return createHoofed(DEER, CFG, parent, opts)
}
