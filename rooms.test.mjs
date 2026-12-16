import test from 'node:test'
import assert from 'node:assert/strict'
import {fresh,advance,upgrade,lightCamp} from './survival.mjs'
import {readSave,exportSave} from './portable.mjs'
import {extend,roomCollision,snap,siteError,snowError} from './carpentry.mjs'
import {fits} from './homestead.mjs'
import {grid,roomAt,side,quote,renovate,invested,climate,localHeat,roomBlocked,slideDoor,stoke,destination,validPlan} from './rooms.mjs'
const travel=s=>readSave(exportSave(s)).state
function lot(){
 const s=fresh()
 s.works.boards=180
 return s
}
function edit(s,...args){
 const cost=invested(s.works.plan)+s.works.boards
 const change=renovate(s,...args)
 assert(!change.error,args.join(' ')+' '+change.error)
 assert.equal(invested(s.works.plan)+s.works.boards,cost)
 assert(validPlan(s.works.plan,!!s.works.wing.roof))
 return change.cost
}
test('0.9 progress gains an independent empty floor plan on load and import',()=>{
 const s=lot()
 s.works.parts.push(snap('fence',7,8));s.works.shovel=true
 s.winter.marks=[['fox',1,2,0,0]];delete s.works.plan
 const a=travel(s),b=upgrade(s)
 edit(a,'D4','nook')
 assert.deepEqual(b.works.plan,{tiles:{},walls:{}})
 assert.equal(a.works.parts.length,1);assert.deepEqual(a.winter.marks,s.winter.marks)
 assert(a.works.shovel)
})
test('starter room is atomic and refundable, including its rug, lamp and two shared boundaries',()=>{
 const s=lot();s.works.boards=7
 const before=JSON.stringify(s)
 assert(renovate(s,'D4','nook').error);assert.equal(JSON.stringify(s),before)
 s.works.boards++
 assert.equal(edit(s,'D4','nook'),8);assert.equal(s.works.boards,0)
 assert.equal(edit(s,'D4','remove'),-8)
 assert.equal(s.works.boards,8);assert.deepEqual(s.works.plan,{tiles:{},walls:{}})
})
test('one shared wall can be refitted and is refunded exactly once',()=>{
 const s=lot()
 edit(s,'B2','floor');edit(s,'B3','floor')
 assert.equal(edit(s,'B2','wall','glass',2),2)
 assert.equal(side(grid.B2,2).key,side(grid.B3,0).key)
 assert(quote(s,'B3','wall','glass',0).error)
 assert.equal(edit(s,'B3','wall','pine',0),-1)
 assert.equal(edit(s,'B2','remove'),-1)
 assert.equal(edit(s,'B3','remove'),-2);assert.equal(s.works.boards,180)
})
test('a locked box is rejected, with no charge, even when replacing a previously valid door',()=>{
 const s=lot();edit(s,'D4','nook')
 const original=JSON.stringify(s)
 for(const op of ['pine','glass']){
  assert.match(renovate(s,'D4','wall',op,0).error,/door/)
  assert.equal(JSON.stringify(s),original)
 }
 assert.match(renovate(s,'D4','item','bed',0).error,/door/)
})
test('new entrance opens with the finished wing, leaves the existing bunk clear and survives a reload',()=>{
 const s=lot();edit(s,'D4','nook')
 assert(roomBlocked(s.works,-5,-4))
 for(const id of ['floor','west','south','north','roof','desk','cot'])assert(extend(s,id))
 assert(!roomBlocked(s.works,-5,-4));assert(!roomCollision(s,-5,-4,false))
 assert(roomCollision(s,-7,-4,false));assert(climate(s.works,'D4').linked)
 edit(s,'D4','wall','pine',0)
 assert.deepEqual(travel(s),s)
 edit(s,'D4','remove');assert(roomCollision(s,-5,-4,false))
})
test('north door blocks movement, opens on foot, clears the air seal and cannot close through a player',()=>{
 const s=lot();edit(s,'D4','nook')
 assert.equal(destination(s.works.plan,'D4').z,-7)
 assert(!slideDoor(s,'-5_-6'));assert(roomBlocked(s.works,-5,-6))
 s.pos=[-5,1.83,-7,Math.PI,0]
 assert(slideDoor(s,'-5_-6'));assert(!roomBlocked(s.works,-5,-6))
 assert(roomBlocked(s.works,-5,-6,true));assert(!climate(s.works,'D4').sealed)
 s.pos[2]=-6;assert(!slideDoor(s,'-5_-6'))
 s.pos[2]=-5;s.dog.x=-5;s.dog.z=-6;assert(!slideDoor(s,'-5_-6'))
 s.dog.x=-12;assert(slideDoor(s,'-5_-6'));assert(climate(s.works,'D4').sealed)
})
test('insulated rooms share local heat through open passages until fuel runs out',()=>{
 const s=lot();edit(s,'D4','nook');edit(s,'D4','item','stove',1)
 edit(s,'D3','floor');edit(s,'D3','roof','copper')
 for(const d of [0,3])edit(s,'D3','wall',d===0?'door':'pine',d)
 s.pos=[-5,1.83,-5,0,0];s.bag.log=1
 assert(stoke(s,'D4'));assert.equal(s.bag.log,0)
 assert(localHeat(climate(s.works,'D3'),s)<1)
 assert(slideDoor(s,'-5_-6'));const air=climate(s.works,'D3')
 assert.equal(air.seen.size,2);assert.equal(localHeat(air,s),16)
 s.pos[2]=-7
 assert(quote(s,'D4','remove').error);assert(quote(s,'D4','item','desk',1).error)
 s.warmth=50;advance(s,60,{inside:true,sleep:true,annex:air})
 assert(s.warmth>80)
 assert.deepEqual(travel(s),s)
 advance(s,121,{inside:true,sleep:true,annex:air})
 assert(localHeat(air,s)<5)
 edit(s,'D4','item','desk',1)
})
test('an unfinished roof lets heat out across an open-plan extension',()=>{
 const s=lot();edit(s,'D4','nook')
 edit(s,'D3','floor');edit(s,'D4','wall','arch',0)
 for(const d of [0,3])edit(s,'D3','wall',d===0?'door':'pine',d)
 assert(!climate(s.works,'D4').sealed)
 edit(s,'D3','roof','snow');assert(climate(s.works,'D4').sealed)
 edit(s,'D3','light');assert.equal(edit(s,'D3','roof'),-2)
 assert(!s.works.plan.tiles.D3.light)
})
test('furniture rotates without spending more boards and cannot replace a player or doorway',()=>{
 const s=lot();edit(s,'B3','floor')
 assert.equal(edit(s,'B3','item','bed',0),2)
 assert(roomBlocked(s.works,-9,-7.55));assert(!roomBlocked(s.works,-9,-7))
 assert.equal(edit(s,'B3','item','bed',1),0)
 assert(!roomBlocked(s.works,-9,-7.55));assert(roomBlocked(s.works,-8.5,-7))
 assert(quote(s,'B3','wall','door',1).error)
 s.pos=[-9,1.83,-7.55,0,0]
 assert(quote(s,'B3','item','chair',0).error)
 assert(quote(s,'B3','remove').error)
})
test('equipment, snow and pre-existing yard pieces cannot overlap a foundation in either order',()=>{
 for(const add of [
  s=>s.yard.push({key:'tank',x:-9,z:-9,a:0}),s=>s.works.snow['-9_-9']=1,
  s=>s.works.parts.push(snap('walk',-9,-9)),s=>s.fires.push({x:-9,z:-9,until:1200}),
  s=>s.placed.push({x:-9,z:-9,y:.2,id:'beans',a:1}),s=>s.pos=[-9,1.7,-9,0,0]
 ]){
  const s=lot();add(s);assert(renovate(s,'B2','floor').error);assert.equal(s.works.boards,180)
 }
 const s=lot();edit(s,'B2','floor');s.works.shovel=true;s.bag.log=1
 assert(fits(s,{key:'tank',x:-9,z:-9}));assert(siteError(s,snap('walk',-9,-9)))
 assert(snowError(s,-9,-9,false));assert(!lightCamp(s,-9,-9))
})
test('all 22 floors have unique world coordinates, support roofs and round trip in one save',()=>{
 const s=lot()
 for(const q of Object.values(grid)){
  if(q.base){assert(quote(s,q.id,'floor').error);continue}
  edit(s,q.id,'floor');edit(s,q.id,'roof','snow')
  assert.equal(roomAt(s.works,q.x,q.z),q)
 }
 assert.equal(Object.keys(s.works.plan.tiles).length,22)
 assert.deepEqual(travel(s),s)
})
test('invalid tiles, floating walls, malformed doors and unearned fire are rejected on import',()=>{
 for(const corrupt of [p=>p.tiles.F5=p.tiles.D4,p=>p.walls['4_3']='pine',p=>p.walls['-5_-6']='broken',
  p=>p.tiles.D4.item='safe',p=>p.tiles.D4.turn=-1,p=>p.tiles.D4.until=1,p=>p.tiles.D4.roof='fake',p=>p.tiles.D4.roof='']){
  const s=lot();edit(s,'D4','nook');corrupt(s.works.plan)
  assert.equal(upgrade(s),null);assert.throws(()=>travel(s))
 }
})
