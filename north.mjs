// Fixed survey points also define the northern trail network and its clearings.
export const stations={
 glass:{x:-93,z:-234,name:'Glass Gate',mark:[-11,-20],note:'An arch of blue ice marks the western glacier.'},
 spire:{x:-18,z:-318,name:'Split Peak',mark:[15,-16],note:'Sight the beacon between the twin pinnacles.'},
 array:{x:118,z:-267,name:'Skywatch',mark:[19,-8],note:'The old tracking dish still turns in the wind.'}
}
export const northernEdge=-362
export const border=(x,z)=>Math.max(-x,x-360,z,-z+northernEdge+200)
export const phases=[
 {name:'Freeze',temp:0,light:0,ice:1,snow:1,note:'Fresh snow. Watch for dark ice near the fishing hole.'},
 {name:'Deep winter',temp:-6,light:-1.6,ice:.78,snow:1.55,note:'Short days and bitter nights. Ice is at its strongest.'},
 {name:'Thaw',temp:9,light:1.4,ice:1.32,snow:.33,note:'Longer days. Weak ice spreads toward the shore.'},
 {name:'High summer',temp:13,light:2.4,ice:1.5,snow:.06,note:'Alpine snow lingers. Watch for rain and the widest cracks.'}
]
export const phaseIndex=min=>Math.floor(min/4320)
export const season=min=>phases[phaseIndex(min)%phases.length]
export function herdPosition(v,i,min){
 const angle=2*Math.PI*(min/17280+i/5)
 const offset=(1-Math.cos(2*Math.PI*min/17280))*.5
 const travel=offset*(i%2===0?-1:1)
 return {...v,x:v.x+travel*(42+16*Math.sin(angle))+Math.sin(min/150+i)*3,
  z:v.z-offset*(i===3?116:43)+Math.sin(min/190+i)*4}
}
export const iceSpots=[[-28.8,-11.2,1.58],[-23.2,-14,1.53],[-25.8,-5.7,1.42],[-21,-8.6,1.25]]
export function fractureScale(s){
 return season(s.min).ice*(.86+.36*(1-(s.winter?.ice??.61)))
}
export function thinIce(min,x,z,scale=season(min).ice){
 return Math.hypot(x+25,z+10)>2.35&&iceSpots.some(([u,v,r])=>(x-u)**2+(z-v)**2<(r*scale)**2)
}
export function equipment(){
 return {condition:{shoes:100,coat:100,tent:100,sled:100},traverse:{aligned:'',logs:{},lastNight:-1,trips:0,finished:-1},provisions:{},iceStress:0}
}
export const gearNames={shoes:'Snowshoes',coat:'Waxed shell',tent:'Expedition tent',sled:'Snowmobile'}
export const equipped=(s,id)=>id==='sled'?s.sled.ready:s.gear[id]
export function wear(s,id,loss){
 if(equipped(s,id))s.condition[id]=Math.max(0,s.condition[id]-loss)
}
export function mend(s,id){
 if(!equipped(s,id)||!s.bag.patch||!(s.condition[id]<99))return false
 s.bag.patch--;s.condition[id]=100
 return true
}
export function iceStep(s,dt,x,z,sprint){
 if(!thinIce(s.min,x,z,fractureScale(s))){s.iceStress=0;return false}
 s.iceStress+=dt*(s.riding?3:sprint?1.85:1)*season(s.min).ice
 if(s.iceStress<2.8)return false
 s.iceStress=0;s.trek.sprain=90;s.wet=100;s.warmth=Math.max(0,s.warmth-32)
 wear(s,'coat',9)
 return true
}
export const nearStation=(s,id)=>!!stations[id]&&!s.riding&&Math.hypot(s.pos[0]-stations[id].x,s.pos[2]-stations[id].z)<4
export const nightId=min=>Math.floor((min-360)/1440)
export const canRecord=min=>((min+240)%1440)<360
export const untilDusk=min=>(1200-min%1440+1440)%1440
export const stationStock={log:3,ration:2,water:2,patch:1}
export function supplyBox(s,id){
 const box=s.provisions[id]
 return box?.day===Math.floor(s.min/1440)?box.stock:{...stationStock}
}
export function azimuth(id){
 const [x,z]=stations[id].mark
 return Math.atan2(-x,-z)
}
export function errorAngle(id,yaw){
 const diff=azimuth(id)-yaw
 return Math.atan2(Math.sin(diff),Math.cos(diff))
}
export function align(s,id,yaw){
 if(!nearStation(s,id)||s.traverse.logs[id]||Math.abs(errorAngle(id,yaw))>.061)return false
 s.traverse.aligned=id;return true
}
export function nightBlock(s,id){
 const t=s.traverse
 if(!nearStation(s,id))return 'Stand beside the recorder.'
 if(t.logs[id])return 'Reading secured.'
 if(t.aligned!==id)return 'Sight the amber beacon first.'
 if(!s.gear.tent)return 'Craft an expedition tent at home.'
 if(s.condition.tent<1)return 'Repair your tent with a patch kit.'
 if(t.lastNight===nightId(s.min))return 'Wait for the next night.'
 if(!canRecord(s.min))return 'Start between 20:00 and 02:00.'
 if(!(s.bag.log>=2))return 'Pack two logs.'
 if(Math.min(s.water,s.food,s.warmth)<=10)return 'Recover before sleeping.'
 return ''
}
export function newTraverse(s){
 const t=s.traverse
 if(Object.keys(t.logs).length!==3||phaseIndex(s.min)<=t.finished)return false
 t.logs={};t.aligned=''
 return true
}
