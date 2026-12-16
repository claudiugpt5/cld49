import {destination} from './rooms.mjs'
import {species,routeAlert} from './winter.mjs'
import {lostCargo,coastPins,islands,ports} from './coast.mjs'
import {stations,herdPosition} from './north.mjs'
import {designs,caches} from './homestead.mjs'
export const sites={
 lake:{x:-25,z:-10,name:'Mirror Lake',note:'Fish by the red flag with a fishing kit.'},
 post:{x:19,z:-22,name:'Ranger post',note:'A fishing kit and warm clothing in the locker.'},
 camp:{x:23,z:22,name:'Logging camp',note:'Look for tools and spare canvas.'}
}
export const clearing=(x,z)=>Math.min(...Object.values(sites).map(v=>Math.hypot(x-v.x,z-v.z)-(v===sites.lake?9:5)))
import {outer,home,ranges} from './valley.mjs'
export const places={home,...sites,...outer}
export function destinations(s){
 const pins={...places,...stations,...coastPins,sled:{...s.sled,name:'Snowmobile',note:s.sled.ready?'Parked sled':'Bring tools and a drive belt from Birch Garage.'}}
 for(const [id,b] of Object.entries(s.hunt.bundles))pins['haul'+id]={x:b.x,z:b.z,name:id==='hare'?'Hare bundle':'Elk bundle',note:'Return before the meat spoils.'}
 if(s.waypoint.startsWith('room')){
  const room=destination(s.works.plan,s.waypoint.slice(4))
  if(room)pins[s.waypoint]=room
 }
 if(s.waypoint.startsWith('wild')){
  const animal=species[s.waypoint.slice(4)]
  if(animal)pins[s.waypoint]={...animal,name:animal.home,note:animal.name+' habitat'}
 }
 const alert=routeAlert(s)
 if(alert)pins.roadblock={...alert,note:alert.warning?'Storm warning':alert.kind==='tree'?'Fallen tree':'Snow slide'}
 const w=s.patrol.watch
 if(w&&w.phase!=='trail'&&w.phase!=='safe')pins.nell={x:w.x,z:w.z,name:'Nell',note:'Storm Watch · return to the traveler'}
 if(s.waypoint==='cargo'&&lostCargo(s))pins.cargo=lostCargo(s)
 s.fires.forEach((v,i)=>pins['fire'+i]={...v,name:'Camp '+(i+1),note:'Field fire and rest stop.'})
 ranges.forEach((v,i)=>pins['deer'+i]={...herdPosition(v,i,s.min),note:'Current herd range'})
 for(const id of islands)if(s.waypoint==='box'+id)pins['box'+id]={x:ports[id].x+17,z:ports[id].z,name:'Salvage case',note:'On the island'}
 pins.dog={x:s.dog.x,z:s.dog.z,name:'Mica',note:'Sled dog'}
 s.yard.forEach((v,i)=>pins['yard'+i]={...v,name:designs[v.key].name,note:'Cabin grounds'})
 s.dog.found.forEach(i=>pins['cache'+i]={...caches[i],note:'Buried supplies'})
 return pins
}
