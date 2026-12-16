import {stations} from './north.mjs'
// Axis convention matches the first-person camera. North points toward negative Z.
export const outer={
 garage:{x:-79,z:68,name:'Birch Garage',type:'shop',note:'Spare drive belt, fuel and tools. The sled is parked west of home.',stock:{belt:1,gas:3,tools:1,scrap:3,wire:2,log:2}},
 rail:{x:81,z:71,name:'Freight Yard',type:'rail',note:'Salvage the freight car for wiring and fabric.',stock:{wire:5,cloth:4,scrap:4,gas:1,beans:2}},
 mill:{x:103,z:-47,name:'East Mill',type:'mill',note:'A wind turbine, surplus cable and spare parts.',stock:{wire:3,scrap:4,log:4,aid:1,gas:1}},
 hut:{x:-106,z:-74,name:'Elk Lookout',type:'hut',note:'A bunk, a stove and a place to dry off.',stock:{log:4,beans:2,water:2,aid:1,cloth:2}},
 west:{x:-164,z:8,name:'Fog Point',type:'relay',channel:37,note:'Western relay above the frozen lowlands.',stock:{beans:1,log:1,wire:1},message:'“Supply crews left the tracks at first light. Follow the orange stakes east.”'},
 north:{x:12,z:-169,name:'Crown Ridge',type:'relay',channel:82,note:'Northern relay on the high ridge. Pack a hot drink.',stock:{tea:1,log:1,gas:1},message:'“The valley is cut off. We can still reach the caches if you can get us a signal.”'},
 south:{x:-34,z:165,name:'South Channel',type:'relay',channel:61,note:'Southern relay near the old logging road.',stock:{aid:1,log:2,cloth:2},message:'“Pine Pass, we read you. Leave supplies in the marked lockers. We will collect them at dawn.”'},
 station:{x:156,z:-148,name:'Summit Base',type:'base',note:'Restore all three relays and send the first valley broadcast.',stock:{gas:2,water:2,beans:2,aid:1,log:3}}
}
export const home={x:0,z:2,name:'Home',note:'Hearth, bed, storage and crafting bench.'}
export const relays=Object.keys(outer).filter(id=>outer[id].type==='relay')
export const limit=200
export const nodes={home,...outer,...stations,eastFork:{x:9,z:3},southFork:{x:10,z:24},northFork:{x:0,z:-11}}
export const links=[['home','garage'],['eastFork','mill'],['home','hut'],['southFork','rail'],['northFork','north'],['garage','west'],['west','hut'],['garage','south'],['south','rail'],['mill','rail'],['hut','north'],['north','station'],['mill','station'],['north','glass'],['glass','spire'],['spire','array'],['array','station'],['north','array']]
export const routes=links.map(([a,b])=>{
 const {x,z}=nodes[a],u=nodes[b].x-x,v=nodes[b].z-z
 return {x,z,u,v,len:Math.hypot(u,v)}
})
const valleyRoutes=routes.filter((r,i)=>!links[i].some(k=>k in stations))
export function pathDist(x,z,original=false){
 let d=1e6
 for(const r of original?valleyRoutes:routes){
  const k=Math.max(0,Math.min(1,((x-r.x)*r.u+(z-r.z)*r.v)/(r.len*r.len)))
  const dx=x-r.x-r.u*k,dz=z-r.z-r.v*k
  d=Math.min(d,dx*dx+dz*dz)
 }
 return Math.sqrt(d)
}
export function supplyState(){
 return {
  sled:{x:-9,z:8,yaw:-.7,ready:false,fuel:0},riding:false,
  gear:{},gathered:{},fires:[],relays:{},notes:{},album:{},crop:null,waypoint:'',linked:false,contracts:0,deliveryDay:0,
  scavenged:{},tracks:[],...Object.fromEntries(Object.entries(outer).map(([id,v])=>[id,{...v.stock}]))
 }
}
export const forage=[]
for(let j=0;j<routes.length;j++){
 const {x,z,u,v,len}=routes[j]
 for(let i=1;i<len/15;i++){
  const t=15*i/len,side=(i%2?1:-1)*3.3/len
  const p={x:x+t*u-v*side,z:z+t*v+u*side,id:['herbs','berry','log'][(i+j)%3]}
  if(Math.max(Math.abs(p.x),Math.abs(p.z))<56||Math.min(...Object.values({...outer,...stations}).map(q=>Math.hypot(q.x-p.x,q.z-p.z)))<11)continue
  forage.push(p)
 }
}
export const builds={
 tent:['Expedition tent',{cloth:2,wire:1},50,'Pitch on a survey pad to sleep through an alpine night.'],
 patch:['Patch kit',{cloth:1,scrap:1},15,'Repair a worn item or service the sled in the field.'],
 ration:['Trail ration',{beans:1,herbs:1},10,'A light meal for long days of fieldwork.'],
 planter:['Window planter',{scrap:1,log:2,cloth:1},70,'Grow berries or pine tips inside the warm cabin.'],
 frame:['Pack frame',{cloth:1,scrap:2},65,'Carry up to 22 kg.'],
 shoes:['Snowshoes',{cloth:1,log:1,scrap:1},50,'Move faster off the marked trails.'],
 stove:['Efficient flue',{scrap:3,wire:1},90,'Extend each new load of wood by an hour.'],
 coat:['Waxed shell',{cloth:2,herbs:1},60,'Reduce wetting in storms by 75%.'],
 bedroll:['Bedroll',{cloth:2},45,'Sleep beside a field fire.'],
 kit:['Relay kit',{scrap:1,wire:1},25,'Install one at each relay.'],
 wrap:['Berry poultice',{berry:2,herbs:1},15,'Restores 15 health.']
}
export const repeatable=['kit','wrap','patch','ration']
export function delivery(s){
 const rotation=['hut','rail','west','mill','south','garage','north']
 const id=rotation[(s.contracts*3)%rotation.length]
 const [item,n]=[['meal',1],['water',2],['log',2],['tea',1],['berry',3]][s.contracts%5]
 return {id,item,n}
}
export const ranges=[
 {name:'Cabin meadow',x:-18,z:20},
 {name:'Freight trail',x:53,z:40},
 {name:'Elk valley',x:-86,z:-51},
 {name:'Summit woods',x:108,z:-102},
 {name:'South bend',x:-69,z:113}
]
