import test from 'node:test'
import assert from 'node:assert/strict'
import {fresh,advance,upgrade,moveItem,consume,campCook,cook} from './survival.mjs'
import {readSave,exportSave} from './portable.mjs'
import {gait,stepWolf} from './wildlife.mjs'
import {newAnimal,mark} from './winter.mjs'
import {quarry,selectHunt,focusDecision,finishHunt,freshTrail,gatherBundle,storage,tickProvisions,scent,prepare,smokeGame,collectSmoke} from './hunt.mjs'
const travel=s=>readSave(exportSave(s)).state
function approach(id='hare'){
 const s=fresh(),a=s.winter.animals[id]=newAnimal(id)
 s.pos=[a.x+8,1.64,a.z,0,0]
 assert(selectHunt(s,id))
 return s
}
const view=id=>({id,distance:8})
function landed(id='hare'){
 const s=approach(id)
 assert(finishHunt(s,id,view(id),1));s.pos[0]-=8
 return s
}
function loaded(id='hare'){
 const s=landed(id)
 for(let i=0;i<quarry[id].meat;i++)assert(gatherBundle(s,id,'meat',14))
 s.pos=[0,1.8,-3,0,0]
 return s
}
test('legacy saves keep progress, gear and difficulty',()=>{
 const s=fresh();delete s.hunt;s.works.boards=47;s.winter.ice=.58;s.bag.beans=0
 const a=travel(s),b=upgrade(s)
 assert.equal(a.hunt.lean,false)
 assert.equal(a.winter.ice,.58);assert.equal(a.bag.beans,0);assert.equal(a.works.boards,47)
 a.hunt.pack.push(12);assert.equal(b.hunt.pack.length,0)
})
test('observation needs a matching animal, a quiet stop and a clear view',()=>{
 const s=approach()
 for(const v of [null,view('elk'),{id:'hare',distance:20}])assert(!focusDecision(s,v,false,.99,.1).ready)
 assert(!focusDecision(s,view('hare'),true,1,.1).ready)
 s.winter.animals.hare.alert=1
 assert(!focusDecision(s,view('hare'),false,1,.1).ready)
 assert(!finishHunt(s,'hare',view('hare'),1))
 assert(selectHunt(s,'stop'));assert.equal(s.waypoint,'');assert(!selectHunt(s,'owl'))
})
test('tracking is time-based and fresh matching prints shorten the wait',()=>{
 const s=approach(),[x,,z]=s.pos
 mark(s,'elk',x,z,0);assert(!freshTrail(s,'hare',x,z))
 mark(s,'hare',x,z,0);assert(freshTrail(s,'hare',x,z))
 const run=(fps,fresh)=>{
  let p=0
  for(let i=0;i<2*fps;i++)p=focusDecision(s,view('hare'),false,p,1/fps,fresh).progress
  return p
 }
 assert(Math.abs(run(20,false)-run(90,false))<1e-8)
 assert(run(20,false)<1);assert.equal(run(20,true),1)
 s.winter.burial=.05;assert(!freshTrail(s,'hare',x,z))
})
test('the harvest is finite and the habitat actually recovers',()=>{
 const s=landed()
 assert.equal(s.hunt.hauls,1);assert(!s.winter.animals.hare)
 assert(s.winter.sightings.hare);assert(!finishHunt(s,'hare',view('hare'),1))
 assert(!selectHunt(s,'hare'))
 assert(!gatherBundle(s,'hare','meat',.5))
 assert(gatherBundle(s,'hare','meat',1))
 assert(gatherBundle(s,'hare','meat',1))
 assert(gatherBundle(s,'hare','hides',1))
 assert.equal(s.waypoint,'');assert.equal(s.bag.game,2);assert.equal(s.bag.hide,1)
 assert(!gatherBundle(s,'hare','hides',1))
 s.min=s.hunt.away.hare;assert(selectHunt(s,'hare'))
 assert.deepEqual(travel(s),s)
})
test('bundles stay at the field position and time expires while away',()=>{
 const s=travel(landed('elk'))
 s.pos[0]-=10
 assert(!gatherBundle(s,'elk','meat',10))
 tickProvisions(s,400,9)
 assert(!s.hunt.bundles.elk);assert.equal(s.hunt.spoiled,8);assert.equal(s.waypoint,'')
})
test('icebox slows spoilage and never resets freshness on transfer',()=>{
 const s=loaded();s.works.boards=4
 assert(prepare(s,'box'));assert(!prepare(s,'box'))
 assert(storage(s,true,0));tickProvisions(s,420,9)
 assert.equal(s.bag.game,0);assert.equal(s.hunt.cache.length,1)
 const left=s.hunt.cache[0]
 assert(!storage(s,false,.2));assert(storage(s,false,2))
 assert.equal(s.hunt.pack[0],left)
 assert(moveItem(s,s.bag,s.bench,'game'))
 assert.equal(s.bag.game,1);assert.deepEqual(travel(s),s)
})
test('food spoils in sleep, with the same result as waiting by the stove',()=>{
 const s=loaded();s.fuel=720;s.room=20;s.sealed=true;s.food=s.water=100
 const other=travel(s)
 advance(s,410,{sleep:true})
 for(let i=0;i<410;i++)advance(other,1)
 assert.equal(s.bag.game,0);assert.equal(s.hunt.spoiled,2)
 assert.deepEqual(s.hunt,other.hunt)
})
test('campfire and hearth recipes use the oldest portion first and never eat raw meat',()=>{
 const s=loaded();s.hunt.pack[0]=42;s.food=30;s.fuel=90
 consume(s,'game');assert.equal(s.food,30)
 assert(!cook(s,'broth'));assert.equal(s.hunt.pack.length,2)
 assert(cook(s,'roast'));assert.equal(s.hunt.pack[0],600)
 const fire={x:22,z:14,until:s.min+75};s.fires.push(fire)
 assert(campCook(s,fire,'roast'));assert.equal(s.hunt.pack.length,0)
 assert.equal(s.bag.game,0);assert.equal(s.bag.roast,1)
 consume(s,'roast');assert(s.food>70)
 assert.deepEqual(travel(s),s)
})
test('smokehouse supports trout and game on the same timer without double collection',()=>{
 const s=loaded();s.bag.log=1
 assert(!smokeGame(s))
 s.yard.push({key:'smoker',x:2,z:-3,a:0})
 assert(smokeGame(s));assert.equal(s.bag.game,0);assert(!collectSmoke(s))
 const next=travel(s);next.min+=180
 assert(collectSmoke(next));assert(!collectSmoke(next));assert.equal(next.bench.jerky,3)
 next.smokeUntil=next.min
 assert(collectSmoke(next));assert.equal(next.bench.smoked,2)
})
test('hides need a warm cabin and each pair crafts a single permanent upgrade',()=>{
 const s=loaded('elk');s.bag.hide=4
 for(let i=0;i<4;i++)assert(prepare(s,'dry'))
 s.room=4;tickProvisions(s,361,-5);assert.equal(s.hunt.cured,0)
 s.room=6;tickProvisions(s,360,-5);assert.equal(s.hunt.cured,4)
 const before=scent(s)
 assert(prepare(s,'mitts'));assert(!prepare(s,'mitts'))
 assert(prepare(s,'carrier'));assert.equal(scent(s),before/2)
 assert.equal(s.hunt.cured,0);assert.deepEqual(travel(s),s)
})
test('the wolf notices a loaded pack farther away but stays outside the cabin',()=>{
 const s=loaded('elk'),wolf={x:11,z:8}
 assert.equal(stepWolf(gait(),wolf,{x:21,z:8},0,0,true),Infinity)
 assert.equal(stepWolf(gait(),wolf,{x:21,z:8},0,0,true,scent(s)),10)
 assert.equal(stepWolf(gait(),wolf,{x:0,z:-.5},0,0,true,scent(s)),Infinity)
})
test('Lean Winter changes base hunger and thirst only when enabled',()=>{
 const s=fresh(),other=fresh();s.hunt.lean=true
 for(const a of [s,other]){a.fuel=100;a.room=18;advance(a,60)}
 assert(Math.abs((73-s.food)-2*(73-other.food))<1e-6);assert(s.water<other.water)
 assert(travel(s).hunt.lean)
})
test('save loader rejects fabricated inventory, unsafe timers and malformed bundles',()=>{
 for(const bad of [h=>h.cache=[1],h=>h.pack=[20],h=>h.drying=[4,3],h=>h.target='fox',h=>h.smoking=true,h=>h.away.elk=-1,h=>h.bundles.hare.meat=20]){
  const s=landed();bad(s.hunt);assert.equal(upgrade(s),null);assert.throws(()=>travel(s))
 }
})
