// Shared driver for the Quaternius canines (husky, wolf, fox): locomotion blending,
// idle variety, additive secondary motion and a few hand-posed character beats.
// Spec: dev/AGENT_NOTES.md ("Animal module contract"). Species files supply cfg + presets.
//
// createCanine(cfg, parent, opts) -> { root, pose(state, t, dt), rig, resetTo(), current }
//   opts.tint     number (hex) multiplied into the coat vertex colours (meshes only; dark
//                 eyes/nose stay dark, collar/tag/tongue are separate un-tinted meshes).
//   opts.collar   false disables Mica's collar + brass tag (husky only).
//   opts.tongue   false disables Mica's panting tongue (husky only).
//   state fields read: speed (m/s), alert (0..1; values >1 clamp), rest (0..1), look (0..1),
//   mode (husky: 'home'|'stay'|'lost' rest+sit, 'dig' pawing, anything else = active),
//   petting (truthy), nap (husky: optional 0..1 override of the >7 s still-at-home rule),
//   clip/ts (debug: force one clip name + timeScale, used for clip previews).
//   All fields are optional and default to 0/''. No per-frame allocations in pose().
import * as T from './node_modules/three/build/three.module.js'
import { animalRig } from './animal-rig.js'

const { sin, cos, exp, abs } = Math
const clamp = (v, lo, hi) => v < lo ? lo : v > hi ? hi : v
const clamp01 = v => v < 0 ? 0 : v > 1 ? 1 : v
const smooth = (a, b, x) => { const t = clamp01((x - a) / (b - a)); return t * t * (3 - 2 * t) }
const damp = (v, target, rate, dt) => v + (target - v) * (1 - exp(-rate * dt))
const wrap = (x, m) => x - Math.floor(x / m) * m

// ---- shared assets (built once per page) ------------------------------------------------
// Collar: torus + brass tag + tag loop merged into a single vertex-coloured geometry
// (one draw call). Built in neck-local units: ring around +Z, tag hanging toward -Y.
let collarGeo = null, collarMat = null
function collarAssets() {
  if (collarGeo) return { geo: collarGeo, mat: collarMat }
  const R = 0.375, tube = 0.072, tagR = 0.105, tagT = 0.034
  const parts = []
  const add = (g, color, m) => {
    if (m) g.applyMatrix4(m)
    parts.push({ g: g.toNonIndexed(), color })
  }
  const I = new T.Matrix4()
  add(new T.TorusGeometry(R, tube, 5, 16), [0.72, 0.075, 0.016], I)            // #d64c22-ish in linear
  const ty = -(R + tube * 0.55 + tagR * 0.92)
  add(new T.TorusGeometry(tagR * 0.34, tagR * 0.14, 4, 8), [0.85, 0.55, 0.16], new T.Matrix4().makeTranslation(0, ty + tagR * 0.86, 0.035))
  add(new T.CylinderGeometry(tagR, tagR, tagT, 9), [1.0, 0.62, 0.13], new T.Matrix4().makeRotationX(Math.PI / 2).premultiply(new T.Matrix4().makeTranslation(0, ty + tagR * 0.1, 0.035)))
  let total = 0
  for (const p of parts) total += p.g.attributes.position.count
  const pos = new Float32Array(total * 3), nrm = new Float32Array(total * 3), col = new Float32Array(total * 3)
  let o = 0
  for (const p of parts) {
    const n = p.g.attributes.position.count
    pos.set(p.g.attributes.position.array, o * 3)
    nrm.set(p.g.attributes.normal.array, o * 3)
    for (let i = 0; i < n; i++) { col[(o + i) * 3] = p.color[0]; col[(o + i) * 3 + 1] = p.color[1]; col[(o + i) * 3 + 2] = p.color[2] }
    o += n
  }
  collarGeo = new T.BufferGeometry()
  collarGeo.setAttribute('position', new T.BufferAttribute(pos, 3))
  collarGeo.setAttribute('normal', new T.BufferAttribute(nrm, 3))
  collarGeo.setAttribute('color', new T.BufferAttribute(col, 3))
  collarMat = new T.MeshLambertMaterial({ vertexColors: true })
  return { geo: collarGeo, mat: collarMat }
}

let tongueGeo = null, tongueMat = null
function tongueAssets() {
  if (tongueGeo) return { geo: tongueGeo, mat: tongueMat }
  tongueGeo = new T.SphereGeometry(0.5, 6, 4)
  tongueMat = new T.MeshLambertMaterial({ color: 0xcc6f68 })
  return { geo: tongueGeo, mat: tongueMat }
}

// ---- factory -----------------------------------------------------------------------------
// cfg: { name, data, scale, walkUnit, gallopUnit, walkBand, walkTs, gallopTs,
//        gaitRate, idleRate, tailEnv, tailWag, husky, ... }
export function createCanine(cfg, parent, opts = {}) {
  const S = cfg.scale
  const rig = animalRig(cfg.data, { tint: opts.tint === undefined ? 0xffffff : opts.tint })
  const B = rig.bones
  const root = new T.Group()
  root.name = 'canine-' + cfg.name
  root.add(rig.root)

  // Root-space rest axes per bone (so additive rotations are specified around animal
  // X = pitch, Y = turn, Z = roll regardless of each bone's local orientation).
  // Matrices are built while rig.root is unscaled so bone-local props use model units.
  rig.root.updateMatrixWorld(true)
  const bones = [], restQ = [], restP = [], AXES = {}
  const wq = new T.Quaternion()
  root.traverse(o => {
    if (!o.isBone) return
    bones.push(o)
    restQ.push(o.quaternion.x, o.quaternion.y, o.quaternion.z, o.quaternion.w)
    restP.push(o.position.x, o.position.y, o.position.z)
    o.getWorldQuaternion(wq).invert()
    AXES[o.name] = [
      new T.Vector3(1, 0, 0).applyQuaternion(wq),
      new T.Vector3(0, 1, 0).applyQuaternion(wq),
      new T.Vector3(0, 0, 1).applyQuaternion(wq)
    ]
  })
  const _q = new T.Quaternion()
  const _m1 = new T.Matrix4(), _m2 = new T.Matrix4(), _v1 = new T.Vector3(), _v2 = new T.Vector3()

  // ---- paw IK helpers ---------------------------------------------------------------------
  // The four paws are IK-target bones parented to the armature, not to the leg chains.
  // Clips move them along the ground; for hand-posed states (sit/nap/dig) we re-attach
  // them to the leg chains by math so they follow whatever the leg bones do.
  const PAWS = []
  {
    const mk = (ik, chain) => {
      const ib = B[ik], cb = B[chain]
      if (!ib || !cb) return
      const restPos = new T.Vector3().setFromMatrixPosition(ib.matrixWorld)
      const invChain = new T.Matrix4().copy(cb.matrixWorld).invert()
      const localPoint = restPos.clone().applyMatrix4(invChain)
      const cq = new T.Quaternion(); cb.getWorldQuaternion(cq)
      const iq = new T.Quaternion(); ib.getWorldQuaternion(iq)
      PAWS.push({ ik: ib, chain: cb, localPoint, relQuat: cq.invert().multiply(iq), armInv: ib.parent.quaternion.clone().invert() })
    }
    mk('IKFrontLegL', 'FrontLowerLegL'); mk('IKFrontLegR', 'FrontLowerLegR')
    mk('IKBackLegL', 'BackLowerLegL'); mk('IKBackLegR', 'BackLowerLegR')
  }
  const WX = new T.Vector3(1, 0, 0), WY = new T.Vector3(0, 1, 0)
  const _qc = new T.Quaternion(), _qv = new T.Quaternion(), _qphi = new T.Quaternion(), _mRoot = new T.Matrix4()
  // Rotate a bone by `angle` around the root-space axis `axis` (0=X pitch, 1=Y yaw, 2=Z roll).
  const rotB = (b, ax, axis, angle) => {
    if (!angle || !b) return
    _q.setFromAxisAngle(ax[axis], angle)
    b.quaternion.multiply(_q)
  }
  const rot = (name, axis, angle) => { if (angle) rotB(B[name], AXES[name], axis, angle) }
  function attachToBone(obj, bone, wx, wy, wz, quat, sx = 1, sy = 1, sz = 1) {
    _v1.set(wx, wy, wz)
    _m1.compose(_v1, quat, _v2.set(sx, sy, sz))
    _m2.copy(bone.matrixWorld).invert().multiply(_m1)
    _m2.decompose(obj.position, obj.quaternion, obj.scale)
    bone.add(obj)
  }

  // ---- optional bone-attached props ------------------------------------------------------
  let collar = null, tongue = null
  if (cfg.husky) {
    const n1 = new T.Vector3().setFromMatrixPosition(B.Neck1.matrixWorld)
    const n2 = new T.Vector3().setFromMatrixPosition(B.Neck2.matrixWorld)
    const n3 = new T.Vector3().setFromMatrixPosition(B.Neck3.matrixWorld)
    if (opts.collar !== false) {
      const { geo, mat } = collarAssets()
      collar = new T.Mesh(geo, mat)
      collar.name = 'Collar'
      const zAx = n3.clone().sub(n1).normalize()
      const xAx = new T.Vector3(1, 0, 0)
      const yAx = new T.Vector3().crossVectors(zAx, xAx).normalize()
      xAx.crossVectors(yAx, zAx).normalize()
      const q = new T.Quaternion().setFromRotationMatrix(new T.Matrix4().makeBasis(xAx, yAx, zAx))
      // Slightly below Neck2 so the ring rests at the base of the neck.
      const c = n2.clone().lerp(n1, 0.28).lerp(n3, 0.05)
      c.x = 0
      attachToBone(collar, B.Neck2, c.x, c.y, c.z, q)
    }
    if (opts.tongue !== false) {
      const { geo, mat } = tongueAssets()
      tongue = new T.Mesh(geo, mat)
      tongue.name = 'Tongue'
      // Anchor below the front of the muzzle; rotate so it lolls forward-down.
      const mouth = new T.Vector3(0.062, 2.395, 2.30)
      const q = new T.Quaternion().setFromEuler(new T.Euler(0.30, 0, 0)) // tip dips forward/down
      attachToBone(tongue, B.Head, mouth.x, mouth.y, mouth.z, q, 0.115, 0.04, 0.30) // model units
      tongue.visible = false
    }
  }
  rig.root.scale.setScalar(S)

  // ---- animation actions: driven by manual weights (no reset pops) -----------------------
  const A = {}
  for (const name of ['Idle', 'Idle_2', 'Idle_2_HeadLow', 'Eating', 'Walk', 'Gallop', 'Attack']) {
    const a = rig.action(name)
    if (!a) continue
    a.setLoop(name === 'Attack' ? T.LoopOnce : T.LoopRepeat, name === 'Attack' ? 1 : Infinity)
    a.clampWhenFinished = name === 'Attack'
    a.play()
    a.setEffectiveWeight(0)
    a.setEffectiveTimeScale(0)
    A[name] = a
  }
  const dur = n => (rig.clips[n] ? rig.clips[n].duration : 1)
  const dWalk = dur('Walk'), dGallop = dur('Gallop'), dAttack = dur('Attack')
  // Head-down plateau of Idle_2_HeadLow / Eating (seconds into the clip, measured from the rig).
  const lowMid = cfg.lowMid === undefined ? 1.6 : cfg.lowMid
  const lowHalf = cfg.lowHalf === undefined ? 0.34 : cfg.lowHalf
  const eatMid = cfg.eatMid === undefined ? 1.2 : cfg.eatMid
  const eatHalf = cfg.eatHalf === undefined ? 0.35 : cfg.eatHalf

  // Pre-built bone/axis bundles so pose() never concatenates names or allocates.
  const TAIL = []
  for (let i = 1; i <= 8; i++) {
    const b = B['Tail' + i]
    if (b) TAIL.push({ b, ax: AXES[b.name], env: cfg.tailEnv && cfg.tailEnv[i - 1] !== undefined ? cfg.tailEnv[i - 1] : 1 })
  }
  const EARS = [0, 1].map(e => {
    const sd = e ? 'R' : 'L', sgn = e ? -1 : 1
    return { e1: B['Ear1' + sd], a1: AXES['Ear1' + sd], e3: B['Ear3' + sd], a3: AXES['Ear3' + sd], sgn, off: e ? 2.15 : 0.4, per: e ? 5.9 : 4.3 }
  })
  const LEGS = [0, 1].map(e => {
    const sd = e ? 'R' : 'L', sx = e ? -1 : 1
    return {
      sx, fu: B['FrontUpperLeg' + sd], fuA: AXES['FrontUpperLeg' + sd],
      fl: B['FrontLowerLeg' + sd], flA: AXES['FrontLowerLeg' + sd],
      bl: B['BackLeg' + sd], blA: AXES['BackLeg' + sd],
      bu: B['BackUpperLeg' + sd], buA: AXES['BackUpperLeg' + sd],
      bd: B['BackLowerLeg' + sd], bdA: AXES['BackLowerLeg' + sd],
      paw: PAWS[e]
    }
  })
  const clampDt = dt => clamp(+dt || 0, 0, 0.1)

  // ---- state ------------------------------------------------------------------------------
  let wIdle = 1, wWalk = 0, wGallop = 0
  let iW0 = 1, iW1 = 0, iW2 = 0
  let idlePick = 0, idleTimer = 2.5, idleSeed = 12345, idleForced = false
  let restD = 0, lookD = 0, alertD = 0, petV = 0
  let tailPhase = 0
  let prevWWalk = 0, prevWGallop = 0
  let still = 0, sit = 0, nap = 0, dig = 0, digPhase = 0, shake = 0
  let lowClock = 0, eatClock = 0, prevAlertIn = 0
  let attackW = 0, attackT = -1, nextCueT = -1
  let curName = 'Idle'
  let debugClip = ''

  function nextRand() {
    idleSeed = (idleSeed * 16807 + 11) % 2147483647
    return idleSeed / 2147483647
  }
  function pickIdle(lookLv, alertLv, prev) {
    const r = nextRand()
    let w
    if (lookLv > 0.5) w = r < 0.68 ? 1 : 0
    else if (alertLv > 0.45) w = r < 0.55 ? 0 : 1
    else w = r < 0.46 ? 0 : r < 0.82 ? 1 : 2
    if (w === prev && w !== 2) w = w === 0 ? 1 : 0
    return w
  }
  function resetState() {
    wIdle = 1; wWalk = 0; wGallop = 0; iW0 = 1; iW1 = 0; iW2 = 0
    idlePick = 0; idleTimer = 2.5; idleSeed = 12345; idleForced = false
    restD = lookD = alertD = petV = 0; tailPhase = 0
    prevWWalk = prevWGallop = 0
    still = sit = nap = dig = digPhase = shake = 0
    lowClock = eatClock = prevAlertIn = 0
    attackW = 0; attackT = -1; nextCueT = -1; curName = 'Idle'; debugClip = ''
    for (const n in A) {
      const a = A[n]
      a.reset(); a.play(); a.setEffectiveWeight(0); a.setEffectiveTimeScale(0)
    }
    if (rig.root) { rig.root.position.set(0, 0, 0); rig.root.rotation.set(0, 0, 0) }
  }
  function setAct(a, w, ts) {
    if (!a) return
    a.setEffectiveWeight(w)
    a.setEffectiveTimeScale(w > 0.0005 ? ts : 0)
  }

  // ---- per-frame pose -----------------------------------------------------------------------
  const EMPTY = {}
  function pose(state = EMPTY, t = 0, dt = 0) {
    if (!state) state = EMPTY
    const d = clampDt(dt)
    const speed = Math.max(0, +state.speed || 0)
    const alertIn = clamp01(+state.alert || 0)
    const lookIn = clamp01(+state.look || 0)
    const mode = state.mode || ''
    const petting = !!state.petting

    // Debug: `state.clip` forces one clip at `state.ts` timeScale (used for clip previews).
    if (state.clip) {
      debugClip = state.clip
      for (const n in A) {
        if (n === debugClip) setAct(A[n], 1, state.ts === undefined ? 1 : +state.ts)
        else setAct(A[n], 0, 0)
      }
      resetBones()
      rig.advance(d)
      curName = debugClip
      return
    }
    debugClip = ''

    // --- input interpretation ---
    let restT = clamp01(+state.rest || 0)
    if (cfg.husky) {
      const restMode = mode === 'home' || mode === 'stay' || mode === 'lost'
      if (state.rest === undefined) restT = restMode && speed < 0.1 ? 1 : 0
      else restT = restT * (speed < 0.12 ? 1 : 0)
    }
    const digging = cfg.husky && mode === 'dig'
    const quiet = speed < 0.12 && !petting
    if (cfg.husky) {
      if (restT > 0.5 && quiet) still += d
      else still = 0
    }
    let napT = 0
    if (cfg.husky) {
      if (state.nap !== undefined) napT = clamp01(+state.nap || 0)
      else napT = still > 7 && mode === 'home' && quiet ? 1 : 0
    }

    restD = damp(restD, restT, 4, d)
    lookD = damp(lookD, Math.max(lookIn, alertIn * 0.55), 5, d)
    alertD = damp(alertD, alertIn, 8, d)
    petV = damp(petV, petting ? 1 : 0, 6, d)

    // --- locomotion weights ---
    const a = smooth(0.04, 0.45, speed)
    const b = smooth(cfg.walkBand[0], cfg.walkBand[1], speed)
    wIdle = damp(wIdle, 1 - a, cfg.gaitRate, d)
    wWalk = damp(wWalk, a * (1 - b), cfg.gaitRate, d)
    wGallop = damp(wGallop, b, cfg.gaitRate, d)
    const wsum = wIdle + wWalk + wGallop || 1
    wIdle /= wsum; wWalk /= wsum; wGallop /= wsum

    // --- idle variant selection ---
    let wantIdle = idlePick
    const restHold = !cfg.husky && restD > 0.5     // wolf / fox: stay in the head-low plateau
    const napHold = cfg.husky && (napT > 0.5 || nap > 0.5)
    const huskyRest = cfg.husky && restD > 0.62 && !napHold // Mica sits with head up
    let forcedNow = false
    if (restHold || napHold) {
      wantIdle = 2; idleForced = true; forcedNow = true
    } else if (huskyRest) {
      wantIdle = 1; idleForced = true; forcedNow = true
    } else if (alertIn > 0.6) {
      wantIdle = 1; idleForced = true; forcedNow = true
    } else {
      if (idleForced) {
        idlePick = pickIdle(lookD, alertIn, idlePick)
        idleTimer = 4 + nextRand() * 3.2
        idleForced = false
      } else {
        idleTimer -= d
        if (idleTimer <= 0) {
          idlePick = pickIdle(lookD, alertIn, idlePick)
          idleTimer = 4 + nextRand() * 3.2
        }
      }
      wantIdle = idlePick
    }
    const iRate = forcedNow ? 4.5 : cfg.idleRate
    iW0 = damp(iW0, wantIdle === 0 ? 1 : 0, iRate, d)
    iW1 = damp(iW1, wantIdle === 1 ? 1 : 0, iRate, d)
    iW2 = damp(iW2, wantIdle === 2 ? 1 : 0, iRate, d)
    const isum = iW0 + iW1 + iW2 || 1
    iW0 /= isum; iW1 /= isum; iW2 /= isum

    // --- husky character layers ---
    let napBlend = 0, digBlend = 0
    if (cfg.husky) {
      const sitT = restT > 0.5 && speed < 0.12 && !digging ? 1 : 0
      sit = damp(sit, sitT, 4.5, d)
      nap = damp(nap, napT, 3.5, d)
      dig = damp(dig, digging ? 1 : 0, cfg.digRate || 8, d)
      digPhase += d * 11.5
      // One shake ~1 s into settling (same beat as the old procedural Mica).
      shake = sitT && still > 1 && still < 1.86 ? sin((still - 1) * 3.65) * sin(still * 31) : 0
      napBlend = nap; digBlend = dig
    }

    // --- alert Attack cue (wolf): a short snap on the rising edge of alert ---
    if (cfg.attackCue) {
      const cue = cfg.attackCue
      if (attackT < 0 && alertIn > cue.alert && prevAlertIn <= cue.alert && speed < cue.maxSpeed && t >= nextCueT) {
        attackT = 0
        if (A.Attack) { A.Attack.reset(); A.Attack.play() }
      }
      if (attackT >= 0) {
        attackT += d
        const aborted = speed > cue.maxSpeed * 1.6
        const target = Math.min(clamp01(attackT / 0.09), aborted ? 0 : clamp01((dAttack - 0.05 - attackT) / 0.22))
        attackW = damp(attackW, target, 22, d)
        if ((attackT >= dAttack - 0.02 || aborted) && attackW < 0.03) {
          attackT = -1; attackW = 0; nextCueT = t + (cue.cooldown || 2.4)
        }
      } else attackW = 0
    } else attackW = 0
    prevAlertIn = alertIn

    // --- action weights & time scales ---
    const walkTS = clamp(speed / cfg.walkUnit, cfg.walkTs[0], cfg.walkTs[1])
    const gallopTS = clamp(speed / cfg.gallopUnit, cfg.gallopTs[0], cfg.gallopTs[1])
    if (wWalk > 0.015 && prevWWalk <= 0.015) {
      A.Walk.time = prevWGallop > 0.3 ? wrap(A.Gallop.time / dGallop, 1) * dWalk : 0
    }
    if (wGallop > 0.015 && prevWGallop <= 0.015) {
      A.Gallop.time = prevWWalk > 0.3 ? wrap(A.Walk.time / dWalk, 1) * dGallop : 0
    }
    prevWWalk = wWalk; prevWGallop = wGallop
    const loco = (1 - attackW) * (1 - digBlend)
    // Head-low hold: rest/nap keeps Idle_2_HeadLow inside its low plateau instead of
    // looping back up; the clip's own subtle motion is driven by a slow sine there.
    const lowForced = wantIdle === 2 && (restHold || napHold)
    if (lowForced) {
      lowClock += d
      if (A.Idle_2_HeadLow) A.Idle_2_HeadLow.time = lowMid + lowHalf * sin(lowClock * 1.5)
    }
    setAct(A.Idle, loco * wIdle * iW0, 1)
    setAct(A.Idle_2, loco * wIdle * iW1, 1)
    setAct(A.Idle_2_HeadLow, loco * wIdle * iW2, lowForced ? 0 : 1)
    setAct(A.Walk, loco * wWalk, walkTS)
    setAct(A.Gallop, loco * wGallop, gallopTS)
    if (A.Eating) {
      if (digBlend > 0.0005) {
        eatClock += d
        A.Eating.time = eatMid + eatHalf * Math.cos(eatClock * 1.6)
        setAct(A.Eating, digBlend, 0)
      } else setAct(A.Eating, 0, 0)
    }
    if (A.Attack) setAct(A.Attack, attackW, 1)

    // dominant clip label (preview/info)
    curName = attackW > 0.5 ? 'Attack'
      : digBlend > 0.5 ? 'Eating'
        : wGallop >= wWalk && wGallop >= wIdle ? 'Gallop'
          : wWalk >= wIdle ? 'Walk'
            : iW2 >= iW1 && iW2 >= iW0 ? 'Idle_2_HeadLow' : iW1 >= iW0 ? 'Idle_2' : 'Idle'

    resetBones()
    rig.advance(d)

    // ================= additive layers (after mixer) =================
    const moving = wWalk + wGallop
    const breath = sin(t * (1.85 + 1.1 * wGallop + 0.9 * petV + 0.5 * wWalk))
    const posed = clamp01(sit > napBlend ? sit : napBlend)
    const calm = clamp01(1 - 1.2 * moving) * (1 - 0.6 * (posed > digBlend ? posed : digBlend))

    // breathing: gentle chest/torso pitch
    rot('Torso2', 0, 0.011 * breath * calm)

    // --- tail: wag + lift ---
    tailPhase += d * (2.0 + 2.4 * wWalk + 3.0 * wGallop + 9.5 * petV + 2.5 * digBlend)
    const wagAmp = cfg.tailWag * (0.55 + 0.35 * lookD + 0.35 * alertD + 1.6 * petV + 0.5 * moving)
    const tailLift = (cfg.tailLift || 0) * (0.22 * wGallop + 0.08 * wWalk + (cfg.tailLiftAlert || 0) * alertD - 0.05 * restD)
    for (let i = 0; i < TAIL.length; i++) {
      const tEl = TAIL[i]
      rotB(tEl.b, tEl.ax, 1, wagAmp * tEl.env * sin(tailPhase - i * 0.55))
      if (i < 3) rotB(tEl.b, tEl.ax, 0, tailLift * (i === 0 ? 1 : 0.5))
    }

    // --- ears: flatten with speed/alert, perk for look, occasional twitch ---
    const earBack = -(0.045 * wWalk + 0.11 * wGallop + 0.26 * alertD + 0.34 * petV) + 0.05 * lookD * (1 - alertD)
    for (let e = 0; e < 2; e++) {
      const E = EARS[e]
      const ph = wrap(t + E.off, E.per)
      const tw = ph < 0.42 ? exp(-8.5 * ph) * sin(ph * 34) : 0
      rotB(E.e1, E.a1, 0, earBack + tw * 0.14)
      rotB(E.e1, E.a1, 2, tw * 0.16 * E.sgn)
      rotB(E.e3, E.a3, 0, earBack * 0.45 - tw * 0.15)
    }

    // --- head / neck look-around (subtle, additive) ---
    const lookAmt = (lookD * 0.42 + alertD * 0.16) * (1 - 0.55 * petV)
    const yaw = lookAmt * sin(t * 0.57 + 1.1) * (0.65 + 0.35 * sin(t * 0.23))
    rot('Neck2', 1, yaw * 0.4)
    rot('Head', 1, yaw * 0.6)
    rot('Head', 0, -(0.05 * lookD + 0.09 * alertD) * (1 - 0.5 * moving))

    // --- husky beats: petting, shake, sit, nap, dig ---
    if (cfg.husky) {
      // petting: happy head tilt + nose up (tail/ears handled above)
      if (petV > 0.001) {
        rot('Neck1', 0, -0.10 * petV)
        rot('Neck2', 0, -0.12 * petV)
        rot('Head', 0, -0.10 * petV)
        rot('Head', 2, (0.16 + 0.10 * sin(t * 1.6)) * petV)
      }
      // shake: wet-dog body roll + counter-rolling head + flapping ears
      if (shake) {
        const sh = shake * (1 - 0.4 * napBlend)
        rot('Torso', 2, 0.16 * sh)
        rot('Neck2', 2, -0.10 * sh)
        rot('Head', 2, 0.30 * sh)
        for (let e = 0; e < 2; e++) rotB(EARS[e].e1, EARS[e].a1, 2, 0.22 * sh * EARS[e].sgn)
      }
      // dig: Eating clip base (head and chest already down) + alternating front paw scrape.
      if (digBlend > 0.001) {
        const dg = digBlend
        prepPaws()
        for (let e = 0; e < 2; e++) {
          const L = LEGS[e]
          const p = digPhase + (e ? Math.PI : 0)
          const cp = cos(p), sp = sin(p)
          // Leg swings from forward (cp=1) to tucked back (cp=-1); lifts and reaches
          // forward during the return half (-sin > 0).
          rotB(L.fu, L.fuA, 0, 0.16 * cp * dg)
          rotB(L.fl, L.flA, 0, (-0.30 * cp - 0.45 * Math.max(0, -sp)) * dg)
          followPaw(L.paw, dg, 0, 0.15 * Math.max(0, -sp) + 0.04, 0.22 * cp, 0, L.sx * 0.05, 0)
        }
        rot('Head', 1, 0.10 * sin(digPhase * 0.5) * dg)
        rot('Tail1', 0, 0.15 * dg)
      }
      // sit / nap whole-body transform (pivot around the front paws, rump drops)
      if (sit > 0.001 || napBlend > 0.001) {
        applySit(sit, napBlend)
      }
      // tongue: panting while moving or happy while petted
      if (tongue) {
        const pant = clamp01((speed - 0.9) / 1.6) + petV * 0.7
        const show = clamp01(pant) * (1 - clamp01(sit) * (1 - petV)) * (1 - napBlend) * (1 - digBlend)
        tongue.visible = show > 0.05
        if (tongue.visible) {
          const p = 1 + 0.10 * show + 0.06 * sin(t * 9) * show
          const bs = tongue.userData.baseScale
          tongue.scale.set(bs.x * (0.8 + 0.2 * show), bs.y, bs.z * p)
          tongue.position.y = tongue.userData.y0 + bs.y * 0.55 * sin(t * 9) * show
        }
      }
    }
  }

  // Re-attach a paw to its leg chain (FK follow), blended by w. Offsets are in visible model
  // units; `comp` pitches the paw around root X and `yaw` turns it (visible frame).
  // `phi` is the body nose-up pitch applied to rig.root. Call prepPaws() once per frame first.
  function prepPaws() {
    root.updateWorldMatrix(true, false)
    _mRoot.copy(root.matrixWorld).invert()
  }
  function followPaw(p, w, ox, oy, oz, comp, yaw, phi) {
    if (w <= 0.0005) return
    p.chain.updateWorldMatrix(true, false)
    _m2.copy(_mRoot).multiply(p.chain.matrixWorld)          // chain in root-local space
    _v1.copy(p.localPoint).applyMatrix4(_m2)                 // root-local metres
    _v1.x += ox * S; _v1.y += oy * S; _v1.z += oz * S
    // -> rig.root-local model units (rig.root = T * R_x(-phi) * S)
    const dy = _v1.y - rig.root.position.y, dz = _v1.z - rig.root.position.z
    const c = cos(phi), s = sin(phi)
    const ux = (_v1.x - rig.root.position.x) / S
    const uy = (dy * c - dz * s) / S
    const uz = (dy * s + dz * c) / S
    const b = p.ik
    const lx = ux * 0.01, ly = -uz * 0.01, lz = uy * 0.01
    b.position.x += (lx - b.position.x) * w
    b.position.y += (ly - b.position.y) * w
    b.position.z += (lz - b.position.z) * w
    _m2.decompose(_v2, _qc, _v2)
    _qv.copy(_qc).multiply(p.relQuat)                        // root-local paw orientation
    if (yaw) { _q.setFromAxisAngle(WY, yaw); _qv.premultiply(_q) }
    if (comp) { _q.setFromAxisAngle(WX, comp); _qv.premultiply(_q) }
    _qphi.setFromAxisAngle(WX, phi)
    _qv.premultiply(_qphi).premultiply(p.armInv)
    b.quaternion.slerp(_qv, w)
  }

  // Sit / nap body pose. `rig.root` is our private scaled wrapper (the returned root never moves).
  function applySit(s, n) {
    const sw = s * (1 - n), nw = n, wSum = sw + nw
    if (wSum <= 0.0005) return
    const tw = sw / wSum, tn = nw / wSum
    // sit: pitch nose-up around the front paws; nap: lie down (lower, nearly level).
    // All angles scale with wSum so partial blends stay halfway between the two poses.
    const phi = (0.50 * tw + 0.02 * tn) * wSum
    const pivotZ = 1.02 * S
    const yOff = (0.115 * tw - 0.87 * tn) * wSum * S
    rig.root.rotation.x = -phi
    rig.root.position.set(0, -pivotZ * sin(phi) + yOff, pivotZ * (1 - cos(phi)))
    // leg chain rotations (visible X pitch): FrontUpperLeg, FrontLowerLeg, BackLeg, BackUpperLeg, BackLowerLeg
    const RFU = (0.50 * tw - 1.10 * tn) * wSum
    const RFL = -0.23 * tn * wSum
    const RBH = (-0.50 * tw - 0.10 * tn) * wSum
    const RBK = (0.90 * tw + 0.45 * tn) * wSum
    const RBK2 = (-1.25 * tw - 1.53 * tn) * wSum
    for (let e = 0; e < 2; e++) {
      const L = LEGS[e]
      rotB(L.fu, L.fuA, 0, RFU)
      rotB(L.fl, L.flA, 0, RFL)
      rotB(L.bl, L.blA, 0, RBH)
      rotB(L.bu, L.buA, 0, RBK)
      rotB(L.bd, L.bdA, 0, RBK2)
    }
    // head: counter the sit pitch, or rest nose-down for the nap
    rot('Neck1', 0, (0.30 * tw + 0.42 * tn) * wSum)
    rot('Neck2', 0, (0.14 * tw + 0.30 * tn) * wSum)
    // paws follow the leg chains; pitch compensation keeps the soles flat on the snow
    const fComp = phi - RFU - RFL
    const bComp = phi - RBH - RBK - RBK2
    const fyaw = (0.08 * tw + 0.14 * tn), byaw = (0.28 * tw + 0.38 * tn)
    prepPaws()
    const foy = 0.03 * tn * wSum
    for (let i = 0; i < 4; i++) {
      const e = i & 1, front = i < 2
      followPaw(PAWS[i], wSum, 0, front ? foy : 0, 0, front ? fComp : bComp, (e ? -1 : 1) * (front ? fyaw : byaw), phi)
    }
  }

  function resetBones() {
    for (let i = 0, n = bones.length; i < n; i++) {
      const b = bones[i]
      b.quaternion.set(restQ[i * 4], restQ[i * 4 + 1], restQ[i * 4 + 2], restQ[i * 4 + 3])
      b.position.set(restP[i * 3], restP[i * 3 + 1], restP[i * 3 + 2])
    }
    if (rig.root) rig.root.position.set(0, 0, 0), rig.root.rotation.set(0, 0, 0)
  }

  // Remember tongue rest position/scale for bobbing.
  if (tongue) {
    tongue.userData.y0 = tongue.position.y
    tongue.userData.baseScale = tongue.scale.clone()
  }

  resetState()
  if (parent) parent.add(root)

  return {
    root, pose, rig,
    resetTo: resetState,
    get current() { return curName },
    get clip() { return curName }
  }
}

export { clamp, clamp01, smooth, damp }
