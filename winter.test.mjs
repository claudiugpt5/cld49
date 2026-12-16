import test from 'node:test'
import assert from 'node:assert/strict'
import {fresh,advance,save,recover,load,upgrade,weather} from './survival.mjs'
import {readSave,exportSave} from './portable.mjs'
import {fractureScale,thinIce} from './north.mjs'
import {pathDist} from './valley.mjs'
import {routesDown,newAnimal,species,mark,maxStamps,markAlpha,signText,nearestSign,logAnimal,stepAnimal,routeAlert,routeDistance,clearRoute,weatherStep,validWinter} from './winter.mjs'
const travel=s=>readSave(exportSave(s)).state
test('0.8 saves acquire separate winter records and preserve inventory and construction',()=>{
 const s=fresh();delete s.winter;delete s.settings.steady
 s.works.boards=47;s.bag={};s.story.chapter=2
 const a=travel(s),b=upgrade(s)
 mark(a,'fox',1,5,0)
 assert.equal(b.winter.marks.length,0)
 assert.equal(a.settings.steady,false);assert.equal(a.works.boards,47)
 assert.deepEqual(a.bag,{});assert.equal(a.story.chapter,2)
})
test('real time and sleeping through a blizzard bury trails, refill hollows and load the roof',()=>{
 const a=fresh()
 a.min=1210;a.fuel=360;a.room=19;a.sealed=true
 a.works.snow={'2_8':-2,'3_8':2}
 mark(a,'boot',2,1,1);mark(a,'sled',2,2,0)
 const b=travel(a)
 advance(a,180,{sleep:true})
 for(let i=0;i<180;i++)advance(b,1)
 assert.equal(a.min,1390)
 assert.equal(a.winter.marks.length,0)
 assert(a.winter.roof>.5)
 assert.equal(a.works.snow['3_8'],2);assert.equal(a.works.snow['2_8'],-1)
 assert.deepEqual(b.winter,a.winter)
 assert.deepEqual(travel(a),a)
})
test('thaw wears down banks and widens the same ice patch checked for crossing',()=>{
 const s=fresh();s.min=3*4320+1320;s.works.snow={'7_7':3}
 const before=fractureScale(s)
 for(let i=0;i<650;i++)weatherStep(s,{temp:6,wind:.25,phase:{temp:13,snow:.06}},1)
 const after=fractureScale(s)
 assert(after>before);assert(s.works.snow['7_7']<3)
 const x=-28.8-1.58*(before+after)*.5
 assert(!thinIce(s.min,x,-11.2,before));assert(thinIce(s.min,x,-11.2,after))
})
test('nearest animal sign ignores boots and dog, points down the trail and fades',()=>{
 const s=fresh()
 mark(s,'hare',1,0,Math.PI*.5);mark(s,'dog',0,0,1);mark(s,'boot',0,0,0);mark(s,'sled',0,1,0)
 const m=nearestSign(s,0,0)
 assert.match(signText(s,m),/Fresh snowshoe hare tracks · east/)
 s.winter.burial=.051
 assert.match(signText(s,m),/Fading/)
 s.winter.burial=.067
 assert.equal(nearestSign(s,0,0),null);assert(markAlpha(s.winter,s.winter.marks.at(-1))>.4)
 for(let i=0;i<2048;i++)mark(s,'boot',i%128,1,i)
 assert(s.winter.marks.length<=maxStamps)
 assert.deepEqual(travel(s).winter,s.winter)
})
test('first storm warns before closing the mill road, with time and distance checks',()=>{
 const s=fresh();s.min=1245;weatherStep(s,weather(s.min),1)
 const r=routeAlert(s);assert(r.warning)
 s.pos=[r.x,1,r.z,0,0];assert(!clearRoute(s))
 s.min+=40;assert(!routeAlert(s).warning)
 assert(routeDistance(r,r.x+3*Math.cos(r.angle),r.z-3*Math.sin(r.angle))<.001)
 s.riding=true;assert(!clearRoute(s))
 s.riding=false;s.pos[0]+=10;assert(!clearRoute(s))
 const late=travel(s);late.min=r.until;assert.equal(routeAlert(late),null)
 s.pos[0]=r.x
 assert(clearRoute(s));assert(!clearRoute(s))
 assert.equal(s.bench.log,4);assert(!routeAlert(travel(s)))
})
test('snow slide cleanup requires a shovel and pays once',()=>{
 const s=fresh();s.min=1440*2+1400;s.winter.event=2
 const r=routeAlert(s);assert.equal(r.kind,'slide')
 s.pos=[r.x,1,r.z,0,0];assert(!clearRoute(s))
 s.works.shovel=true;assert(clearRoute(s))
 assert.equal(s.bench.ration,2);assert.equal(s.winter.jobs,1);assert(!clearRoute(s))
})
test('loud approaches startle animals at a distance and an owl takes flight',()=>{
 for(const id of Object.keys(species)){
  const a=newAnimal(id),b=newAnimal(id),p={x:a.x-10,z:a.z}
  for(let j=0;j<20;j++){
   stepAnimal(a,id,p,.05,0,0)
   stepAnimal(b,id,p,.05,0,2.4)
  }
  assert.equal(a.speed,0);assert(b.speed>2);assert(b.x>a.x)
  assert.equal(b.flight>.85,id==='owl')
 }
})
test('quiet roaming remains stable between 20 and 100 fps and across saves',()=>{
 const run=(id,fps)=>{
  const m=newAnimal(id)
  for(let i=0;i<fps*6;i++)stepAnimal(m,id,{x:200,z:120},1/fps,.05,0)
  return m
 }
 const s=fresh()
 for(const id of Object.keys(species)){
  const a=run(id,20),b=run(id,100)
  assert(Math.hypot(a.x-b.x,a.z-b.z)<.26,id)
  s.winter.animals[id]=a
 }
 assert.deepEqual(travel(s),s)
})
test('the field journal keeps closer sightings without duplicating completion rewards',()=>{
 const s=fresh()
 assert(!logAnimal(s,'fox',37));assert(!logAnimal(s,'badger',12))
 for(const id of Object.keys(species))assert(logAnimal(s,id,16))
 assert(s.winter.reward);assert(!logAnimal(s,'fox',19));assert(logAnimal(s,'fox',11))
 assert.equal(s.works.boards,12);assert.equal(s.bench.ration,3)
 assert.deepEqual(travel(s),s)
})
test('reject malformed marks and invalid animals at both save boundaries',()=>{
 for(const mutate of [w=>w.ice=2,w=>w.marks=[['hare',0,1,0,3]],w=>w.animals.bear={x:1},w=>w.sightings.badger={}]){
  const s=fresh();mutate(s.winter)
  assert(!validWinter(s.winter));assert.equal(upgrade(s),null);assert.throws(()=>travel(s))
 }
})
function storage(t){
 const old=globalThis.localStorage,db=new Map()
 globalThis.localStorage={getItem:k=>db.get(k),setItem:(k,v)=>db.set(k,v)}
 t.after(()=>{globalThis.localStorage=old})
 return db
}
test('recover a healthy copy when autosave breaks, preserve the manual save',t=>{
 const db=storage(t),s=fresh();assert(save(s,'manual'));assert(save(s))
 s.min+=119;assert(save(s));assert.equal(load('shelter').min,1080)
 s.min++;assert(save(s));assert.equal(load('shelter').min,1200)
 s.min+=200;s.health=0;assert(save(s));assert.equal(recover().health,0)
 db.set('whiteout2.auto','{')
 assert.equal(recover().min,1200);assert.equal(load('manual').min,1080)
 db.delete('whiteout2.shelter');assert.equal(recover().min,1080)
})
test('an optional recovery write failure does not invalidate the autosave',t=>{
 const db=storage(t)
 localStorage.setItem=(k,v)=>{if(k!=='whiteout2.auto')throw Error('quota');db.set(k,v)}
 const s=fresh();assert(save(s));assert.deepEqual(recover(),s)
})
test('each obstruction spans a road with both ends beyond the packed trail',()=>{
 for(const r of routesDown){
  assert(pathDist(r.x,r.z)<.2,r.name)
  for(const sign of [-1,1]){
   const x=r.x+sign*3.55*Math.cos(r.angle),z=r.z-sign*3.55*Math.sin(r.angle)
   assert(pathDist(x,z)>2.45,r.name)
  }
 }
})
test('Tracks near zero keep the same coordinates and heading across portable saves',()=>{
 const s=fresh()
 mark(s,'fox',-.002,-.001,-.003)
 assert.deepEqual(travel(s).winter.marks,s.winter.marks)
})
