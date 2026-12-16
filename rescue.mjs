// Pick a different stretch of packed trail with each dispatch.
const calls=[
 {x:-63,z:54,name:'Rowan',region:'Birch trail',note:'I lost the tracks south of the garage. My gloves are soaked.',item:'tea'},
 {x:78,z:-31,name:'Lin',region:'Mill road',note:'I left the mill before dawn. My pack slid down the embankment.',item:'smoked'},
 {x:9,z:-120,name:'Ellis',region:'Crown ascent',note:'I was checking the relay when the snow closed in. My radio is nearly flat.',item:'water'},
 {x:-133,z:-31,name:'Sana',region:'Western pass',note:'I was carrying mail to the lookout. I can see the stakes but I need to rest.',item:'jam'},
 {x:21,z:120,name:'Kit',region:'Southern crossing',note:'I took the shortcut from the freight car. I haven’t eaten since yesterday.',item:'meal'}
]
export const dispatchState=()=>({completed:0,index:0,deadline:0,next:0,pickup:0,watch:null,lastWatch:'',attempts:0})
export const dispatch=s=>s.patrol.watch||calls[s.patrol.index%calls.length]
export const onCall=s=>s.patrol.deadline>s.min
export const nearbyFire=s=>{
 const q=dispatch(s)
 return s.fires.find(f=>Math.hypot(f.x-q.x,f.z-q.z)<=6&&f.until-s.min>=20)
}
export function accept(s){
 const m=s.patrol,d=s.dog
 if(m.deadline||s.min<m.next||d.found.length<2||d.energy<20||s.riding)return false
 m.deadline=s.min+360
 return trackHiker(s)
}
export function trackHiker(s){
 if((s.patrol.watch&&s.patrol.watch.phase!=='trail')||!onCall(s)||s.dog.energy<20||s.riding)return false
 s.dog.mode='search';s.dog.trail=-2;s.waypoint='dog'
 return true
}
function standDown(s){
 if(s.dog.trail===-2){s.dog.mode='follow';s.dog.trail=-1}
 if(['dog','hiker'].includes(s.waypoint))s.waypoint=''
}
export function answerCall(s){
 const m=s.patrol,q=dispatch(s),f=nearbyFire(s)
 if(m.watch||!onCall(s)||!s.bag[q.item]||!f||s.riding||Math.hypot(s.pos[0]-q.x,s.pos[2]-q.z)>3.2)return false
 s.bag[q.item]--
 standDown(s)
 m.deadline=0;m.pickup=s.min+60;m.next=s.min+720
 reward(s)
 return true
}
function reward(s){
 s.patrol.completed++
 for(const k of ['wire','scrap','gas'])s.bench[k]=(s.bench[k]||0)+1
 s.dog.bond=Math.min(5,s.dog.bond+1)
}
export function updateDispatch(s,dt=0,wind=0){
 const m=s.patrol
 if(m.watch)return advanceWatch(s,dt,wind)
 if(m.deadline&&s.min>=m.deadline){
  standDown(s)
  m.next=m.deadline+180;m.deadline=0;m.index++
 }
 if(m.pickup&&s.min>=m.pickup){m.pickup=0;m.index++}
}

// Storm Watch shares the radio, but never advances the ordinary call rotation.
export function stormWindow(min){
 const cycle=Math.floor((min-360)/1440)
 const onset=19.8+1.6*Math.sin(cycle*7.4),hours=3.9+1.5*Math.cos(cycle*3.1)
 const start=cycle*1440+onset*60,end=start+hours*60
 return {start,end,onset,hours,open:min>=start-180&&min<=end-60}
}
export const watching=s=>!!s.patrol.watch&&onCall(s)
export const trailPoint=(t,off=0)=>({x:-164+58*t+.816*off,z:8-82*t+.578*off})
// The six clearings sit between the existing forage nodes, 15 metres apart.
const searches=Array.from({length:6},(_,route)=>[
 trailPoint(.12),trailPoint(.3,.4),trailPoint(.375+.15*(route%3),route%2?-3.35:3.35)
])
export const trail=w=>searches[w.route]
export function searchTarget(s){
 const w=s.patrol.watch
 return watching(s)&&w.phase==='trail'?trail(w)[w.clue]:dispatch(s)
}
export function watchBlock(s){
 const m=s.patrol,d=s.dog
 if(d.found.length<2)return 'Find two caches with Mica first.'
 if(m.deadline||m.next>s.min)return 'Radio busy'
 if(!stormWindow(s.min).open)return 'Outside the storm window'
 if(s.riding||s.pos[0]>194||s.coast.ride||s.coast.deck||s.coast.aboard||
   (Math.abs(s.pos[0])<4&&s.pos[2]<0&&s.pos[2]>-8))return 'Step outside on foot in Pine Pass.'
 if(d.energy<20||d.mode==='lost')return 'Mica needs 20% energy.'
 return ''
}
export function startWatch(s){
 if(watchBlock(s))return false
 const m=s.patrol,{end}=stormWindow(s.min)
 const w=m.watch={route:m.attempts++%searches.length,phase:'trail',clue:0,end,warmth:94,cover:0,
  fed:false,tended:0,heading:0,stride:0,name:'Nell',region:'Fog Point'}
 Object.assign(w,trail(w)[2])
 m.deadline=end+90
 return trackHiker(s)
}
export function nearTraveler(s){
 const w=s.patrol.watch
 return watching(s)&&w.phase!=='trail'&&!s.riding&&Math.hypot(s.pos[0]-w.x,s.pos[2]-w.z)<=3.5
}
export function investigate(s){
 const w=s.patrol.watch
 if(!watching(s)||w.phase!=='trail'||s.riding)return false
 const q=searchTarget(s)
 if(Math.hypot(s.pos[0]-q.x,s.pos[2]-q.z)>3.5)return false
 if(w.clue<2)w.clue++
 else {w.phase='found';standDown(s)}
 return true
}
export function lead(s){
 if(!nearTraveler(s))return false
 s.patrol.watch.phase='escort';s.waypoint='hut'
 return true
}
export function watchFire(s){
 if(!nearTraveler(s))return
 const w=s.patrol.watch
 return s.fires.find(f=>Math.hypot(f.x-w.x,f.z-w.z)<=4&&Math.hypot(f.x-s.pos[0],f.z-s.pos[2])<=4)
}
export const provision=s=>['beans','ration','smoked','meal','chowder'].find(k=>s.bag[k]>0)
export function shelter(s){
 const w=s.patrol.watch,f=watchFire(s)
 if(!f||f.until<=s.min)return false
 if(!w.fed){
  const item=provision(s)
  if(!item)return false
  s.bag[item]--;w.fed=true
 }
 w.phase='camp'
 if(s.waypoint==='hut')s.waypoint=''
 return true
}
function endWatch(s,result){
 const m=s.patrol,w=m.watch,success=result==='escort'||result==='camp'
 standDown(s)
 if(['hut','nell'].includes(s.waypoint))s.waypoint=''
 m.lastWatch=result;m.deadline=0
 m.next=s.min+({escort:360,camp:720,expired:180,cold:180}[result])
 if(success){
  w.phase='safe';w.warmth=100;m.pickup=s.min+60
  reward(s)
 }else m.watch=null
}
// Called by advance(), including sleep, field work and time spent tending a fire.
function advanceWatch(s,dt,wind){
 const m=s.patrol,w=m.watch
 if(w.phase==='safe'){
  if(s.min>=m.pickup){m.watch=null;m.pickup=0}
  return
 }
 if(s.min>=m.deadline)return endWatch(s,'expired')
 w.cover=Math.min(1,w.cover+dt*(.001+wind*.009))
 const heated=s.fires.some(f=>f.until>s.min-dt&&Math.hypot(f.x-w.x,f.z-w.z)<=4)
 w.warmth=Math.min(100,w.warmth+dt*(heated?.55:-.09-.24*wind))
 if(w.warmth<=0)return endWatch(s,'cold')
 if(w.phase==='camp'&&heated&&nearTraveler(s)){
  w.tended+=dt
  if(s.min>=w.end&&w.tended>=20&&s.health>0)endWatch(s,'camp')
 }
}
const atHut=(x,z)=>Math.hypot(x+106,z+72)<=5
export function escortStep(s,p,dt,free){
 const w=s.patrol.watch
 if(!watching(s)||w.phase!=='escort'||s.riding||!s.health||dt<=0)return 0
 const dx=p.x-w.x,dz=p.z-w.z,r=Math.hypot(dx,dz)
 if(atHut(p.x,p.z)&&atHut(w.x,w.z)&&r<=3.5){endWatch(s,'escort');return 0}
 if(r<=1.65||r>12)return 0
 const a=Math.atan2(dx,dz)
 // Steer gently around trunks. Keep the sore leg's shorter step tied to distance.
 for(const offset of [0,.48,-.48,.94,-.94,1.42,-1.42]){
  const target=a+offset
  if(!free(w.x+Math.sin(target)*.42,w.z+Math.cos(target)*.42))continue
  const delta=Math.atan2(Math.sin(target-w.heading),Math.cos(target-w.heading))
  w.heading+=Math.max(-3*dt,Math.min(3*dt,delta))
  const pace=(1.68+.26*Math.sin(w.stride*5.7))*Math.min(1,(r-1.65)*1.8)
  const step=Math.min(r-1.65,dt*pace*Math.max(0,Math.cos(target-w.heading)))
  const x=w.x+Math.sin(w.heading)*step,z=w.z+Math.cos(w.heading)*step
  if(!free(x,z))return 0
  w.x=x;w.z=z;w.stride+=step
  return step
 }
 return 0
}
