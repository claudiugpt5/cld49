import test from 'node:test'
import assert from 'node:assert/strict'
import {fresh,advance,weather,moveItem,consume,cook,day,save,load,feed,weight,capacity} from './survival.mjs'

test('fuel burns through sleep and the calendar continues past morning',()=>{
 const s=fresh()
 s.bag.log=4
 while(s.bag.log)assert.ok(feed(s))
 assert.equal(advance(s,720,{sleep:true}),720)
 assert.equal(day(s.min),2)
 assert.equal(s.fuel,0)
 assert.ok(s.health===100&&s.rest>95&&s.food<73)
 advance(s,60)
 assert.ok(s.min>1800)
})
test('unsafe sleep wakes the player and cold has consequences',()=>{
 const s=fresh()
 assert.ok(advance(s,720,{sleep:true})<720)
 assert.ok(s.health>0)
 advance(s,240,{inside:false})
 assert.equal(s.health,0)
})
test('shelter, insulation and the door change heat loss',()=>{
 const s=fresh();s.room=20
 const a={...s},b={...s,sealed:true}
 advance(a,30,{door:1});advance(b,30);advance(s,30)
 assert.ok(a.room<s.room&&s.room<b.room)
 const dressed=fresh(),bare=fresh()
 dressed.bag.wool=1;consume(dressed,'wool')
 advance(dressed,55,{inside:false});advance(bare,55,{inside:false})
 assert.ok(dressed.warmth>bare.warmth)
})
test('the pot takes fuel and ingredients, and water restores hydration',()=>{
 const s=fresh();s.bag.snow=1
 assert.equal(cook(s,'water'),false)
 s.fuel=60;assert.ok(cook(s,'water'))
 assert.equal(s.bag.snow,0)
 advance(s,15);assert.equal(s.pot.left,0)
 assert.ok(!cook(s,'tea'))
 consume(s,'water');assert.equal(s.water,100)
})
test('pack transfers respect limits without item loss',()=>{
 const s=fresh();s.bench.log=20
 while(!moveItem(s,s.bench,s.bag,'log')){}
 assert.ok(weight(s.bag)<=capacity(s))
 assert.equal(s.bag.log+s.bench.log,20)
})
test('autosave and manual checkpoints remain independent',()=>{
 const db=new Map()
 globalThis.localStorage={getItem:k=>db.get(k),setItem:(k,v)=>db.set(k,v)}
 const s=fresh();s.placed.push({id:'beans',x:1,y:.3,z:-2,a:1})
 assert.ok(save(s,'manual'));advance(s,20);assert.ok(save(s))
 assert.deepEqual(load(),s);assert.equal(load('manual').min,1080)
 assert.ok(weather(1350).wind>0)
})

import {relays,outer,delivery,routes,supplyState} from './valley.mjs'
import {ridge} from './terrain.mjs'
import {build,capacity as maxLoad,salvage,transmit,supplyRun,lightCamp,upgradeSled,sow,harvest} from './survival.mjs'

test('older checkpoints acquire a valley without resetting the existing cabin',()=>{
 const s=fresh()
 for(const key in supplyState())delete s[key]
 for(const key in settlement())delete s[key]
 s.version=2;s.sealed=true;s.min=3333;s.bag.fish=2;s.placed.push({x:0,z:0,id:'beans'})
 assert.ok(save(s,'manual'))
 const next=load('manual')
 assert.equal(next.version,6);assert.equal(next.min,3333)
 assert.ok(next.sealed);assert.equal(next.bag.fish,2)
 assert.deepEqual(next.placed,s.placed)
 assert.ok(next.rail.scrap>=3&&!next.sled.ready)
})
test('salvage and repair do not duplicate resources',()=>{
 const s=fresh()
 assert.ok(!upgradeSled(s))
 for(const key of ['tools','belt'])moveItem(s,s.garage,s.bag,key)
 assert.ok(upgradeSled(s));assert.ok(!upgradeSled(s));assert.equal(s.bag.tools,1)
 assert.equal(s.bag.belt,0)
 assert.ok(salvage(s,'garage'));assert.ok(!salvage(s,'garage'))
 assert.ok(s.garage.belt)
})
test('the radio network requires crafted kits, tuning and one delivery per day',()=>{
 const s=fresh()
 for(const key of ['scrap','wire'])for(let n=0;n<3;n++)moveItem(s,s.rail,s.bag,key)
 for(const id of relays){
  assert.ok(build(s,'kit'))
  assert.ok(!transmit(s,id,0))
  assert.ok(transmit(s,id,outer[id].channel))
  assert.ok(!transmit(s,id,outer[id].channel))
 }
 assert.ok(!build(s,'kit'));assert.equal(s.bag.kit,0)
 let d=delivery(s)
 s.bag[d.item]=d.n;assert.ok(!supplyRun(s,d.id));s.linked=true
 assert.ok(supplyRun(s,d.id));d=delivery(s);s.bag[d.item]=d.n
 assert.ok(!supplyRun(s,d.id));s.min+=1440;assert.ok(supplyRun(s,d.id))
})
test('upgrades persist and camp heat expires during rest',()=>{
 const s=fresh();Object.assign(s.bag,{log:2,scrap:3,cloth:1})
 assert.ok(build(s,'frame'));assert.equal(maxLoad(s),22);assert.ok(!build(s,'frame'))
 assert.ok(lightCamp(s,80,40));assert.ok(!lightCamp(s,82,42))
 const f=s.fires[0]
 s.warmth=25;advance(s,60,{inside:false,camp:f});assert.ok(s.warmth>25)
 s.min=f.until;const prior=s.warmth;advance(s,45,{inside:false,camp:f})
 assert.ok(s.warmth<prior)
})
test('the planter waits for heat and water before yielding a harvest',()=>{
 const s=fresh();s.gear.planter=true;s.bag.berry=1
 assert.ok(sow(s,'berry'));assert.ok(!sow(s,'berry'))
 advance(s,30);assert.equal(s.crop.growth,0)
 s.room=20;s.fuel=1300;s.rest=s.water=s.food=100
 advance(s,865);assert.equal(s.crop.growth,840);assert.ok(!harvest(s))
 s.water=90;s.crop.water=840;advance(s,241)
 assert.ok(harvest(s));assert.equal(s.bench.berry,6);assert.ok(!harvest(s))
})
test('trail heights are continuous and outposts have level floors',()=>{
 for(const r of routes){
  for(let n=0;n<r.len-1;n++){
   const h=i=>ridge(r.x+r.u*i/r.len,r.z+r.v*i/r.len)
   assert.ok(Math.abs(h(n+1)-h(n))<.8)
  }
 }
 for(const v of Object.values(outer))assert.equal(ridge(v.x,v.z),ridge(v.x+3,v.z-2))
})

import {settlement,install,dismantle,grid,upkeep,rescue,pet,share,sniff,caches,uncover} from './homestead.mjs'
import {dispatch,onCall,accept,answerCall} from './rescue.mjs'

test('version 3 keeps expedition data and receives independent cabin and dog state',()=>{
 const s=fresh()
 for(const key in settlement())delete s[key]
 s.version=3;s.linked=true;s.gear.frame=true;s.sled.ready=true;s.rail.wire=0
 save(s)
 const a=load(),b=load()
 assert.ok(a.linked&&a.gear.frame&&a.sled.ready&&!a.rail.wire)
 assert.equal(a.version,6)
 assert.equal(a.dog.mode,'lost')
 a.buried[0].wire=0
 assert.equal(b.buried[0].wire,2)
})
test('building validates space, spends from pack and cupboard, and refunds once',()=>{
 const s=fresh(),b={x:-5,z:7,key:'turbine',a:1}
 s.bag.scrap=2;s.bench.scrap=1;s.bench.wire=2
 assert.ok(!install(s,{...b,x:0,z:0}))
 assert.ok(!install(s,{...b,x:20}))
 assert.ok(install(s,b))
 assert.equal(s.bench.log+s.bag.scrap+s.bench.scrap+s.bench.wire,0)
 s.bag.log=2
 assert.ok(!install(s,{...b,key:'kennel'}))
 assert.ok(install(s,{...b,x:9},0))
 assert.ok(!install(s,{...b,key:'kennel'},0))
 assert.ok(dismantle(s,0));assert.ok(!dismantle(s,0))
 assert.equal(s.bench.scrap,3);assert.equal(s.bench.wire,2);assert.equal(s.bench.log,1)
})
test('power uses wind, stores surplus, warms the room and produces water during rest',()=>{
 const s=fresh(),baseline=fresh()
 s.yard=['turbine','tank','battery','beacon'].map(key=>({key}))
 s.power.heat=true
 const g=grid(s,1,1)
 assert.equal(g.lamps,50);assert.equal(g.capacity,6000)
 assert.ok(g.watts>grid(s,0,1).watts)
 s.power.charge=1000
 advance(s,120,{sleep:true});advance(baseline,120,{sleep:true})
 assert.ok(s.room>baseline.room&&s.power.charge<1000&&s.waterTank>=1)
 assert.ok(!dismantle(s,1))
 s.power.charge=5999
 s.power.heat=false
 for(let i=0;i<800;i++)upkeep(s,1,{wind:1,night:0})
 assert.equal(s.power.charge,6000);assert.equal(s.waterTank,6)
 assert.ok(dismantle(s,2));assert.equal(s.power.charge,2000)
 assert.ok(dismantle(s,0));assert.equal(grid(s,1,1).draw,0)
})
test('low voltage prioritizes lighting until there is reserve for the heater',()=>{
 const s=fresh();s.yard=[{key:'turbine'}];s.power.heat=true
 const g=upkeep(s,1,{wind:0,night:1})
 assert.equal(g.lamps,40);assert.equal(g.heating,0)
 for(let i=0;i<12;i++)assert.equal(upkeep(s,1,{wind:0,night:1}).heating,0)
 for(let i=0;i<30;i++)upkeep(s,1,{wind:1,night:1})
 assert.equal(grid(s,0,1).heating,345)
})
test('Mica gains trust, uncovers distinct caches and rests at her shelter',()=>{
 const s=fresh()
 assert.ok(!rescue(s));s.bag.aid=1;assert.ok(rescue(s))
 assert.ok(!sniff(s));assert.ok(pet(s));assert.ok(!pet(s))
 assert.ok(sniff(s));assert.ok(!uncover(s))
 const i=s.dog.trail
 s.dog.x=caches[i].x;s.dog.z=caches[i].z
 assert.ok(uncover(s));assert.ok(!uncover(s));assert.ok(sniff(s))
 assert.notEqual(s.dog.trail,i)
 s.dog.energy=10;s.dog.mode='home';s.dog.trail=-1
 assert.ok(!sniff(s))
 s.yard=[{key:'kennel'}];advance(s,60)
 assert.ok(s.dog.energy>32)
 s.bag.smoked=1;assert.ok(share(s));assert.equal(s.dog.energy,100)
})
function trained(){
 const s=fresh();s.bag.smoked=1;rescue(s);pet(s)
 s.dog.found=[0,1]
 return s
}
test('a search survives a checkpoint and requires a nearby fire, food and proximity',()=>{
 assert.ok(!accept(fresh()))
 const a=trained();assert.ok(accept(a));assert.ok(!accept(a))
 save(a,'manual')
 const s=load('manual'),q=dispatch(s)
 assert.ok(onCall(s));assert.equal(s.dog.trail,-2)
 s.bag[q.item]=1
 s.fires=[{x:q.x,z:q.z+2,until:s.min+180}]
 assert.ok(!answerCall(s));s.pos=[q.x,0,q.z+2,0,0]
 s.fires[0].until=s.min+19;assert.ok(!answerCall(s))
 s.fires[0].until=s.min+20;s.bag[q.item]=0;assert.ok(!answerCall(s))
 s.bag[q.item]=1;assert.ok(answerCall(s));assert.ok(!answerCall(s))
 assert.equal(s.patrol.completed,1);assert.equal(s.bench.gas,1)
 assert.equal(s.bag[q.item],0);assert.equal(s.dog.mode,'follow')
 advance(s,61);assert.notEqual(dispatch(s),q);assert.ok(!accept(s))
})
test('missing a call ends tracking and rotates the next assignment',()=>{
 const s=trained();s.fuel=720
 assert.ok(accept(s))
 advance(s,361)
 assert.ok(!onCall(s));assert.equal(s.dog.trail,-1);assert.equal(s.patrol.index,1)
 assert.ok(!accept(s));assert.equal(s.patrol.completed,0)
 advance(s,180);assert.ok(accept(s))
})

import {equipment,stations,season,phaseIndex,thinIce,iceStep,herdPosition,align,azimuth,nightBlock,wear,border,newTraverse,supplyBox} from './north.mjs'
import {recordNight,fieldDay,resupply,fieldRepair,campCook} from './survival.mjs'
import {ranges,forage,links} from './valley.mjs'

test('0.4 checkpoints keep Mica, buildings and progress and receive fresh expedition state',()=>{
 const old=fresh();old.version=4
 for(const key in equipment())delete old[key]
 old.yard.push({key:'tank',x:8,z:6,a:0})
 old.dog.found=[0,2];old.min=5500;old.gear.coat=true
 save(old,'manual')
 const s=load('manual')
 assert.equal(s.version,6)
 assert.deepEqual(s.yard,old.yard);assert.deepEqual(s.dog,old.dog)
 assert.equal(s.condition.coat,100);assert.equal(s.traverse.trips,0)
 assert.equal(s.min,old.min)
})
test('the twelve-day cycle changes daylight, weather, forage territory and lake safety',()=>{
 const days=Array.from({length:4},(_,i)=>540+i*4320)
 assert.equal(new Set(days.map(season)).size,4)
 assert.equal(season(days[0]),season(days[0]+17280))
 assert.ok(weather(days[1]).temp<weather(days[3]).temp)
 assert.ok(weather(420+4320).night>weather(420+12960).night)
 const v=ranges[3]
 const deer=days.map(t=>herdPosition(v,3,t))
 assert.ok(deer[2].z<deer[0].z-85)
 for(let t=0;t<17280;t+=30){
  for(const [i,r] of ranges.entries()){
   const q=herdPosition(r,i,t)
   assert.ok(border(q.x,q.z)<190)
  }
  assert.ok(!thinIce(t,-25,-10))
 }
 assert.ok(thinIce(days[3],-30.5,-11.2)&&!thinIce(days[1],-30.5,-11.2))
})
test('leaving dark ice relieves stress and breaking through soaks the player once',()=>{
 const s=fresh();s.gear.coat=true
 assert.ok(!iceStep(s,2,-28.8,-11.2,false))
 assert.ok(!iceStep(s,.01,-25,-10,false));assert.equal(s.iceStress,0)
 assert.ok(iceStep(s,1.6,-28.8,-11.2,true))
 assert.equal(s.iceStress,0);assert.equal(s.wet,100);assert.equal(s.warmth,59)
 assert.equal(s.condition.coat,91)
})
test('gear uses a single kit per repair and field recipes respect heat and pack space',()=>{
 const s=fresh();s.gear.shoes=true
 Object.assign(s.bag,{cloth:1,scrap:1,log:1,herbs:1})
 assert.ok(build(s,'patch'));assert.ok(!fieldRepair(s,'shoes',true))
 wear(s,'shoes',200);assert.equal(s.condition.shoes,0)
 assert.ok(fieldRepair(s,'shoes',true));assert.ok(!fieldRepair(s,'shoes',true))
 assert.equal(s.condition.shoes,100);assert.equal(s.bag.patch,0)
 lightCamp(s,9,10)
 const fire=s.fires[0]
 assert.ok(campCook(s,fire,'ration'))
 assert.equal(s.bag.ration,1);assert.equal(s.bag.beans,0)
 fire.until=s.min+14;s.bag.snow=1
 assert.ok(!campCook(s,fire,'water'));assert.equal(s.bag.snow,1)
 s.bag.log=8;fire.until=s.min+40
 assert.ok(!campCook(s,fire,'water'))
})
function atSurvey(s,id){
 const q=stations[id]
 s.pos=[q.x,1.64,q.z+2,0,0]
}
test('northern trails and clear survey areas extend past the old boundary',()=>{
 for(const [id,q] of Object.entries(stations)){
  assert.ok(q.z< -200&&border(q.x,q.z)<200)
  assert.ok(links.some(link=>link.includes(id)))
  assert.ok(!forage.some(v=>Math.hypot(v.x-q.x,v.z-q.z)<10))
  assert.equal(ridge(q.x,q.z),ridge(q.x+4,q.z))
 }
 assert.equal(border(0,-362),200)
})
test('survey work requires aiming on site and provisions reset at midnight',()=>{
 const s=fresh()
 assert.ok(!align(s,'glass',azimuth('glass')))
 atSurvey(s,'glass')
 assert.ok(!align(s,'glass',0));assert.ok(align(s,'glass',azimuth('glass')+Math.PI*2))
 assert.match(nightBlock(s,'glass'),/tent/)
 for(let i=0;i<3;i++)assert.ok(resupply(s,'glass','log'))
 assert.ok(!resupply(s,'glass','log'))
 assert.ok(!resupply(s,'array','log'))
 assert.equal(supplyBox(s,'glass').log,0)
 s.min=1440
 assert.equal(supplyBox(s,'glass').log,3)
 s.gear.tent=true
 s.water=11
 assert.ok(!recordNight(s,'glass'))
 assert.ok(!s.traverse.logs.glass)
})
test('three distinct overnights persist and unlock the lining and one reward per circuit',()=>{
 let s=fresh()
 Object.assign(s.bag,{cloth:2,wire:1})
 assert.ok(build(s,'tent'))
 for(const id of Object.keys(stations)){
  atSurvey(s,id)
  assert.ok(align(s,id,azimuth(id)))
  for(const item of ['log','log','log','water','water','ration','ration'])assert.ok(resupply(s,id,item))
  consume(s,'ration');consume(s,'water')
  assert.ok(fieldDay(s,id));assert.equal(s.min%1440,1200)
  assert.equal(nightBlock(s,id),'')
  assert.ok(recordNight(s,id));assert.ok(!recordNight(s,id))
  assert.equal(s.min%1440,120)
  save(s);s=load()
 }
 assert.equal(s.traverse.trips,1);assert.equal(s.condition.tent,31)
 assert.equal(s.bench.gas,2);assert.ok(!newTraverse(s))
 s.min=(phaseIndex(s.min)+1)*4320
 assert.ok(newTraverse(s));assert.deepEqual(s.traverse.logs,{})
 assert.equal(s.traverse.trips,1);assert.equal(s.bench.gas,2)
})

import {ports,coastPins,callLift,liftStep,embark,sail,landBlocked,seaClear,dock,tendPot,tradeCatch,restoreBeacon,lostCargo,hoist,unload} from './coast.mjs'
function visit(s,id){
 const q=coastPins[id]
 s.pos=[q.x,0,q.z,0,0]
}
test('0.5 saves keep their gear and gain the new coast',()=>{
 const old=fresh()
 delete old.coast;old.version=5;old.bag.log=4;old.min=2200
 assert.ok(save(old,'precoast'))
 const s=load('precoast')
 assert.equal(s.version,6);assert.deepEqual(s.bag,old.bag)
 assert.deepEqual(s.coast,fresh().coast)
 assert.equal(s.min,2200)
})
test('cable lift survives initial zero-time frame and resumes partway in either direction',()=>{
 let s=fresh()
 assert.ok(!callLift(s,'lift'))
 for(const id of ['lift','bluff']){
  visit(s,id);assert.ok(callLift(s,id));assert.ok(!liftStep(s.coast,0))
  assert.ok(!liftStep(s.coast,12));assert.equal(s.coast.car,.5)
  save(s,'lift');s=load('lift')
  assert.ok(liftStep(s.coast,12));assert.equal(s.coast.car,id==='lift'?1:0)
  assert.ok(!s.coast.ride)
 }
})
test('boat clears every pier, resumes underway and cannot cross the beach',()=>{
 const s=fresh(),c=s.coast
 for(const [id,q] of Object.entries(ports)){
  c.berth=id;visit(s,id)
  assert.ok(embark(s,id));assert.ok(!embark(s,id))
  for(let n=0;n<65;n++)assert.ok(sail(c,.05,1,0,.7))
  assert.ok(!dock(c));save(s,'sea')
  assert.deepEqual(load('sea').coast,c)
  Object.assign(c.boat,{x:q.x,z:q.z+4})
  assert.ok(dock(c));assert.equal(c.berth,id)
  for(let j=0;j<=12;j++)assert.ok(!landBlocked(q.x+(id==='quay'?-j:j),q.z))
 }
 assert.ok(landBlocked(367,14));assert.ok(!seaClear(300,10))
 Object.assign(c.boat,{x:350,z:30,yaw:Math.PI/2})
 for(let n=0;n<150;n++)sail(c,.05,1,0,0)
 assert.equal(c.boat.speed,0);assert.ok(seaClear(c.boat.x,c.boat.z))
})
test('pots, field cooking and daily orders obey time and location',()=>{
 const s=fresh()
 visit(s,'net')
 assert.equal(tendPot(s,'net'),'set')
 s.min+=119;assert.ok(!tendPot(s,'net'))
 s.min++;assert.equal(tendPot(s,'net'),'haul')
 s.bag.crab=7;s.bag.water=1
 const f={until:s.min+75};s.fires.push(f)
 assert.ok(campCook(s,f,'chowder'));s.food=10;consume(s,'chowder')
 assert.equal(s.food,66);assert.equal(s.bag.crab,6)
 assert.ok(!tradeCatch(s));visit(s,'haven')
 assert.ok(tradeCatch(s));assert.ok(!tradeCatch(s))
 s.min+=1440;assert.ok(tradeCatch(s));assert.equal(s.bag.crab,0)
})
test('prisms, weather mast, timed salvage reports and heavy loads persist',()=>{
 const s=fresh(),c=s.coast
 assert.ok(!restoreBeacon(c));c.found=['net','bell','ribs']
 assert.ok(!restoreBeacon(c));c.rings=[0,1,3]
 assert.ok(restoreBeacon(c));assert.ok(!restoreBeacon(c));assert.ok(!lostCargo(s))
 c.mast=true;visit(s,'quay')
 for(let i=0;i<6;i++){
  assert.ok(embark(s,'quay'))
  const q=lostCargo(s)
  assert.ok(seaClear(q.x,q.z));assert.ok(!hoist(s))
  Object.assign(c.boat,{x:q.x,z:q.z,speed:5})
  assert.ok(!hoist(s));c.boat.speed=0;assert.ok(hoist(s))
  assert.ok(!hoist(s));assert.ok(!unload(s));save(s,'cargo')
  assert.ok(load('cargo').coast.cargo)
  Object.assign(c.boat,{x:349,z:14});assert.ok(dock(c));assert.ok(unload(s))
  assert.ok(!unload(s));assert.ok(!lostCargo(s));s.min+=60
 }
 assert.equal(c.deliveries,6)
})

import {gait,stepWolf,deerMotion,stepDeer,turn} from './wildlife.mjs'
test('meadow deer graze for seconds at a time and wolf patrol turns stay smooth across frame rates',()=>{
 const paths=[]
 for(const fps of [10,15,30,60,120]){
  const dt=1/fps,p={x:-5,z:16.3},w={x:13,z:9},wolf=gait(),m=deerMotion(0)
  const start=herdPosition(ranges[0],0,1080),q={x:start.x-2,z:start.z}
  let count=0,last=0,walked=0
  for(let i=0;i<60*fps;i++){
   const t=i*dt,minute=1080+t*.8,center=herdPosition(ranges[0],0,minute)
   const {walking,head}=m,yaw=wolf.yaw,x=q.x,z=q.z
   stepDeer(m,q,p,center.x-2,center.z-2,0,dt,t,false)
   stepWolf(wolf,w,p,dt,minute*1.25,true)
   const d=Math.hypot(q.x-x,q.z-z)
   assert.ok(d<=dt*.681)
   assert.ok(Math.abs(m.head-head)<=dt*3.4)
   assert.ok(Math.abs(wolf.yaw-yaw)<=dt*1.751)
   walked+=d
   if(m.walking!==walking){
    assert.ok(t-last>2)
    last=t;count++
   }
  }
  assert.ok(count>=5&&count<=12)
  paths.push(walked)
 }
 assert.ok(Math.max(...paths)-Math.min(...paths)<.25)
})
test('deer flee nearby players then settle and keep their positions across time jumps',()=>{
 const m=deerMotion(2),p={x:4,z:0},q={x:0,z:0}
 for(let i=0;i<120;i++)stepDeer(m,q,p,0,0,2,.05,i*.05,false)
 assert.ok(Math.hypot(q.x-p.x,q.z-p.z)>10)
 assert.equal(m.alert,0)
 const prev={...q}
 stepDeer(m,q,p,48,-42,2,0,6,false)
 assert.deepEqual(q,prev)
})
test('wolf stops by the player and avoids turning or running in place',()=>{
 const m=gait(),w={x:11,z:8},p={x:11,z:12}
 for(let i=0;i<200;i++)stepWolf(m,w,p,.05,i*.05,true)
 assert.ok(Math.abs(Math.hypot(w.x-p.x,w.z-p.z)-1.2)<.01)
 assert.ok(m.speed<.001&&m.weight<.001)
 const pos={...w},phase=m.phase
 stepWolf(m,w,p,.1,9999,false)
 assert.deepEqual(w,pos)
 assert.equal(m.phase,phase)
 assert.ok(turn(Math.PI-.01,-Math.PI+.02,2,.05)>Math.PI)
})
