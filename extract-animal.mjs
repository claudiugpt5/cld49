// Convert a Quaternius Ultimate Animated Animals GLB (CC0 1.0, via poly.pizza)
// into a compact data module for animals/rig.js.
// Run: node extract-animal.mjs <model.glb> <EXPORT_NAME> <out.js> [--clips Idle,Walk,...]
import { readFileSync, writeFileSync } from 'node:fs'
import * as T from './node_modules/three/build/three.module.js'
import { GLTFLoader } from './node_modules/three/examples/jsm/loaders/GLTFLoader.js'

const [file, exportName, outFile, ...flags] = process.argv.slice(2)
if (!file || !exportName || !outFile) {
  console.error('usage: node extract-animal.mjs <model.glb> <EXPORT_NAME> <out.js> [--clips Idle,Walk,...]')
  process.exit(1)
}
const keepArg = flags.indexOf('--clips')
const only = keepArg >= 0 ? flags[keepArg + 1].split(',') : null

const b64 = typed => Buffer.from(typed.buffer, typed.byteOffset, typed.byteLength).toString('base64')
const q16 = (v, range) => Math.max(-32767, Math.min(32767, Math.round(v / range * 32767)))
// Normals are stored in an Int8Array (normalized), so they must be scaled to +-127, not +-32767.
const q8 = v => Math.max(-127, Math.min(127, Math.round(v * 127)))
const weldStatic = flags.includes('--weld-static')

const buf = readFileSync(file)
const gltf = await new Promise((res, rej) => new GLTFLoader().parse(
  buf.buffer.slice(buf.byteOffset, buf.byteOffset + buf.byteLength), '', res, rej))
const scene = gltf.scene
scene.updateMatrixWorld(true)

// ---- nodes (everything except the skinned primitives) ----
const nodes = [], index = new Map(), bones = []
let meshParent = -1
const skinned = []
function walk(obj, parentIdx) {
  if (obj.isSkinnedMesh) { skinned.push(obj); return }
  // keep only the object hierarchy that carries bones or the mesh group
  const i = nodes.length
  index.set(obj, i)
  nodes.push({
    parent: parentIdx, name: obj.name, bone: !!obj.isBone,
    pos: obj.position.toArray(), quat: obj.quaternion.toArray(), scale: obj.scale.toArray(), obj
  })
  if (obj.isBone) bones.push(obj)
  for (const child of obj.children) walk(child, i)
  if (parentIdx < 0) { /* root */ }
}
for (const child of scene.children) walk(child, -1)
if (!skinned.length) throw Error('no skinned mesh found')
for (const mesh of skinned) {
  let p = mesh.parent
  while (p && !index.has(p)) p = p.parent
  if (p) meshParent = index.get(p)
}
// drop nodes that are neither bones nor ancestors of a bone/mesh parent
const needed = new Set()
function need(i) {
  if (needed.has(i)) return
  needed.add(i)
  if (nodes[i].parent >= 0) need(nodes[i].parent)
}
nodes.forEach((n, i) => { if (n.bone || i === meshParent) need(i) })
// rebuild compact node list, preserving order (parents before children)
const remap = new Map(), kept = []
nodes.forEach((n, i) => {
  if (!needed.has(i)) return
  remap.set(i, kept.length)
  kept.push({ parent: n.parent >= 0 ? remap.get(n.parent) : -1, name: n.name, bone: n.bone, pos: n.pos, quat: n.quat, scale: n.scale })
})
meshParent = remap.get(meshParent)
const boneNames = kept.filter(n => n.bone).map(n => n.name)
const boneIdx = new Map(boneNames.map((n, i) => [n, i]))

// sanity: the runtime rebuilds the same skeleton
const refSkeleton = skinned[0].skeleton
if (refSkeleton.bones.map(b => b.name).join() !== boneNames.join()) {
  console.warn('note: skeleton bone order differs from node order; remapping by name')
}
// inverse bind matrices, ordered like boneNames
const invByName = new Map(refSkeleton.bones.map((b, i) => [b.name, refSkeleton.boneInverses[i].elements]))
const inv = new Float32Array(boneNames.length * 16)
boneNames.forEach((n, i) => { const m = invByName.get(n); if (m) inv.set(m, i * 16) })

// ---- geometry: merge all primitives into one vertex-coloured skinned surface ----
const P = [], N = [], C = [], J = [], W = [], I = []
let vertexBase = 0
const worldBox = new T.Box3()
const v = new T.Vector3()
const skinMat = new Map()
const boneWorldRest = new Map()
for (const n of kept) if (n.bone) {
  // world matrix of the rest pose from the hierarchy
  const chain = []
  for (let p = kept.indexOf(n); p >= 0; p = kept[p].parent) chain.unshift(kept[p])
  const m = new T.Matrix4(), q = new T.Quaternion(), s = new T.Vector3(), t = new T.Vector3()
  for (const c of chain) m.multiply(new T.Matrix4().compose(t.fromArray(c.pos), q.fromArray(c.quat), s.fromArray(c.scale)))
  boneWorldRest.set(n.name, m)
  skinMat.set(n.name, m.clone().multiply(new T.Matrix4().fromArray(invByName.get(n.name))))
}
// Non-skinned meshes parented to a bone (e.g. the stag's antlers) are rigidly bound to that bone.
const attached = []
scene.traverse(obj => {
  if (!obj.isMesh || obj.isSkinnedMesh) return
  let p = obj.parent
  while (p && !p.isBone) p = p.parent
  if (p) { obj.updateWorldMatrix(true, false); attached.push({ mesh: obj, bone: p }) }
})
for (const mesh of skinned) {
  const g = mesh.geometry, pos = g.attributes.position, nor = g.attributes.normal, si = g.attributes.skinIndex, sw = g.attributes.skinWeight
  const map = mesh.skeleton.bones.map(b => boneIdx.get(b.name))
  if (map.some(i => i === undefined)) throw Error('bone not found in node list: ' + mesh.skeleton.bones.map(b => b.name))
  const col = mesh.material.color
  const idx = g.index ? g.index.array : null
  // visual bind-pose bounds: skinned position = boneWorld * inverseBind * pos
  for (let k = 0; k < pos.count; k++) {
    v.fromBufferAttribute(pos, k)
    const acc = new T.Vector3()
    for (let c = 0; c < 4; c++) {
      const wgt = sw.getComponent(k, c); if (!wgt) continue
      const sm = skinMat.get(boneNames[map[si.getComponent(k, c)]])
      acc.addScaledVector(new T.Vector3().copy(v).applyMatrix4(sm), wgt)
    }
    worldBox.expandByPoint(acc)
  }
  for (let k = 0; k < pos.count; k++) {
    P.push(pos.getX(k), pos.getY(k), pos.getZ(k))
    if (nor) N.push(q8(nor.getX(k)), q8(nor.getY(k)), q8(nor.getZ(k)))
    else N.push(0, 0, 0)
    C.push(Math.round(col.r * 255), Math.round(col.g * 255), Math.round(col.b * 255))
    let w0 = sw.getX(k), w1 = sw.getY(k), w2 = sw.getZ(k), w3 = sw.getW(k)
    const sum = w0 + w1 + w2 + w3 || 1
    w0 /= sum; w1 /= sum; w2 /= sum; w3 /= sum
    J.push(map[si.getX(k)] ?? 0, map[si.getY(k)] ?? 0, map[si.getZ(k)] ?? 0, map[si.getW(k)] ?? 0)
    W.push(Math.round(w0 * 255), Math.round(w1 * 255), Math.round(w2 * 255), Math.round(w3 * 255))
  }
  if (idx) for (const k of idx) I.push(k + vertexBase)
  else for (let k = 0; k < pos.count; k++) I.push(k + vertexBase)
  vertexBase += pos.count
}
for (const { mesh, bone } of attached) {
  const g = mesh.geometry, pos = g.attributes.position, nor = g.attributes.normal, idx = g.index ? g.index.array : null
  const col = mesh.material.color
  const skinRest = boneWorldRest.get(bone.name).clone().multiply(new T.Matrix4().fromArray(invByName.get(bone.name)))
  const toLocal = skinRest.clone().invert().multiply(mesh.matrixWorld)
  const nm = new T.Matrix3().getNormalMatrix(toLocal), det = toLocal.determinant(), bi = boneIdx.get(bone.name)
  const colR = Math.round(col.r * 255), colG = Math.round(col.g * 255), colB = Math.round(col.b * 255)
  if (!weldStatic) {
    for (let k = 0; k < pos.count; k++) {
      v.fromBufferAttribute(pos, k).applyMatrix4(toLocal); worldBox.expandByPoint(v.clone().applyMatrix4(skinRest))
      P.push(v.x, v.y, v.z)
      v.set(nor.getX(k), nor.getY(k), nor.getZ(k)).applyMatrix3(nm).normalize(); N.push(q8(v.x), q8(v.y), q8(v.z))
      C.push(colR, colG, colB); J.push(bi, 0, 0, 0); W.push(255, 0, 0, 0)
    }
    const flip = det < 0, n = idx ? idx.length : pos.count
    for (let k = 0; k < n; k += 3) {
      const a = idx ? idx[k] : k, b = idx ? idx[k + 1] : k + 1, c = idx ? idx[k + 2] : k + 2
      I.push(vertexBase + a, vertexBase + (flip ? c : b), vertexBase + (flip ? b : c))
    }
    vertexBase += pos.count
  } else {
    // weld split vertices by position and average their normals (smaller, smooth shading)
    const remapV = new Int32Array(pos.count), acc = new Map()
    let count = 0
    for (let k = 0; k < pos.count; k++) {
      v.fromBufferAttribute(pos, k).applyMatrix4(toLocal)
      const kk = v.x.toFixed(4) + ',' + v.y.toFixed(4) + ',' + v.z.toFixed(4)
      let e = acc.get(kk)
      if (!e) { e = { i: count++, x: v.x, y: v.y, z: v.z, nx: 0, ny: 0, nz: 0 }; acc.set(kk, e); worldBox.expandByPoint(v.clone().applyMatrix4(skinRest)) }
      v.set(nor.getX(k), nor.getY(k), nor.getZ(k)).applyMatrix3(nm).normalize()
      e.nx += v.x; e.ny += v.y; e.nz += v.z
      remapV[k] = e.i
    }
    const list = [...acc.values()].sort((a, b) => a.i - b.i)
    for (const e of list) {
      const l = Math.hypot(e.nx, e.ny, e.nz) || 1
      P.push(e.x, e.y, e.z); N.push(q8(e.nx / l), q8(e.ny / l), q8(e.nz / l))
      C.push(colR, colG, colB); J.push(bi, 0, 0, 0); W.push(255, 0, 0, 0)
    }
    const flip = det < 0, n = idx ? idx.length : pos.count
    for (let k = 0; k < n; k += 3) {
      const a = remapV[idx ? idx[k] : k], b = remapV[idx ? idx[k + 1] : k + 1], c = remapV[idx ? idx[k + 2] : k + 2]
      if (a === b || b === c || a === c) continue
      I.push(vertexBase + a, vertexBase + (flip ? c : b), vertexBase + (flip ? b : c))
    }
    vertexBase += list.length
  }
}
if (!N.some(x => x)) throw Error('source has no normals')

// ---- deform bones: only keep bones that deform the mesh or carry one that does ----
const deform = new Set()
for (const mesh of skinned) {
  const si = mesh.geometry.attributes.skinIndex, sw = mesh.geometry.attributes.skinWeight, map = mesh.skeleton.bones.map(b => boneIdx.get(b.name))
  for (let k = 0; k < si.count; k++) for (let c = 0; c < 4; c++) if (sw.getComponent(k, c) > 0) deform.add(map[si.getComponent(k, c)])
}
for (const { bone } of attached) deform.add(boneIdx.get(bone.name))
const keepBone = new Set(deform)
kept.forEach((n, i) => {
  if (!n.bone) return
  let p = n.parent
  while (p >= 0) { if (kept[p].bone) keepBone.add(kept[p].bone ? boneIdx.get(kept[p].name) : -1); p = kept[p].parent }
})
const keepName = new Set([...keepBone].map(i => boneNames[i]))

// ---- animations ----
const byBase = new Map()
for (const clip of gltf.animations) {
  const base = clip.name.split('|').pop()
  if (!byBase.has(base)) byBase.set(base, clip)
}
// fit stride speeds from the walk/gallop cycles: planted paws slide back at ground speed
function cycleSpeed(clip) {
  // paw centroids: vertices mostly weighted to a lower-leg bone, across all primitives
  const paw = {}
  for (const boneName of ['FrontLowerLegL', 'FrontLowerLegR', 'BackLowerLegL', 'BackLowerLegR']) {
    const list = []
    for (const mesh of skinned) {
      const g = mesh.geometry, si = g.attributes.skinIndex, sw = g.attributes.skinWeight, p = g.attributes.position
      const bi = mesh.skeleton.bones.findIndex(b => b.name === boneName); if (bi < 0) continue
      for (let i = 0; i < p.count; i += 1) {
        let w = 0
        for (let c = 0; c < 4; c++) if (si.getComponent(i, c) === bi) w += sw.getComponent(i, c)
        if (w > .5) list.push(new T.Vector3().fromBufferAttribute(p, i))
      }
    }
    if (list.length) paw[boneName] = list
  }
  const mixer = new T.AnimationMixer(scene)
  const action = mixer.clipAction(clip); action.play()
  const samples = 48, tracks = Object.fromEntries(Object.keys(paw).map(k => [k, []]))
  for (let i = 0; i <= samples; i++) {
    const t = clip.duration * i / samples
    mixer.setTime(t); scene.updateMatrixWorld(true)
    for (const boneName of Object.keys(paw)) {
      const bone = bones.find(b => b.name === boneName)
      const sm = new T.Matrix4().multiplyMatrices(bone.matrixWorld, refSkeleton.boneInverses[refSkeleton.bones.indexOf(bone)])
      const c = new T.Vector3()
      for (const o of paw[boneName]) c.add(new T.Vector3().copy(o).applyMatrix4(sm))
      c.multiplyScalar(1 / paw[boneName].length)
      tracks[boneName].push([t, c.x, c.y, c.z])
    }
  }
  mixer.stopAllAction(); mixer.uncacheRoot(scene)
  // models face +z; during ground contact a paw slides backwards (-z)
  const speeds = []
  for (const tr of Object.values(tracks)) {
    const ys = tr.map(s => s[2]), lo = Math.min(...ys), span = (Math.max(...ys) - lo) || 1
    const idx = tr.map((s, i) => s[2] < lo + span * .3 ? i : -1).filter(i => i >= 0)
    if (idx.length < 5) continue
    const n = idx.length, mt = idx.reduce((a, i) => a + tr[i][0], 0) / n, mz = idx.reduce((a, i) => a + tr[i][3], 0) / n
    let num = 0, den = 0
    for (const i of idx) { num += (tr[i][0] - mt) * (tr[i][3] - mz); den += (tr[i][0] - mt) ** 2 }
    if (den > 0) speeds.push(-num / den)
  }
  speeds.sort((a, b) => a - b)
  return speeds.length ? speeds[Math.floor(speeds.length / 2)] : 0
}

const clips = {}
let posRange = 0
const rawClips = {}
for (const [name, clip] of byBase) {
  if (only && !only.includes(name)) continue
  const q = {}, p = {}, s = {}
  for (const tr of clip.tracks) {
    const dot = tr.name.lastIndexOf('.')
    const bone = tr.name.slice(0, dot), prop = tr.name.slice(dot + 1)
    if (!keepName.has(bone)) continue
    if (prop === 'quaternion') {
      const n = tr.times.length, t = new Uint16Array(n), val = new Int16Array(n * 4)
      for (let i = 0; i < n; i++) { t[i] = Math.round(tr.times[i] / clip.duration * 65535); for (let c = 0; c < 4; c++) val[i * 4 + c] = q16(tr.values[i * 4 + c], 1) }
      q[bone] = [b64(t), b64(val), n]
    } else if (prop === 'position') {
      const n = tr.times.length
      for (let i = 0; i < n * 3; i++) posRange = Math.max(posRange, Math.abs(tr.values[i]))
      rawClips['p' + name + bone] = tr
      p[bone] = [tr.times, tr.values]
    } else if (prop === 'scale') {
      s[bone] = [Array.from(tr.times.map(x => +x.toFixed(4))), Array.from(tr.values.map(x => +x.toFixed(4)))]
    }
  }
  rawClips[name] = { duration: clip.duration, p }
  clips[name] = { d: +clip.duration.toFixed(5), q }
}
posRange = Math.max(posRange, 1e-6)
for (const [name, clip] of byBase) {
  if (!clips[name]) continue
  const p = {}
  for (const [bone, [times, values]] of Object.entries(rawClips[name].p)) {
    const n = times.length, t = new Uint16Array(n), val = new Int16Array(n * 3)
    for (let i = 0; i < n; i++) { t[i] = Math.round(times[i] / clip.duration * 65535); for (let c = 0; c < 3; c++) val[i * 3 + c] = q16(values[i * 3 + c], posRange) }
    p[bone] = [b64(t), b64(val), n]
  }
  if (Object.keys(p).length) clips[name].p = p
  const sp = rawClips[name].s
  if (sp) clips[name].s = sp
}
// natural speeds for locomotion clips
const natural = {}
for (const name of ['Walk', 'Gallop', 'Run']) {
  const clip = byBase.get(name)
  if (clip && clips[name]) natural[name] = +cycleSpeed(clip).toFixed(2)
}

const size = worldBox.getSize(new T.Vector3()).toArray().map(x => +x.toFixed(3))
const min = worldBox.min.toArray().map(x => +x.toFixed(3))
const data = {
  src: file.split(/[\\/]/).pop(),
  size, min, posRange: +posRange.toFixed(5), natural,
  inv: b64(inv),
  nodes: kept.map(n => [n.parent, n.name, ...n.pos.map(x => +x.toFixed(5)), ...n.quat.map(x => +x.toFixed(5)), ...n.scale.map(x => +x.toFixed(4)), n.bone ? 1 : 0]),
  meshParent,
  mesh: {
    pos: b64(Float32Array.from(P)), nrm: b64(Int8Array.from(N)), col: b64(Uint8Array.from(C)),
    jnt: b64(Uint8Array.from(J)), wgt: b64(Uint8Array.from(W)), idx: b64(Uint16Array.from(I))
  },
  clips
}
const head = `// Generated by extract-animal.mjs from ${data.src}.\n// Model and animation: Quaternius "Ultimate Animated Animals" pack, CC0 1.0 (public domain). See CREDITS.md.\n`
writeFileSync(outFile, head + 'export const ' + exportName + '=' + JSON.stringify(data) + '\n')
const total = Buffer.byteLength(JSON.stringify(data))
console.log(outFile, '| modules', kept.length, 'bones', boneNames.length, 'deform', deform.size,
  '| verts', vertexBase, 'tris', I.length / 3, '| clips', Object.keys(clips).join(','),
  '| size(m)', size.join('x'), 'minY', min[1], '| natural speeds', JSON.stringify(natural), '| bytes', total)
