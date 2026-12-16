import {overlap} from './rooms.mjs'
import {reserved,distanceTo} from './carpentry.mjs'
import {dispatchState} from './rescue.mjs'
// Cost, work time and footprint are shared by the placement preview and simulation.
export const designs={
 kennel:{name:'Dog shelter',cost:{log:2},time:25,r:.89,desc:'A warm resting spot for Mica. She recovers twice as fast here.'},
 turbine:{name:'Wind turbine',cost:{scrap:3,wire:2,log:1},time:75,r:1.04,desc:'Charges a 2 kWh battery. Includes cabin lighting and a heater.'},
 tank:{name:'Snow melter',cost:{scrap:2,wire:1},time:45,r:.78,desc:'Uses electricity to produce a bottle of safe water every two hours.'},
 smoker:{name:'Smokehouse',cost:{log:2,scrap:1},time:45,r:.84,desc:'Smoke trout or dry game for the trail.'},
 rack:{name:'Wood shed',cost:{log:2,cloth:1},time:35,r:1.09,desc:'Collect fallen branches once a day and split them into two loads of fuel.'},
 battery:{name:'Battery bank',cost:{scrap:3,wire:3},time:60,r:.77,desc:'Adds 4 kWh of storage for cold nights.'},
 beacon:{name:'Trail lantern',cost:{scrap:1,wire:1},time:15,r:.39,desc:'A powered marker to guide you home. Build up to four.'}
}
export const lost={x:-19,z:-6,name:'Lost sled dog',note:'Mica was spotted on the eastern shore of Mirror Lake.'}
export const caches=[
 {x:-14,z:7,name:'Cabin meadow',loot:{scrap:2,wire:2,log:1}},
 {x:31,z:-17,name:'Ranger ridge',loot:{cloth:2,aid:1,water:1}},
 {x:-64,z:51,name:'Birch trail',loot:{gas:1,beans:2,wire:1}},
 {x:67,z:60,name:'Freight trail',loot:{scrap:3,wire:2,fish:1}},
 {x:-91,z:-61,name:'Elk valley',loot:{aid:1,fish:2,log:2}},
 {x:92,z:-36,name:'East pass',loot:{gas:1,wire:3,scrap:2}}
]
export function settlement(){
 return {patrol:dispatchState(),yard:[],power:{charge:0,reserve:false,lights:true,heat:false,water:true},waterTank:0,smokeUntil:0,woodDay:0,
  dog:{x:lost.x,z:lost.z,mode:'lost',bond:0,energy:100,petAfter:0,mealAfter:0,trail:-1,found:[]},
  buried:caches.map(v=>({...v.loot}))}
}
export const has=(s,key)=>s.yard.some(b=>b.key===key)
export const need=(s,key)=>Object.entries(designs[key].cost).every(([k,n])=>(s.bag[k]||0)+(s.bench[k]||0)>=n)
export function roomFor(s,key){
 return s.yard.filter(b=>b.key===key).length<(key==='beacon'?4:1)
}
export function fits(s,b,ignore=-1){
 const r=designs[b.key].r
 if(s.works&&overlap(s.works,b.x,b.z,r+.25))return 'Leave space for the north rooms'
 if(s.works&&reserved(b.x,b.z,r))return 'Leave space for the west room'
 if(s.works?.parts.some(v=>distanceTo(v,b.x,b.z)<r+.4))return 'Move away from the carpentry'
 if(Math.hypot(b.x,b.z)>19-r)return 'Stay within 19 m of the front door'
 if(Math.abs(b.x)<4.4+r&&b.z>-8.5-r&&b.z<2.1+r)return 'Leave room around the porch and walls'
 if(Math.abs(b.x+.33*b.z)<1+r&&b.z>0)return 'Keep the cabin path clear'
 if(Math.hypot(b.x-s.sled.x,b.z-s.sled.z)<r+1.6)return 'Move away from the snowmobile'
 if(s.fires.some(f=>Math.hypot(b.x-f.x,b.z-f.z)<r+2))return 'Too close to a campfire'
 if(s.placed.some(v=>Math.hypot(b.x-v.x,b.z-v.z)<r+.4))return 'Move the loose items first'
 if(s.yard.some((v,i)=>i!==ignore&&Math.hypot(b.x-v.x,b.z-v.z)<r+designs[v.key].r+.52))return 'Leave space between buildings'
 return ''
}
export function install(s,b,ignore=-1){
 if(fits(s,b,ignore))return false
 if(ignore!==-1){
  if(s.yard[ignore]?.key!==b.key)return false
  s.yard[ignore]=b;return true
 }
 if(!roomFor(s,b.key)||!need(s,b.key))return false
 for(const [k,n] of Object.entries(designs[b.key].cost)){
  const fromBag=Math.min(n,s.bag[k]||0)
  if(fromBag)s.bag[k]-=fromBag
  if(n>fromBag)s.bench[k]-=n-fromBag
 }
 s.yard.push(b)
 return true
}
export function dismantle(s,index){
 const b=s.yard[index]
 if(!b||b.key==='tank'&&s.waterTank>=1||b.key==='smoker'&&s.smokeUntil)return false
 for(const [k,n] of Object.entries(designs[b.key].cost))s.bench[k]=(s.bench[k]||0)+n
 s.yard.splice(index,1)
 if(b.key==='battery')s.power.charge=Math.min(s.power.charge,2000)
 if(b.key==='tank')s.waterTank=0
 if(b.key==='turbine')s.power.charge=0
 return true
}
export function grid(s,wind,night){
 const online=has(s,'turbine'),p=s.power
 const watts=online?Math.round(92+28*Math.sin(s.min/67)+wind*410):0
 const capacity=has(s,'battery')?6000:2000
 const light=p.lights&&night>.08?40+10*s.yard.filter(b=>b.key==='beacon').length:0
 const pump=p.water&&has(s,'tank')&&s.waterTank<6?135:0
 const heat=p.heat?345:0
 const available=online?watts+(p.reserve?0:p.charge*60):0
 const lamps=light&&available>=light?light:0
 const heating=heat&&available>=heat+lamps?heat:0
 const melt=pump&&available>=lamps+heating+pump?pump:0
 return {online,capacity,watts,lamps,heating,melt,draw:lamps+heating+melt,demand:light+heat+pump}
}
export function upkeep(s,dt,weather){
 const g=grid(s,weather.wind,weather.night)
 s.power.charge=Math.max(0,Math.min(g.capacity,s.power.charge+(g.watts-g.draw)*dt/60))
 // Let the battery recover between high loads to avoid flickering on a calm night.
 if(g.demand>g.draw)s.power.reserve=true
 if(s.power.charge>=50||!g.online)s.power.reserve=false
 if(g.melt)s.waterTank=Math.min(6,s.waterTank+dt/120+1e-12)
 const dog=s.dog
 if(dog.mode!=='lost'){
  const resting=dog.mode==='home'||dog.mode==='stay'
  const gain=dog.mode==='home'&&has(s,'kennel')?.38:.19
  dog.energy=Math.max(0,Math.min(100,dog.energy+dt*(resting?gain:-.023)))
  if(!dog.energy){dog.mode='home';dog.trail=-1}
 }
 return g
}
export function rescue(s){
 const dog=s.dog
 if(dog.mode!=='lost'||!(s.bag.aid||s.bag.smoked))return false
 s.bag[s.bag.aid?'aid':'smoked']--
 dog.mode='follow';dog.bond=1
 return true
}
export function pet(s){
 if(s.min<s.dog.petAfter||s.dog.mode==='lost')return false
 s.dog.petAfter=s.min+360;s.dog.bond=Math.min(5,s.dog.bond+1)
 return true
}
export function share(s){
 if(s.dog.mode==='lost'||!s.bag.smoked||s.min<s.dog.mealAfter)return false
 s.bag.smoked--;s.dog.mealAfter=s.min+240
 s.dog.energy=100;s.dog.bond=Math.min(5,s.dog.bond+1)
 return true
}
export function sniff(s){
 const d=s.dog
 if(d.mode==='lost'||d.energy<20||s.riding||d.bond<2)return false
 let best=Infinity,index=-1
 caches.forEach((v,i)=>{
  const distance=Math.hypot(s.pos[0]-v.x,s.pos[2]-v.z)
  if(!d.found.includes(i)&&distance<best){best=distance;index=i}
 })
 if(index<0)return false
 d.trail=index;d.mode='search'
 return true
}
export function uncover(s){
 const d=s.dog,i=d.trail
 if(d.mode!=='search'||i<0||d.found.includes(i)||Math.hypot(d.x-caches[i].x,d.z-caches[i].z)>1.7)return false
 d.energy=Math.max(0,d.energy-(22-2*d.bond));d.found.push(i);d.mode='follow';d.trail=-1
 return true
}
