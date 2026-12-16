// Black bear — hand-sculpted low-poly rig (flat-shaded vertex-coloured meshes on
// an Object3D joint hierarchy). Faces +Z, paws on y = 0.
// pose() reads: speed (m/s), alert (0..1; values > 1 clamp), rest (0..1), look (0..1).
import { Sculpt, mesh, joint, clamp, lerp, smooth, cycle, pulse, legSwing, eyeball, eyelid, mixCol } from './animal-sculpt.js'

const TAU = Math.PI * 2
const C = {
  fur: 0x3a322f, furDark: 0x272120, furHi: 0x584a43, furWarm: 0x493c36, belly: 0x2a2322,
  chest: 0x6a5849, leg: 0x342d2b, paw: 0x282221,
  muzzle: 0x7b5f47, muzzleHi: 0x8f6f54, muzzleLo: 0x5a4435, chin: 0x987b60, bridge: 0x4c3a30,
  mouth: 0x241713, nose: 0x141110, brow: 0x463a35,
  claw: 0xb09c82, clawTip: 0x8d7a63,
  earIn: 0x3a2c27, iris: 0x6b4420, pupil: 0x080606, hi: 0xffffff
}

// Stations as [z, top, bottom, halfWidth] in body space (body pivot at y = 0.72).
const TORSO = [
  [-0.590, 0.090, -0.140, 0.085],
  [-0.560, 0.200, -0.235, 0.180],
  [-0.500, 0.262, -0.292, 0.238],
  [-0.400, 0.292, -0.322, 0.270],
  [-0.250, 0.300, -0.342, 0.283],
  [-0.080, 0.308, -0.346, 0.290],
  [0.080, 0.326, -0.336, 0.294],
  [0.210, 0.350, -0.318, 0.296],
  [0.300, 0.360, -0.296, 0.284],
  [0.380, 0.336, -0.266, 0.246],
  [0.450, 0.270, -0.228, 0.198],
  [0.510, 0.170, -0.180, 0.140]
]
const NECK = [
  [-0.16, -0.040, 0.228, 0.250],
  [-0.05, -0.008, 0.214, 0.230],
  [0.07, 0.040, 0.180, 0.192],
  [0.19, 0.085, 0.146, 0.156]
]
// Skull stations [z, top, bottom, hw] (head-local, scaled by HS)
const HS = 1.12
const SKULL = [
  [-0.140, 0.085, -0.090, 0.085],
  [-0.085, 0.138, -0.130, 0.142],
  [0.000, 0.165, -0.150, 0.178],
  [0.070, 0.155, -0.128, 0.166],
  [0.125, 0.122, -0.098, 0.134],
  [0.160, 0.062, -0.065, 0.100]
]
// Muzzle stations [z, top, bottom, hw]
const MUZZLE = [
  [0.100, 0.042, -0.098, 0.100],
  [0.165, 0.020, -0.100, 0.088],
  [0.225, 0.000, -0.096, 0.076],
  [0.272, -0.018, -0.086, 0.062]
]
const JAW = [
  [0.090, -0.100, 0.086, 0.026],
  [0.160, -0.104, 0.074, 0.024],
  [0.225, -0.104, 0.060, 0.021],
  [0.272, -0.094, 0.044, 0.016]
]
const tb = (arr, pow = 0.94) => arr.map(([z, top, bot, w]) => ({ c: [0, (top + bot) / 2, z], u: [w, 0, 0], v: [0, (top - bot) / 2, 0], pow }))

export function create(parent, opts = {}) {
  const root = joint(null, 0, 0, 0, 'bear')
  if (parent) parent.add(root)

  // ---- body ---------------------------------------------------------------
  const body = joint(root, 0, 0.72, -0.03, 'body')
  const sB = new Sculpt(11, 0.1)
  const torsoCol = (s, a) => {
    const up = Math.sin(a)
    if (up > 0.5) return s > 0.5 && s < 0.93 ? C.furHi : [0.07, 0.056, 0.05]
    if (up > 0.05) return s > 0.5 && s < 0.93 ? [0.085, 0.068, 0.06] : [0.05, 0.04, 0.035]
    if (up > -0.45) return C.furWarm
    return C.belly
  }
  sB.tube(tb(TORSO, 0.96), 12, torsoCol, { jitter: 0.11 })
  const torsoMesh = mesh(sB, body, 'torso')

  // ---- tail ---------------------------------------------------------------
  const tail = joint(body, 0, 0.085, -0.555, 'tail')
  const sT = new Sculpt(13, 0.09)
  sT.ball([0, -0.01, -0.05], [0.068, 0.074, 0.078], C.fur, { seg: 7, rings: 4 })
  mesh(sT, tail, 'tail')

  // ---- neck ---------------------------------------------------------------
  const neck = joint(body, 0, 0.10, 0.44, 'neck')
  const sN = new Sculpt(17, 0.1)
  sN.tube(NECK.map(([z, cy, w, h]) => ({ c: [0, cy, z], u: [w, 0, 0], v: [0, h, 0], pow: 0.95 })), 10,
    (s, a) => (Math.sin(a) < -0.2 ? C.furWarm : Math.sin(a) > 0.45 ? C.furHi : C.fur), { jitter: 0.1 })
  mesh(sN, neck, 'neck')

  // ---- head ---------------------------------------------------------------
  const head = joint(neck, 0, 0.105, 0.205, 'head')
  const sH = new Sculpt(23, 0.09)
  sH.push([0, 0, 0], [0, 0, 0], [HS, HS, HS])
  // skull with heavier jowls
  sH.tube(tb(SKULL, 0.9).map((st, i) => ({
    ...st,
    prof: (i >= 2 && i <= 4) ? (a) => 1 + 0.10 * Math.max(0, -Math.sin(a)) : null
  })), 10, (s, a) => (Math.sin(a) > 0.45 ? C.furHi : Math.sin(a) < -0.35 ? C.furWarm : C.fur), { jitter: 0.1 })
  // brown muzzle: tan bridge/sides, darker underside, blending into dark fur at the root
  sH.tube(tb(MUZZLE, 0.86), 8,
    (s, a) => {
      const up = Math.sin(a)
      const base = up > 0.45 ? C.muzzleHi : up > -0.15 ? C.muzzle : C.muzzleLo
      return s < 0.28 ? mixCol(C.furWarm, base, 0.35 + 0.65 * (s / 0.28)) : base
    }, { jitter: 0.075 })
  // nose pad (broad, slightly flattened)
  sH.ball([0, -0.036, 0.294], [0.058, 0.04, 0.03], C.nose, { axis: 'z', seg: 8, rings: 3, pow: 0.66, jitter: 0.03 })
  // lower jaw / pale chin
  sH.tube(tb(JAW, 0.82), 7, (s, a) => (Math.sin(a) > 0.25 ? C.muzzleLo : C.chin), { jitter: 0.06 })
  // mouth corners
  sH.mirrorX(() => sH.ball([0.066, -0.096, 0.205], [0.018, 0.013, 0.055], C.mouth, { axis: 'z', seg: 5, rings: 2, jitter: 0 }))
  // brows + eyes (mirrorX builds the -X copy, so eyeballs sit at x = -0.1*HS)
  sH.mirrorX(() => {
    sH.ball([0.08, 0.108, 0.112], [0.044, 0.02, 0.034], C.furHi, { seg: 7, rings: 3, jitter: 0.09 })
    sH.push([0.1, 0.062, 0.132], [0, 0.36, 0.04])
    eyeball(sH, 0.032, C.iris, C.pupil, { pupilS: 0.80, rings: 6, seg: 8, hs: 0.3 })
    sH.pop()
  })
  sH.pop()
  mesh(sH, head, 'head')

  // ears + eyelids
  const ears = [], lids = []
  for (const side of [1, -1]) {
    const ear = joint(head, side * 0.125 * HS, 0.112 * HS, -0.035 * HS, side > 0 ? 'earL' : 'earR')
    const sE = new Sculpt(29, 0.09)
    sE.push([0, 0, 0], [0, 0, 0], [HS, HS, HS])
    sE.ball([0, 0.04, 0], [0.092, 0.064, 0.032], C.fur, { seg: 8, rings: 4 })
    sE.ball([0, 0.04, 0.022], [0.058, 0.04, 0.02], C.earIn, { seg: 7, rings: 3, jitter: 0.04 })
    sE.ball([0, -0.018, 0.004], [0.06, 0.04, 0.048], C.fur, { seg: 6, rings: 3 })
    sE.pop()
    mesh(sE, ear, 'ear')
    ears.push(ear)

    const eyeJ = joint(head, side * 0.1 * HS, 0.062 * HS, 0.132 * HS, side > 0 ? 'eyeL' : 'eyeR')
    eyeJ.rotation.set(0, side * 0.36, side * 0.04)
    const lidJ = joint(eyeJ, 0, 0, 0, 'lid')
    const sL = new Sculpt(31, 0.06)
    eyelid(sL, 0.032 * HS, C.furDark, { grow: 1.13 })
    mesh(sL, lidJ, 'lid')
    lids.push(lidJ)
  }

  // ---- legs ---------------------------------------------------------------
  const legs = []
  function buildPaw(s, hind) {
    const L = hind ? 0.128 : 0.112, zc = hind ? 0.055 : 0.035, yc = hind ? -0.088 : -0.087
    s.ball([0, yc, zc], [hind ? 0.086 : 0.082, 0.048, L], C.paw, { axis: 'y', seg: 8, rings: 4, pow: 0.7, jitter: 0.09 })
    s.ball([0, -0.018, 0.0], [0.073, 0.058, 0.078], C.leg, { axis: 'y', seg: 7, rings: 3, pow: 0.85 })
    const tz = hind ? 0.152 : 0.12
    for (let i = 0; i < 5; i++) {
      const tx = (i - 2) * (hind ? 0.032 : 0.031)
      const fz = i === 0 || i === 4 ? 0.9 : 1
      s.ball([tx, -0.11, tz], [0.019, 0.026, 0.038 * fz], C.paw, { axis: 'z', seg: 5, rings: 2, jitter: 0.07 })
      s.spike([tx * 1.05, -0.106, tz + 0.026], [tx * 1.12, -0.126, tz + 0.082], 0.012, C.claw, { seg: 4, colTip: C.clawTip, jitter: 0.04, mid: 0.5, midR: 0.8 })
    }
  }
  function addLeg(side, front) {
    const x = side * (front ? 0.205 : 0.19)
    let upper, lower, paw
    if (front) {
      upper = joint(body, x, -0.085, 0.30, 'shoulder')
      const s = new Sculpt(side > 0 ? 37 : 41, 0.09)
      const st = [[0.045, 0.01, 0.118, 0.165], [-0.055, -0.006, 0.112, 0.15], [-0.155, -0.032, 0.096, 0.122], [-0.25, -0.055, 0.084, 0.098]]
      s.tube(st.map(([y, z, w, h]) => ({ c: [0, y, z], u: [w, 0, 0], v: [0, 0, h], pow: 0.94 })), 8,
        (t) => (t > 0.65 ? C.leg : (t < 0.35 ? C.fur : C.furWarm)), { jitter: 0.1 })
      mesh(s, upper, 'upperArm')
      lower = joint(upper, 0, -0.25, -0.055, 'elbow')
      const s2 = new Sculpt(side > 0 ? 43 : 47, 0.09)
      const st2 = [[0.03, 0.0, 0.088, 0.102], [-0.07, 0.012, 0.086, 0.097], [-0.17, 0.03, 0.076, 0.086], [-0.255, 0.04, 0.072, 0.084]]
      s2.tube(st2.map(([y, z, w, h]) => ({ c: [0, y, z], u: [w, 0, 0], v: [0, 0, h], pow: 0.94 })), 8,
        (t) => (t > 0.55 ? C.paw : C.leg), { jitter: 0.1 })
      mesh(s2, lower, 'forearm')
      paw = joint(lower, 0, -0.255, 0.04, 'wrist')
      const s3 = new Sculpt(side > 0 ? 53 : 59, 0.09)
      buildPaw(s3, false)
      mesh(s3, paw, 'paw')
    } else {
      upper = joint(body, x, -0.06, -0.385, 'hip')
      const s = new Sculpt(side > 0 ? 61 : 67, 0.09)
      const st = [[0.055, -0.015, 0.115, 0.175], [-0.04, 0.025, 0.136, 0.19], [-0.125, 0.062, 0.118, 0.152], [-0.205, 0.098, 0.09, 0.106]]
      s.tube(st.map(([y, z, w, h]) => ({ c: [0, y, z], u: [w, 0, 0], v: [0, 0, h], pow: 0.94 })), 8,
        (t, a) => (t < 0.4 ? C.fur : t < 0.75 ? C.furWarm : C.leg), { jitter: 0.1 })
      mesh(s, upper, 'thigh')
      lower = joint(upper, 0, -0.205, 0.098, 'knee')
      const s2 = new Sculpt(side > 0 ? 71 : 73, 0.09)
      const st2 = [[0.03, -0.005, 0.09, 0.104], [-0.07, -0.03, 0.082, 0.092], [-0.19, -0.068, 0.07, 0.078], [-0.325, -0.108, 0.064, 0.07]]
      s2.tube(st2.map(([y, z, w, h]) => ({ c: [0, y, z], u: [w, 0, 0], v: [0, 0, h], pow: 0.94 })), 8,
        (t, a) => (t > 0.5 ? C.paw : C.leg), { jitter: 0.1 })
      mesh(s2, lower, 'shin')
      paw = joint(lower, 0, -0.325, -0.108, 'ankle')
      const s3 = new Sculpt(side > 0 ? 79 : 83, 0.09)
      buildPaw(s3, true)
      mesh(s3, paw, 'hindPaw')
    }
    legs.push({ side, front, upper, lower, paw, wOff: front ? (side > 0 ? 0.25 : 0.75) : (side > 0 ? 0.0 : 0.5), rOff: front ? (side > 0 ? 0.46 : 0.56) : (side > 0 ? 0.0 : 0.10) })
  }
  for (const side of [1, -1]) { addLeg(side, true); addLeg(side, false) }

  // ---- animation state ----------------------------------------------------
  let distW = 0, distR = 0, alertS = 0, restS = 0, lookS = 0, moveS = 0, runS = 0

  function resetTo(st = {}) {
    distW = 0; distR = 0
    const a = clamp(st.alert || 0)
    alertS = a; restS = clamp(st.rest || 0) * (1 - a); lookS = clamp(st.look || 0)
    const sp = Math.max(0, st.speed || 0)
    moveS = smooth(0.06, 0.45, sp); runS = smooth(1.5, 2.9, sp)
  }

  const RUN_Y = [[0.0, 0.02], [0.16, 0.008], [0.34, 0.082], [0.5, 0.04], [0.66, -0.01], [0.84, 0.09], [0.95, 0.055]]
  const RUN_RX = [[0.0, -0.03], [0.2, -0.125], [0.42, -0.01], [0.62, 0.115], [0.82, 0.07], [0.94, -0.01]]

  function pose(state = {}, t = 0, dt = 0) {
    dt = dt > 0.1 ? 0.1 : (dt > 0 ? dt : 0)
    const speed = Math.max(0, state.speed || 0)
    const aT = clamp(state.alert || 0), rT = clamp(state.rest || 0) * (1 - aT), lT = clamp(state.look || 0)
    const k = dt > 0 ? 1 - Math.exp(-dt * 7) : 0
    alertS += (aT - alertS) * k; restS += (rT - restS) * k; lookS += (lT - lookS) * k
    const moveT = smooth(0.06, 0.45, speed), runT = smooth(1.5, 2.9, speed)
    moveS += (moveT - moveS) * k; runS += (runT - runS) * k
    distW += speed * dt / 2.0
    distR += speed * dt / 3.25
    const pw = distW, pr = distR, cw = TAU * pw, cr = TAU * pr
    const walkW = moveS * (1 - runS), runW = moveS * runS, idleW = 1 - moveS
    const restW = restS * idleW, alertW = alertS * (1 - 0.45 * moveS), lookW = lookS * idleW
    const crouchD = restW * 0.048

    // --- body ---
    const br = Math.sin(t * 1.3)
    const ws = Math.sin(t * 0.43)
    let bx = 0.022 * ws * idleW, by = 0.005 * br * idleW
    let rx = 0, ry = 0, rz = 0.018 * ws * idleW
    by += walkW * (0.006 - 0.012 * Math.cos(2 * cw - 0.5))
    bx += walkW * 0.032 * Math.sin(cw + 0.55)
    rz += walkW * 0.055 * Math.sin(cw + 0.55)
    ry += walkW * 0.035 * Math.sin(cw + 0.1)
    rx += walkW * 0.012 * Math.sin(2 * cw)
    let runPitch = 0
    if (runW > 0.0001) {
      runPitch = cycle(RUN_RX, pr)
      by += runW * cycle(RUN_Y, pr)
      rx += runW * runPitch
      rz += runW * 0.028 * Math.sin(cr + 0.3)
      ry += runW * 0.04 * Math.sin(cr + 0.5)
      bx += runW * 0.02 * Math.sin(cr + 0.3)
    }
    by += -crouchD + 0.004 * alertW + 0.003 * lookW
    rx += 0.035 * restW - 0.022 * alertW
    body.position.set(bx, 0.72 + by, -0.03)
    body.rotation.set(rx, ry, rz)
    const bs = 1 + 0.022 * br
    torsoMesh.scale.set(1 + 0.010 * br, bs, 1 + 0.007 * br)

    // --- legs ---
    for (const leg of legs) {
      let up = 0, lo = 0, pw0 = 0
      if (walkW > 0.0001) {
        const [sw, lift] = legSwing(pw + leg.wOff, 0.62)
        const A = leg.front ? 0.34 : 0.31
        up += walkW * (A * sw + 0.02)
        lo += walkW * ((leg.front ? 0.86 : 0.62) * lift + 0.12 * Math.max(0, sw))
        pw0 += -walkW * (A * sw + 0.02 + (leg.front ? 0.86 : 0.62) * lift) * 0.82
      }
      if (runW > 0.0001) {
        const [sw, lift] = legSwing(pr + leg.rOff, 0.32)
        const A = leg.front ? 0.70 : 0.72
        const K = leg.front ? 0.98 : 0.9
        const u = A * sw - (leg.front ? 0.10 : 0.14)
        const l = K * lift + 0.16 * Math.max(0, sw)
        up += runW * u; lo += runW * l; pw0 += -runW * (u + l) * 0.78
      }
      if (leg.front) {
        up += 5.5 * crouchD - 0.015 * alertW
        lo += -11.4 * crouchD + 0.01 * alertW
        pw0 += 5.9 * crouchD - 0.005 * alertW
      } else {
        up += -3.2 * crouchD - 0.01 * alertW
        lo += 6.1 * crouchD + 0.01 * alertW
        pw0 += -2.9 * crouchD
      }
      leg.upper.rotation.x = up
      leg.lower.rotation.x = lo
      leg.paw.rotation.x = pw0
    }

    // --- neck + head ---
    const scan = Math.sin(t * 0.35 + 0.4) + 0.45 * Math.sin(t * 0.83 + 1.7)
    let nrx = 0.028 * br, nry = 0.04 * scan * idleW, nrz = 0
    let hrx = 0.035 * Math.sin(t * 0.78 + 0.5) * idleW, hry = 0.16 * scan * idleW, hrz = 0.03 * Math.sin(t * 0.31) * idleW
    nrx += walkW * (-0.02 + 0.035 * Math.sin(2 * cw + 0.7))
    nry += walkW * (-0.4 * 0.035 * Math.sin(cw + 0.1))
    hrx += walkW * (0.025 * Math.sin(2 * cw + 1.6)) - walkW * 0.012
    hry += walkW * (-0.6 * 0.035 * Math.sin(cw + 0.1)) + walkW * 0.05 * Math.sin(cw + 0.4)
    nrx += runW * (0.22 - 0.5 * runPitch)
    hrx += runW * (-0.22 + 0.05 * Math.sin(2 * cr)) + 0.04 * alertW * runW
    nry += runW * (-0.4 * 0.04 * Math.sin(cr + 0.5))
    hry += runW * (-0.5 * 0.04 * Math.sin(cr + 0.5))
    nrx += -0.16 * lookW; hrx += -0.10 * lookW
    hry += lookW * 0.28 * Math.sin(t * 0.55 + 0.2); nry += lookW * 0.12 * Math.sin(t * 0.55 + 0.2)
    hrz += lookW * 0.07 * Math.sin(t * 0.4 + 1.0)
    nrx += -0.30 * alertW + 0.05 * Math.sin(t * 2.4) * alertW
    hrx += -0.08 * alertW - 0.07 * Math.sin(t * 2.4 + 0.6) * alertW
    nry += alertW * 0.22 * Math.sin(t * 0.7 + 0.3)
    hry += alertW * 0.26 * Math.sin(t * 0.7 + 0.2)
    nrx += restW * 0.92 + restW * 0.05 * Math.sin(t * 1.9)
    hrx += restW * 0.20 + restW * 0.07 * Math.sin(t * 2.3 + 0.8)
    nry += restW * 0.16 * Math.sin(t * 0.55)
    hry += restW * 0.26 * Math.sin(t * 0.55 + 0.3) + restW * 0.06 * Math.sin(t * 1.4)
    neck.rotation.set(nrx, nry, nrz)
    head.rotation.set(hrx, hry, hrz)

    // --- ears ---
    const twL = pulse(3.7, t, 0.9, 0.3) + 0.7 * pulse(7.3, t, 2.2, 0.24)
    const twR = pulse(4.3, t, 1.7, 0.28) + 0.7 * pulse(8.9, t, 0.4, 0.22)
    const perk = clamp(alertW + lookW * 0.7 + 0.15 * idleW, 0, 1)
    for (let i = 0; i < 2; i++) {
      const sd = i === 0 ? 1 : -1, tw = i === 0 ? twL : twR
      const e = ears[i]
      e.rotation.z = sd * (-0.26 + 0.22 * perk - 0.26 * runW - 0.20 * restW - 0.14 * tw)
      e.rotation.x = -0.04 - 0.08 * perk - 0.45 * runW - 0.12 * restW - 0.28 * tw + 0.04 * Math.sin(t * 1.3 + i) * idleW
      e.rotation.y = sd * 0.05 + sd * 0.22 * tw
    }

    // --- eyelids ---
    const blink = Math.max(pulse(3.9, t, 1.4, 0.18), 0.9 * pulse(9.3, t, 3.1, 0.16))
    const lid = clamp(blink + 0.42 * restW + 0.10 * runW)
    const lrx = lerp(-1.55, 0.18, lid)
    lids[0].rotation.x = lrx; lids[1].rotation.x = lrx

    // --- tail ---
    tail.rotation.y = idleW * 0.22 * Math.sin(t * 0.9) + walkW * 0.22 * Math.sin(cw + 0.6) + runW * 0.25 * Math.sin(cr + 0.3)
    tail.rotation.x = 0.04 * Math.sin(t * 1.1) + 0.18 * restW - 0.10 * runW + 0.10 * perk * Math.sin(t * 2.2)
  }

  resetTo({})
  return { root, pose, resetTo, bounds: { length: 1.72, shoulder: 1.08 } }
}
