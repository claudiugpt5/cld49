// Dev-only character preview. Serves nothing; shoot.mjs drives it headlessly.
import * as T from '../node_modules/three/build/three.module.js'

const canvas = document.getElementById('c')
const renderer = new T.WebGLRenderer({ canvas, antialias: true, preserveDrawingBuffer: true })
renderer.outputColorSpace = T.SRGBColorSpace
renderer.toneMapping = T.ACESFilmicToneMapping
renderer.toneMappingExposure = 1.0
const scene = new T.Scene()
scene.background = new T.Color(0x8fb6d4)
scene.fog = new T.FogExp2(0xa9c8de, 0.008)
// Daylight values approximated from world.js + atmosphere.js (noon, clear).
const hemi = new T.HemisphereLight(0xc9e3ff, 0xcaab94, 1.65)
const sun = new T.DirectionalLight(0xffefd3, 3.13)
sun.position.set(-6, 10, 7)
const rim = new T.DirectionalLight(0xaecbee, 0.5)
rim.position.set(7, 5, -8)
scene.add(hemi, sun, rim)
const ground = new T.Mesh(new T.CircleGeometry(70, 48), new T.MeshLambertMaterial({ color: 0xdfe8ef }))
ground.rotation.x = -Math.PI / 2
scene.add(ground)
const stage = new T.Group()
scene.add(stage)
const shadow = new T.Mesh(new T.CircleGeometry(1, 32), new T.MeshBasicMaterial({ color: 0x1b2a3a, transparent: true, opacity: 0.2, depthWrite: false }))
shadow.rotation.x = -Math.PI / 2
shadow.position.y = 0.012
scene.add(shadow)

const camera = new T.PerspectiveCamera(30, 1, 0.05, 400)
let actor = null, actorModule = null, speciesName = '', clock = 0, state = {}, box = new T.Box3(), center = new T.Vector3(), radius = 1
let viewMode = 'quarters'
const angles = {
  quarters: [[35, 14], [90, 8], [0, 8], [145, 16]],
  hero: [[32, 12]],
  side: [[90, 8]],
  front: [[0, 8]],
  back: [[160, 14]],
  top: [[20, 55]]
}
const errors = []
window.addEventListener('error', e => { errors.push(String(e.message || e)); document.getElementById('err').textContent = errors.join('\n') })
window.addEventListener('unhandledrejection', e => { errors.push(String(e.reason?.stack || e.reason)); document.getElementById('err').textContent = errors.join('\n') })

function measure(root) {
  root.updateMatrixWorld(true)
  const b = new T.Box3(), v = new T.Vector3()
  root.traverse(o => {
    if (o.isSkinnedMesh) {
      const p = o.geometry.attributes.position, stride = Math.max(1, Math.floor(p.count / 500))
      for (let i = 0; i < p.count; i += stride) { o.getVertexPosition(i, v); v.applyMatrix4(o.matrixWorld); b.expandByPoint(v) }
    } else if (o.isMesh) {
      if (!o.geometry.boundingBox) o.geometry.computeBoundingBox()
      const g = o.geometry.boundingBox
      for (const x of [g.min.x, g.max.x]) for (const y of [g.min.y, g.max.y]) for (const z of [g.min.z, g.max.z]) { v.set(x, y, z).applyMatrix4(o.matrixWorld); b.expandByPoint(v) }
    }
  })
  return b
}
function frameActor() {
  if (!actor) return
  box = measure(actor.root)
  box.getCenter(center)
  radius = Math.max(0.05, box.getSize(new T.Vector3()).length() / 2)
  if (stage.parent !== scene) scene.add(stage)
  const s = box.getSize(new T.Vector3())
  shadow.position.x = center.x; shadow.position.z = center.z
  shadow.scale.set(Math.max(0.1, s.x * 0.95), Math.max(0.1, s.z * 0.72), 1)
  shadow.material.opacity = Math.abs(box.min.y) < 0.4 ? 0.22 : 0
}
function applyState() {
  if (actor) actor.pose(state, clock, 0)
}
function step(dt) {
  dt = Math.min(0.1, Math.max(0, +dt || 0))
  clock += dt
  if (actor) actor.pose(state, clock, dt)
}
function render() {
  const w = innerWidth, h = innerHeight
  renderer.setSize(w, h, false)
  camera.aspect = w / h
  camera.updateProjectionMatrix()
  renderer.setScissorTest(false)
  renderer.clear()
  if (!actor) return
  const views = angles[viewMode] || angles.quarters
  const cols = views.length > 1 ? 2 : 1, rows = views.length > 1 ? Math.ceil(views.length / 2) : 1
  const cw = Math.floor(w / cols), ch = Math.floor(h / rows)
  for (let i = 0; i < views.length; i++) {
    const [azDeg, elDeg] = views[i]
    const az = azDeg * Math.PI / 180, el = elDeg * Math.PI / 180, fov = 30
    const dist = radius / Math.sin(fov * Math.PI / 360) * 1.12
    camera.fov = fov; camera.aspect = cw / ch; camera.updateProjectionMatrix()
    camera.position.set(center.x + Math.sin(az) * Math.cos(el) * dist, center.y + Math.sin(el) * dist, center.z + Math.cos(az) * Math.cos(el) * dist)
    camera.lookAt(center)
    const x = (i % cols) * cw, y = (rows - 1 - Math.floor(i / cols)) * ch
    renderer.setViewport(x, y, cw, ch); renderer.setScissor(x, y, cw, ch); renderer.setScissorTest(true)
    renderer.render(scene, camera)
  }
  renderer.setScissorTest(false)
}

const presets = {
  idle: {},
  rest: { rest: 1 },
  look: { look: 1, alert: 0.35 },
  graze: { grazing: 1 },
  alert: { alert: 1, look: 1 },
  walk: { speed: 1.1 },
  trot: { speed: 2.2 },
  run: { speed: 4.4 },
  fly: { flight: 1, speed: 3 },
  dig: { mode: 'dig' },
  home: { mode: 'home' },
  stay: { mode: 'stay' },
  pet: { mode: 'stay', petting: 1 }
}

const api = {
  ready: false,
  errors,
  presets,
  async select(species, opts = {}) {
    if (actor) { stage.remove(actor.root); actor = null }
    speciesName = species
    if (['hiker', 'visitor', 'player'].includes(species)) {
      const { human } = await import('../human.mjs')
      const rig = human(species)
      stage.add(rig.root)
      let dist = 0
      actor = {
        root: rig.root, rig,
        resetTo() { dist = 0 },
        pose(st = {}, t = 0, dt = 0) {
          const step = st.step || (species === 'hiker' ? 0.57 : 0.664)
          dist += (st.speed || 0) * dt
          rig.pose({ time: t, phase: dist / step, step, amount: Math.min(1, (st.speed || 0) / 0.9), run: Math.min(1, Math.max(0, ((st.speed || 0) - 2.6) / 1.4)), sit: st.sit || 0, crouch: st.crouch || 0, cold: st.cold || 0, look: st.look || 0, wave: st.wave || 0, carry: !!st.carry, limp: st.limp || 0, lean: st.lean || 0, forward: 1, floor: () => 0 })
        }
      }
    } else {
      actorModule = await import('../animal-' + species + '.js')
      actor = actorModule.create(stage)
    }
    if (actorModule?.presets) Object.assign(presets, actorModule.presets)
    if (opts.scale) actor.root.scale.multiplyScalar(opts.scale)
    if (opts.y) actor.root.position.y += opts.y
    state = { ...(opts.state || {}) }
    clock = 0
    frameActor()
    applyState()
    return { species, size: box.getSize(new T.Vector3()).toArray().map(v => +v.toFixed(3)), min: box.min.toArray().map(v => +v.toFixed(3)), max: box.max.toArray().map(v => +v.toFixed(3)), bounds: actor.bounds || null }
  },
  setState(obj) { state = { ...(obj || {}) }; applyState() },
  patchState(obj) { state = { ...state, ...(obj || {}) }; applyState() },
  preset(name) { state = { ...(presets[name] || {}) }; applyState() },
  reset() { clock = 0; applyState() },
  step: step,
  stepTo(t) {
    // rewind then step deterministically at 30 Hz
    clock = 0; applyState()
    if (actor) { actor.resetTo?.(state) }
    const dt = 1 / 30
    while (clock < t - 1e-6) step(Math.min(dt, t - clock))
  },
  view(name) { viewMode = name; render() },
  render,
  frame() { frameActor(); render() },
  info() {
    return { species: speciesName, clock, state: { ...state }, size: box.getSize(new T.Vector3()).toArray(), bones: actor?.root ? (() => { const b = []; actor.root.traverse(o => { if (o.isBone) b.push(o.name) }); return b })() : [], current: actor?.current || actor?.clip || null }
  }
}
window.__preview = api
api.ready = true
// continuous playback when opened manually
const manual = new URLSearchParams(location.search).has('manual')
if (!manual) {
  let last = performance.now()
  const loop = now => { const dt = (now - last) / 1000; last = now; step(dt); render(); requestAnimationFrame(loop) }
  requestAnimationFrame(loop)
} else render()
