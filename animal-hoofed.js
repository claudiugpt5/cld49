// Shared runtime for the Quaternius deer (doe) and stag/elk modules.
// Wraps animal-rig.js with scale/tint options, a state -> clip driver and
// additive ear/tail/neck micro-motion. See animal-deer.js / animal-stag.js.
import * as T from './node_modules/three/build/three.module.js'
import { animalRig } from './animal-rig.js'

const clamp = (v, lo, hi) => (v < lo ? lo : v > hi ? hi : v)
const clamp01 = v => { v = +v || 0; return v < 0 ? 0 : v > 1 ? 1 : v }

// Clip ground speeds in raw model units per second, measured from the skinned
// hoof vertices (FFL/FFR/FFBL/FFBR) sliding backwards during ground contact:
//   Walk   front hooves ~2.3, hind hooves ~4.0  -> stance-weighted mean ~3.1
//   Gallop front hooves ~10.8, hind hooves ~11.8 -> stance-weighted mean ~11.4
const WALK_RAW = 3.1
const GALLOP_RAW = 11.4

const MOVE_EPS = 0.06        // m/s below which the animal is considered standing
const GALLOP_AT = 1.9        // m/s above which we gallop even when calm
const ALERT_GALLOP_AT = 0.5  // m/s above which a startled animal springs into the gallop
const IDLE_LOOP = 3.3333     // duration of Idle / Idle_2

// Coat / antler / belly vertices are multiplied by the tint; near-black parts
// (eyes, hooves, nose) and the grey eye glint keep their natural colour.
function applyTint(geometry, tint) {
  if (tint === undefined || tint === null) return
  let c
  try { c = tint instanceof T.Color ? tint : new T.Color(tint) } catch { return }
  const r = clamp(c.r, 0, 1), g = clamp(c.g, 0, 1), b = clamp(c.b, 0, 1)
  if (r >= 0.999 && g >= 0.999 && b >= 0.999) return
  const attr = geometry.attributes.color
  if (!attr) return
  const a = attr.array
  for (let i = 0; i < a.length; i += 3) {
    const R = a[i], G = a[i + 1], B = a[i + 2]
    const mx = R > G ? (R > B ? R : B) : (G > B ? G : B)
    const mn = R < G ? (R < B ? R : B) : (G < B ? G : B)
    if (mx <= 16) continue                 // eyes, hooves, nose darks
    if (mx - mn <= 8 && mx >= 60) continue // grey eye glint
    a[i] = Math.round(R * r); a[i + 1] = Math.round(G * g); a[i + 2] = Math.round(B * b)
  }
  attr.needsUpdate = true
}

let instances = 0

export function createHoofed(DATA, cfg, parent, opts = {}) {
  opts = opts || {}
  const rig = animalRig(DATA)
  const scaleMul = +opts.scale > 0 ? +opts.scale : 1
  const scale = cfg.scale * scaleMul          // length / gait calibration scale
  const yScale = scale * (cfg.yScale || 1)    // vertical scale (proportions)
  rig.root.scale.set(scale, yScale, scale)
  // keep the resting hooves on y = 0
  rig.root.position.y = -(DATA.min[1] || 0) * yScale
  applyTint(rig.mesh.geometry, opts.tint)
  if (parent) parent.add(rig.root)

  // Deterministic per-instance variety (herd animals created in sequence differ).
  const id = instances++
  const seed = (id % 13) / 13
  const idleSlot = id & 1
  const { bones } = rig

  // Additive micro-motion bones. Each keeps a "clean" copy of the quaternion the
  // mixer wrote this frame; it is restored before the next advance so additive
  // rotations never accumulate (also for bones some clips leave untouched).
  const restQ = new T.Quaternion()
  function microBone(name) {
    const bone = bones[name]
    if (!bone) return null
    bone.getWorldQuaternion(restQ) // root is at rest here
    const inv = restQ.clone().invert()
    return {
      bone, clean: bone.quaternion.clone(),
      ax: new T.Vector3(1, 0, 0).applyQuaternion(inv).normalize(),
      ay: new T.Vector3(0, 1, 0).applyQuaternion(inv).normalize(),
      az: new T.Vector3(0, 0, 1).applyQuaternion(inv).normalize()
    }
  }
  rig.root.updateMatrixWorld(true)
  const earL = cfg.ears ? microBone('Ear1L') : null
  const earR = cfg.ears ? microBone('Ear1R') : null
  const tail = microBone('Tail1')
  const neck = microBone('Neck1')
  const micros = [earL, earR, tail, neck].filter(Boolean)
  const q = new T.Quaternion()

  let clipName = ''
  let idleTimer = 0
  let time = seed * 20

  function pose(state = {}, t = 0, dt = 0) {
    state = state || {}
    const step = dt > 0 ? (dt < 0.5 ? +dt : 0.5) : 0
    time += step

    const speed = Math.max(0, +state.speed || 0)
    const alert = clamp01(state.alert)
    const grazing = clamp01(state.grazing)
    const look = clamp01(state.look)
    const rest = clamp01(state.rest)
    const alertish = alert > 0.5

    // ---- state -> clip ----
    let name, timeScale = 1
    if (speed > MOVE_EPS) {
      idleTimer = 0
      const gallop = speed > GALLOP_AT || (alertish && speed > ALERT_GALLOP_AT)
      if (gallop) {
        name = 'Gallop'
        timeScale = clamp(speed / (GALLOP_RAW * scale), 0.62, 1.45)
      } else {
        name = 'Walk'
        timeScale = clamp(speed / (WALK_RAW * scale), 0.55, 1.65)
      }
    } else if (grazing > 0.55) {
      name = 'Eating'; idleTimer = 0
    } else if (rest > 0.5 || grazing > 0.12) {
      name = 'Idle_Headlow'; idleTimer = 0
    } else if (alertish) {
      name = 'Idle_2'; timeScale = 1.15; idleTimer = 0
    } else {
      idleTimer += step
      name = ((idleSlot + Math.floor(idleTimer / IDLE_LOOP)) & 1) ? 'Idle_2' : 'Idle'
    }

    if (name !== clipName) {
      let fade
      if (name === 'Gallop') fade = alertish ? 0.1 : 0.16
      else if (name === 'Walk') fade = clipName === 'Gallop' ? 0.22 : 0.24
      else if (name === 'Eating' || name === 'Idle_Headlow') fade = 0.35
      else if (clipName === 'Walk' || clipName === 'Gallop') fade = 0.28
      else fade = 0.32
      rig.play(name, { fade, timeScale })
      clipName = name
    } else {
      rig.play(name, { fade: 0, timeScale })
    }

    // ---- advance, then additive micro-motion ----
    for (let i = 0; i < micros.length; i++) micros[i].bone.quaternion.copy(micros[i].clean)
    rig.advance(step)
    for (let i = 0; i < micros.length; i++) micros[i].clean.copy(micros[i].bone.quaternion)

    const standing = 1 - clamp01(speed / 0.5)
    if (neck) {
      // slow breathing sway of the neck, stronger when standing calm
      const breath = 0.018 * Math.sin(time * 1.55 + seed * 4.4) * (0.45 + 0.55 * standing) * (1 - 0.5 * alert)
      neck.bone.quaternion.multiply(q.setFromAxisAngle(neck.ax, breath))
      // slow head scan while watching / looking around
      const scan = look * standing * (1 - 0.65 * alert) * (grazing > 0.55 ? 0 : 1)
      if (scan > 0.001) {
        const a = scan * (0.2 * Math.sin(time * 0.85 + seed * 6.3) + 0.08 * Math.sin(time * 1.9 + seed * 11.7))
        neck.bone.quaternion.multiply(q.setFromAxisAngle(neck.ay, a))
      }
    }
    // ear flicks (doe) - two independent sharp twitches, relaxed by default
    if (earL || earR) {
      const tense = 0.26 * alert + 0.1 * look
      if (earL) {
        const u = (time + seed * 5.1) % 3.1, f = u < 0.5 ? Math.sin(u * 36) * Math.exp(-u * 9) : 0
        earL.bone.quaternion.multiply(q.setFromAxisAngle(earL.az, tense + 0.6 * f))
      }
      if (earR) {
        const u = (time + seed * 5.1 + 1.43) % 2.3, f = u < 0.5 ? Math.sin(u * 36) * Math.exp(-u * 9) : 0
        earR.bone.quaternion.multiply(q.setFromAxisAngle(earR.az, -(tense + 0.6 * f)))
      }
    }
    // tail swish + raise when startled
    if (tail) {
      const wag = (0.16 + 0.08 * alert) * Math.sin(time * (1.9 + 1.1 * alert) + seed * 9.1) + 0.05 * Math.sin(time * 4.3 + seed * 3.7)
      tail.bone.quaternion.multiply(q.setFromAxisAngle(tail.ay, wag))
      const lift = 0.42 * alert + 0.06 * Math.sin(time * 1.3 + seed * 2.1)
      tail.bone.quaternion.multiply(q.setFromAxisAngle(tail.ax, lift))
    }
  }

  return { root: rig.root, pose, rig, get current() { return clipName } }
}
