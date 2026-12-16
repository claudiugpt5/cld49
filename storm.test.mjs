import test from 'node:test'
import assert from 'node:assert/strict'
import {advance,fresh,lightCamp,save,load,tendWatch} from './survival.mjs'
import {accept,answerCall,dispatch,escortStep,investigate,lead,onCall,searchTarget,startWatch,stormWindow,trackHiker,watching,watchFire} from './rescue.mjs'
import {readSave,exportSave} from './portable.mjs'
import {pathDist,forage} from './valley.mjs'

const db=new Map()
globalThis.localStorage={getItem:k=>db.get(k),setItem:(k,v)=>db.set(k,v)}
function ready(){
 const s=fresh()
 Object.assign(s.dog,{mode:'follow',found:[0,1],bond:2})
 s.bag.log=3
 return s
}
function stand(s,q,d=1){
 s.pos=[q.x,1.6,q.z+d,0,0]
}
function find(s=ready()){
 assert.ok(startWatch(s))
 for(let i=0;i<3;i++){
  const q=searchTarget(s)
  assert.ok(pathDist(q.x,q.z)<4)
  stand(s,q);assert.ok(investigate(s))
 }
 assert.equal(s.patrol.watch.phase,'found')
 return s
}
function camp(s=find()){
 const w=s.patrol.watch
 assert.ok(lightCamp(s,w.x+2,w.z))
 return s
}

test('storm reports respect weather, location, Mica and radio gates',()=>{
 assert.ok(!startWatch(fresh()))
 const s=ready(),{start,end}=stormWindow(s.min)
 s.min=start-181;assert.ok(!startWatch(s))
 s.min=end-59;assert.ok(!startWatch(s))
 s.min=start;s.riding=true;assert.ok(!startWatch(s))
 s.riding=false;s.dog.energy=19;assert.ok(!startWatch(s))
 s.dog.energy=20;s.pos=[0,1,-2,0,0];assert.ok(!startWatch(s))
 s.pos[0]=-9;assert.ok(startWatch(s))
 assert.ok(!accept(s));assert.ok(!startWatch(s));assert.ok(!answerCall(s))
 assert.equal(s.patrol.deadline,end+90)
 const other=ready();assert.ok(accept(other));assert.ok(!startWatch(other))
})
test('all six routes keep clues in sequence and resume after tracks disappear',()=>{
 const locations=new Set()
 for(let n=0;n<6;n++){
  let s=ready();s.patrol.attempts=n;assert.ok(startWatch(s))
  stand(s,dispatch(s));assert.ok(!investigate(s))
  advance(s,225)
  assert.equal(s.patrol.watch.cover,1)
  for(let i=0;i<3;i++){
   const q=searchTarget(s)
   assert.ok(save(s));s=load()
   assert.deepEqual(searchTarget(s),q)
   assert.ok(trackHiker(s));stand(s,q);assert.ok(investigate(s))
  }
  assert.ok(forage.every(q=>Math.hypot(q.x-dispatch(s).x,q.z-dispatch(s).z)>5))
  locations.add(dispatch(s).x)
  assert.ok(!investigate(s));assert.ok(!trackHiker(s))
  assert.equal(s.dog.trail,-1)
 }
 assert.equal(locations.size,6)
})
test('waiting requires proximity, heat, food and safe vitals',()=>{
 const s=find();assert.equal(tendWatch(s),0)
 camp(s);s.pos[2]+=7;assert.equal(tendWatch(s),0)
 stand(s,dispatch(s));s.water=9;assert.equal(tendWatch(s),0)
 s.water=70;s.bag.beans=0;assert.equal(tendWatch(s),0)
 s.bag.beans=1;watchFire(s).until=s.min;assert.equal(tendWatch(s),0)
 assert.equal(s.bag.beans,1)
})
test('fire running out interrupts waiting, food is paid once, reload grants one pickup',()=>{
 let s=camp()
 assert.equal(tendWatch(s),60)
 assert.equal(s.bag.beans,0)
 save(s,'manual');s=load('manual')
 assert.equal(tendWatch(s),60);assert.equal(tendWatch(s),60)
 assert.equal(tendWatch(s),0)
 assert.ok(watching(s));assert.equal(s.patrol.watch.tended,180)
 watchFire(s).until+=360
 while(watching(s)){assert.ok(tendWatch(s)>0)}
 assert.equal(s.patrol.lastWatch,'camp');assert.equal(s.patrol.next-s.min,720)
 assert.equal(s.bench.gas,1);assert.equal(s.patrol.completed,1)
 save(s);s=load();assert.equal(tendWatch(s),0);assert.ok(!lead(s))
 advance(s,61);assert.equal(s.patrol.watch,null)
 assert.equal(s.patrol.index,0);assert.equal(s.bench.gas,1)
})
test('camp pickup waits for 20 sheltered minutes even after the storm clears',()=>{
 const s=ready()
 s.min=stormWindow(s.min).end-62;camp(find(s));advance(s,64)
 assert.equal(tendWatch(s),20);assert.equal(s.patrol.lastWatch,'camp')
})
test('escort stops for separation, blocked ground or vehicles and can change to camp',()=>{
 const s=find(),w=s.patrol.watch
 assert.ok(lead(s))
 const point={x:w.x+13,z:w.z}
 assert.equal(escortStep(s,point,.1,()=>true),0)
 point.x-=8;assert.equal(escortStep(s,point,.1,()=>false),0)
 s.riding=true;assert.equal(escortStep(s,point,.1,()=>true),0);s.riding=false
 camp(s);assert.ok(tendWatch(s));assert.equal(w.phase,'camp')
 assert.ok(lead(s));assert.equal(w.phase,'escort')
})
test('Nell reaches Elk Lookout on foot at 10, 30 and 120 fps, even after reloading',()=>{
 const times=[]
 for(const fps of [10,30,120]){
  let s=find();assert.ok(lead(s))
  const {x,z}=s.patrol.watch,length=Math.hypot(-106-x,-71-z)
  let frame=0
  for(;frame<fps*90&&watching(s);frame++){
   if(frame===fps*8)s=readSave(exportSave(s)).state
   const w=s.patrol.watch,u=Math.min(1,(frame/fps*1.35+2)/length)
   const p={x:x+(-106-x)*u,z:z+(-71-z)*u}
   stand(s,p,0)
   const old=w.heading
   const walked=escortStep(s,p,1/fps,()=>true)
   assert.ok(walked<=2/fps);assert.ok(Math.abs(w.heading-old)<=3/fps+1e-8)
   advance(s,.8/fps,{inside:false,moving:true})
  }
  assert.equal(s.patrol.lastWatch,'escort')
  assert.equal(s.bench.gas,1);assert.ok(s.patrol.next-s.min<=360)
  assert.ok(!lead(s));times.push(frame/fps)
 }
 assert.ok(Math.max(...times)-Math.min(...times)<.35)
})
test('sleep, work and many small advances have the same exposure and failure outcome',()=>{
 const a=find(),b=structuredClone(a)
 a.fuel=b.fuel=720
 advance(a,430,{sleep:true})
 for(let i=0;i<4300;i++)advance(b,.1)
 assert.equal(a.patrol.lastWatch,'cold');assert.equal(b.patrol.lastWatch,'cold')
 assert.ok(Math.abs(a.patrol.next-b.patrol.next)<1.1)
 assert.equal(a.patrol.completed,0);assert.ok(!onCall(a));assert.ok(!accept(a))
 advance(a,181);assert.ok(accept(a));assert.equal(dispatch(a).name,'Rowan')
})
test('expired watch releases the radio and the next storm offers another route',()=>{
 const s=ready();s.min=stormWindow(2520).start;s.fuel=720
 assert.ok(startWatch(s));const first=s.patrol.watch.route
 advance(s,s.patrol.deadline-s.min+1)
 assert.equal(s.patrol.lastWatch,'expired');assert.equal(s.dog.trail,-1)
 assert.ok(!startWatch(s));assert.equal(s.patrol.completed,0)
 s.min=stormWindow(3960).start;assert.ok(startWatch(s));assert.notEqual(s.patrol.watch.route,first)
})
test('0.6.1 active calls keep their location and timer with nested defaults',()=>{
 const s=ready();accept(s);s.patrol.index=3
 const before=dispatch(s)
 delete s.patrol.watch;delete s.patrol.attempts;delete s.patrol.lastWatch
 save(s);const v=load();assert.deepEqual(dispatch(v),before)
 assert.equal(v.patrol.deadline,s.patrol.deadline);assert.equal(v.patrol.attempts,0)
 assert.equal(v.patrol.watch,null)
})
test('portable files round trip with separate slots and coast, survey, album and rescue progress',()=>{
 const s=camp()
 s.album[0]={url:'data:image/jpeg;base64,YQ==',day:1,distance:23}
 s.coast.lit=true;s.coast.found=['net','bell','ribs'];s.traverse.logs.glass=804
 s.yard.push({key:'tank',x:7,z:4,a:0})
 s.bench={};s.bag.beans=3
 const text=exportSave(s)
 db.clear();save(fresh());const before=db.get('whiteout2.auto')
 const copy=readSave(text).state;assert.deepEqual(copy,s)
 save(copy,'manual');assert.deepEqual(load('manual'),s);assert.equal(db.get('whiteout2.auto'),before)
})
test('bad files are rejected without touching either slot',()=>{
 const before=new Map(db)
 for(const change of [s=>s.version=17,s=>s.pos=[],s=>s.bag.bad=1,s=>s.dog.found=[9],
  s=>s.patrol.watch.phase='bad',s=>s.coast.rings=[9,2,1],s=>s.placed=[{}],s=>s.yard=[{key:'invalid'}],
  s=>s.settings.audio='true',s=>s.health=200,s=>s.bench=null]){
  const s=find();change(s)
  assert.throws(()=>readSave(exportSave(s)))
 }
 assert.throws(()=>readSave('{'));assert.throws(()=>readSave('{}'));assert.deepEqual(db,before)
})
