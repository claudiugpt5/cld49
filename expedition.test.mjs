import test from 'node:test'
import assert from 'node:assert/strict'
import {fresh,advance,upgrade,items,weather} from './survival.mjs'
import {validTrek,insulation,sew,treat,exposureStep,injuryPace,castPlan} from './expedition.mjs'
import {tabs,sectionOf,category,rankInteractions} from './interface.mjs'
import {readSave,exportSave} from './portable.mjs'

test('legacy saves start healthy and retain other settings',()=>{
 const state=fresh()
 delete state.trek;delete state.settings.contrast
 state.settings.audio=false
 const s=upgrade(state)
 assert(validTrek(s.trek));assert.equal(s.settings.audio,false)
 assert.equal(s.settings.contrast,false);assert.equal(insulation(s),0)
})
test('new layers, HUD choice and injuries survive export',()=>{
 const s=fresh()
 s.hunt.cured=1;sew(s,'hood',true)
 s.trek.sprain=70;s.settings.contrast=true
 assert.deepEqual(readSave(exportSave(s)).state,s)
})
test('reject invalid equipment and exposure',()=>{
 for(const patch of [{hood:{}},{gaiters:{wear:-1,on:true}},{sprain:-1},{frost:181},{exposure:NaN}]){
  const s=fresh();Object.assign(s.trek,patch)
  assert.equal(upgrade(s),null)
 }
})
test('sewing requires shelter and one material per piece',()=>{
 const s=fresh()
 s.bag.cloth=1;s.hunt.cured=1
 assert(!sew(s,'hood',false));assert(!sew(s,'coat',true))
 assert(sew(s,'hood',true));assert(sew(s,'gaiters',true))
 assert(!sew(s,'hood',true))
 assert.equal(s.bag.cloth,0);assert.equal(s.hunt.cured,0)
 assert.equal(insulation(s),8)
 s.trek.gaiters.on=false;assert.equal(insulation(s),5)
})
test('only worn layers deteriorate and mending restores insulation',()=>{
 const s=fresh()
 s.bag.cloth=2;s.hunt.cured=1
 sew(s,'hood',true);sew(s,'gaiters',true);s.trek.hood.on=false
 advance(s,60,{inside:false,moving:true})
 assert(s.trek.gaiters.wear<99);assert.equal(s.trek.hood.wear,100)
 assert(sew(s,'gaiters',true))
 assert.equal(insulation(s),3);assert.equal(s.bag.cloth,0)
})
test('blizzard exposure can cause frostbite and a heated room reverses it',()=>{
 const s=fresh()
 s.min=1270;s.warmth=41
 assert.equal(weather(s.min).wind,1)
 advance(s,26,{inside:false})
 assert(s.trek.frost>0&&injuryPace(s.trek)<1)
 s.fuel=720;s.room=30;s.warmth=80;s.sealed=true
 advance(s,181,{inside:true,sleep:true,near:true})
 assert.equal(s.trek.frost,0);assert.equal(injuryPace(s.trek),1)
})
test('a sheltered stop clears the risk before frostbite sets in',()=>{
 const s=fresh();s.warmth=20
 exposureStep(s,20,-28,true,1,false);assert.equal(s.trek.exposure,80)
 exposureStep(s,15,12,false,0,false);assert.equal(s.trek.exposure,0)
})
test('sprains recover faster resting than walking',()=>{
 const a=fresh(),b=fresh()
 a.trek.sprain=b.trek.sprain=90
 advance(a,30,{moving:true});advance(b,30)
 assert(a.trek.sprain>b.trek.sprain);assert.equal(b.trek.sprain,60)
})
test('treatment only spends supplies on outstanding injuries',()=>{
 const s=fresh();s.bag.wrap=1;s.bag.aid=1;s.health=60
 assert(!treat(s,'wrap'));s.trek.frost=120;s.trek.sprain=90
 assert(!treat(s,'beans'));assert(treat(s,'wrap'));assert.equal(s.trek.frost,75)
 assert.equal(s.trek.sprain,45);assert.equal(s.health,60)
 assert(treat(s,'aid'));assert.equal(s.trek.frost,0);assert.equal(s.trek.sprain,0)
 assert.equal(s.bag.wrap+s.bag.aid,0)
})
test('bait gives a faster cast with a wider window and wind narrows it',()=>{
 const plain=castPlan(false,0),bait=castPlan(true,0)
 assert.equal(plain.minutes,15);assert.equal(plain.cooldown,60)
 assert(bait.minutes<plain.minutes&&bait.cooldown<plain.cooldown)
 assert(bait.wait<plain.wait&&bait.window>plain.window)
 assert(castPlan(false,1).window<plain.window)
})
test('nearby selection stays pinned until its target leaves range',()=>{
 const a={score:1,key:'a'},b={score:2,key:'b'}
 assert.equal(rankInteractions([b,a],null).current,a)
 assert.equal(rankInteractions([b,a],'b').current,b)
 assert.equal(rankInteractions([a],'b').current,a)
})
test('every carried item has a pack filter and key pages have a parent',()=>{
 for(const k in items)assert(['Gear','Materials','Food'].includes(category(k)))
 assert.equal(category('game'),'Food');assert.equal(category('log'),'Materials')
 for(const k in tabs)assert.equal(sectionOf(k),k)
 assert.equal(sectionOf('hunting'),'field')
 assert.equal(sectionOf('floorplan'),'buildMenu')
 assert.equal(sectionOf('story'),'logbook')
})
test('a fall through thin ice starts sprain recovery',async()=>{
 const {iceStep}=await import('./north.mjs')
 const s=fresh()
 assert(iceStep(s,1.6,-28.8,-11.2,true));assert.equal(s.trek.sprain,90)
 advance(s,91,{inside:true});assert.equal(s.trek.sprain,0)
})
