// Dev-only first-person gesture preview. Driven by dev/shoot-gesture.mjs.
// Reproduces the camera-space hand root from world.js gloves() (scale .58,
// clearance push, mug + steam, supplyView) so poses can be inspected statically.
import * as T from '../node_modules/three/build/three.module.js'
import {makeGlove} from '../gloves.mjs'
import {actions} from '../gestures.js'
import {supplyView, supply} from '../supplies.mjs'

const canvas = document.getElementById('c')
const renderer = new T.WebGLRenderer({ canvas, antialias: true, preserveDrawingBuffer: true })
renderer.outputColorSpace = T.SRGBColorSpace
const scene = new T.Scene()
const camera = new T.PerspectiveCamera(56, 16 / 9, .045, 80)
scene.add(camera)
const errors = []
const errBox = document.getElementById('err')
const fail = e => { errors.push(String(e?.stack || e?.message || e)); errBox.textContent = errors.join('\n') }
window.addEventListener('error', e => fail(e.message || e))
window.addEventListener('unhandledrejection', e => fail(e.reason))

// Soft dark-blue studio backdrop that fills each cell exactly.
const bgTex = (() => {
  const c = document.createElement('canvas'); c.width = 96; c.height = 256
  const g = c.getContext('2d')
  const lin = g.createLinearGradient(0, 0, 0, 256)
  lin.addColorStop(0, '#1a2a3d'); lin.addColorStop(.52, '#213750'); lin.addColorStop(1, '#0b141f')
  g.fillStyle = lin; g.fillRect(0, 0, 96, 256)
  const rad = g.createRadialGradient(48, 150, 2, 48, 150, 150)
  rad.addColorStop(0, 'rgba(142,182,214,.26)'); rad.addColorStop(.55, 'rgba(110,150,185,.08)'); rad.addColorStop(1, 'rgba(110,150,185,0)')
  g.fillStyle = rad; g.fillRect(0, 0, 96, 256)
  const t = new T.CanvasTexture(c); t.colorSpace = T.SRGBColorSpace
  return t
})()
const backdrop = new T.Mesh(new T.PlaneGeometry(1, 1), new T.MeshBasicMaterial({ map: bgTex, depthTest: false, depthWrite: false, fog: false }))
backdrop.renderOrder = -10; backdrop.frustumCulled = false; camera.add(backdrop); backdrop.position.z = -4

// Daylight approximation (noon): cool sky fill + warm key from upper left of the view.
const hemi = new T.HemisphereLight(0xc9e3ff, 0x8f8178, 1.5)
const key = new T.DirectionalLight(0xffefd3, 2.05); key.position.set(-1.5, 2.3, 1.7)
const fill = new T.DirectionalLight(0xa9c9f2, .55); fill.position.set(1.9, -.1, 1.3)
const rim = new T.DirectionalLight(0xbfe0ff, .45); rim.position.set(.7, 1.3, -2.6)
scene.add(hemi, key, fill, rim)

const glowTex = (() => {
  const c = document.createElement('canvas'); c.width = c.height = 64
  const g = c.getContext('2d'), r = g.createRadialGradient(32, 32, 0, 32, 32, 32)
  for (const [k, v] of [[0, 1], [.12, .7], [.46, .21], [1, 0]]) r.addColorStop(k, 'rgba(255,255,255,' + v + ')')
  g.fillStyle = r; g.fillRect(0, 0, 64, 64)
  return new T.CanvasTexture(c)
})()

// --- First-person rig, mirroring world.js gloves() -------------------------
const root = new T.Group(); root.name = 'First person'; root.matrixAutoUpdate = false
camera.add(root)
const hands = [makeGlove(root, -1), makeGlove(root, 1)]
const sleeves = new Set()
const round = new T.CylinderGeometry(.5, .5, 1, 12)
const plain = new T.MeshLambertMaterial()
function part(x, y, z, w, h, d, color, geo, mat = plain, parent = scene) {
  const m = new T.Mesh(geo, mat.clone()); m.material.color.set(color)
  m.position.set(x, y, z); m.scale.set(w, h, d); parent.add(m); return m
}
const mug = new T.Group(); root.add(mug)
part(0, 0, 0, .112, .105, .112, 0xa7cec9, round, plain, mug)
part(0, .052, 0, .11, .004, .11, 0x552709, round, plain, mug)
part(0, .054, 0, 1, 1, 1, 0x293d47, new T.TorusGeometry(.056, .0037, 8, 36), plain, mug).rotation.x = Math.PI / 2
part(.057, -.002, 0, .54, .67, 1, 0x8db3aa, new T.TorusGeometry(.054, .011, 7, 24), plain, mug)
part(0, -.038, 0, .114, .006, .114, 0x2a4652, round, plain, mug)
const steam = Array.from({ length: 4 }, () => {
  const s = new T.Sprite(new T.SpriteMaterial({ map: glowTex, color: 0xc3e1ef, opacity: 0, depthWrite: false, blending: T.AdditiveBlending }))
  s.material.fog = false; s.scale.set(1, 1, 1); mug.add(s); return s
})
const pose = actions(root, hands, mug, steam)
for (const h of hands) if (h.sleeve) sleeves.add(h.sleeve)
const supplies = supplyView(scene)

// --- Gallery of supply models -------------------------------------------------
const galleryRoot = new T.Group(); galleryRoot.visible = false; scene.add(galleryRoot)
const galleryPivots = new Map()
function galleryPivot(id) {
  if (!galleryPivots.has(id)) {
    const model = supply(id)
    const pivot = new T.Group(), holder = new T.Group()
    holder.add(model); pivot.add(holder); galleryRoot.add(pivot)
    pivot.updateMatrixWorld(true)
    // Measure in model space, then centre the holder.
    pivot.position.set(0, 0, 0); pivot.rotation.set(0, 0, 0)
    const box = new T.Box3().setFromObject(model)
    const center = box.getCenter(new T.Vector3()), size = box.getSize(new T.Vector3())
    holder.position.copy(center).negate()
    const disc = new T.Mesh(new T.CircleGeometry(1, 40), new T.MeshBasicMaterial({ color: 0x0a131d, transparent: true, opacity: .35, depthWrite: false }))
    disc.rotation.x = -Math.PI / 2; disc.position.y = -size.y * .5 - .004
    disc.scale.setScalar(Math.max(size.x, size.z) * .62 + .02)
    holder.add(disc)
    pivot.userData = { center, size, radius: Math.max(size.length() * .5, .02), disc }
    galleryPivots.set(id, pivot)
  }
  return galleryPivots.get(id)
}

const labels = document.getElementById('labels')
const v3 = new T.Vector3(), camDir = new T.Vector3()
let W = 0, H = 0
function layout(cellW, cellH, count, cols) {
  W = cellW * cols; H = cellH * Math.ceil(count / cols)
  renderer.setSize(W, H, false)
  canvas.style.width = W + 'px'; canvas.style.height = H + 'px'
  labels.innerHTML = ''
}
function label(text, col, row, cellW, cellH) {
  const d = document.createElement('div')
  d.style.left = col * cellW + 'px'; d.style.top = row * cellH + 'px'
  d.innerHTML = text
  labels.appendChild(d)
}
function rect(col, row, cellW, cellH, rows) {
  return [col * cellW, H - (row + 1) * cellH, cellW, cellH]
}
function setBackdrop(aspect, fov) {
  const half = Math.tan(fov * Math.PI / 360) * 4 * 1.03
  backdrop.scale.set(half * 2 * aspect, half * 2, 1)
}

// Project visible hand/prop geometry to NDC to check framing.
function measure(tag) {
  scene.updateMatrixWorld(true)
  let minX = 9, maxX = -9, minY = 9, maxY = -9, n = 0
  root.traverse(o => {
    if (!o.isMesh || sleeves.has(o) || !o.visible) return
    let vis = true
    for (let p = o.parent; p; p = p.parent) if (p.visible === false) { vis = false; break }
    if (!vis) return
    if (o.isSkinnedMesh) {
      o.skeleton.update()
      const pos = o.geometry.attributes.position, stride = Math.max(1, Math.floor(pos.count / 160))
      for (let i = 0; i < pos.count; i += stride) {
        o.getVertexPosition(i, v3); v3.applyMatrix4(o.matrixWorld).project(camera)
        if (v3.x < minX) minX = v3.x; if (v3.x > maxX) maxX = v3.x
        if (v3.y < minY) minY = v3.y; if (v3.y > maxY) maxY = v3.y
        n++
      }
    } else {
      if (!o.geometry.boundingBox) o.geometry.computeBoundingBox()
      const b = o.geometry.boundingBox
      for (const x of [b.min.x, b.max.x]) for (const y of [b.min.y, b.max.y]) for (const z of [b.min.z, b.max.z]) {
        v3.set(x, y, z).applyMatrix4(o.matrixWorld).project(camera)
        if (v3.x < minX) minX = v3.x; if (v3.x > maxX) maxX = v3.x
        if (v3.y < minY) minY = v3.y; if (v3.y > maxY) maxY = v3.y
        n++
      }
    }
  })
  return n ? [minX, minY, maxX, maxY].map(v => +v.toFixed(2)) : null
}

const api = {
  ready: false, errors,
  // Hand-local positions (metres, hand group frame) of the palm joints for design reference.
  probe(curl = .9, pinch = false) {
    const out = {}
    for (const side of [-1, 1]) {
      const g = makeGlove(new T.Group(), side)
      g.close(curl, pinch); g.hand.updateMatrixWorld(true)
      const w = b => b.getWorldPosition(new T.Vector3()).toArray().map(v => +v.toFixed(3))
      out[side > 0 ? 'right' : 'left'] = { thumbBase: w(g.thumb), thumbTip: w(g.end), fingers: g.fingers.map(f => [w(f.knuckle), w(f.middle), w(f.tip)]) }
    }
    return out
  },
  show(spec) {
    const cells = spec.cells || []
    const cols = spec.cols || Math.min(3, cells.length), rows = Math.ceil(cells.length / cols)
    const cellW = spec.cellW || 480, cellH = spec.cellH || Math.round(cellW * 9 / 16)
    layout(cellW, cellH, cells.length, cols)
    galleryRoot.visible = false; root.visible = true; backdrop.visible = true
    const info = []
    renderer.setScissorTest(true)
    cells.forEach((cell, i) => {
      const col = i % cols, row = Math.floor(i / cols)
      const [x, y, w, h] = rect(col, row, cellW, cellH, rows)
      const aspect = w / h
      camera.fov = 56; camera.aspect = aspect; camera.updateProjectionMatrix()
      camera.position.set(0, 0, 0); camera.rotation.set(0, 0, 0)
      setBackdrop(aspect, 56)
      const scale = .58, clearance = ['sip', 'eat', 'saw', 'camera'].includes(cell.name) ? .063 : 0
      root.matrix.set(scale, 0, 0, 0, 0, scale, 0, 0, 0, 0, scale, -scale * clearance, 0, 0, 0, 1)
      root.matrixWorldNeedsUpdate = true
      camera.updateMatrixWorld(true)
      const g = { name: cell.name || '', item: cell.item || undefined, u: cell.u ?? .45 }
      let srcItem = null
      if (cell.source) {
        srcItem = { id: cell.source, x: cell.sourceX ?? 0.12, y: cell.sourceY ?? -1.55, z: cell.sourceZ ?? -1.04, a: 0 }
        g.source = srcItem
      }
      const point = pose(g, 0, cell.walk || 0, cell.run || 0, cell.phase || 0, cell.t ?? 1.2, 0, cell.mitts ? 1 : 0)
      if (srcItem) root.updateWorldMatrix(true, false)
      supplies.sync(srcItem ? [srcItem] : [])
      supplies.update(srcItem ? g : null, root, point)
      scene.updateMatrixWorld(true)
      renderer.setViewport(x, y, w, h); renderer.setScissor(x, y, w, h)
      renderer.render(scene, camera)
      const ndc = measure()
      info.push({ cell: [cell.name || 'idle', cell.item || '', cell.u ?? .45, cell.source || ''].join(':'), ndc })
      label(`<b>${cell.label || (cell.name || 'idle') + (cell.item ? ' · ' + cell.item : '')}</b>  u=${(+((cell.u ?? .45))).toFixed(2)}` + (cell.source ? `  src=${cell.source}` : '') + (ndc ? `  <span style="opacity:.55">[${ndc.join(' ')}]</span>` : ''), col, row, cellW, cellH)
    })
    renderer.setScissorTest(false)
    return { w: W, h: H, cells: info }
  },
  gallery(spec) {
    const ids = spec.ids || []
    const cols = spec.cols || Math.min(5, ids.length), rows = Math.ceil(ids.length / cols)
    const cellW = spec.cellW || 280, cellH = spec.cellH || Math.round(cellW * 9 / 16)
    layout(cellW, cellH, ids.length, cols)
    root.visible = false; backdrop.visible = false; galleryRoot.visible = true
    renderer.setScissorTest(true)
    renderer.setClearColor(0x1b2d41, 1)
    renderer.clear()
    for (const p of galleryPivots.values()) p.visible = false
    ids.forEach((id, i) => {
      const col = i % cols, row = Math.floor(i / cols)
      const [x, y, w, h] = rect(col, row, cellW, cellH, rows)
      const aspect = w / h
      renderer.setViewport(x, y, w, h); renderer.setScissor(x, y, w, h)
      // Per-cell tinted backdrop via scissor clear keeps the gallery readable.
      const pivot = galleryPivot(id)
      pivot.visible = true
      pivot.rotation.set(spec.pitch ?? 0.0, spec.yaw ?? -0.55, 0)
      const { radius, size, center } = pivot.userData
      const fov = 30, vHalf = fov * Math.PI / 360, hHalf = Math.atan(Math.tan(vHalf) * aspect)
      const dist = radius / Math.sin(Math.min(vHalf, hHalf)) * (spec.pad ?? 1.16)
      camera.fov = fov; camera.aspect = aspect; camera.updateProjectionMatrix()
      camera.position.set(0, Math.sin(spec.elev ?? .32) * dist * 0, 0); camera.rotation.set(0, 0, 0)
      pivot.position.set(0, 0, -dist)
      // Tilt the object down toward the camera by moving the pivot slightly up.
      camera.position.set(0, Math.sin(spec.elev ?? .28) * dist, Math.cos(spec.elev ?? .28) * 0)
      camera.lookAt(0, 0, -dist)
      scene.updateMatrixWorld(true)
      renderer.render(scene, camera)
      pivot.visible = false
      label(`<b>${id}</b>`, col, row, cellW, cellH)
    })
    renderer.setScissorTest(false)
    return { w: W, h: H, ids }
  }
}
window.__gesture = api
api.ready = true
