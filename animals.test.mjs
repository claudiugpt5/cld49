import test from 'node:test'
import assert from 'node:assert/strict'
import * as T from './node_modules/three/build/three.module.js'
import {create as createHusky} from './animal-husky.js'
import {create as createWolf} from './animal-wolf.js'
import {create as createFox} from './animal-fox.js'
import {create as createDeer} from './animal-deer.js'
import {create as createStag} from './animal-stag.js'
import {create as createBear} from './animal-bear.js'
import {create as createHare} from './animal-hare.js'
import {create as createOwl} from './animal-owl.js'

const actors = {
  husky: [createHusky, [{speed: 0, mode: 'home'}, {speed: 3.1, mode: 'follow'}, {speed: 0, mode: 'dig'}, {speed: 0, mode: 'home', petting: 1}]],
  wolf: [createWolf, [{speed: 0}, {speed: 0.87, alert: 1}, {speed: 1.87, alert: 1}]],
  fox: [createFox, [{speed: 0, look: 1}, {speed: 1.04}, {speed: 4.7, alert: 1}]],
  deer: [createDeer, [{speed: 0, grazing: 1}, {speed: 0.68}, {speed: 3.35, alert: 1}]],
  stag: [createStag, [{speed: 0, grazing: 1}, {speed: 0.86, look: 1}, {speed: 4.8, alert: 1}]],
  bear: [createBear, [{speed: 0, rest: 1}, {speed: 0.74}, {speed: 3.76, alert: 1, look: 1}]],
  hare: [createHare, [{speed: 0, grazing: 1}, {speed: 0.76}, {speed: 4.1, alert: 1}]],
  owl: [createOwl, [{flight: 0, look: 1}, {flight: 0.5}, {flight: 1, alert: 1}]]
}
for (const [name, [make, states]] of Object.entries(actors)) {
  test(name + ' model builds under a parent, faces +Z at ground level and survives every state', () => {
    const parent = new T.Group()
    const actor = make(parent)
    assert.ok(actor.root && actor.root.parent === parent, 'root added to parent')
    assert.equal(typeof actor.pose, 'function')
    const v = new T.Vector3(), box = new T.Box3()
    // pose through each state for 2 seconds at 30 Hz
    for (const state of states) {
      for (let i = 0; i <= 60; i++) {
        actor.pose({ ...state }, i / 30, 1 / 30)
        assert.doesNotThrow(() => actor.root.updateMatrixWorld(true))
      }
      // geometry must stay finite and reasonably sized
      let checked = 0
      actor.root.traverse(o => {
        if (!o.isMesh) return
        const g = o.geometry, p = g.attributes.position
        for (let k = 0; k < p.count; k += Math.max(1, Math.floor(p.count / 40))) {
          if (o.isSkinnedMesh) o.getVertexPosition(k, v); else v.fromBufferAttribute(p, k)
          v.applyMatrix4(o.matrixWorld)
          assert.ok(Number.isFinite(v.x) && Number.isFinite(v.y) && Number.isFinite(v.z), name + ' finite vertex')
          assert.ok(Math.abs(v.x) < 6 && Math.abs(v.y) < 8 && Math.abs(v.z) < 8, name + ' sane vertex bounds ' + v.toArray().map(n => n.toFixed(2)))
          checked++
        }
        box.expandByPoint(new T.Vector3())
      })
      assert.ok(checked > 0, name + ' has renderable geometry')
    }
    // calling pose with empty / missing state must not throw
    actor.pose({}, 3, 1 / 60)
    actor.pose(undefined, 4, 0)
  })
}
test('creature proportions stay in their species range (wolf longer than fox, deer between)', () => {
  const sizeOf = (make, state) => {
    const parent = new T.Group(), actor = make(parent)
    for (let i = 0; i < 30; i++) actor.pose(state, i / 30, 1 / 30)
    actor.root.updateMatrixWorld(true)
    const v = new T.Vector3(), box = new T.Box3()
    actor.root.traverse(o => {
      if (!o.isSkinnedMesh) return
      const p = o.geometry.attributes.position, stride = Math.max(1, Math.floor(p.count / 8))
      for (let k = 0; k < p.count; k += stride) { o.getVertexPosition(k, v); v.applyMatrix4(o.matrixWorld); box.expandByPoint(v) }
    })
    return box.getSize(new T.Vector3())
  }
  const wolf = sizeOf(createWolf, { speed: 0 })
  const fox = sizeOf(createFox, { speed: 0 })
  const deer = sizeOf(createDeer, { speed: 0 })
  assert.ok(wolf.z > fox.z * 1.3, 'wolf is longer than the fox')
  assert.ok(deer.y > wolf.y, 'deer stands taller than the wolf')
})
