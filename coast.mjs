// Coordinates are metres. The tide line and collision model use the same shoreline.
const {hypot,sin,cos,min,max,PI}=Math
export const sea=-4,limitEast=558
export const ports={
 quay:{x:343,z:14,name:'Lantern Quay',note:'Pilot the skiff to the island piers.'},
 ribs:{x:394,z:-53,name:'Whaleback',note:'The cutter went aground on the north beach.',part:'Amber prism',clue:'The amber scratch points at the pole star.'},
 net:{x:467,z:44,name:'Salt House',note:'A red smokehouse on the far skerry.',part:'Crimson prism',clue:'The last boat sailed at sunrise.'},
 bell:{x:410,z:135,name:'Bell Rock',note:'An iron bell once sounded here in the fog.',part:'Blue prism',clue:'Follow the evening star west.'},
 buoy:{x:478,z:-169,name:'North Sound',note:'The weather mast feeds a storm warning service.'}
}
export const islands=['ribs','net','bell','buoy']
export const shoreSites={
 lift:{x:34,z:4,name:'Pine lift',note:'Ride east to Lantern Coast.'},
 bluff:{x:298,z:4,name:'Bluff lift',note:'Return to Pine Pass.'},
 tower:{x:317,z:-25,name:'Lighthouse',note:'Reassemble the lantern and climb to the gallery.'},
 haven:{x:306,z:34,name:'Keeper’s cottage',note:'Food, shelter and the harbor exchange.'}
}
export const coastPins={...shoreSites,...ports}
export const beach=z=>332+min(1,Math.abs(z-14)/20)*(sin(z*.079)*5+sin(z*.035)*7)
export function coastalHeight(x,z,base){
 if(x<=194)return base
 const u=min(1,(x-194)/30),d=beach(z)-x
 const plateau=6+min(1,hypot(x-298,z-4)/18)*min(1,hypot(x-317,z+25)/16)*min(1,hypot(x-306,z-34)/15)*(2*sin(.13*x)+2*cos(z*.16)+max(0,-z-70)*.061)
 const ravine=7+2*sin(z*.09)-10*max(0,1-((x-238)/28)**2)
 const h=x<275?ravine+(plateau-ravine)*max(0,(x-256)/19):plateau
 const rise=min(1,max(0,d/15))
 return base*(1-u)+u*(d<0?max(-12,sea+d*.38):sea+rise*rise*(3-2*rise)*(h-sea))
}
export function islandHeight(r){
 return sea+max(0,1-(r/14)**3)*4.8
}
export function pierAt(x,z){
 for(const [id,q] of Object.entries(ports)){
  if(Math.abs(z-q.z)<1.17&&(id==='quay'?x>=326&&x<=344:x>=q.x-1&&x<=q.x+12))return id
 }
}
export function coastGround(x,z,base){
 if(x<320)return base
 const id=pierAt(x,z)
 if(id)return deckY(id,x)
 for(const i of islands){
  const q=ports[i],r=hypot(x-q.x-20,z-q.z)
  if(r<=14)return islandHeight(r)
 }
 return base
}
export const deckY=(id,x)=>id==='quay'?sea+1.27+max(0,331-x)*.46:sea+1.27+max(0,x-ports[id].x-3)*.31
export function landBlocked(x,z){
 if(x>315&&!pierAt(x,z)&&x>beach(z)-3.4&&!islands.some(i=>hypot(x-ports[i].x-20,z-ports[i].z)<13.4))return true
 if(hypot(x-317,z+25)<3.45||Math.abs(x-306)<3.75&&Math.abs(z-34)<2.95)return true
 if((Math.abs(x-34)<1.85||Math.abs(x-298)<1.85)&&Math.abs(z-4)<1.32)return true
 for(const i of islands){
  const q=ports[i]
  if(Math.abs(x-q.x-21)<4&&Math.abs(z-q.z)<(i==='net'?3.2:1.75))return true
 }
 return false
}
export function seaClear(x,z){
 if(x<beach(z)+2.4||x>limitEast||z< -248||z>191)return false
 if(Math.abs(z-14)<2.5&&x<346)return false
 for(const id of islands){
  const q=ports[id]
  if(hypot(x-q.x-20,z-q.z)<16||Math.abs(z-q.z)<2.5&&Math.abs(x-q.x)<6)return false
 }
 return true
}
export const landing=(id)=>({x:ports[id].x,z:ports[id].z+3.45,yaw:id==='quay'?-PI/2:PI/2})
export function harborState(){
 return {coast:{car:0,ride:0,aboard:false,berth:'quay',boat:{...landing('quay'),speed:0},helm:false,deliveries:0,cargo:false,nextReport:0,
  found:[],rings:[2,0,1],lit:false,traps:{},rations:-1,orders:0,lastTrade:-1,mast:false,deck:false}}
}
export const nearby=(s,id,r=5)=>hypot(s.pos[0]-coastPins[id].x,s.pos[2]-coastPins[id].z)<r
export function callLift(s,id){
 const c=s.coast
 if(!['lift','bluff'].includes(id)||!nearby(s,id)||s.riding||c.aboard||c.ride)return false
 c.car=id==='lift'?0:1;c.ride=c.car?-1:1
 return true
}
export function liftStep(c,dt){
 if(!c.ride)return false
 c.car=max(0,min(1,c.car+c.ride*dt/24))
 if(c.ride>0?c.car<1-1e-8:c.car>1e-8)return false
 c.car=Math.round(c.car);c.ride=0
 return true
}
export function cable(x){
 const t=(x-34)/264,i=min(3,Math.floor(t*4)),f=t*4-i
 const ys=[5.7,23,27,24,11.7]
 return ys[i]*(1-f)+ys[i+1]*f-9*f*(1-f)
}
export function embark(s,id){
 const c=s.coast
 if(c.aboard||c.ride||s.riding||c.berth!==id||!ports[id]||!nearby(s,id))return false
 c.boat={...landing(id),speed:0};c.aboard=true
 return true
}
export function mooring(c){
 const b=c.boat
 return Object.keys(ports).find(id=>hypot(b.x-ports[id].x,b.z-ports[id].z)<12)
}
export function dock(c){
 const id=mooring(c)
 if(!c.aboard||!id)return false
 c.berth=id;c.aboard=false;c.boat={...landing(id),speed:0}
 return true
}
export function sail(c,dt,throttle,steer,wind){
 const b=c.boat,top=(c.cargo?7:c.lit?13:10)*(1-.32*wind)
 b.speed+=(throttle*(throttle<0?4:top)-b.speed)*(1-Math.exp(-dt*(throttle?1.46:2.7)))
 b.yaw-=steer*dt*(1.73-.05*Math.abs(b.speed))
 const d=dt*b.speed
 const x=b.x-d*sin(b.yaw),z=b.z-d*cos(b.yaw)
 if(seaClear(x,z)){b.x=x;b.z=z;return true}
 b.speed=0;return false
}
export function restoreBeacon(c){
 if(c.lit||!islands.slice(0,3).every(id=>c.found.includes(id))||c.rings.join()!=='0,1,3')return false
 c.lit=true;return true
}
export const wave=(x,z,t,w)=>(.11+.18*w)*(sin(x*.48+z*.22+t*1.6)+.61*cos(z*.63-x*.14+t*2.08)+.32*sin(x*1.1+t*3.1))
export function tendPot(s,id){
 const c=s.coast
 if(!islands.includes(id)||!nearby(s,id)||c.aboard)return false
 if(c.traps[id]){
  if(c.traps[id]>s.min)return false
  c.traps[id]=0
  return 'haul'
 }
 c.traps[id]=s.min+120
 return 'set'
}
export function tradeCatch(s){
 const c=s.coast
 if(!nearby(s,'haven',6)||!(s.bag.crab>=3)||c.lastTrade===Math.floor(s.min/1440))return false
 s.bag.crab-=3;c.orders++;c.lastTrade=Math.floor(s.min/1440)
 for(const key of ['gas','wire','cloth','aid'])s.bench[key]=(s.bench[key]||0)+1
 return true
}

// A new report becomes available an hour after each delivery.
// Drift is based on game time so saving, sleeping and reloading preserve the route.
const channels=[[388,-126],[525,106],[508,-79],[453,163],[393,61],[436,-198]]
export function lostCargo(s){
 const c=s.coast
 if(!c.lit||!c.mast||c.cargo||s.min<c.nextReport)return null
 const [x,z]=channels[c.deliveries%channels.length],k=s.min*.028
 return {x:x+14*cos(k),z:z+10*sin(k*1.35),name:'Signal '+(1+c.deliveries),note:'Floating supplies · slow down alongside'}
}
export function reachCargo(s){
 const q=lostCargo(s),b=s.coast.boat
 return s.coast.aboard&&q&&hypot(q.x-b.x,q.z-b.z)<9
}
export function hoist(s){
 const c=s.coast
 if(!reachCargo(s)||Math.abs(c.boat.speed)>2)return false
 c.cargo=true;s.waypoint='quay';return true
}
export function unload(s){
 const c=s.coast
 if(!c.cargo||c.aboard||c.berth!=='quay'||!nearby(s,'quay'))return false
 c.deliveries++;c.cargo=false;c.nextReport=s.min+60
 for(const k of ['ration','patch','scrap'])s.bench[k]=(s.bench[k]||0)+1
 return true
}
