import {gaits} from './gaits.mjs'
const {min,max,floor,PI}=Math
export const mix=(a,b,t)=>a+(b-a)*t
export function ease(a,b,x){
 const u=max(0,min(1,(x-a)/(b-a)))
 return u*u*(3-2*u)
}
// Periodic Catmull-Rom interpolation avoids a speed jump on each loop.
export function sample(frames,cycles,result){
 const n=frames.length,x=(cycles-floor(cycles))*n,i=floor(x),u=x-i
 const a=frames[(i+n-1)%n],b=frames[i],c=frames[(i+1)%n],d=frames[(i+2)%n]
 for(let j=0;j<b.length;j++){
  const p=b[j],q=c[j],s=.5*(q-a[j]),t=.5*(d[j]-p)
  result[j]=.001*(p+u*(s+u*(3*(q-p)-2*s-t+u*(2*(p-q)+s+t))))
 }
 return result
}
export function canine(){
 const a=new Float32Array(14),b=a.slice(),c=a.slice()
 return (time,phase,weight,speed)=>{
  const sprint=ease(1.25,3.8,speed)
  sample(gaits.Survey,time*24/gaits.Survey.length,a)
  sample(gaits.Walk,phase/(2*PI),b)
  if(sprint)sample(gaits.Run,phase/(2*PI),c)
  for(let i=0;i<14;i++)a[i]=mix(a[i],mix(b[i],c[i],sprint),weight)
  return a
 }
}
export function legIndex(side,front){return 6+(side>0?4:0)+(front?0:2)}

// Presentation only. Inventory changes, time costs and saves stay in game.js.
export const lengths={
 gather:.9,carry:1.04,place:.86,open:.65,pour:1.18,sip:1.62,eat:1.34,
 stir:1.57,warm:1.75,feed:1.07,pet:1.55,wrap:1.49,sew:1.45,saw:1.4,
 hammer:1.23,snow:1.04,turn:.79,tune:1.04,share:1.16,camera:1.12,rest:1.32
}
const actions={
 take:'gather',takefit:'carry',drop:'place',store:'place',harvest:'gather',serve:'carry',
 restock:'gather',smoked:'gather',chill:'carry',bottle:'carry',salvage:'gather',find:'gather',
 snow:'snow',sow:'place',irrigate:'pour',gas:'pour',refuel:'feed',feed:'feed',stoke:'feed',
 campfire:'feed',cook:'stir',fieldcook:'stir',wait:'stir',dinner:'eat',trade:'carry',
 smoke:'place',smokeGame:'place',warm:'warm',rest:'warm',tend:'warm',nap:'rest',
 sleep:'rest',bunk:'rest',stay:'rest',order:'turn',pet:'pet',rescue:'wrap',
 build:'hammer',fix:'hammer',repair:'hammer',sew:'sew',mend:'sew',layer:'wrap',
 saw:'saw',split:'saw',wing:'hammer',makeShovel:'hammer',deadwood:'carry',edit:'hammer',
 gate:'open',switch:'turn',rotate:'turn',tune:'tune',link:'tune',ignite:'turn',
 reclaim:'carry',assist:'wrap',pot:'carry',deliver:'place',guest:'gather'
}
export function animationFor(op,key){
 if(op==='use'){
  if(key==='water'||key==='tea')return 'sip'
  if(['wrap','aid','wool'].includes(key))return 'wrap'
  return 'eat'
 }
 if(op==='treat')return key?'wrap':'share'
 if(op==='prepare')return key==='box'?'hammer':key==='dry'?'place':'sew'
 return Object.hasOwn(actions,op)?actions[op]:null
}
const beats={hammer:[.318,.735],saw:[.31,.51,.73],stir:[.33,.68],camera:[.5],
 sip:[.53],eat:[.52],feed:[.59],sew:[.31,.54,.73],wrap:[.38,.63],pet:[.34,.66]}
export function gestureClock(contact=()=>{}){
 let current=null
 return {
  get active(){return !!current},
  start(name,item,source){
   if(!Object.hasOwn(lengths,name))return
   current={name,item,source,u:0,length:lengths[name]}
  },
  clear(){current=null},
  step(dt){
   if(!current)return null
   const before=current.u
   current.u=min(1,current.u+max(0,dt)/current.length)
   const hits=beats[current.name]
   if(hits)for(const at of hits)if(before<at&&current.u>=at)contact(current.name)
   const result=current
   if(result.u>=1)current=null
   return result
  }
 }
}
