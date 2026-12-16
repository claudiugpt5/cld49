// Quaternius antlered stag (CC0) - used for the bull elk and the antlered herd deer.
// Contract: create(parent, opts) -> { root, pose(state, t, dt) }.
// Reads state: speed (m/s), alert (0..1), grazing (0..1), look (0..1), rest (0..1).
// opts: { tint?: hex RGB multiplier for coat/antlers (0xffffff = natural),
//         scale?: multiplier on top of the default elk scale (0.9 -> herd stag) }
import { STAG } from './animals/data-stag.js'
import { createHoofed } from './animal-hoofed.js'

// Raw model: 4.85 long, back 3.34, skull top 4.21, antler tips 5.38, antler span 2.56.
// 0.44 -> 2.13 m nose-to-tail, 1.47 m back, 2.36 m antler tips (~2.1 m for a 0.9x herd stag).
export const SCALE = 0.44
const CFG = { scale: SCALE, ears: false }

export function create(parent, opts = {}) {
  return createHoofed(STAG, CFG, parent, opts)
}
