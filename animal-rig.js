import * as T from './node_modules/three/build/three.module.js'

// Runtime for the compact skinned-animal modules built by extract-animal.mjs.
// Recreates the exact node hierarchy, skin and clips three's GLTFLoader produces,
// with no loader or binary asset dependency at runtime.
const binary = (text, Type) => {
  const s = atob(text), u = new Uint8Array(s.length)
  for (let i = 0; i < s.length; i++) u[i] = s.charCodeAt(i)
  return new Type(u.buffer, 0, u.byteLength / Type.BYTES_PER_ELEMENT)
}

export function animalRig(data, { tint = 0xffffff } = {}) {
  const root = new T.Group()
  const nodes = [], boneList = [], bones = {}
  data.nodes.forEach(([parent, name, px, py, pz, qx, qy, qz, qw, sx, sy, sz, bone], i) => {
    const n = bone ? new T.Bone() : new T.Group()
    n.name = name
    n.position.set(px, py, pz); n.quaternion.set(qx, qy, qz, qw); n.scale.set(sx, sy, sz)
    nodes[i] = n
    if (bone) { boneList.push(n); bones[name] = n }
    if (parent >= 0) nodes[parent].add(n); else root.add(n)
  })

  const geo = new T.BufferGeometry()
  geo.setAttribute('position', new T.BufferAttribute(binary(data.mesh.pos, Float32Array), 3))
  geo.setAttribute('normal', new T.BufferAttribute(binary(data.mesh.nrm, Int8Array), 3, true))
  geo.setAttribute('color', new T.BufferAttribute(binary(data.mesh.col, Uint8Array), 3, true))
  geo.setAttribute('skinIndex', new T.BufferAttribute(binary(data.mesh.jnt, Uint8Array), 4))
  geo.setAttribute('skinWeight', new T.BufferAttribute(binary(data.mesh.wgt, Uint8Array), 4, true))
  geo.setIndex(new T.BufferAttribute(binary(data.mesh.idx, Uint16Array), 1))

  const mesh = new T.SkinnedMesh(geo, new T.MeshLambertMaterial({ vertexColors: true, color: tint }))
  mesh.name = 'AnimalSkin'
  mesh.frustumCulled = false
  mesh.castShadow = false
  mesh.receiveShadow = false
  nodes[data.meshParent].add(mesh)

  root.updateMatrixWorld(true)
  const inv = binary(data.inv, Float32Array)
  const inverses = boneList.map((_, i) => new T.Matrix4().fromArray(inv, i * 16))
  const skeleton = new T.Skeleton(boneList, inverses)
  mesh.bind(skeleton, new T.Matrix4())

  const clips = {}
  for (const [name, c] of Object.entries(data.clips)) {
    const tracks = []
    for (const bone in c.q) {
      const [tb, vb, n] = c.q[bone]
      const tn = binary(tb, Uint16Array), vv = binary(vb, Int16Array)
      const times = new Float32Array(n), values = new Float32Array(n * 4)
      for (let i = 0; i < n; i++) times[i] = tn[i] / 65535 * c.d
      for (let i = 0; i < n; i++) {
        let x = vv[i * 4] / 32767, y = vv[i * 4 + 1] / 32767, z = vv[i * 4 + 2] / 32767, w = vv[i * 4 + 3] / 32767
        const l = Math.hypot(x, y, z, w) || 1
        values[i * 4] = x / l; values[i * 4 + 1] = y / l; values[i * 4 + 2] = z / l; values[i * 4 + 3] = w / l
      }
      tracks.push(new T.QuaternionKeyframeTrack(bone + '.quaternion', times, values))
    }
    for (const bone in c.p) {
      const [tb, vb, n] = c.p[bone]
      const tn = binary(tb, Uint16Array), vv = binary(vb, Int16Array)
      const times = new Float32Array(n), values = new Float32Array(n * 3)
      for (let i = 0; i < n; i++) times[i] = tn[i] / 65535 * c.d
      for (let i = 0; i < n * 3; i++) values[i] = vv[i] / 32767 * data.posRange
      tracks.push(new T.VectorKeyframeTrack(bone + '.position', times, values))
    }
    clips[name] = new T.AnimationClip(name, c.d, tracks)
  }

  const mixer = new T.AnimationMixer(root)
  const actions = {}, pending = []
  let current = null, currentName = ''
  for (const name in clips) {
    const a = mixer.clipAction(clips[name])
    a.enabled = true
    a.setEffectiveWeight(0)
    actions[name] = a
  }
  function action(name) { return actions[name] || null }
  function play(name, { fade = 0.22, timeScale = 1, once = false } = {}) {
    const next = actions[name]
    if (!next) return null
    if (current === next) { next.setEffectiveTimeScale(timeScale); return next }
    next.reset()
    next.enabled = true
    next.setLoop(once ? T.LoopOnce : T.LoopRepeat, once ? 1 : Infinity)
    next.clampWhenFinished = once
    next.setEffectiveTimeScale(timeScale)
    next.setEffectiveWeight(1)
    next.play()
    if (current) {
      next.crossFadeFrom(current, fade, false)
      pending.push({ action: current, left: fade + 0.05 })
    } else {
      next.fadeIn(fade)
    }
    current = next; currentName = name
    return next
  }
  function done(dt) {
    mixer.update(dt)
    for (let i = pending.length - 1; i >= 0; i--) {
      pending[i].left -= dt
      if (pending[i].left <= 0) {
        const old = pending[i].action
        pending.splice(i, 1)
        if (old !== current) old.stop()
      }
    }
  }
  function update(dt) { done(dt) }
  // Same as update; named for deterministic callers (tests / previews)
  function advance(dt) { done(dt) }
  function stopOthers() { for (const k in actions) if (actions[k] !== current) actions[k].stop(); pending.length = 0 }
  return {
    root, mesh, skeleton, bones, clips, mixer, action, play, update, advance, stopOthers,
    get current() { return currentName },
    data
  }
}
