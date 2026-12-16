// Field time is in minutes. The brief observation step uses real seconds.
import {logAnimal,markAlpha} from './winter.mjs'
const {min,max,hypot}=Math
export const quarry={
 hare:{name:'Snowshoe hare',range:11,seconds:2.4,minutes:12,meat:2,hides:1,returnAfter:1440},
 elk:{name:'Bull elk',range:16,seconds:3.8,minutes:28,meat:8,hides:3,returnAfter:2160}
}
export const rawMass=.72,hideMass=.48
export const newHunt=()=>({
 target:'',away:{hare:0,elk:0},bundles:{},pack:[],cache:[],box:false,smoking:false,
 drying:[],cured:0,mitts:false,carrier:false,spoiled:0,hauls:0,lean:false
})
const onFoot=s=>s.health>0&&!s.riding&&!s.coast.aboard&&!s.coast.ride&&!s.coast.deck
export const atHome=s=>onFoot(s)&&hypot(s.pos[0],s.pos[2]+3)<11
export const scent=s=>min(3,Math.ceil(s.hunt.pack.length/2))*(s.hunt.carrier?.5:1)
export function selectHunt(s,id){
 const h=s.hunt
 if(id==='stop'){
  if(s.waypoint==='wild'+h.target)s.waypoint=''
  h.target=''
  return true
 }
 if(!Object.hasOwn(quarry,id)||!onFoot(s)||s.pos[0]>275||h.away[id]>s.min||h.bundles[id])return false
 h.target=id;s.waypoint='wild'+id
 return true
}
export function freshTrail(s,id,x,z){
 const w=s.winter
 for(let i=w.marks.length-1;i>=0;i--){
  const m=w.marks[i]
  if(m[0]===id&&hypot(m[1]-x,m[2]-z)<2.8&&markAlpha(w,m)>.45)return true
 }
 return false
}
export function focusDecision(s,view,moving,progress,dt,tracks=false){
 const id=s.hunt.target,q=quarry[id],a=s.winter.animals[id]
 const wait=reason=>({progress:max(0,progress-dt*(moving?.72:.32)),ready:false,reason})
 if(!q||!onFoot(s))return wait('')
 if(!a||view?.id!==id)return wait(tracks?'Fresh tracks · follow the trail':'Look for '+id+' tracks')
 if(a.alert>0)return wait('Spooked · give it space')
 if(view.distance>q.range)return wait('Approach within '+q.range+' m')
 if(moving)return wait('Stand still')
 const value=min(1,progress+dt*(tracks?1.55:1)/q.seconds)
 return {progress:value,ready:value>=1,reason:value>=1?'Ready · tap Hunt':tracks?'Fresh trail · stay still':'Stay still'}
}
export function finishHunt(s,id,view,progress){
 const h=s.hunt,q=quarry[id],a=s.winter.animals[id]
 if(!q||h.target!==id||h.bundles[id]||h.away[id]>s.min||progress!==1||
  !a||!Number.isFinite(view?.distance)||view.distance<1||
  hypot(s.pos[0]-a.x,s.pos[2]-a.z)>q.range||!focusDecision(s,view,false,progress,0).ready)return false
 logAnimal(s,id,view.distance)
 h.bundles[id]={x:a.x,z:a.z,meat:q.meat,hides:q.hides,life:600}
 h.away[id]=s.min+q.returnAfter;h.hauls++
 delete s.winter.animals[id]
 h.target='';s.waypoint='haul'+id
 return true
}
export function gatherBundle(s,id,part,freeKg){
 const h=s.hunt,b=h.bundles[id]
 if(!b||!onFoot(s)||!['meat','hides'].includes(part)||!b[part]||part==='meat'&&h.pack.length>=30||
   hypot(b.x-s.pos[0],b.z-s.pos[2])>2.65||!Number.isFinite(freeKg)||freeKg+.0001<(part==='meat'?rawMass:hideMass))return false
 b[part]--
 if(part==='meat'){
  h.pack.push(b.life);h.pack.sort((a,b)=>a-b);s.bag.game=h.pack.length
 }else s.bag.hide=(s.bag.hide||0)+1
 if(!b.meat&&!b.hides){
  delete h.bundles[id]
  if(s.waypoint==='haul'+id)s.waypoint=''
 }
 return true
}
export function storage(s,put,freeKg){
 const h=s.hunt
 if(!atHome(s)||!h.box||!put&&!(freeKg>=rawMass-.0001))return false
 const [from,to,limit]=put?[h.pack,h.cache,12]:[h.cache,h.pack,30]
 if(!from.length||to.length>=limit)return false
 to.push(from.shift());to.sort((a,b)=>a-b);s.bag.game=h.pack.length
 return true
}
export function usePortion(s){
 if(!s.hunt.pack.length)return false
 s.hunt.pack.shift();s.bag.game=s.hunt.pack.length
 return true
}
export function prepare(s,key){
 const h=s.hunt
 if(!atHome(s))return false
 if(key==='box'&&!h.box&&s.works.boards>=4){s.works.boards-=4;h.box=true;return true}
 if(key==='dry'&&s.bag.hide>0&&h.drying.length<4){s.bag.hide--;h.drying.push(360);return true}
 if((key==='mitts'||key==='carrier')&&!h[key]&&h.cured>=2){h.cured-=2;h[key]=true;return true}
 return false
}
export const decayRate=(temp,box=false)=>box?(temp<0?.12:.35):temp< -5?.72:temp<=1?1:1.55
function age(arr,n){
 for(let i=0;i<arr.length;i++)arr[i]-=n
 let count=0
 while(arr.length&&arr[0]<=1e-8){arr.shift();count++}
 return count
}
export function tickProvisions(s,dt,temp,inside=false){
 const h=s.hunt
 if(h.pack.length){
  h.spoiled+=age(h.pack,dt*decayRate(inside?s.room:temp))
  s.bag.game=h.pack.length
 }
 if(h.cache.length)h.spoiled+=age(h.cache,dt*decayRate(temp,true))
 if(h.drying.length&&s.room>=5)h.cured+=age(h.drying,dt)
 for(const id in h.bundles){
  const b=h.bundles[id]
  b.life-=dt*decayRate(temp)
  if(b.life<=1e-8){
   h.spoiled+=b.meat
   delete h.bundles[id]
   if(s.waypoint==='haul'+id)s.waypoint=''
  }
 }
}
export function validHunt(s){
 const h=s.hunt,dict=v=>!!v&&typeof v==='object'&&!Array.isArray(v)
 const valid=k=>Object.hasOwn(quarry,k)
 const nat=v=>Number.isSafeInteger(v)&&v>=0
 const queue=(v,n,hi)=>Array.isArray(v)&&v.length<=n&&v.every((x,i)=>Number.isFinite(x)&&x>0&&x<=hi&&(!i||x>=v[i-1]))
 if(!dict(h)||!dict(h.away)||!dict(h.bundles)||h.target!==''&&!valid(h.target)||
  h.smoking&&!(s.smokeUntil>0)||!['smoking','box','mitts','carrier','lean'].every(k=>typeof h[k]==='boolean')||
  !['cured','hauls','spoiled'].every(k=>nat(h[k]))||!queue(h.pack,30,600)||
  !queue(h.cache,h.box?12:0,600)||!queue(h.drying,4,360)||h.pack.length!==(s.bag.game??0))return false
 if(!Object.keys(quarry).every(k=>Number.isFinite(h.away[k])&&h.away[k]>=0)||h.target&&h.away[h.target]>s.min)return false
 return Object.entries(h.bundles).every(([k,b])=>valid(k)&&dict(b)&&h.away[k]>s.min&&
  Number.isFinite(b.x)&&Number.isFinite(b.z)&&Math.abs(b.x)<300&&Math.abs(b.z)<400&&
  nat(b.meat)&&b.meat<=quarry[k].meat&&nat(b.hides)&&b.hides<=quarry[k].hides&&b.meat+b.hides>0&&
  Number.isFinite(b.life)&&b.life>0&&b.life<=600)
}

export function smokeGame(s){
 if(s.smokeUntil||!s.bag.log||s.hunt.pack.length<2||!s.yard.some(v=>v.key==='smoker'&&hypot(s.pos[0]-v.x,s.pos[2]-v.z)<3))return false
 usePortion(s);usePortion(s);s.bag.log--
 s.smokeUntil=s.min+180;s.hunt.smoking=true
 return true
}
export function collectSmoke(s){
 if(!s.smokeUntil||s.smokeUntil>s.min)return ''
 const game=s.hunt.smoking,id=game?'jerky':'smoked'
 s.bench[id]=(s.bench[id]||0)+(game?3:2)
 s.smokeUntil=0;s.hunt.smoking=false
 return game?'Three dried portions in cabin storage':'Two portions in cabin storage'
}
