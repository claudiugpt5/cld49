import {stormWindow} from './rescue.mjs'
import {turn,blend} from './wildlife.mjs'
const {abs,min,max,sin,cos,hypot,floor,PI}=Math
const limit=(v,lo=0,hi=1)=>max(lo,min(hi,v))
export const species={
 fox:{name:'Red fox',x:-14,z:9,home:'Cabin meadow',sign:'A neat line of small paws. Look for a white tail tip.',habit:'Walks nearly heel to toe. A white brush flashes when it turns.',size:.54,speed:1.04,pace:4.7},
 hare:{name:'Snowshoe hare',x:20,z:15,home:'Logging trail',sign:'Two large hind feet land ahead of the front pair.',habit:'Freezes before it bolts. Watch the black ear tips above the snow.',size:.34,speed:.76,pace:4.1},
 owl:{name:'Snowy owl',x:-28,z:-18,home:'Mirror Lake north bank',sign:'Wing feathers brush the snow beside a pair of talons.',habit:'Hunts the edges of clearings. Wait for the glide between perches.',size:.54,speed:.99,pace:5.7},
 elk:{name:'Bull elk',x:61,z:-27,home:'East Mill trail',sign:'Paired, heart-shaped hoof marks. Wider than deer tracks.',habit:'Grazes in the open until a sound makes him lift his head.',size:1.63,speed:.86,pace:4.8},
 bear:{name:'Black bear',x:-71,z:61,home:'Birch creek',sign:'A broad pad with five toes. Give it space.',habit:'Sifts through deadwood for food. Observe from a distance.',size:1.06,speed:.74,pace:3.76}
}
export const routesDown=[
 {name:'Mill road',x:43,z:-15.085,angle:-1.082,kind:'tree'},
 {name:'Birch road',x:-45,z:39.6,angle:-.874,kind:'tree'},
 {name:'Crown ascent',x:7,z:-103,angle:-.076,kind:'slide'},
 {name:'Freight road',x:48,z:49.15,angle:.985,kind:'tree'},
 {name:'Glass Gate trail',x:-35,z:-198,angle:1.02,kind:'slide'}
]
// Angles describe the cross-trail obstruction in the same frame as the renderer.
export const stamps=['boot','sled','dog','fox','hare','owl','elk','bear']
export const maxStamps=520
export const newWinter=()=>({powder:.07,roof:.18,ice:.84,burial:0,settled:0,melted:0,marks:[],event:-1,cleared:-1,jobs:0,sightings:{},animals:{},reward:false})
export function weatherStep(s,conditions,dt){
 const w=s.winter
 const {wind,temp,phase}=conditions
 const flurry=(temp<0&&!(phase.temp>10&&wind>.1))?(.000019+.00118*wind)*phase.snow:0
 const melt=max(0,temp+1)*.000067+(phase.temp>10?.00013*wind:0)
 w.powder=limit(w.powder+(flurry-melt)*dt,0,.32)
 w.roof=limit(w.roof+(flurry*2.15-melt*3.1-(s.fuel>0?.00012:0))*dt)
 w.ice=limit(w.ice+dt*(temp< -4?.00049:-.00032*max(0,temp+2)),.08,1)
 // Keep cumulative burial separate from capped surface depth. New snow can
 // still cover a print even when the terrain is already at maximum height.
 const before=floor(w.burial*80)
 w.burial+=dt*(flurry+melt*.9+.000003)
 w.settled+=dt*flurry;w.melted+=dt*melt
 if(before!==floor(w.burial*80)&&w.marks.length)w.marks=w.marks.filter(m=>markAlpha(w,m)>.02)
 if(w.settled>=.13||w.melted>=.17){
  const fill=w.settled>=.13,thaw=w.melted>=.17
  const cells=s.works.snow
  let changed=false
  for(const key of Object.keys(cells)){
   if(cells[key]<0&&fill){cells[key]++;changed=true}
   if(cells[key]>0&&thaw){cells[key]--;changed=true}
   if(!cells[key])delete cells[key]
  }
  if(changed)s.works.snow={...cells}
  if(fill)w.settled-=.13
  if(thaw)w.melted-=.17
 }
 const cycle=floor((s.min-360)/1440)
 if(cycle>=0&&w.event<cycle&&wind>.86){
  w.event=cycle
 }
}
export function routeAlert(s){
 const w=s.winter
 if(w.event<0||w.cleared===w.event)return null
 const win=stormWindow(w.event*1440+600)
 const r=routesDown[w.event%routesDown.length]
 const until=win.end+(r.kind==='tree'?825:590)
 if(s.min>=until||s.min<win.start)return null
 return {...r,until,id:w.event,warning:s.min<win.start+75}
}
export function routeDistance(r,x,z){
 const u=x-r.x,v=z-r.z
 return hypot(max(0,abs(u*cos(r.angle)-v*sin(r.angle))-3.55),u*sin(r.angle)+v*cos(r.angle))
}
export function clearRoute(s){
 const r=routeAlert(s)
 if(!r||r.warning||s.riding||routeDistance(r,s.pos[0],s.pos[2])>3.1)return false
 if(r.kind==='slide'&&!s.works.shovel)return false
 s.winter.cleared=r.id;s.winter.jobs++
 if(r.kind==='tree')s.bench.log=(s.bench.log||0)+3
 else s.bench.ration=(s.bench.ration||0)+2
 return true
}
export function markAlpha(w,m){
 return limit(1-(w.burial-m[4])/(m[0]==='sled'?.134:m[0]==='boot'?.092:.062))
}
export function mark(s,kind,x,z,a){
 if(!stamps.includes(kind)||x>273||x< -210||z< -370||z>211)return
 const w=s.winter
 // JSON writes negative zero as zero. Keep rounded tracks stable across saves.
 const q=v=>Math.round(v*100)/100+0
 w.marks.push([kind,q(x),q(z),q(Math.atan2(sin(a),cos(a))),min(w.burial,Math.floor(w.burial*10000)/10000)])
 if(w.marks.length>maxStamps)w.marks.splice(0,32)
}
export function nearestSign(s,x,z,r=2.3){
 let best=null
 for(let i=s.winter.marks.length-1;i>=0;i--){
  const m=s.winter.marks[i]
  if(!species[m[0]]||markAlpha(s.winter,m)<.13)continue
  const d=hypot(m[1]-x,m[2]-z)
  if(d<r){best=m;r=d}
 }
 return best
}
export function signText(s,m){
 const angle=m[3],heading=['south','southeast','east','northeast','north','northwest','west','southwest'][(Math.round(angle*4/PI)+8)%8]
 return (markAlpha(s.winter,m)>.7?'Fresh ':'Fading ')+species[m[0]].name.toLowerCase()+' tracks · '+heading
}
export function logAnimal(s,id,distance){
 if(!Object.hasOwn(species,id)||distance<1||distance>36||!Number.isFinite(distance))return false
 const w=s.winter,old=w.sightings[id],range=Math.round(distance*10)/10
 if(old&&old.range<=range)return false
 w.sightings[id]={range,min:Math.floor(s.min),weather:s.winter.powder>.18?'powder':'light snow'}
 if(Object.keys(w.sightings).length===Object.keys(species).length&&!w.reward){
  w.reward=true
  s.works.boards+=12
  s.bench.ration=(s.bench.ration||0)+3
 }
 return true
}
export function newAnimal(id){
 const data=species[id]
 return {x:data.x,z:data.z,tx:data.x,tz:data.z,yaw:.7,speed:0,phase:0,wait:2,alert:0,round:0,flight:0,stamp:0,rest:0,look:0}
}
// Speed, steering, takeoff and settling use seconds. Resting and timed work leave no false trail.
export function stepAnimal(m,id,player,dt,wind,noise,clear=()=>true){
 if(!dt)return
 const info=species[id],owl=id==='owl'
 const dx=m.x-player.x,dz=m.z-player.z,d=hypot(dx,dz)
 const alarm=4.4+noise*5.7+(id==='bear'?2:0)
 const prior=m.alert
 m.alert=d<alarm?2.45:max(0,m.alert-dt)
 m.look=blend(m.look,d<alarm+6?1:0,6,dt)
 const fromHome=hypot(m.x-info.x,m.z-info.z)
 if(m.alert&&!prior||m.alert&&m.wait>0&&d<alarm){
  const a=Math.atan2(dx,dz)+.26*sin(m.round)
  m.tx=m.x+sin(a)*10;m.tz=m.z+cos(a)*10;m.wait=0
 }
 const shelter=wind>.55&&!m.alert
 const close=hypot(m.tx-m.x,m.tz-m.z)<.31
 if(close&&!m.wait)m.wait=2.3+2.6*(.5+.5*cos(m.round*5))
 if(m.wait>0){
  m.wait=max(0,m.wait-dt)
  if(!m.wait){
   m.round++
   const a=m.round*2.4+info.x
   m.tx=info.x+(shelter?2.8:6.7*sin(a))
   m.tz=info.z+(shelter?-2:5.1*cos(a))
  }
 }
 if(fromHome>19&&d>alarm+1){m.tx=info.x;m.tz=info.z;m.wait=0}
 const x=m.tx-m.x,z=m.tz-m.z,dist=hypot(x,z)
 if(!m.wait&&dist>.03)m.yaw=turn(m.yaw,Math.atan2(x,z),m.alert?4.7:2.1,dt)
 m.yaw=Math.atan2(sin(m.yaw),cos(m.yaw))
 const forward=max(0,(sin(m.yaw)*x+cos(m.yaw)*z)/max(.01,dist))
 const pace=m.alert?info.pace:owl?2.56:info.speed
 const speed=m.wait?0:min(pace,dist*2.55)*forward
 m.speed=blend(m.speed,speed,speed>m.speed?4:8,dt)
 let step=min(dist,m.speed*dt)
 const u=m.x+sin(m.yaw)*step,v=m.z+cos(m.yaw)*step
 if((!owl||dist<.95)&&step>.0001&&!clear(u,v)){
  m.speed=step=0;m.wait=.32;m.tx=m.x;m.tz=m.z
 }else{m.x=u;m.z=v}
 m.phase=(m.phase+step*PI*2/(id==='hare'?.92:id==='fox'?1.26:2.36))%(2*PI)
 m.stamp+=step
 m.flight=blend(m.flight,owl&&!m.wait&&dist>.7?1:0,2.7,dt)
 m.rest=blend(m.rest,shelter&&m.wait&&fromHome<5?1:0,2,dt)
}
export function validWinter(w){
 const num=(v,a,b)=>Number.isFinite(v)&&v>=a&&v<=b
 const dict=v=>!!v&&typeof v==='object'&&!Array.isArray(v)
 const validId=k=>Object.hasOwn(species,k)
 if(!dict(w)||!['ice','roof','settled','melted'].every(k=>num(w[k],0,1))||!num(w.powder,0,.32)||!num(w.burial,0,1e9))return false
 if(!['event','cleared','jobs'].every(k=>Number.isSafeInteger(w[k])&&w[k]>=-1)||typeof w.reward!=='boolean')return false
 if(!Array.isArray(w.marks)||w.marks.length>maxStamps||!w.marks.every(m=>Array.isArray(m)&&m.length===5&&stamps.includes(m[0])&&num(m[1],-210,273)&&num(m[2],-370,211)&&num(m[3],-3.15,3.15)&&num(m[4],0,w.burial)))return false
 if(!dict(w.sightings)||!Object.entries(w.sightings).every(([k,v])=>validId(k)&&dict(v)&&num(v.range,1,36)&&num(v.min,0,1e9)&&['powder','light snow'].includes(v.weather)))return false
 return dict(w.animals)&&Object.entries(w.animals).every(([k,m])=>validId(k)&&dict(m)&&
  ['x','z','tx','tz'].every(key=>num(m[key],-420,420))&&
  ['yaw','speed','phase','wait','alert','stamp'].every(key=>num(m[key],key==='yaw'?-PI:0,10))&&
  ['flight','rest','look'].every(key=>num(m[key],0,1))&&Number.isSafeInteger(m.round)&&m.round>=0)
}
