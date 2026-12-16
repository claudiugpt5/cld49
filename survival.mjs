import {newTrek,validTrek,exposureStep,insulation} from './expedition.mjs'
import {newHunt,validHunt,tickProvisions,rawMass,hideMass,usePortion} from './hunt.mjs'
import {overlap,localHeat} from './rooms.mjs'
import {newWinter,weatherStep,validWinter} from './winter.mjs'
import {newWorks,validateWorks} from './carpentry.mjs'
import {newStory,validStory} from './story.mjs'
import {harborState,landing} from './coast.mjs'
import {season,equipment,wear,mend,phaseIndex,nightBlock,nearStation,nightId,supplyBox,untilDusk,canRecord} from './north.mjs'
import {updateDispatch,stormWindow,watchFire,shelter} from './rescue.mjs'
import {settlement,upkeep} from './homestead.mjs'
import {supplyState,builds,repeatable,outer,relays,delivery} from './valley.mjs'
// Simulation time is measured in game minutes. Rest, work and real-time play all use the same integrator.
export const items={
 game:['Raw game',rawMass,'Perishable · cook at the hearth or a field fire.'],
 hide:['Fresh hide',hideMass,'Dry at home to make winter gear.'],
 roast:['Roasted game',.46,'Restores 44 food and 12 warmth.'],
 broth:['Hunter’s broth',.84,'Restores 60 food, 30 hydration and 25 warmth.'],
 jerky:['Dried game',.19,'Light travel food · restores 34 food.'],
 crab:['Snow crab',.32,'Cook at a trail fire or trade three at the cottage.'],
 chowder:['Crab chowder',.53,'Restores warmth, food and water.'],
 patch:['Patch kit',.22,'Use from Equipment to restore one item.'],
 ration:['Trail ration',.29,'Eat to restore 56 food or save for fieldwork.'],
 smoked:['Smoked trout',.29,'Eat to restore 33 food or share with Mica.'],
 scrap:['Scrap metal',.55,'For upgrades and relay repairs.'],
 wire:['Copper wire',.2,'Combine with scrap at the cabin.'],
 belt:['Drive belt',.8,'Repair the snowmobile near home.'],
 gas:['Fuel can',1.25,'Refill half a tank.'],
 kit:['Relay kit',.65,'Installs in a remote transmitter.'],
 berry:['Winter berries',.18,'Eat fresh or simmer into jam.'],
 jam:['Berry jam',.39,'Restores 42 food and 10 warmth.'],
 wrap:['Poultice',.18,'Restores 15 health.'],
 log:['Split logs',1.8,'Burns for about three hours.'],
 water:['Boiled water',.5,'Restores 38 hydration.'],
 beans:['Tinned beans',.42,'Restores 30 food.'],
 snow:['Packed snow',.5,'Melt and boil at the hearth.'],
 fish:['Lake trout',.65,'Cook before eating.'],
 meal:['Trout stew',.8,'Restores 54 food, 20 hydration and warmth.'],
 tea:['Pine tea',.3,'Restores warmth and 26 hydration.'],
 herbs:['Pine tips',.05,'Steep with boiled water.'],
 wool:['Wool lining',.8,'Wear under your coat to retain heat.'],
 cloth:['Canvas',.4,'Use at the workbench to insulate the cabin.'],
 tools:['Tool roll',1.2,'Required for cabin repairs.'],
 line:['Fishing kit',.45,'Use at the red flag on the lake.'],
 aid:['First aid',.15,'Restores 32 health.']
}
export const meals={
 roast:['Roast game',{game:1},22],
 broth:['Simmer hunter’s broth',{game:1,herbs:1,water:1},36],
 jerky:['Dry game for travel',{game:1},75],
 jam:['Stew berries',{berry:2,water:1},18],
 water:['Boil snow', {snow:1},15],
 tea:['Brew pine tea',{water:1,herbs:1},10],
 meal:['Simmer trout stew',{water:1,fish:1},30]
}
export const capacity=s=>s.gear.frame?22:14
export const clamp=(n,lo=0,hi=100)=>Math.min(hi,Math.max(lo,n))
export const weight=bag=>Object.entries(bag).reduce((w,[id,n])=>w+n*items[id][1],0)
export const day=min=>1+Math.floor(min/1440)
export const clock=min=>[Math.floor(min/60)%24,Math.floor(min)%60].map(n=>String(n).padStart(2,'0')).join(':')
export const duration=min=>Math.floor(Math.ceil(min)/60)+'h '+Math.ceil(min)%60+'m'
export function fresh(){
 return {trek:newTrek(),hunt:newHunt(),winter:newWinter(),works:newWorks(),story:newStory(),...supplyState(),...settlement(),...equipment(),...harborState(),version:6,min:1080,health:100,warmth:91,food:73,water:76,rest:58,wet:0,
  room:-5,fuel:0,lining:false,sealed:false,pot:null,bag:{water:1,beans:1},
  bench:{beans:2,herbs:2,cloth:1,log:1},post:{wool:1,line:1,aid:2,beans:1},
  camp:{tools:1,cloth:2,log:3,herbs:2},cut:{},placed:[],nextFish:0,visits:{},
  pos:[-5,1.68,16.3,-.11,-.025],wolf:[13,9],settings:{contrast:false,steady:false,quality:1,sensitivity:1,audio:true}}
}
export function weather(min){
 const h=(min/60)%24,{onset,hours}=stormWindow(min)
 const since=(h+18)%24+6-onset
 const wind=clamp(Math.min(since,hours-since),0,1)
 const phase=season(min)
 const night=clamp((Math.cos((h-1)*Math.PI/12)+.28-phase.light*.22)*1.5,0,1)
 const temp=phase.temp-10-6*night-13*wind+2*Math.sin(min/230)
 return {wind,night,temp,onset,hours,phase}
}
export function moveItem(s,from,to,id){
 if(id==='game')return 'Use the icebox in Hunting'
 if(!from[id])return 'No more available'
 if(to===s.bag&&weight(to)+items[id][1]>capacity(s)+.0001)return 'Pack full. Leave something behind.'
 from[id]--;to[id]=(to[id]||0)+1
 return ''
}
export function consume(s,id){
 if(!s.bag[id])return
 if(id==='wool'){s.lining=!s.lining;return}
 const stats={roast:{food:44,warmth:12},broth:{food:60,water:30,warmth:25},jerky:{food:34},chowder:{food:56,water:28,warmth:40},ration:{food:56},smoked:{food:33},berry:{food:10,water:4},wrap:{health:15},jam:{food:42,warmth:10},water:{water:38},beans:{food:30},tea:{water:26,warmth:35},meal:{food:54,water:20,warmth:20},aid:{health:32}}[id]
 if(!stats)return
 s.bag[id]--
 for(const [k,v] of Object.entries(stats))s[k]=clamp(s[k]+v)
}
export function feed(s){
 if(!s.bag.log||s.fuel>720-(s.gear.stove?240:180))return false
 s.bag.log--;s.fuel+=s.gear.stove?240:180
 return true
}
export function cook(s,id){
 const [,needs,time]=meals[id]
 if(s.pot||s.fuel<time||Object.entries(needs).some(([k,n])=>!(s.bag[k]>=n)))return false
 if(needs.game&&!usePortion(s))return false
 for(const [k,n] of Object.entries(needs))if(k!=='game')s.bag[k]-=n
 s.pot={id,left:time}
 return true
}
export function advance(s,minutes,{inside=true,door=0,sleep=false,moving=false,run=false,near=false,camp=null,altitude=0,roof=false,annex=null,shelterFactor=0}={}){
 const before=s.min
 while(minutes>1e-8&&s.health>0){
  if(sleep&&Math.min(s.water,s.warmth,s.food)<=10)break
  const dt=Math.min(1,minutes),hr=dt/60
  const conditions=weather(s.min),{temp}=conditions,wind=conditions.wind*(1-shelterFactor)
  const power=upkeep(s,dt,conditions)
  const fire=clamp(s.fuel/24,0,1)
  if(s.pot)s.pot.left=Math.max(0,s.pot.left-Math.min(dt,s.fuel))
  s.fuel=Math.max(0,s.fuel-dt)
  const equilibrium=Math.min(32,(power.heating?18:0)+temp*(.84-.32*fire)+2+fire*(s.sealed?32:28)+(s.sealed?4:0))
  const leak=door*(temp-s.room)*.09
  s.room+=dt*((equilibrium-s.room)/(fire?25:s.sealed?146:78)+leak)
  grow(s,dt)
  const warming=camp&&camp.until>s.min
  const room=localHeat(annex,s)??s.room
  if(!inside&&!roof&&!warming)wear(s,'coat',hr*(.8+wind*3))
  const sheltered=inside&&(annex?room>5:fire>.2||power.heating)||warming
  s.wet=clamp(s.wet+hr*(inside||warming||roof?(sheltered?-50:-9):(6+wind*32)*(s.gear.coat?1-.75*s.condition.coat/100:1)))
  const felt=(inside?room+(near?fire*12:0):warming?12-8*wind:roof?temp*.5:temp-wind*7-5*wind**6-altitude*.38)+insulation(s)-s.wet*.11+(sleep?2:run?5:moving?2:0)
  const cold=felt<0?felt*(inside?1.7:1.75):felt*2.7
  s.warmth=clamp(s.warmth+hr*clamp(cold,-76,68))
  exposureStep(s,dt,felt,!inside&&!roof&&!warming,wind,moving)
  const effort=sleep?.57:run?2.45:moving?1.48:1
  s.food=clamp(s.food-hr*((s.hunt.lean?8.8:4.4)*effort+(felt<-10?1.8:0)))
  s.water=clamp(s.water-hr*(s.hunt.lean?7.4:5.9)*effort)
  s.rest=clamp(s.rest+hr*(sleep?(inside&&room>0||warming?12:7):-4.6*effort))
  const loss=(!s.warmth?76:0)+(!s.food?8:0)+(!s.water?24:0)+(!s.rest?6:0)
  s.health=clamp(s.health+hr*(loss?-loss:sleep&&s.warmth>55?3:0))
  tickProvisions(s,dt,temp,inside)
  weatherStep(s,conditions,dt)
  s.min+=dt;minutes-=dt;updateDispatch(s,dt,conditions.wind)
 }
 return s.min-before
}
export function tendWatch(s){
 const w=s.patrol.watch,f=watchFire(s)
 if(!f||!s.health||Math.min(s.water,s.food,s.warmth)<=10||!shelter(s))return 0
 const start=s.min
 const until=Math.min(f.until,start+60,Math.max(w.end,start+20-w.tended))
 while(s.min<until-1e-8&&s.patrol.watch===w&&w.phase==='camp'&&s.health&&Math.min(s.water,s.food,s.warmth)>10){
  advance(s,Math.min(1,until-s.min),{inside:false,camp:f})
 }
 return s.min-start
}
export function save(s,slot='auto'){
 try{
  const value=JSON.stringify(s)
  localStorage.setItem('whiteout2.'+slot,value)
  // Never jeopardize the primary write just because there isn't space
  // for another copy of a journey with a full photo album.
  if(slot==='auto'&&s.health>0){
   try{
    const previous=localStorage.getItem('whiteout2.shelterTime')
    if(!previous||s.min-Number(previous)>=120||s.min<Number(previous)){
     localStorage.setItem('whiteout2.shelter',value)
     localStorage.setItem('whiteout2.shelterTime',String(s.min))
    }
   }catch{}
  }
  return true
 }catch{return false}
}
// Keep schema 6 additive. Merge records, never restock a player's inventory.
export function upgrade(s){
 if(![2,3,4,5,6].includes(s?.version)||!Number.isFinite(s.min)||s.pos?.length!==5||!s.bag||!s.settings)return null
 const base=fresh(),state={...base,...s,version:6}
 for(const key of ['works','story','patrol','dog','power','coast','condition','traverse','settings','sled']){
  state[key]={...base[key],...s[key]}
 }
 if(!Array.isArray(state.pos)||!state.pos.every(Number.isFinite)||!Number.isFinite(state.health)||
  !Array.isArray(state.wolf)||state.wolf.length!==2||!state.wolf.every(Number.isFinite)||
  ![0,1,2].includes(state.settings.quality)||typeof state.waypoint!=='string'||
  !validTrek(state.trek)||typeof state.settings.contrast!=='boolean'||!validHunt(state)||!validStory(state.story)||!validateWorks(state.works)||!validWinter(state.winter))return null
 state.coast.boat={...base.coast.boat,...s.coast?.boat}
 return state
}
export function recover(){
 const current=load()
 return current||load('shelter')||load('chapter')||load('manual')
}
export function load(slot='auto'){
 try{return upgrade(JSON.parse(localStorage.getItem('whiteout2.'+slot)))}
 catch{return null}
}

export function canBuild(s,key){
 const [,needs]=builds[key]
 return !s.gear[key]&&Object.entries(needs).every(([k,n])=>s.bag[k]>=n)
}
export function build(s,key){
 if(!canBuild(s,key))return false
 const [,needs,time]=builds[key]
 advance(s,time)
 for(const [k,n] of Object.entries(needs))s.bag[k]-=n
 if(repeatable.includes(key))s.bag[key]=(s.bag[key]||0)+1
 else s.gear[key]=true
 return true
}
export function salvage(s,id){
 if(!outer[id]||s.scavenged[id]>s.min)return false
 advance(s,25,{inside:false,roof:true})
 const cache=s[id]
 const supplies={scrap:1,wire:1,cloth:1}
 if(['rail','garage','mill','station'].includes(id))supplies.gas=1
 if(id==='garage')supplies.belt=1
 for(const [k,n] of Object.entries(supplies))cache[k]=(cache[k]||0)+n
 s.scavenged[id]=s.min+1440
 return true
}
export function transmit(s,id,dial){
 if(!relays.includes(id)||s.relays[id]||!s.bag.kit||Math.abs(dial-outer[id].channel)>2)return false
 s.bag.kit--;s.relays[id]=true
 advance(s,20,{inside:false,roof:true})
 return true
}
export function supplyRun(s,site){
 const {id,item,n}=delivery(s)
 if(site!==id||!s.linked||s.deliveryDay===day(s.min)||!(s.bag[item]>=n))return false
 s.bag[item]-=n;s.contracts++;s.deliveryDay=day(s.min)
 for(const k of ['gas','aid','beans'])s[site][k]=(s[site][k]||0)+1
 return true
}
export function lightCamp(s,x,z){
 if(overlap(s.works,x,z,1.6))return false
 if(s.fires.length>=5||!s.bag.log||s.fires.some(f=>Math.hypot(f.x-x,f.z-z)<6))return false
 s.bag.log--;s.fires.push({x,z,until:s.min+180})
 return true
}
export function upgradeSled(s){
 if(s.sled.ready||!s.bag.tools||!s.bag.belt)return false
 s.bag.belt--;s.sled.ready=true;s.sled.fuel=50
 advance(s,30,{inside:false})
 return true
}

export function sow(s,id){
 if(!s.gear.planter||s.crop||!['berry','herbs'].includes(id)||!s.bag[id]||!s.bag.water)return false
 s.bag[id]--;s.bag.water--;s.crop={id,growth:0,water:840}
 return true
}
export function grow(s,dt){
 const c=s.crop
 if(!c||c.growth>=1080||s.room<3||!c.water)return
 const active=Math.min(c.water,dt)
 c.growth=Math.min(1080,c.growth+active)
 c.water-=active
}
export function harvest(s){
 const c=s.crop
 if(!c||c.growth<1080)return false
 s.bench[c.id]=(s.bench[c.id]||0)+6;s.crop=null;return true
}

export function fieldRepair(s,id,inside){
 if(!mend(s,id))return false
 advance(s,12,{inside,roof:inside})
 return true
}

export const fieldMeals={
 roast:{game:1},broth:{game:1,herbs:1,water:1},
 chowder:{crab:1,water:1},
 water:{snow:1},tea:{herbs:1,water:1},meal:{fish:1,water:1},ration:{beans:1,herbs:1}
}
export function campCook(s,f,id){
 const needs=fieldMeals[id]
 if(!needs||!s.fires.includes(f)||f.until-s.min<15||!Object.entries(needs).every(([i,n])=>s.bag[i]>=n))return false
 const bag={...s.bag}
 for(const [i,n] of Object.entries(needs))bag[i]-=n
 bag[id]=(bag[id]||0)+1
 if(weight(bag)>capacity(s)+.0001)return false
 if(needs.game&&!usePortion(s))return false
 s.bag=bag
 advance(s,15,{inside:false,camp:f})
 return true
}
export function resupply(s,id,item){
 if(!nearStation(s,id))return false
 const stock=supplyBox(s,id)
 if(moveItem(s,stock,s.bag,item))return false
 s.provisions[id]={day:day(s.min)-1,stock}
 return true
}
// Spread meals and water across the work period so a long watch can start near dawn.
export function fieldDay(s,id){
 if(!nearStation(s,id)||s.traverse.aligned!==id||!s.gear.tent||!s.condition.tent||canRecord(s.min))return false
 const wait=untilDusk(s.min)
 if(!s.bag.ration||!s.bag.water||!s.bag.log||Math.min(s.water,s.food,s.warmth)<=10)return false
 s.bag.log--;s.bag.ration--;s.bag.water--
 const shelter={until:s.min+wait+1}
 let remaining=wait
 while(remaining>1e-6&&s.health){
  const n=Math.min(remaining,10)
  const spent=advance(s,n,{inside:false,roof:true,camp:shelter})
  s.food=clamp(s.food+56*spent/wait)
  s.water=clamp(s.water+65*spent/wait)
  remaining-=spent
 }
 return remaining<=1e-6
}
export function recordNight(s,id){
 if(nightBlock(s,id))return false
 const t=s.traverse,night=nightId(s.min)
 s.bag.log-=2
 wear(s,'tent',23)
 const time=advance(s,360,{inside:false,roof:true,camp:{until:s.min+361},sleep:true})
 if(time<359.99)return false
 t.logs[id]=s.min;t.lastNight=night;t.aligned=''
 if(Object.keys(t.logs).length===3){
  t.trips++;t.finished=phaseIndex(s.min)
  for(const key of ['gas','wire','cloth','scrap'])s.bench[key]=(s.bench[key]||0)+2
 }
 return true
}

// Once the pass is connected, the people Robin helped return the favor.
// Advance the stranding interval through the same simulation as a long rest.
export function bringHome(s){
 if(!s.story.ending||s.health>0)return false
 s.pos=[0,1.83,-2,0,-.08]
 s.riding=false
 Object.assign(s.coast,{aboard:false,ride:0,deck:false,car:0})
 s.coast.berth='quay';s.coast.boat={...landing('quay'),speed:0}
 s.health=100;s.warmth=90;s.room=10;s.fuel=Math.max(330,s.fuel);s.wet=0
 advance(s,180,{inside:true,sleep:false})
 s.trek.sprain=s.trek.frost=s.trek.exposure=0;s.health=55;s.wet=0;s.warmth=78;s.rest=68
 s.food=Math.max(s.food,45);s.water=Math.max(s.water,57)
 s.fuel=Math.max(s.fuel,150);s.room=Math.max(s.room,9)
 s.waypoint=''
 return true
}
