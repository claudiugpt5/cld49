import {test} from 'node:test'
import assert from 'node:assert/strict'
import * as T from './node_modules/three/build/three.module.js'
import {human,stepPath} from './human.mjs'
import {makeGlove,handleGrip} from './gloves.mjs'
import {outfit} from './outfit.mjs'
import {supplyView,transferPose} from './supplies.mjs'
import {fresh} from './survival.mjs'

const world=obj=>obj.getWorldPosition(new T.Vector3())
const near=(x,y)=>assert(Math.abs(x-y)<1e-5,x+' vs '+y)
test('Winter clothing has normalized weights, blended joints and valid bones',()=>{
 for(const role of ['visitor','hiker','player']){
  const {mesh}=human(role)
  const {skinIndex,skinWeight,position}=mesh.geometry.attributes
  assert.equal(mesh.skeleton.bones.length,role==='player'?13:31)
  let mixed=0
  for(let n=0;n<position.count;n++){
   const index=new T.Vector4().fromBufferAttribute(skinIndex,n)
   const w=new T.Vector4().fromBufferAttribute(skinWeight,n)
   assert(index.toArray().every(i=>mesh.skeleton.bones[i]))
   assert(w.toArray().every(v=>v>=0&&v<=1))
   near(w.x+w.y+w.z+w.w,1)
   if(w.x*w.y>0)mixed++
  }
  assert(mixed>0)
 }
})
test('Sit, stand, wave and carry poses deform the mesh without invalid vertices',()=>{
 for(const role of ['visitor','hiker']){
  const body=human(role),{root,mesh,arms,pelvis}=body
  const heights=[]
  for(let i=0;i<=10;i++){
   body.pose({time:i*.15,phase:i*.3,amount:i/10,sit:1-i/10,wave:1,cold:1,limp:1,carry:true})
   root.updateMatrixWorld(true)
   mesh.skeleton.update()
   heights.push(world(pelvis).y)
   assert(world(arms[1].hand).y>world(arms[0].hand).y)
   for(let j=0;j<mesh.geometry.attributes.position.count;j+=43)
    assert(mesh.getVertexPosition(j,new T.Vector3()).toArray().every(Number.isFinite))
  }
  assert(heights.at(-1)-heights[0]>.4)
 }
})
test('Feet follow different ground heights in a rotated frame',()=>{
 const body=human('player')
 body.root.position.set(6,1,7)
 body.root.rotation.y=Math.PI/2
 const floor=(x,z)=>1+(z>7?.054:-.034)
 body.pose({floor})
 for(const {foot} of body.legs){
  const pos=world(foot)
  near(pos.y,floor(pos.x,pos.z)+.105)
 }
})
test('Stance foot holds position while opposite foot lifts and sidesteps stay separated',()=>{
 const body=human('player')
 for(let i=0;i<=40;i++){
  const phase=i/40
  near(stepPath(phase,1,.7,1).travel+.7*phase,.35)
  near(stepPath(phase,1,.7,1).lift,0)
  for(const right of [1,-1]){
   body.pose({phase:phase*2,amount:1,run:1,step:.975,right,forward:0})
   const [a,b]=body.legs.map(l=>world(l.foot))
   assert(b.x-a.x>.21)
  }
 }
 assert(stepPath(.5,-1,.7,1).lift>.1)
})
test('Look down reveals boots, snowshoes depend on terrain and condition, riding hides legs',()=>{
 const camera=new T.PerspectiveCamera(56,2,.045,190)
 camera.position.y=1.64
 const body=outfit(new T.Scene(),camera,()=>0),s=fresh()
 const draw=(deep,show=true)=>body.update(s,{deep,step:.705},.05,1,0,show)
 draw(false)
 assert(!body.rig.root.visible)
 camera.rotation.x=-1.52
 camera.updateMatrixWorld()
 s.gear.shoes=true;s.condition.shoes=99
 draw(true)
 assert(body.rig.root.visible)
 for(const {foot} of body.rig.legs){
  const pos=world(foot).project(camera)
  assert(pos.toArray().every(n=>Math.abs(n)<1))
  assert(foot.getObjectByName('Ash snowshoe').visible)
 }
 const shoe=body.rig.legs[0].foot.getObjectByName('Ash snowshoe')
 draw(false);assert(!shoe.visible)
 s.condition.shoes=0;draw(true);assert(!shoe.visible)
 draw(true,false);assert(!body.rig.root.visible)
})
test('Both hands articulate each finger, oppose the thumb and soften the index for a pinch',()=>{
 for(const side of [-1,1]){
  const glove=makeGlove(new T.Group(),side)
  assert.equal(glove.hand.children[0].skeleton.bones.length,16)
  glove.close(0)
  const start=world(glove.end)
  glove.close(1)
  assert(world(glove.end).distanceTo(start)>.02)
  for(const {middle,tip} of glove.fingers)assert(middle.rotation.x<-1&&tip.rotation.x<-.6)
  glove.close(1,true)
  assert(glove.fingers[0].middle.rotation.x>glove.fingers[1].middle.rotation.x)
 }
})
test('Tool wrist stays fixed on a rotating handle',()=>{
 const cam=new T.PerspectiveCamera(),tool=new T.Group()
 cam.add(tool)
 const pose=handleGrip(tool,1,.05,-.03,.22,cam)
 const hand=tool.getObjectByName('right glove')
 const original=hand.position.clone()
 for(let n=0;n<10;n++){
  tool.rotation.set(.3*n,-.1*n,.05*n)
  pose(n%2,.9)
  near(world(hand).distanceTo(tool.localToWorld(original.clone())),0)
 }
})
test('Transfer arcs start and end at opposite endpoints and open on release',()=>{
 for(const out of [true,false]){
  const start=transferPose(out,0),end=transferPose(out,1)
  near(start.distance,out?0:1);near(end.distance,out?1:0)
  near(start.grip,out?1:0);near(end.grip,out?0:1)
 }
})
test('Logical supply stays in place while a single moving copy travels, then reappears on cancel',()=>{
 const scene=new T.Scene(),camera=new T.PerspectiveCamera(),view=new T.Group()
 scene.add(camera);camera.add(view)
 camera.position.set(2,1.7,-3);camera.rotation.y=.62
 view.scale.setScalar(.58);view.updateWorldMatrix(true,false)
 const display=supplyView(scene),palm=new T.Vector3(.05,-.11,-.42)
 const item=Object.freeze({id:'beans',x:3,y:1.08,z:-4.3,a:.7})
 display.sync([item])
 const can=display.storage.children[0]
 const show=(name,u)=>display.update({source:item,name,u},view,palm)
 show('place',.1)
 assert(!can.visible&&display.moving.visible)
 near(display.moving.position.distanceTo(view.localToWorld(palm.clone())),0)
 show('place',.9)
 near(display.moving.position.distanceTo(can.position),0)
 display.clear()
 assert(can.visible&&!display.moving.visible)
 display.sync([])
 show('gather',.1)
 near(display.moving.position.distanceTo(can.position),0)
 assert.equal(display.storage.children.length,0)
 show('gather',1);assert(!display.moving.visible)
})
