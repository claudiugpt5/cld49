// Snowshoe hare (winter coat) — hand-sculpted low-poly rig on an Object3D joint hierarchy.
// Faces +Z, feet on y = 0. pose() reads: speed (m/s), alert (0..1; >1 clamps), rest (0..1),
// look (0..1), grazing (0..1).
import { Sculpt, mesh, joint, clamp, lerp, smooth, cycle, pulse, frac, eyeball, eyelid, ik2 } from './animal-sculpt.js'

const TAU = Math.PI * 2
const C = {
  white: 0xe8ecef, whiteHi: 0xf2f4f5, back: 0xaabdcf, backHi: 0xc0d1df, shade: 0xbccddd, belly: 0xd3dde7,
  grey: 0xa4b3c0, earIn: 0xd9d3d8, earInTip: 0x211e22, earTip: 0x1c1a1e, earBack: 0xeef1f3, earBackSh: 0xb2c4d5,
  nose: 0x4f3f46, mouth: 0x3b3136, eyeRing: 0x9fb0bf, iris: 0x3a2212, pupil: 0x060505, hi: 0xffffff,
  claw: 0x8d8883, paw: 0xe3e8ec, pawSh: 0xc9d4de
}

// Torso stations in body space (body pivot world y = 0.165, z = -0.06): [z, top, bottom, hw]
const TORSO = [
  [-0.075, 0.040, -0.050, 0.040],
  [-0.055, 0.088, -0.068, 0.072],
  [-0.010, 0.107, -0.087, 0.090],
  [0.045, 0.106, -0.086, 0.088],
  [0.100, 0.100, -0.080, 0.082],
  [0.155, 0.097, -0.066, 0.080],
  [0.195, 0.086, -0.040, 0.070],
  [0.225, 0.060, -0.012, 0.048]
]
const tb = (arr, pow = 0.95) => arr.map(([z, top, bot, w]) => ({ c: [0, (top + bot) / 2, z], u: [w, 0, 0], v: [0, (top - bot) / 2, 0], pow }))

export function create(parent, opts = {}) {
  const root = joint(null, 0, 0, 0, 'hare')
  if (parent) parent.add(root)

  // ---- body / torso -------------------------------------------------------
  const body = joint(root, 0, 0.165, -0.06, 'body')
  const sB = new Sculpt(101, 0.065)
  const torsoCol = (s, a) => {
    const up = Math.sin(a)
    if (up > 0.55) return s > 0.25 && s < 0.78 ? C.back : C.backHi
    if (up > 0.15) return up > 0.35 ? C.shade : C.white
    if (up > -0.4) return C.white
    return C.belly
  }
  sB.tube(tb(TORSO, 0.96), 10, torsoCol, { jitter: 0.07 })
  const torsoMesh = mesh(sB, body, 'torso')

  // ---- tail puff ------------------------------------------------------------
  const tail = joint(body, 0, 0.045, -0.07, 'tail')
  const sT = new Sculpt(103, 0.05)
  sT.ball([0, 0.008, -0.032], [0.05, 0.052, 0.054], C.whiteHi, { seg: 6, rings: 3, pow: 0.95 })
  mesh(sT, tail, 'tail')

  // ---- neck + head ----------------------------------------------------------
  const neck = joint(body, 0, 0.078, 0.185, 'neck')
  const sN = new Sculpt(107, 0.06)
  sN.tube([
    { c: [0, -0.035, -0.045], u: [0.066, 0, 0], v: [0, 0.072, 0] },
    { c: [0, 0.0, 0.01], u: [0.056, 0, 0], v: [0, 0.06, 0] },
    { c: [0, 0.035, 0.065], u: [0.046, 0, 0], v: [0, 0.048, 0] }
  ], 8, (s, a) => (Math.sin(a) < -0.2 ? C.white : Math.sin(a) > 0.4 ? C.shade : C.white), { jitter: 0.055 })
  mesh(sN, neck, 'neck')

  const head = joint(neck, 0, 0.045, 0.075, 'head')
  const sH = new Sculpt(109, 0.055)
  const SK = [
    [-0.078, 0.026, -0.036, 0.028],
    [-0.040, 0.056, -0.054, 0.048],
    [0.010, 0.062, -0.06, 0.056],
    [0.055, 0.048, -0.052, 0.048],
    [0.095, 0.024, -0.040, 0.034],
    [0.125, 0.002, -0.028, 0.022]
  ]
  sH.tube(tb(SK, 0.92).map((st, i) => ({
    ...st, prof: (i >= 2 && i <= 3) ? (a) => 1 + 0.14 * Math.max(0, -Math.sin(a)) : null
  })), 9, (s, a) => { const up = Math.sin(a); return up > 0.45 ? C.backHi : up < -0.35 ? C.belly : C.white }, { jitter: 0.055 })
  // nose pad + mouth
  sH.ball([0, -0.006, 0.128], [0.021, 0.017, 0.014], C.nose, { axis: 'z', seg: 6, rings: 3, pow: 0.8, jitter: 0.03 })
  sH.ball([0, -0.027, 0.112], [0.017, 0.007, 0.022], C.mouth, { axis: 'z', seg: 5, rings: 2, jitter: 0 })
  // eyes with a grey-blue socket ring (hare eyes sit high and to the side)
  sH.mirrorX(() => {
    sH.ball([0.038, 0.022, 0.037], [0.027, 0.025, 0.018], C.eyeRing, { axis: 'z', seg: 6, rings: 2, jitter: 0.04 })
    sH.push([0.044, 0.022, 0.043], [0, 0.62, 0.05])
    eyeball(sH, 0.0185, C.iris, C.pupil, { pupilS: 0.74, rings: 5, seg: 6, hs: 0.32 })
    sH.pop()
  })
  mesh(sH, head, 'head')

  // ears: two-segment leaf blades with black tips
  const ears = [], earTips = []
  const EAR_L = 0.114, EAR_U = 0.070
  for (const side of [1, -1]) {
    const eb = joint(head, side * 0.03, 0.05, -0.014, side > 0 ? 'earL' : 'earR')
    const sE = new Sculpt(side > 0 ? 113 : 127, 0.05)
    sE.leaf({
      len: EAR_L, w: 0.06, thick: 0.024, baseW: 0.42, tipW: 0.92, tipPow: 2.2,
      segs: [0, 0.5, 1], cols: [C.earIn, C.earIn], back: [C.earBack, C.earBackSh], bend: -0.008, jitter: 0.05
    })
    mesh(sE, eb, 'earLower')
    ears.push(eb)
    const et = joint(eb, 0, EAR_L, 0, side > 0 ? 'earTipL' : 'earTipR')
    const sE2 = new Sculpt(side > 0 ? 131 : 137, 0.045)
    sE2.leaf({
      len: EAR_U, w: 0.056, thick: 0.02, baseW: 0.94, tipW: 0.06, tipPow: 1.25,
      segs: [0, 0.46, 0.74, 1], cols: [C.earIn, C.earIn, C.earInTip], back: [C.earBackSh, C.earTip, C.earTip], bend: -0.012, jitter: 0.05
    })
    mesh(sE2, et, 'earUpper')
    earTips.push(et)
  }

  // eyelids (separate meshes so they can blink)
  const lids = []
  for (const side of [1, -1]) {
    const eyeJ = joint(head, side * 0.041, 0.022, 0.045, side > 0 ? 'eyeL' : 'eyeR')
    eyeJ.rotation.set(0, side * 0.62, side * 0.05)
    const lidJ = joint(eyeJ, 0, 0, 0, 'lid')
    const sL = new Sculpt(side > 0 ? 139 : 149, 0.04)
    eyelid(sL, 0.0185, C.grey, { grow: 1.14, back: 1.45, seg: 6 })
    mesh(sL, lidJ, 'lid')
    lids.push(lidJ)
  }

  // ---- legs -----------------------------------------------------------------
  const legs = []
  function addFront(side) {
    const x = side * 0.048
    const shoulder = joint(body, x, -0.022, 0.165, 'shoulder')
    const s = new Sculpt(side > 0 ? 151 : 157, 0.055)
    s.tube([
      { c: [0, 0.03, 0.004], u: [0.036, 0, 0], v: [0, 0, 0.048], col: C.white },
      { c: [0, -0.015, -0.004], u: [0.034, 0, 0], v: [0, 0, 0.044], col: C.white },
      { c: [0, -0.058, -0.014], u: [0.026, 0, 0], v: [0, 0, 0.032], col: C.shade }
    ], 6, C.white, { jitter: 0.055 })
    mesh(s, shoulder, 'upperArm')
    const elbow = joint(shoulder, 0, -0.058, -0.014, 'elbow')
    const s2 = new Sculpt(side > 0 ? 163 : 167, 0.055)
    s2.tube([
      { c: [0, 0.016, -0.004], u: [0.03, 0, 0], v: [0, 0, 0.036], col: C.white },
      { c: [0, -0.025, 0.006], u: [0.026, 0, 0], v: [0, 0, 0.031], col: C.white },
      { c: [0, -0.062, 0.018], u: [0.023, 0, 0], v: [0, 0, 0.028], col: C.shade }
    ], 6, C.white, { jitter: 0.055 })
    mesh(s2, elbow, 'forearm')
    const wrist = joint(elbow, 0, -0.062, 0.018, 'wrist')
    const s3 = new Sculpt(side > 0 ? 173 : 179, 0.055)
    s3.ball([0, -0.008, 0.022], [0.027, 0.017, 0.046], C.paw, { axis: 'y', seg: 6, rings: 2, pow: 0.78, jitter: 0.05 })
    for (const tx of [-0.012, 0.012]) {
      s3.ball([tx, -0.007, 0.058], [0.012, 0.012, 0.02], C.pawSh, { axis: 'z', seg: 4, rings: 2, jitter: 0.05 })
      s3.spike([tx, -0.008, 0.072], [tx, -0.018, 0.092], 0.006, C.claw, { seg: 3, jitter: 0.03 })
    }
    mesh(s3, wrist, 'paw')
    legs.push({ front: true, side, upper: shoulder, lower: elbow, paw: wrist, off: side > 0 ? 0 : 0.03 })
  }
  function addHind(side) {
    const x = side * 0.058
    const hip = joint(body, x, -0.02, -0.03, 'hip')
    const s = new Sculpt(side > 0 ? 181 : 191, 0.055)
    s.tube([
      { c: [0.0, 0.05, -0.012], u: [0.046, 0, 0], v: [0, 0, 0.07], col: C.white },
      { c: [0.002, 0.005, 0.022], u: [0.05, 0, 0], v: [0, 0, 0.076], col: C.white },
      { c: [0.004, -0.034, 0.05], u: [0.044, 0, 0], v: [0, 0, 0.06], col: C.white },
      { c: [0.004, -0.062, 0.068], u: [0.032, 0, 0], v: [0, 0, 0.04], col: C.shade }
    ], 7, C.white, { jitter: 0.055 })
    mesh(s, hip, 'thigh')
    const knee = joint(hip, 0.004, -0.062, 0.068, 'knee')
    const s2 = new Sculpt(side > 0 ? 193 : 197, 0.055)
    s2.tube([
      { c: [0, 0.012, 0.006], u: [0.032, 0, 0], v: [0, 0, 0.044], col: C.white },
      { c: [0, -0.016, -0.028], u: [0.027, 0, 0], v: [0, 0, 0.036], col: C.shade },
      { c: [0, -0.048, -0.076], u: [0.022, 0, 0], v: [0, 0, 0.03], col: C.shade }
    ], 6, C.white, { jitter: 0.055 })
    mesh(s2, knee, 'shin')
    const ankle = joint(knee, 0, -0.048, -0.078, 'ankle')
    const s3 = new Sculpt(side > 0 ? 199 : 211, 0.05)
    s3.ball([0, 0.0, 0.01], [0.028, 0.03, 0.04], C.shade, { axis: 'y', seg: 5, rings: 2, jitter: 0.05 })
    // long snowshoe foot
    s3.ball([0, -0.016, 0.085], [0.036, 0.019, 0.112], C.paw, { axis: 'y', seg: 7, rings: 2, pow: 0.72, jitter: 0.05 })
    for (const tx of [-0.021, 0, 0.021]) {
      s3.ball([tx, -0.015, 0.17], [0.014, 0.015, 0.034], C.pawSh, { axis: 'z', seg: 4, rings: 2, jitter: 0.05 })
      s3.spike([tx, -0.016, 0.198], [tx, -0.028, 0.226], 0.007, C.claw, { seg: 3, jitter: 0.03 })
    }
    mesh(s3, ankle, 'hindFoot')
    legs.push({ front: false, side, upper: hip, lower: knee, paw: ankle, off: side > 0 ? 0 : 0.03 })
  }
  for (const side of [1, -1]) { addFront(side); addHind(side) }

  // ---- animation state --------------------------------------------------------
  let dist = 0, alertS = 0, restS = 0, lookS = 0, grazeS = 0, moveS = 0, runS = 0

  function resetTo(st = {}) {
    dist = 0
    const a = clamp(st.alert || 0)
    alertS = a; restS = clamp(st.rest || 0) * (1 - a); lookS = clamp(st.look || 0); grazeS = clamp(st.grazing || 0)
    const sp = Math.max(0, st.speed || 0)
    moveS = smooth(0.06, 0.5, sp); runS = smooth(1.5, 2.8, sp)
  }

  // Hop / gallop curves. Phase p = 0 at hind-foot touchdown; hind stance [0.94..1.22], front stance [0.80..0.96].
  const BODY_Y = [[0.0, -0.04], [0.12, -0.03], [0.22, 0.0], [0.34, 0.065], [0.48, 0.09], [0.62, 0.06], [0.76, -0.005], [0.84, -0.03], [0.93, -0.04]]
  const BODY_RX = [[0.0, 0.08], [0.10, -0.10], [0.20, -0.26], [0.42, -0.12], [0.64, 0.03], [0.82, 0.16], [0.93, 0.12]]
  // Airborne ankle targets relative to the hip/shoulder joint (body frame) + world foot pitch.
  const HIND_SY = [[0.0, 0.04], [0.22, 0.04], [0.28, 0.045], [0.34, 0.05], [0.46, 0.035], [0.60, 0.015], [0.72, 0.0], [0.80, -0.02], [0.88, -0.042], [0.94, -0.062]]
  const HIND_SZ = [[0.0, -0.025], [0.22, -0.023], [0.30, -0.055], [0.42, -0.075], [0.56, -0.055], [0.68, -0.01], [0.78, 0.045], [0.87, 0.095], [0.94, 0.124]]
  const HIND_FW = [[0.0, 1.9], [0.22, 0.9], [0.29, 1.9], [0.40, 2.9], [0.55, 2.9], [0.63, 1.6], [0.70, 0.5], [0.78, 0.15], [0.86, 0.05], [0.94, 0.0]]
  const FRONT_SY = [[0.0, -0.044], [0.10, -0.025], [0.30, -0.02], [0.50, -0.045], [0.68, -0.075], [0.80, -0.066], [0.96, -0.052]]
  const FRONT_SZ = [[0.0, -0.02], [0.10, 0.035], [0.30, 0.045], [0.50, 0.085], [0.68, 0.08], [0.80, 0.079], [0.96, -0.06]]
  const FRONT_FW = [[0.0, 0.5], [0.10, 0.7], [0.30, 0.3], [0.50, -0.15], [0.68, -0.1], [0.80, 0.0], [0.96, 0.3]]

  function pose(state = {}, t = 0, dt = 0) {
    dt = dt > 0.1 ? 0.1 : (dt > 0 ? dt : 0)
    const speed = Math.max(0, state.speed || 0)
    const aT = clamp(state.alert || 0), rT = clamp(state.rest || 0), lT = clamp(state.look || 0), gT = clamp(state.grazing || 0)
    const k = dt > 0 ? 1 - Math.exp(-dt * 9) : 0
    alertS += (aT - alertS) * k; restS += (rT - restS) * k; lookS += (lT - lookS) * k; grazeS += (gT - grazeS) * k
    const moveT = smooth(0.06, 0.5, speed), runT = smooth(1.5, 2.8, speed)
    moveS += (moveT - moveS) * k; runS += (runT - runS) * k
    const stride = 0.86 + 0.70 * runS
    dist += speed * dt / stride
    const p = dist
    const moveW = moveS, runW = runS, idleW = 1 - moveW
    const alertW = alertS * (1 - 0.3 * moveW), lookW = lookS * idleW
    const restW = restS * (1 - alertS) * idleW
    const grazeW = grazeS * (1 - alertS) * (1 - restS) * idleW
    const uprightW = idleW * (1 - clamp(grazeW + restW, 0, 1))
    const alertPose = alertW * uprightW

    // ---------------- body ----------------
    const br = Math.sin(t * 2.1)
    let by = 0.165, bz = -0.06, bx = 0, brx = 0, bry = 0, brz = 0
    // upright: torso swings up around the haunch, rump settles on the ground
    by += uprightW * (-0.043 + 0.004 * br) + alertPose * 0.006
    bz += uprightW * 0.02
    brx += uprightW * -0.72 - alertPose * 0.04
    brz += uprightW * 0.03 * Math.sin(t * 0.6) * (1 - alertW) + idleW * 0.02 * Math.sin(t * 0.5 + 1)
    bx += idleW * 0.006 * Math.sin(t * 0.5 + 1)
    // grazing: weight slightly forward
    brx += grazeW * 0.04
    // rest: crouched loaf on all fours
    by += restW * -0.035
    brx += restW * 0.05 + 0.012 * br * restW
    // hop / gallop
    let hopPitch = 0
    if (moveW > 0.0001) {
      hopPitch = cycle(BODY_RX, p) * (1 + 0.35 * runW)
      by += moveW * cycle(BODY_Y, p) * (1 + 0.5 * runW)
      brx += moveW * hopPitch
      bz += moveW * -0.012 * runW
    }
    body.position.set(bx, by, bz)
    body.rotation.set(brx, bry, brz)
    const bs = 1 + 0.02 * br * (0.4 + 0.6 * idleW)
    torsoMesh.scale.set(1 + 0.008 * br, bs, 1 + 0.012 * br)

    // ---------------- legs ----------------
    const cB = Math.cos(brx), sB = Math.sin(brx)
    const hindDur = 0.28 - 0.08 * runW, hindReach = stride * hindDur * 0.5
    const frontDur = 0.16 - 0.04 * runW, frontReach = stride * frontDur * 0.5 * 0.92
    for (let li = 0; li < legs.length; li++) {
      const leg = legs[li]
      let up = 0, lo = 0, pw = 0
      if (leg.front) {
        // upright: forepaws tucked against the chest
        up += uprightW * -0.28; lo += uprightW * 1.05; pw += uprightW * -0.42
        // grazing: small elbow give so the paws stay planted under the lowered chest
        up += grazeW * 0.30; lo += grazeW * -0.62; pw += grazeW * 0.32
        // rest: folded under
        up += restW * 5.0 * 0.035; lo += restW * -10.2 * 0.035; pw += restW * 5.2 * 0.035
        if (moveW > 0.0001) {
          const q = p + leg.off * (1 - 0.6 * runW)
          const u = frac(q - 0.80), inSt = u < frontDur
          // airborne target (body frame, relative to shoulder joint)
          let Ty = cycle(FRONT_SY, q) * (1 + 0.08 * runW), Tz = cycle(FRONT_SZ, q) * (1 + 0.08 * runW)
          let fw = cycle(FRONT_FW, q)
          let b = 0, fwSt = 0
          if (inSt) {
            const s = u / frontDur
            const zw = 0.10 + frontReach * (1 - 2 * s), yw = 0.023
            // stance target in body frame relative to the shoulder joint (-0.022, 0.165)
            const dyw = yw - by, dzw = zw - bz
            const TyS = dyw * cB + dzw * sB + 0.022, TzS = -dyw * sB + dzw * cB - 0.165
            b = smooth(0, 0.06, u) * (1 - smooth(frontDur - 0.05, frontDur, u))
            Ty = lerp(Ty, TyS, b); Tz = lerp(Tz, TzS, b); fw = lerp(fw, fwSt, b)
          }
          const ik = ik2(-0.058, -0.014, -0.062, 0.018, Ty, Tz)
          const uA = ik[0], lA = ik[1]
          up += moveW * uA; lo += moveW * lA
          pw += moveW * (fw - brx - uA - lA)
        }
      } else {
        // upright: sitting on haunches, long feet flat and forward
        up += uprightW * -1.17; lo += uprightW * 0.30; pw += uprightW * 1.59
        // rest: folded under
        up += restW * -3.4 * 0.035; lo += restW * 6.6 * 0.035; pw += restW * -3.2 * 0.035
        if (moveW > 0.0001) {
          const q = p + leg.off * (1 - 0.6 * runW)
          const u = frac(q - 0.94), inSt = u < hindDur
          let Ty = cycle(HIND_SY, q) * (1 + 0.12 * runW), Tz = cycle(HIND_SZ, q) * (1 + 0.12 * runW)
          let fw = cycle(HIND_FW, q)
          let b = 0, fwSt = 0
          if (inSt) {
            const s = u / hindDur
            const phi = 0.9 * smooth(0.68, 1, s) * (1 + 0.15 * runW)
            const cp = Math.cos(phi), sp = Math.sin(phi)
            const yw = 0.035 * cp + 0.19 * sp
            const zw = 0.095 + hindReach * (1 - 2 * s) + 0.035 * sp - 0.19 * cp
            // stance target in body frame relative to the hip joint (-0.02, -0.03)
            const dyw = yw - by, dzw = zw - bz
            const TyS = dyw * cB + dzw * sB + 0.02, TzS = -dyw * sB + dzw * cB + 0.03
            fwSt = phi
            b = smooth(0, 0.07, u) * (1 - smooth(hindDur - 0.06, hindDur, u))
            Ty = lerp(Ty, TyS, b); Tz = lerp(Tz, TzS, b); fw = lerp(fw, fwSt, b)
          }
          const ik = ik2(-0.062, 0.068, -0.048, -0.078, Ty, Tz)
          const uA = ik[0], lA = ik[1]
          up += moveW * uA; lo += moveW * lA
          pw += moveW * (fw - brx - uA - lA)
        }
      }
      leg.upper.rotation.x = up
      leg.lower.rotation.x = lo
      leg.paw.rotation.x = pw
    }

    // ---------------- neck / head ----------------
    let nrx = 0.02 * br * idleW, nry = 0, nrz = 0
    let hrx = 0, hry = 0, hrz = 0
    // upright: neck lifts the head up over the chest
    nrx += uprightW * 0.28 + alertPose * 0.07
    hrx += uprightW * 0.04 - alertPose * 0.09
    // idle scanning + nose twitch
    const scan = Math.sin(t * 0.5 + 0.3) + 0.5 * Math.sin(t * 1.13 + 2.0)
    hry += idleW * 0.22 * scan * (1 - 0.75 * alertW)
    nry += idleW * 0.08 * scan * (1 - 0.75 * alertW)
    hrz += idleW * 0.05 * Math.sin(t * 0.37 + 1.2) * (1 - 0.6 * alertW)
    const ntBurst = 0.35 + 0.65 * Math.max(0, Math.sin(t * (2.4 + 1.6 * alertW) + 0.6))
    const nt = Math.sin(t * (34 + 8 * alertW)) * ntBurst * idleW * (1 - 0.5 * restW)
    hrx += 0.014 * nt * (1.0 + 0.8 * uprightW)
    hry += 0.006 * nt
    // look: face toward the viewer, ears up
    nrx += lookW * -0.06; hrx += lookW * -0.04
    hry += lookW * 0.10 * Math.sin(t * 0.7) * (1 - 0.6 * alertW)
    // grazing: nose down to the snow, nibbling
    const nib = Math.sin(t * 13) * 0.035 + Math.sin(t * 7.3 + 1) * 0.03
    nrx += grazeW * (0.98 + 0.06 * Math.sin(t * 1.7))
    hrx += grazeW * (0.56 + nib)
    hry += grazeW * (0.16 * Math.sin(t * 0.9) + 0.05 * Math.sin(t * 4.3))
    // rest: head tucked low and forward
    nrx += restW * 0.42 + restW * 0.025 * br
    hrx += restW * 0.20
    hry += restW * 0.10 * Math.sin(t * 0.4)
    // hop / gallop: stabilise the head against body pitch
    if (moveW > 0.0001) {
      const stab = -hopPitch * 0.80
      nrx += moveW * (stab * 0.55 + 0.06 + 0.04 * runW)
      hrx += moveW * (stab * 0.45 - 0.02 + 0.03 * Math.sin(TAU * 2 * p))
      hry += moveW * 0.04 * Math.sin(TAU * p + 0.5)
    }
    neck.rotation.set(nrx, nry, nrz)
    head.rotation.set(hrx, hry, hrz)

    // ---------------- ears ----------------
    const fkL = pulse(3.3, t, 0.6, 0.28) + 0.7 * pulse(7.1, t, 2.0, 0.24)
    const fkR = pulse(3.9, t, 1.9, 0.26) + 0.7 * pulse(8.3, t, 0.3, 0.22)
    // head world pitch, so folded ears lie along the back instead of sticking up
    const laidMove = moveW * (0.78 + 0.35 * runW)
    const fwd = clamp(alertW + lookW * 0.6) * (1 - 0.3 * moveW)
    for (let i = 0; i < 2; i++) {
      const sd = i === 0 ? 1 : -1, fk = i === 0 ? fkL : fkR
      const slow = Math.sin(t * (0.62 + 0.11 * i) + i * 2.4)
      const e = ears[i], tip = earTips[i]
      e.rotation.z = sd * (-0.20 - 0.10 * uprightW - 0.08 * laidMove + 0.02 * fwd - 0.20 * fk + 0.10 * restW)
      e.rotation.x = -0.10 - 0.05 * uprightW - laidMove * 1.25 - restW * 1.95 - 0.22 * fk
        + 0.05 * slow * (1 - 0.5 * laidMove) * (1 - restW) - alertPose * 0.06
      e.rotation.y = sd * (0.18 + 0.28 * slow * (1 - 0.6 * laidMove) * (1 - 0.6 * alertW) * (1 - restW) + 0.32 * fk) - sd * 0.26 * fwd
      tip.rotation.x = -0.06 - laidMove * 0.22 - restW * 0.25 + 0.20 * fk + 0.035 * Math.sin(t * 1.7 + i) * (1 - laidMove) * (1 - restW) - uprightW * 0.05
      tip.rotation.z = sd * (0.12 * fk + 0.05 * Math.sin(t * 1.3 + i * 1.7) * (1 - laidMove) * (1 - restW))
    }

    // ---------------- eyelids ----------------
    const blink = Math.max(pulse(2.7, t, 1.1, 0.14), 0.8 * pulse(6.4, t, 0.3, 0.12))
    const lid = clamp(blink + restW * 0.55 + 0.06 * moveW * runW + alertPose * 0.0)
    const lrx = lerp(-1.5, 0.2, lid)
    lids[0].rotation.x = lrx; lids[1].rotation.x = lrx

    // ---------------- tail ----------------
    tail.rotation.x = 0.10 * br * idleW + (moveW > 0.0001 ? moveW * (0.25 * Math.sin(TAU * p + 0.8) + 0.25 * runW) : 0) - restW * 0.15
    tail.rotation.z = 0.10 * Math.sin(t * 0.9) * idleW
  }

  resetTo({})
  return { root, pose, resetTo, bounds: { length: 0.54, height: 0.56 } }
}
