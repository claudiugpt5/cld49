// Dev-only prop preview (snowmobile, fishing rig, campfire, planter).
// Imports animation.js (which pulls world.js) and re-hosts only the props created by
// actors()/fishing()/garden() in a light studio scene with the daylight rig from preview.js.
import * as T from '../node_modules/three/build/three.module.js'
import {scene as world, ground} from '../world.js'
import {actors, fishing, garden} from '../animation.js'

const canvas = document.getElementById('c')
const renderer = new T.WebGLRenderer({ canvas, antialias: true, preserveDrawingBuffer: true })
renderer.outputColorSpace = T.SRGBColorSpace
renderer.toneMapping = T.ACESFilmicToneMapping
renderer.toneMappingExposure = 1.0
const scene = new T.Scene()
scene.background = new T.Color(0x8fb6d4)
scene.fog = new T.FogExp2(0xa9c8de, 0.006)
const hemi = new T.HemisphereLight(0xc9e3ff, 0xcaab94, 1.65)
const sun = new T.DirectionalLight(0xffefd3, 3.13)
sun.position.set(-6, 10, 7)
const rim = new T.DirectionalLight(0xaecbee, 0.5)
rim.position.set(7, 5, -8)
scene.add(hemi, sun, rim)
const snow = new T.Mesh(new T.CircleGeometry(70, 48), new T.MeshLambertMaterial({ color: 0xdfe8ef }))
snow.rotation.x = -Math.PI / 2
scene.add(snow)
const water = new T.Mesh(new T.CircleGeometry(18, 48), new T.MeshLambertMaterial({ color: 0x6f93a6 }))
water.rotation.x = -Math.PI / 2
water.position.set(-25, 0.064, -10)
water.visible = false
scene.add(water)

const cam = new T.PerspectiveCamera(56, 1, 0.045, 190)
cam.rotation.order = 'YXZ'
const before = new Set(world.children)
const animate = actors(cam)
const rod = fishing(cam)
const planter = garden()
for (const o of world.children.filter(o => !before.has(o))) scene.add(o)
scene.add(cam)

const S = { riding: false, sled: { x: 0, z: 0, yaw: 0 }, fires: [], min: 0, gear: { planter: false }, crop: null }
const P = { x: 0, y: 0, z: 0 }
const GY = ground(0, 0)

const api = { ready: false, errors: [] }
window.addEventListener('error', e => { api.errors.push(String(e.message || e)); document.getElementById('err').textContent = api.errors.join('\n') })
window.addEventListener('unhandledrejection', e => { api.errors.push(String(e.reason?.stack || e.reason)); document.getElementById('err').textContent = api.errors.join('\n') })

function renderViews(views, center, opts = {}) {
  const w = innerWidth, h = innerHeight
  renderer.setSize(w, h, false)
  const cols = views.length > 1 ? 2 : 1, rows = views.length > 1 ? Math.ceil(views.length / 2) : 1
  const cw = Math.floor(w / cols), ch = Math.floor(h / rows)
  renderer.info.autoReset = false
  renderer.info.reset()
  renderer.setScissorTest(false)
  renderer.clear()
  for (let i = 0; i < views.length; i++) {
    const v = views[i]
    if (v.fp) {
      cam.position.set(v.pos[0], v.pos[1], v.pos[2])
      cam.rotation.set(v.rot[0], v.rot[1], v.rot[2] ?? 0)
      cam.fov = v.fov || 56
    } else {
      const az = v[0] * Math.PI / 180, el = (v[1] ?? 12) * Math.PI / 180, fov = opts.fov || 32
      cam.position.set(center[0] + Math.sin(az) * Math.cos(el) * v[2], center[1] + Math.sin(el) * v[2], center[2] + Math.cos(az) * Math.cos(el) * v[2])
      cam.lookAt(center[0], center[1], center[2])
      cam.fov = fov
    }
    cam.aspect = cw / ch
    cam.updateProjectionMatrix()
    cam.updateMatrixWorld(true)
    const x = (i % cols) * cw, y = (rows - 1 - Math.floor(i / cols)) * ch
    renderer.setViewport(x, y, cw, ch)
    renderer.setScissor(x, y, cw, ch)
    renderer.setScissorTest(true)
    renderer.render(scene, cam)
  }
  renderer.setScissorTest(false)
  return { calls: Math.round(renderer.info.render.calls / views.length), tris: Math.round(renderer.info.render.triangles / views.length) }
}

function setDay(day) {
  scene.background.set(day ? 0x8fb6d4 : 0x16233a)
  scene.fog.color.set(day ? 0xa9c8de : 0x1b2940)
  scene.fog.density = day ? 0.006 : 0.02
  hemi.intensity = day ? 1.65 : .34
  hemi.color.set(day ? 0xc9e3ff : 0x6f8fc4)
  hemi.groundColor.set(day ? 0xcaab94 : 0x2c3850)
  sun.intensity = day ? 3.13 : .28
  sun.color.set(day ? 0xffefd3 : 0x8fb2e6)
  rim.intensity = day ? .5 : .18
  snow.material.color.set(day ? 0xdfe8ef : 0x8a9bb4)
  water.material.color.set(day ? 0x6f93a6 : 0x2e4a63)
}
function idleState() {
  S.riding = false; S.sled = { x: 200, z: 200, yaw: 0 }; S.fires = []; S.min = 0
  S.gear = { planter: false }; S.crop = null; S.cast = null; S.mitts = 1
  setDay(true)
}

api.sled = o => {
  idleState()
  const yaw = o.yaw ?? 0, t = o.t ?? 1.2
  S.sled = { x: 0, z: 0, yaw }
  snow.visible = true; snow.position.y = GY; water.visible = false
  P.x = 50; P.z = 50; P.y = 0
  cam.position.set(4, GY + 1.5, 4)
  for (let i = 0; i < 40; i++) animate(P, S, t - 40 / 30 + i / 30, 1 / 30, 0, 0)
  rod(null, t, false); planter(S)
  const views = o.views || [[35, 14, 4.4], [90, 5, 4.4], [150, 14, 4.4], [215, 18, 4.4]]
  const info = renderViews(views, [0, GY + .60, 0], { fov: o.fov || 32 })
  info.visible = scene.getObjectByName('sled')?.visible
  return info
}

api.dash = o => {
  idleState()
  const t = o.t ?? 1.2, steer = o.steer ?? 0, speed = o.speed ?? 0, yaw = o.yaw ?? 0, pitch = o.pitch ?? -.092
  S.riding = true
  snow.visible = true; snow.position.y = GY; water.visible = false
  P.x = 50; P.z = 50; P.y = 0
  for (let i = 0; i < 50; i++) {
   cam.position.set(0, GY + 1.4, 0)
   cam.rotation.set(pitch, yaw, 0); cam.updateMatrixWorld(true)
   animate(P, S, t - 50 / 30 + i / 30, 1 / 30, i > 30 ? steer : 0, i > 30 ? speed : 0)
  }
  rod(null, t, false); planter(S)
  return renderViews([{ fp: true, pos: [0, GY + 1.4, 0], rot: [pitch, yaw, 0], fov: 56 }], [0, 0, 0])
}

const FISH_POS = [-25, 1.74, -7.9]
function fishCast(phase, extra = 0) {
  const start = 10
  let bite = start + 2.8, caught = null, tNow = start + 1.5
  if (phase === 'fly') tNow = start + .58
  else if (phase === 'land') tNow = start + 1.5
  else if (phase === 'bite') { bite = start + 1.2; tNow = bite + .4 + extra }
  else if (phase === 'caught') { bite = start + 1.2; caught = start + 1.5; tNow = caught + .42 + extra }
  return { cast: { start, bite, caught, window: 1.65, wait: 2.6, minutes: 15, cooldown: 60, angle: 0, fromYaw: 0, fromTilt: -.2 }, tNow }
}
function fishWarm(cast, tNow, pitch, yaw, mitts) {
  cam.position.set(FISH_POS[0], FISH_POS[1], FISH_POS[2])
  cam.rotation.set(pitch, yaw, 0); cam.updateMatrixWorld(true)
  const t0 = cast.start
  const n = Math.max(1, Math.ceil((tNow - t0) * 30))
  for (let i = 0; i <= n; i++) {
    const tt = t0 + (tNow - t0) * i / n
    cam.rotation.set(pitch, yaw, 0); cam.updateMatrixWorld(true)
    rod(cast, tt, mitts)
  }
  rod(cast, tNow, mitts)
}
api.fish = o => {
  idleState()
  S.riding = false; snow.visible = false; water.visible = true
  P.x = 50; P.z = 50; P.y = 0
  const phase = o.phase || 'land', pitch = o.pitch ?? -.62, yaw = o.yaw ?? 0, mitts = o.mitts ?? 1
  const { cast, tNow } = fishCast(phase, o.t ?? 0)
  // hide campfire light etc.
  const pl = scene.children.find(c => c.isPointLight); if (pl) pl.intensity = 0
  cam.position.set(FISH_POS[0], FISH_POS[1], FISH_POS[2])
  fishWarm(cast, tNow, pitch, yaw, mitts)
  const views = o.views || [{ fp: true, pos: FISH_POS, rot: [pitch, yaw, 0], fov: 56 }]
  return renderViews(views, [0, 0, 0])
}
api.trout = o => {
  idleState()
  S.riding = false; snow.visible = false; water.visible = true
  P.x = 50; P.z = 50; P.y = 0
  const acc = o.f ?? .55 // seconds after the catch (0..1 maps trout from bobber to camera)
  const { cast } = fishCast('caught', 0)
  const tNow = cast.caught + acc
  const pitch = o.pitch ?? -.62, yaw = o.yaw ?? 0, mitts = o.mitts ?? 1
  cam.position.set(FISH_POS[0], FISH_POS[1], FISH_POS[2]); cam.rotation.set(pitch, yaw, 0)
  fishWarm(cast, tNow, pitch, yaw, mitts)
  const trout = scene.getObjectByName('trout')
  const c = trout ? [trout.position.x, trout.position.y, trout.position.z] : FISH_POS
  const views = o.views || [[30, 14, 1.25], [120, 10, 1.25], [210, 14, 1.25], [90, 70, 1.35]]
  return renderViews(views, c, { fov: o.fov || 30 })
}
api.fire = o => {
  idleState()
  if (!o.day) setDay(false)
  const t = o.t ?? 1.3
  S.sled = { x: 200, z: 200, yaw: 0 }
  snow.visible = true; snow.position.y = GY; water.visible = false
  S.fires = [{ x: 0, z: 0, until: 100 }]; S.min = 0
  P.x = 2.2; P.z = 2.8; P.y = GY
  cam.position.set(4, GY + 1.5, 4)
  for (let i = 0; i < 40; i++) animate(P, S, t - 40 / 30 + i / 30, 1 / 30, 0, 0)
  // preview-only: the live game fire light is tuned for dark dusk scenes; allow dimming here
  const pl = scene.children.find(c => c.isPointLight)
  if (pl) pl.intensity *= (o.light ?? (o.day ? .12 : 1))
  rod(null, t, false); planter(S)
  const views = o.views || [[30, 16, 3.4], [110, 12, 3.4], [200, 24, 3.6], [20, 58, 4.2]]
  return renderViews(views, [0, GY + .42, 0], { fov: o.fov || 32 })
}
api.planter = o => {
  idleState()
  snow.visible = true; snow.position.y = 0; water.visible = false
  const box = scene.getObjectByName('planter'); if (box) box.position.set(0, 0, 0)
  S.gear = { planter: true }; S.crop = { id: o.crop || 'berry', growth: o.growth ?? 1080, water: 840 }
  P.x = 50; P.z = 50; P.y = 0
  animate(P, S, 1, 1 / 30, 0, 0); rod(null, 1, false); planter(S)
  const views = o.views || [[25, 14, 2.7], [90, 8, 2.7], [200, 18, 2.7], [35, 38, 2.9]]
  return renderViews(views, [0, .52, 0], { fov: o.fov || 32 })
}

window.__props = api
api.ready = true
