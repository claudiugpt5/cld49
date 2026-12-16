import {test} from 'node:test'
import assert from 'node:assert/strict'
import {sample,canine,legIndex,animationFor,lengths,gestureClock,ease} from './motion.mjs'
import {gaits} from './gaits.mjs'
for(const [name,frames] of Object.entries(gaits)){
 test(name+' animation loops with continuous positions and velocities',()=>{
  const pose=u=>sample(frames,u,[])
  assert.deepEqual(pose(0),pose(1))
  const a=pose(-.00001),b=pose(0),c=pose(.00001)
  for(let i=0;i<14;i++)assert(Math.abs(a[i]-2*b[i]+c[i])<.000003)
  for(let j=0;j<800;j++)assert(pose(j/400).every(v=>Number.isFinite(v)&&Math.abs(v)<3.15))
 })
}
test('each animal owns separate poses and all four legs have distinct joints',()=>{
 const a=canine(),b=canine(),pa=a(2,1,1,1),saved=pa.slice()
 assert.notDeepEqual(pa,b(2,2,1,4))
 assert.deepEqual(pa,saved)
 const legs=new Set()
 for(const side of [-1,1])for(const front of [true,false])legs.add(legIndex(side,front))
 assert.deepEqual([...legs],[6,8,10,12])
})
test('speed blend and resting pose have no threshold pop',()=>{
 const clip=canine()
 for(const v of [1.25,2.4,3.8]){
  const a=clip(1,2,1,v-.0001).slice(),b=clip(1,2,1,v+.0001)
  assert(a.every((n,i)=>Math.abs(n-b[i])<.001))
 }
 assert.deepEqual(clip(1,0,0,1).slice(),clip(1,4,0,5))
})
test('action durations and sound beats are frame rate independent',()=>{
 for(const fps of [20,30,60,120]){
  const beats=[],c=gestureClock(name=>beats.push(name))
  for(const name in lengths){
   c.start(name,'test')
   let ticks=0,previous=-1
   while(c.active){
    const p=c.step(1/fps)
    assert(p.u>previous&&p.u<=1)
    previous=p.u;ticks++
    assert(ticks<3*fps)
   }
   assert.equal(previous,1)
   assert(Math.abs(ticks/fps-lengths[name])<=1/fps+.00001)
   assert.equal(c.step(.1),null)
  }
  assert.equal(beats.filter(x=>x==='hammer').length,2)
  assert.equal(beats.filter(x=>x==='sip').length,1)
 }
})
test('another interaction overrides an unfinished action without replay',()=>{
 const c=gestureClock()
 c.start('gather','berry');c.step(.3);c.start('sip','tea')
 const pose=c.step(.1)
 assert.equal(pose.name,'sip');assert.equal(pose.item,'tea')
 c.clear();assert.equal(c.step(1),null)
 c.start('toString');assert(!c.active)
})
test('inventory and companion commands choose separate gestures',()=>{
 assert.equal(animationFor('treat'),'share')
 assert.equal(animationFor('treat','aid'),'wrap')
 assert.equal(animationFor('use','tea'),'sip')
 assert.equal(animationFor('use','meal'),'eat')
 assert.equal(animationFor('prepare','box'),'hammer')
 assert.equal(animationFor('prepare','mitts'),'sew')
 assert.equal(animationFor('page','buildMenu'),null)
 assert.equal(animationFor('save'),null)
})
test('easing curves hold their end poses and reverse for the porch step',()=>{
 assert.equal(ease(0,1,-1),0)
 assert.equal(ease(0,1,1.1),1)
 assert.equal(ease(2,1,1.5),.5)
 assert.equal(ease(2,1,1),1)
})
