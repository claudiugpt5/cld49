// Snowy owl â€” hand-sculpted low-poly rig on an Object3D joint hierarchy.
// Faces +Z, talons on y = 0 when perched. In flight the root stays on the ground and
// the body rises ~2 m, pitches forward and flaps; root horizontal motion is never changed.
// pose() reads: flight (0..1 airborne blend), speed (m/s), look (0..1), alert (0..1),
// and an optional extra `glide` (0..1 forces the wings into a glide).
import * as T from './node_modules/three/build/three.module.js'
import { Sculpt, mesh, joint, clamp, lerp, smooth, cycle, pulse, frac, eyelid, mixCol } from './animal-sculpt.js'

const TAU = Math.PI * 2, PI = Math.PI, HPI = PI / 2
const C = {
  white: 0xe9e9e4, whiteHi: 0xf3f3ef, shade: 0xcfd3d6, grey: 0xb9bcc0,
  dark: 0x463e39, bar: 0x5a4e45, barMid: 0x7c6e61, brown: 0x8a7764,
  disc: 0xf2f2ee, discRim: 0xb5afa6, beak: 0x1a181b, beakHi: 0x454248,
  yellow: 0xf3bd2b, yellowLo: 0xc8951c, pupil: 0x080707, hi: 0xffffff,
  claw: 0x2b2723, toe: 0xd6d3cc, leg: 0xe4e3dd, legSh: 0xbdbec0, lid: 0xd8d9d6
}

// Torso stations along +Y in body space: [y, cz, halfWidth, halfDepth]
const TORSO = [
  [-0.142, 0.000, 0.032, 0.036],
  [-0.118, 0.006, 0.076, 0.082],
  [-0.075, 0.012, 0.103, 0.107],
  [-0.020, 0.016, 0.118, 0.121],
  [0.035, 0.012, 0.114, 0.115],
  [0.080, 0.006, 0.099, 0.098],
  [0.118, 0.002, 0.081, 0.080],
  [0.148, 0.000, 0.048, 0.048]
]

export function create(parent, opts = {}) {
  const root = joint(null, 0, 0, 0, 'owl')
  if (parent) parent.add(root)

  // ---- body -----------------------------------------------------------------
  const body = joint(root, 0, 0.20, 0, 'body')
  const sB = new Sculpt(201, 0.055)
  const bodyCol = (s, a) => {
    const sn = Math.sin(a)          // +1 = breast (+Z), -1 = back (-Z)
    if (sn > 0.12) return s > 0.28 && s < 0.84 ? C.whiteHi : C.white
    const back = -sn
    if (back > 0.42) {
      if (s > 0.44 && s < 0.57) return C.bar
      if (s > 0.63 && s < 0.76) return mixCol(C.bar, C.white, 0.22)
      return mixCol(C.white, C.shade, 0.55)
    }
    if (s > 0.5 && s < 0.72 && Math.abs(Math.cos(a)) > 0.4) return mixCol(C.shade, C.bar, 0.35)
    return C.shade
  }
  sB.tube(TORSO.map(([y, cz, w, d]) => ({ c: [0, y, cz], u: [w, 0, 0], v: [0, 0, d], pow: 0.96 })), 9, bodyCol, { jitter: 0.05 })
  // a few dark flank flecks
  for (const [fx, fy, fz, r] of [[0.095, 0.01, -0.03, 0.022], [-0.098, -0.04, -0.04, 0.02], [0.088, -0.06, -0.065, 0.019], [-0.09, 0.03, -0.05, 0.02]]) {
    sB.ball([fx, fy, fz], [r, r * 0.8, r * 1.3], C.bar, { axis: 'y', seg: 5, rings: 2, jitter: 0.08 })
  }
  const torsoMesh = mesh(sB, body, 'torso')

  // ---- tail (authored pointing -Z; folded down behind the legs when perched) ----
  const tail = joint(body, 0, -0.098, -0.078, 'tail')
  const sT = new Sculpt(203, 0.05)
  for (let i = 0; i < 4; i++) {
    const k = (i - 1.5) / 1.5, fan = k * 0.36, len = 0.162 - 0.014 * Math.abs(k)
    sT.push([Math.sin(fan) * 0.03, 0, 0.0], [-HPI, 0, -fan])
    sT.leaf({
      len, w: 0.062, thick: 0.016, baseW: 0.6, tipW: 0.66, tipPow: 3.0,
      segs: [0, 0.5, 0.76, 1], cols: [C.white, C.white, C.bar, C.dark],
      back: [C.shade, C.shade, mixCol(C.bar, C.white, 0.4), mixCol(C.bar, C.white, 0.2)], bend: 0.006, jitter: 0.05
    })
    sT.pop()
  }
  mesh(sT, tail, 'tail')

  // ---- head -------------------------------------------------------------------
  const head = joint(body, 0, 0.128, 0.012, 'head')
  const sH = new Sculpt(211, 0.05)
  // skull (ragged top/back with dark flecks, white face)
  const SK = [
    [-0.074, 0.012, 0.012, 0.046, 0.044],
    [-0.042, 0.022, 0.022, 0.076, 0.068],
    [0.004, 0.026, 0.026, 0.093, 0.080],
    [0.046, 0.026, 0.024, 0.086, 0.074],
    [0.076, 0.022, 0.020, 0.056, 0.052]
  ]
  sH.tube(SK.map(([z, cy, cz, w, h]) => ({ c: [0, cy, cz], u: [w, 0, 0], v: [0, h, 0], pow: 0.94 })), 9,
    (s, a) => {
      const up = Math.sin(a)
      if (s < 0.62 && up > 0.15) return (s > 0.2 && s < 0.45) ? mixCol(C.bar, C.shade, 0.35) : mixCol(C.shade, C.white, 0.45)
      if (up < -0.35) return C.shade
      return C.white
    }, { jitter: 0.05 })
  // facial disc: soft grey rim + bright white dish, both sides
  sH.mirrorX(() => {
    sH.ball([0.039, 0.024, 0.056], [0.056, 0.06, 0.02], C.discRim, { axis: 'z', seg: 8, rings: 3, jitter: 0.05 })
    sH.ball([0.039, 0.024, 0.066], [0.048, 0.052, 0.022], C.disc, { axis: 'z', seg: 8, rings: 2, jitter: 0.035 })
  })
  // brow feathers / tiny ear tufts
  sH.mirrorX(() => {
    sH.push([0.062, 0.088, 0.014], [-0.35, 0.3, -0.55])
    sH.leaf({ len: 0.06, w: 0.034, thick: 0.014, baseW: 0.8, tipW: 0.05, segs: [0, 0.55, 1], cols: [C.white, C.barMid], back: [C.shade, C.bar], jitter: 0.05 })
    sH.pop()
    sH.ball([0.06, 0.078, 0.048], [0.03, 0.014, 0.022], C.white, { seg: 6, rings: 2, jitter: 0.04 })
  })
  // dark speckles across the back of the crown (kept off the forehead)
  for (const [fx, fy, fz, r] of [[0.0, 0.102, -0.036, 0.018], [0.036, 0.094, -0.044, 0.015], [-0.034, 0.096, -0.04, 0.015], [0.018, 0.104, -0.016, 0.012], [-0.02, 0.103, -0.012, 0.011]]) {
    sH.ball([fx, fy, fz], [r, r * 0.28, r * 1.25], C.bar, { axis: 'y', seg: 5, rings: 2, jitter: 0.08 })
  }
  // hooked beak
  sH.spike([0, 0.014, 0.08], [0, -0.028, 0.102], 0.017, C.beak, { seg: 4, flat: 0.85, mid: 0.55, midR: 0.62, colMid: C.beak, colTip: C.beakHi, jitter: 0.04 })
  sH.spike([0, -0.014, 0.084], [0, -0.024, 0.094], 0.01, C.beak, { seg: 4, jitter: 0.03 })
  // eyeballs (merged; lids are separate meshes)
  sH.mirrorX(() => {
    sH.ball([0.038, 0.025, 0.068], [0.028, 0.028, 0.012], C.barMid, { axis: 'z', seg: 7, rings: 2, jitter: 0 })
    sH.push([0.038, 0.025, 0.076], [0, 0.10, 0])
    sH.ball([0, 0, 0], 0.026, (sv) => (sv > 0.74 ? C.pupil : (sv > 0.5 ? C.yellow : C.yellowLo)), { axis: 'z', seg: 7, rings: 4, jitter: 0 })
    sH.ball([-0.008, 0.009, 0.021], 0.0075, C.hi, { axis: 'z', seg: 4, rings: 2, jitter: 0 })
    sH.pop()
  })
  mesh(sH, head, 'head')

  const lids = []
  for (const side of [1, -1]) {
    const eyeJ = joint(head, side * 0.038, 0.025, 0.076, side > 0 ? 'eyeL' : 'eyeR')
    eyeJ.rotation.set(0, side * 0.10, 0)
    const lidJ = joint(eyeJ, 0, 0, 0, 'lid')
    const sL = new Sculpt(side > 0 ? 223 : 227, 0.04)
    eyelid(sL, 0.026, C.lid, { grow: 1.14, back: 1.5, seg: 6 })
    mesh(sL, lidJ, 'lid')
    lids.push(lidJ)
  }

  // ---- wings (authored spread: left +X, right mirrored; fold/blend in pose) --------
  const wings = []
  function feather(s, x, y, z, fan, opts) {
    s.push([x, y, z], [-HPI, 0, -fan])
    s.leaf(opts)
    s.pop()
  }
  for (const side of [1, -1]) {
    const sh = joint(body, side * 0.102, 0.07, 0.018, side > 0 ? 'wingL' : 'wingR')
    const el = joint(sh, side * 0.105, 0, 0.0, side > 0 ? 'elbowL' : 'elbowR')
    const wr = joint(el, side * 0.125, 0, 0.0, side > 0 ? 'wristL' : 'wristR')
    // --- shoulder mesh: arm slab + coverts
    const s1 = new Sculpt(side > 0 ? 229 : 233, 0.05)
    const draw = (s) => {
      s.tube([
        { c: [-0.02, 0, 0.0], u: [0, 0, 0.04], v: [0, 0.02, 0], col: C.white },
        { c: [0.03, 0, 0.004], u: [0, 0, 0.072], v: [0, 0.022, 0], col: C.white },
        { c: [0.075, 0, 0.0], u: [0, 0, 0.082], v: [0, 0.019, 0], col: C.shade },
        { c: [0.112, 0, -0.004], u: [0, 0, 0.076], v: [0, 0.015, 0], col: C.white }
      ], 4, (t, a) => (Math.sin(a) < -0.2 ? C.shade : (t > 0.35 && t < 0.6 ? mixCol(C.white, C.barMid, 0.55) : C.white)), { jitter: 0.05 })
      // lesser/median coverts on top
      for (let i = 0; i < 3; i++) {
        feather(s, 0.012 + i * 0.038, 0.014, -0.005 - i * 0.006, 0.26 - i * 0.09, {
          len: 0.088 - i * 0.004, w: 0.05, thick: 0.012, baseW: 0.62, tipW: 0.6, tipPow: 2.5,
          segs: [0, 0.55, 1], cols: [C.white, i % 2 ? mixCol(C.white, C.barMid, 0.5) : C.white],
          back: [C.shade, C.shade], bend: 0.004, jitter: 0.05
        })
      }
    }
    if (side > 0) draw(s1); else s1.mirrorOnlyX(() => draw(s1))
    mesh(s1, sh, 'wingArm')

    // --- elbow mesh: forearm slab + secondaries
    const s2 = new Sculpt(side > 0 ? 239 : 241, 0.05)
    const draw2 = (s) => {
      s.tube([
        { c: [-0.01, 0, 0.0], u: [0, 0, 0.072], v: [0, 0.015, 0], col: C.white },
        { c: [0.045, 0, 0.002], u: [0, 0, 0.08], v: [0, 0.014, 0], col: C.white },
        { c: [0.09, 0, 0.0], u: [0, 0, 0.078], v: [0, 0.012, 0], col: C.shade },
        { c: [0.128, 0, -0.002], u: [0, 0, 0.07], v: [0, 0.011, 0], col: C.white }
      ], 4, (t, a) => (Math.sin(a) < -0.2 ? C.shade : C.white), { jitter: 0.05 })
      for (let i = 0; i < 5; i++) {
        const k = i / 4
        const fan = -0.07 + k * 0.22
        feather(s, 0.008 + k * 0.112, 0.006, -0.042 - 0.012 * (1 - Math.abs(k - 0.5) * 2), fan, {
          len: 0.168 + 0.034 * Math.sin(k * PI), w: 0.068, thick: 0.014, baseW: 0.52, tipW: 0.72, tipPow: 3.2,
          segs: [0, 0.5, 0.8, 1], cols: [C.white, C.white, C.bar, C.dark],
          back: [C.shade, C.shade, mixCol(C.barMid, C.white, 0.3), mixCol(C.bar, C.shade, 0.3)], bend: 0.006, jitter: 0.05
        })
      }
    }
    if (side > 0) draw2(s2); else s2.mirrorOnlyX(() => draw2(s2))
    mesh(s2, el, 'wingFore')

    // --- wrist mesh: hand + primaries + primary coverts
    const s3 = new Sculpt(side > 0 ? 251 : 257, 0.05)
    const draw3 = (s) => {
      s.tube([
        { c: [-0.01, 0, 0.0], u: [0, 0, 0.068], v: [0, 0.011, 0], col: C.white },
        { c: [0.045, 0, 0.0], u: [0, 0, 0.056], v: [0, 0.01, 0], col: C.white },
        { c: [0.1, 0, -0.004], u: [0, 0, 0.04], v: [0, 0.009, 0], col: C.shade }
      ], 4, C.white, { jitter: 0.05 })
      for (let i = 0; i < 6; i++) {
        const t = i / 5
        const fan = 0.02 + 0.86 * Math.pow(t, 1.15)
        feather(s, 0.004 + t * 0.102, 0.004 - 0.002 * t, 0.018 - 0.02 * t, fan, {
          len: 0.176 + 0.062 * t, w: 0.056 + 0.008 * t, thick: 0.013, baseW: 0.5, tipW: 0.56, tipPow: 3.4,
          segs: [0, 0.5, 0.8, 1], cols: [C.white, C.white, C.bar, C.dark],
          back: [C.shade, C.shade, mixCol(C.barMid, C.white, 0.3), mixCol(C.bar, C.shade, 0.3)], bend: 0.008, jitter: 0.05
        })
      }
      for (let i = 0; i < 2; i++) {
        const t = i
        feather(s, 0.024 + t * 0.078, 0.012, 0.028 - 0.008 * t, 0.05 + t * 0.36, {
          len: 0.088 + 0.022 * t, w: 0.046, thick: 0.011, baseW: 0.6, tipW: 0.58, tipPow: 2.5,
          segs: [0, 0.55, 1], cols: [C.white, C.shade], back: [C.shade, C.shade], bend: 0.004, jitter: 0.05
        })
      }
    }
    if (side > 0) draw3(s3); else s3.mirrorOnlyX(() => draw3(s3))
    mesh(s3, wr, 'wingHand')
    wings.push({ side, sh, el, wr })
  }
  // Folded-wing orientations (left wing, solved from target bone directions; right mirrors y/z).
  // Z-fold: humerus back-down along the flank, forearm forward, hand down with primaries sweeping back to the tail.
  const FOLD_E = [[1.201, 0.041, -1.551], [2.882, -1.08, 2.924], [-0.025, 0.568, -0.004]]
  const foldQ = [1, -1].map(s => FOLD_E.map(e => new T.Quaternion().setFromEuler(new T.Euler(e[0], s * e[1], s * e[2], 'XYZ'))))
  const _qA = new T.Quaternion(), _eA = new T.Euler()

  // ---- legs & talons -------------------------------------------------------------
  const legs = []
  for (const side of [1, -1]) {
    const thigh = joint(body, side * 0.056, -0.102, 0.018, side > 0 ? 'thighL' : 'thighR')
    const s1 = new Sculpt(side > 0 ? 263 : 269, 0.05)
    s1.tube([
      { c: [0, 0.02, 0], u: [0.04, 0, 0], v: [0, 0, 0.044], col: C.white },
      { c: [0, -0.015, 0.002], u: [0.036, 0, 0], v: [0, 0, 0.04], col: C.white },
      { c: [0, -0.042, 0.004], u: [0.026, 0, 0], v: [0, 0, 0.03], col: C.leg }
    ], 6, C.white, { jitter: 0.05 })
    mesh(s1, thigh, 'drumstick')
    const shank = joint(thigh, 0, -0.04, 0.004, 'shank')
    const s2 = new Sculpt(side > 0 ? 271 : 277, 0.05)
    s2.tube([
      { c: [0, 0.012, 0], u: [0.027, 0, 0], v: [0, 0, 0.029], col: C.leg },
      { c: [0, -0.012, 0.002], u: [0.022, 0, 0], v: [0, 0, 0.024], col: C.legSh },
      { c: [0, -0.036, 0.004], u: [0.019, 0, 0], v: [0, 0, 0.021], col: C.leg }
    ], 5, C.leg, { jitter: 0.05 })
    mesh(s2, shank, 'tarsus')
    const foot = joint(shank, 0, -0.036, 0.004, 'foot')
    const s3 = new Sculpt(side > 0 ? 281 : 283, 0.05)
    // ankle tuft
    s3.ball([0, -0.002, 0.002], [0.022, 0.018, 0.026], C.leg, { axis: 'y', seg: 5, rings: 2, jitter: 0.05 })
    const toes = [[-0.55, 0.05], [0, 0.06], [0.55, 0.05], [PI, 0.038]]
    for (const [ang, len] of toes) {
      const sx = Math.sin(ang), cz = Math.cos(ang)
      s3.tube([
        { c: [sx * 0.006, -0.011, cz * 0.006 + 0.004], u: [0.013 * Math.abs(cz) + 0.005, 0, 0], v: [0, 0.012, 0.013 * Math.abs(sx) + 0.005], col: C.toe },
        { c: [sx * len * 0.55, -0.015, cz * len * 0.55 + 0.004], u: [0.011 * Math.abs(cz) + 0.004, 0, 0], v: [0, 0.01, 0.011 * Math.abs(sx) + 0.004], col: C.toe },
        { c: [sx * len, -0.016, cz * len + 0.004], u: [0, 0, 0], v: [0, 0, 0], col: C.legSh }
      ], 3, C.toe, { jitter: 0.04, pow: 0.85, capEnd: false })
      // claw
      const cx = sx * len, cz2 = cz * len + 0.004
      s3.spike([cx, -0.014, cz2], [sx * (len + 0.026), -0.022, cz * (len + 0.026) + 0.004], 0.008, C.claw, { seg: 3, mid: 0.55, midR: 0.6, jitter: 0.03 })
    }
    mesh(s3, foot, 'talons')
    legs.push({ side, thigh, shank, foot })
  }

  // ---- animation state ----------------------------------------------------------
  let fS = 0, alertS = 0, lookS = 0, flapPhase = 0
  function resetTo(st = {}) {
    fS = clamp(st.flight || 0); alertS = clamp(st.alert || 0); lookS = clamp(st.look || 0)
    flapPhase = 0
  }

  // wing flap curves, phase 0 = top of the upstroke
  const FLAP_E = [[0.0, 0.80], [0.10, 0.62], [0.28, -0.15], [0.44, -0.62], [0.56, -0.50], [0.78, 0.12], [0.92, 0.62]]
  const FLAP_SWEEP = [[0.0, 0.06], [0.22, -0.14], [0.44, -0.06], [0.62, 0.10], [0.82, 0.20], [0.94, 0.12]]
  const FLAP_TW = [[0.0, -0.12], [0.14, 0.20], [0.34, 0.40], [0.48, 0.30], [0.62, -0.05], [0.80, -0.30], [0.93, -0.22]]
  const FLAP_ELZ = [[0.0, 0.02], [0.25, -0.05], [0.45, -0.04], [0.68, -0.30], [0.86, -0.16]]
  const FLAP_ELY = [[0.0, 0.04], [0.25, -0.06], [0.45, 0.0], [0.68, 0.34], [0.86, 0.18]]
  const FLAP_WRZ = [[0.0, 0.34], [0.14, 0.18], [0.40, -0.28], [0.54, -0.36], [0.76, 0.05], [0.90, 0.30]]
  const FLAP_WRY = [[0.0, 0.08], [0.25, -0.10], [0.48, 0.02], [0.68, 0.46], [0.86, 0.26]]
  const BOB = [[0.0, 0.3], [0.18, 0.65], [0.40, 1.0], [0.56, 0.25], [0.78, -0.75], [0.94, -0.35]]
  // perched head look-around schedules (8.6 s / 7.1 s / 6.3 s loops)
  const HEAD_YAW = [[0.0, 0.0], [0.08, 0.85], [0.22, 0.85], [0.29, 0.0], [0.40, -1.05], [0.56, -1.05], [0.63, 0.10], [0.72, 0.10], [0.80, -0.55], [0.92, -0.55]]
  const HEAD_TILT = [[0.0, 0.0], [0.15, 0.0], [0.22, 0.38], [0.36, 0.38], [0.43, 0.0], [0.66, 0.0], [0.73, -0.30], [0.87, -0.30], [0.94, 0.0]]
  const HEAD_PITCH = [[0.0, 0.02], [0.2, 0.10], [0.34, 0.02], [0.5, -0.04], [0.68, 0.08], [0.84, 0.0]]

  function pose(state = {}, t = 0, dt = 0) {
    dt = dt > 0.1 ? 0.1 : (dt > 0 ? dt : 0)
    const fT = clamp(state.flight || 0), aT = clamp(state.alert || 0), lT = clamp(state.look || 0)
    const k = dt > 0 ? 1 - Math.exp(-dt * 14) : 0
    fS += (fT - fS) * k; alertS += (aT - alertS) * k; lookS += (lT - lookS) * k
    const f = fS
    const perched = clamp(1 - f * 4)                 // 1 while sitting on the ground
    const crouch = smooth(0, 0.10, f) * (1 - smooth(0.10, 0.44, f))
    const open0 = smooth(0.015, 0.30, f)             // wings spread
    const rise = smooth(0.05, 0.82, f)
    const air = smooth(0.22, 0.72, f)                // how horizontal the body is
    const flapRate = 2.3 + 0.45 * clamp((state.speed || 0) / 5.7)
    flapPhase += dt * TAU * flapRate * clamp(f * 1.4, 0.06, 1)
    const ph = flapPhase
    const gp = frac(t / 6.6)
    let glideW = smooth(0.58, 0.66, gp) * (1 - smooth(0.84, 0.92, gp))
    glideW = Math.max(glideW, clamp(state.glide || 0)) * air
    const flapAmp = 1 - 0.88 * glideW
    const breath = Math.sin(t * 1.75)
    // occasional wing ruffle while perched
    const ruff = Math.max(pulse(6.3, t, 2.4, 0.6), 0.8 * pulse(11.7, t, 5.1, 0.5), 0.7 * pulse(9.1, t, 7.4, 0.42)) * perched
    const open = clamp(open0 + (1 - open0) * ruff * 0.32 + alertS * perched * 0.035)
    const flutter = Math.sin(t * 38) * ruff * 0.09 + Math.sin(t * 27 + 1) * ruff * 0.05

    // ---- body ----
    const bob = cycle(BOB, ph) * flapAmp
    const bodyY = 0.20 + f * 2.0 + rise * 0.015 - crouch * 0.045 - alertS * perched * 0.016
      + air * bob * 0.03 + perched * 0.003 * breath + glideW * 0.015
    const bodyZ = f * 0.20 + crouch * -0.02 + air * 0.01 * Math.sin(ph - 0.5) * flapAmp
    const bodyRx = 0.05 + air * 1.12 - crouch * 0.10 + alertS * perched * 0.10 + air * 0.045 * Math.sin(ph - 0.55) * flapAmp - glideW * 0.05
    body.position.set(0, bodyY, bodyZ)
    body.rotation.set(bodyRx, 0, 0)
    const bs = 1 + 0.016 * breath * (0.35 + 0.65 * perched)
    torsoMesh.scale.set(1 + 0.012 * breath * perched, bs, 1 + 0.012 * breath * perched)

    // ---- head ----
    const yawIdle = cycle(HEAD_YAW, t / 8.6) * (1 - 0.85 * alertS) * (1 - 0.75 * lookS)
    const yawLook = lookS * 0.26 * Math.sin(t * 0.85 + 0.4)
    const tiltIdle = cycle(HEAD_TILT, t / 7.1) * (1 - 0.8 * alertS) * (1 - 0.6 * lookS)
    const pitchIdle = cycle(HEAD_PITCH, t / 6.3)
    const peek = pulse(5.3, t, 1.1, 0.7) * (1 - 0.7 * alertS)   // quick peek down/up
    const headYaw = lerp(yawIdle + yawLook, air * lookS * 0.28 * Math.sin(t * 0.9 + 0.3), air) + air * 0.08 * Math.sin(t * 0.6)
    const headPitch = lerp(pitchIdle * (1 - 0.5 * lookS) + 0.07 * peek + lookS * 0.05 + alertS * 0.05, 0.0, air)
      + air * (-(bodyRx - 0.05) * 0.84 + 0.10 + 0.035 * Math.sin(ph + 1.1) * flapAmp - glideW * 0.04)
    const headTilt = lerp(tiltIdle, air * 0.06 * Math.sin(ph + 0.4) * flapAmp, air)
    head.rotation.set(headPitch, headYaw, headTilt)

    // ---- wings ----
    const elev = cycle(FLAP_E, ph) * flapAmp + 0.17 * glideW
    const sweep = cycle(FLAP_SWEEP, ph) * flapAmp + 0.0 * glideW
    const twist = cycle(FLAP_TW, ph) * flapAmp + 0.05 * glideW
    const elZ = cycle(FLAP_ELZ, ph) * flapAmp - 0.02 * glideW
    const elY = cycle(FLAP_ELY, ph) * flapAmp + 0.04 * glideW
    const wrZ = cycle(FLAP_WRZ, ph - 0.10) * flapAmp + 0.08 * glideW
    const wrY = cycle(FLAP_WRY, ph - 0.05) * flapAmp + 0.05 * glideW
    const shX = twist, shY = sweep, shZ = elev + flutter
    for (let i = 0; i < 2; i++) {
      const w = wings[i], s = w.side, fq = foldQ[i]
      w.sh.quaternion.copy(fq[0]).slerp(_qA.setFromEuler(_eA.set(shX, s * shY, s * shZ, 'XYZ')), open)
      w.el.quaternion.copy(fq[1]).slerp(_qA.setFromEuler(_eA.set(0, s * elY, s * elZ, 'XYZ')), open)
      w.wr.quaternion.copy(fq[2]).slerp(_qA.setFromEuler(_eA.set(twist * 0.4, s * wrY, s * wrZ, 'XYZ')), open)
    }

    // ---- tail ---- (body pitches forward by ~1.12 rad in flight, so the tail unfolds by the same amount)
    tail.rotation.x = lerp(-0.62, -1.12, air) - air * 0.06 * Math.sin(ph - 0.35) * flapAmp - alertS * perched * 0.10 - crouch * 0.12 - glideW * 0.08
    tail.scale.x = 0.58 + 0.42 * clamp(Math.max(air, open * 0.7))

    // ---- legs ----
    const tuck = smooth(0.25, 0.8, f)
    for (let i = 0; i < 2; i++) {
      const L = legs[i]
      L.thigh.rotation.x = tuck * 1.05
      L.shank.rotation.x = tuck * 0.55
      L.foot.rotation.x = tuck * -0.35
    }

    // ---- eyelids ----
    const blink = Math.max(pulse(3.6, t, 1.2, 0.16), 0.8 * pulse(7.9, t, 4.4, 0.14), 0.8 * pulse(7.9, t, 4.62, 0.12))
    const lid = clamp(blink * (1 - 0.5 * air))
    const lrx = lerp(-1.5, 0.2, lid)
    lids[0].rotation.x = lrx; lids[1].rotation.x = lrx
  }

  resetTo({})
  return { root, pose, resetTo, bounds: { height: 0.45, wingspan: 1.24 } }
}
