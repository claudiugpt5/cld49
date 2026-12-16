// Wear is measured in hours of exposure. All clocks run through advance().
export const layers={
 hood:{name:'Fur hood',heat:5,cost:'1 cured hide',material:'hide'},
 gaiters:{name:'Canvas gaiters',heat:3,cost:'1 canvas',material:'cloth'}
}
export const newTrek=()=>({hood:null,gaiters:null,exposure:0,frost:0,sprain:0})
export function validTrek(t){
 return t&&['exposure','frost','sprain'].every((k,i)=>Number.isFinite(t[k])&&t[k]>=0&&t[k]<=[100,180,90][i])&&
 Object.keys(layers).every(k=>t[k]===null||typeof t[k]?.on==='boolean'&&Number.isFinite(t[k].wear)&&t[k].wear>=0&&t[k].wear<=100)
}
export function insulation(s){
 let heat=(s.lining?8:0)+(s.hunt.mitts?4:0)+(s.traverse.trips?4:0)
 for(const k in layers){
  const piece=s.trek[k]
  if(piece?.on)heat+=piece.wear*layers[k].heat/100
 }
 return heat
}
export function sew(s,k,inside){
 if(!inside||!Object.hasOwn(layers,k))return false
 const piece=s.trek[k]
 if(piece&&piece.wear>=99)return false
 if(!piece&&k==='hood'){
  if(!s.hunt.cured)return false
  s.hunt.cured--
 }else{
  if(!s.bag.cloth)return false
  s.bag.cloth--
 }
 s.trek[k]={on:piece?.on??true,wear:100}
 return true
}
export function exposureStep(s,dt,felt,exposed,wind,moving){
 const t=s.trek
 if(exposed)for(const k in layers){
  const piece=t[k]
  if(piece?.on)piece.wear=Math.max(0,piece.wear-dt/60*(1+wind*5+(moving?1:0)))
 }
 t.sprain=Math.max(0,t.sprain-dt*(moving?.25:1))
 if(t.frost){
  if(felt>=5)t.frost=Math.max(0,t.frost-dt)
  return
 }
 const severe=exposed&&felt<=-15&&s.warmth<42
 t.exposure=Math.min(100,Math.max(0,t.exposure+dt*(severe?2+(wind>=.8?2:0):felt>=5?-6:-1)))
 if(t.exposure>=100){t.exposure=0;t.frost=180}
}
export function treat(s,k){
 if(!['aid','wrap'].includes(k)||!s.bag[k]||!(s.trek.frost||s.trek.sprain))return false
 s.bag[k]--
 const reduction=k==='aid'?90:45
 s.trek.frost=Math.max(0,s.trek.frost-reduction)
 s.trek.sprain=Math.max(0,s.trek.sprain-reduction)
 return true
}
export const injuryPace=t=>(t.frost?.88:1)*(t.sprain?.73:1)
export function castPlan(bait,wind){
 return {wait:bait?1.5:2.6,window:(bait?2.65:1.65)-wind*.35,minutes:bait?10:15,cooldown:bait?40:60}
}
