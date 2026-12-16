import test from 'node:test'
import assert from 'node:assert/strict'
import {fresh,upgrade,feed,moveItem,advance,transmit,build,lightCamp,bringHome} from './survival.mjs'
import {accept,answerCall,dispatch} from './rescue.mjs'
import {caches,rescue,pet,sniff,uncover} from './homestead.mjs'
import {relays,outer} from './valley.mjs'
import {restoreBeacon} from './coast.mjs'
import {goal,complete,script,validStory,guest,finished,coda} from './story.mjs'
import {depthAt,mill,extend,shovel,roomCollision,snap,construct,blockedBy,reclaim,siteError,validateWorks} from './carpentry.mjs'
import {readSave,exportSave} from './portable.mjs'

const put=(s,q)=>s.pos=[q.x,1.64,q.z,0,0]
const roundTrip=s=>readSave(exportSave(s)).state
function room(s){
 for(const id of ['floor','west','south','north','roof'])assert(extend(s,id,id==='west'?'glass':'solid'))
}
for(const [reply,ending] of [['keep','studio'],['share','haven']]){
 test('A full journey from the cold hearth to '+ending+' and ongoing play',()=>{
  let s=fresh()
  function play(n,choice){
   assert(goal(s).ready)
   assert(script(n,s).length>=3)
   assert(complete(s,n,choice))
   assert(!complete(s,n,choice))
   assert(validStory(s.story))
   const restored=roundTrip(s)
   assert.deepEqual(restored,s)
   s=restored
  }
  play(0)
  assert(!goal(s).ready)
  moveItem(s,s.bench,s.bag,'log');assert(feed(s))
  play(1)
  moveItem(s,s.bench,s.bag,'aid');put(s,s.dog)
  assert(rescue(s));play(2)
  assert(pet(s))
  for(let i=0;i<2;i++){
   assert(sniff(s))
   const q=caches[s.dog.trail]
   put(s,q);s.dog.x=q.x;s.dog.z=q.z
   assert(uncover(s))
  }
  play(3)
  for(const id of relays){
   for(const name of ['scrap','wire'])assert.equal(moveItem(s,s.bench,s.bag,name),'')
   assert(build(s,'kit'))
   const q=outer[id];put(s,q)
   assert(transmit(s,id,q.channel))
   if(id===relays[0]){
    assert(!complete(s,4,'invalid'));play(4,reply)
    assert.equal(s.works.boards,reply==='keep'?4:0)
    assert(accept(s))
    const hiker=dispatch(s);put(s,hiker)
    s.bag[hiker.item]=1
    moveItem(s,s.bench,s.bag,'log');assert(lightCamp(s,hiker.x+2,hiker.z))
    assert(answerCall(s));play(5)
   }
  }
  assert(!goal(s).ready)
  assert(relays.every(id=>s.relays[id]))
  put(s,outer.station);s.linked=true;play(6)
  s.coast.found=['ribs','net','bell']
  assert(!restoreBeacon(s.coast))
  s.coast.rings=[0,1,3];assert(restoreBeacon(s.coast));play(7)
  assert(!goal(s).ready)
  put(s,{x:0,z:-2})
  while(s.works.boards<14){s.bag.log=1;assert(mill(s))}
  room(s)
  assert(!complete(s,8,'invalid'));play(8,ending)
  assert(finished(s));assert.equal(coda(s,ending).length,2)
  assert(!guest(s))
  s.min+=1440;assert(!guest(s))
  put(s,{x:-6,z:-2});assert(guest(s));assert(!guest(s))
  assert.equal(s.story.visits,1)
  s.works.boards+=4;assert(construct(s,snap('gate',-9,6)))
  assert(!bringHome(s))
  s.health=0;s.coast.aboard=true;s.coast.berth='net'
  const old=s.min
  assert(bringHome(s));assert.equal(s.min,old+180);assert(!s.coast.aboard)
  assert.equal(s.works.parts.length,1);assert(finished(s));assert(s.health>0)
  assert.deepEqual(roundTrip(s),s)
 })
}
test('legacy saves keep completed work and get independent new records',()=>{
 const old=fresh();delete old.story;delete old.works;old.version=5
 old.dog.mode='follow';old.dog.found=[1,3];old.coast.lit=true;old.linked=true;old.patrol.completed=4
 const a=roundTrip(old),b=upgrade(old)
 assert(complete(a,0));a.fuel=44;assert(complete(a,1));assert(complete(a,2));assert(complete(a,3))
 assert.equal(b.story.chapter,0);assert(a.coast.lit);assert.equal(a.patrol.completed,4)
 assert.deepEqual(a.dog.found,[1,3]);assert.equal(b.works.parts.length,0)
})
test('building order, inventory and real movement match the floor plan',()=>{
 const s=fresh()
 assert(!extend(s,'floor'));assert(mill(s));assert(!mill(s));assert.equal(s.works.boards,4)
 assert(!extend(s,'roof'));assert(extend(s,'floor'))
 assert(!extend(s,'floor'));assert(!extend(s,'west'));assert(!roomCollision(s,-8,-2,false))
 s.works.boards=10
 for(const name of ['north','south','west'])assert(extend(s,name))
 assert(extend(s,'roof'));assert.equal(s.works.boards,0)
 assert(extend(s,'north','glass'));assert.equal(s.works.boards,0)
 assert(roomCollision(s,-8,-2,false));assert(!roomCollision(s,-5,-2,false))
 assert(roomCollision(s,-6,-2,true))
 assert(validateWorks(s.works))
})
test('the floor waits for existing equipment and players to move',()=>{
 const s=fresh();s.works.boards=10
 s.yard.push({key:'tank',x:-6,z:-2,a:0})
 assert(!extend(s,'floor'));s.yard.length=0;put(s,{x:-5,z:-2})
 assert(!extend(s,'floor'));assert.equal(s.works.boards,10)
})
test('fences meet at corners, gates open, occupied cells reject duplicate charges',()=>{
 const s=fresh();s.works.boards=6
 const a=snap('gate',-9,6),b=snap('fence',-8,7,1)
 assert(construct(s,a));assert(!construct(s,b));s.sled.x=-14;assert(construct(s,b));assert(!construct(s,a))
 assert.equal(s.works.boards,3);assert(blockedBy(a,-9,6))
 a.open=true;assert(!blockedBy(a,-9,6));assert(blockedBy(a,-8.12,6));assert(blockedBy(b,-8,6.6))
 assert(reclaim(s,0));assert.equal(s.works.boards,5)
 assert(siteError(s,snap('wall',0,2)));assert(siteError(s,snap('wall',-5,-2)))
 assert(siteError(s,snap('walk',-22,-10)))
})
test('snow is conserved across digging, dumping and saves',()=>{
 let s=fresh()
 assert(!shovel(s,5,10,false));s.works.shovel=true
 assert(!shovel(s,0,0,false));assert(!shovel(s,5,10,true))
 for(let i=0;i<6;i++)assert(shovel(s,5+i,10,false))
 assert(!shovel(s,11,10,false))
 assert.equal(depthAt(s.works.snow,5.5,10),-.17)
 s=roundTrip(s)
 for(let i=0;i<5;i++)assert(shovel(s,8,12,true))
 assert(!shovel(s,8,12,true));assert(shovel(s,5,10,true))
 assert.equal(s.works.load,0)
 assert.equal(depthAt(s.works.snow,5,10),0)
 assert(Math.abs(depthAt(s.works.snow,8,12)-.85)<1e-5)
 assert.equal(Object.values(s.works.snow).reduce((a,b)=>a+b,0),0)
})
test('import rejects corrupt story and construction data',()=>{
 for(const bad of [s=>s.story.chapter=12,s=>s.story.ending='haven',s=>s.works.wing.west='fake',s=>s.works.load=7,s=>s.works.snow.bad=-4,s=>s.works.parts=[{key:'no'}],s=>s.works.parts=[snap('wall',5,4),snap('wall',5,4)]]){
  const s=fresh();bad(s)
  assert.throws(()=>roundTrip(s))
 }
})
test('pausing story objectives never pauses ordinary timed work',()=>{
 const s=fresh()
 s.story.quiet=true;const start=s.min;advance(s,60)
 assert.equal(s.min,start+60);assert(goal(s).ready)
 assert(!bringHome(s))
})
test('a snowbank breaks the wind east of the pile without changing the weather or energy generation',async()=>{
 const {windbreak}=await import('./carpentry.mjs')
 const a=fresh()
 a.works.snow['9_10']=5
 a.yard.push({key:'turbine',x:10,z:-10,a:0})
 a.min=1280
 const b=structuredClone(a)
 assert.equal(windbreak(a.works,8,10),0)
 assert.equal(windbreak(a.works,13,10),0)
 advance(a,30,{inside:false,shelterFactor:windbreak(a.works,10,10)})
 advance(b,30,{inside:false})
 assert(a.warmth>b.warmth&&a.wet<b.wet)
 assert.equal(a.power.charge,b.power.charge)
})
