import {mark} from './winter.mjs'
import {blend,turn,angleDelta} from './wildlife.mjs'
import {searchTarget} from './rescue.mjs'
import * as T from './node_modules/three/build/three.module.js'
import {scene,ground,contact} from './world.js'
import {caches,uncover} from './homestead.mjs'
import {group,piece,ball} from './animation.js'
import {create as createHusky} from './animal-husky.js'
const {cos,sin,PI,hypot,min,max,atan2}=Math
const black=0x20232b
// Mica is the Quaternius husky rig driven by animal-husky.js (collar, tag, sit,
// dig, nap, shake, petting and panting live in animal-canine.js).
function model(){
 const body=group(scene)
 const actor=createHusky(body)
 return {body,pose(state,t,dt){actor.pose(state,t,dt)}}
}
// Short local detour, recomputed only when direct travel is blocked.
function detour(from,goal,clear){
 const start={x:from.x,z:from.z,i:0,j:0,cost:0,score:0}
 const queue=[start],seen=new Set([0])
 let best=start,nearest=hypot(goal.x-from.x,goal.z-from.z)
 for(let tries=0;queue.length&&tries<260;tries++){
  let index=0
  for(let k=1;k<queue.length;k++)if(queue[k].score<queue[index].score)index=k
  const n=queue.splice(index,1)[0]
  const distance=hypot(goal.x-n.x,goal.z-n.z)
  if(distance<nearest){
   nearest=distance;best=n
   if(distance<1||distance+3<hypot(goal.x-from.x,goal.z-from.z))break
  }
  for(let a=-1;a<=1;a++)for(let b=-1;b<=1;b++){
   const i=n.i+a,j=n.j+b,id=i*1024+j
   if(seen.has(id))continue
   const x=from.x+i*.66,z=from.z+j*.66
   if(!clear(x,z)||!clear((n.x+x)/2,(n.z+z)/2))continue
   seen.add(id)
   const cost=n.cost+hypot(a,b)*.66
   queue.push({x,z,i,j,cost,prev:n,score:cost+hypot(x-goal.x,z-goal.z)*1.32})
  }
 }
 const path=[]
 while(best.prev){path.push(best);best=best.prev}
 return path
}
let cinematic
export function filmDog(t,dt,visible){
 cinematic?.(t,dt,visible)
}
export function companion(){
 let stride=0
 const dog=model(),shade=contact(dog.body,.95,1.9),crates=caches.map((q,i)=>{
  const obj=group(scene,q.x,ground(q.x,q.z),q.z)
  piece(obj,0,.095,0,1.32,.27,.97,0x9ca6ad,ball)
  piece(obj,0,.24,0,.84,.42,.52,0x38504a)
  piece(obj,0,.462,0,.87,.071,.56,0xbe6729)
  for(const side of [-1,1])piece(obj,.29*side,.25,0,.049,.52,.57,black)
  return obj
 })
 cinematic=(t,dt,visible)=>{
  dog.body.visible=visible
  if(!visible)return
  dog.body.rotation.y=.12*sin(t*.71)
  dog.pose({speed:0,mode:'stay',petting:0},t,dt)
 }
 let lastClue=-1,digging=0,stuck=0,lastDog,route=[],order,retry=0,pace=0,waiting=false
 return (s,p,t,dt,free,petting,yaw)=>{
  const d=s.dog
  const clue=s.patrol.watch?.clue
  if(lastDog!==d||order!==d.mode||lastClue!==clue){
   lastClue=clue
   lastDog=d;order=d.mode;digging=stuck=retry=pace=0;route=[];waiting=false
  }
  if(s.coast.aboard||s.coast.ride||s.coast.deck){
   dog.body.visible=false;crates.forEach(o=>o.visible=false)
   return false
  }
  const dist=hypot(d.x-p.x,d.z-p.z)
  const home=s.yard.find(o=>o.key==='kennel')
  const outside=Math.abs(p.x)>=4||p.z>=0||p.z<=-8
  const following=['follow','search'].includes(d.mode)
  const tracking=d.trail===-2
  const q=tracking?searchTarget(s):d.mode==='search'?caches[d.trail]:null
  const stayHome=d.mode==='home'||following&&!outside
  const goal=stayHome?(home?{x:home.x+sin(home.a)*1.45,z:home.z+cos(home.a)*1.45}:{x:-1.31,z:2.73}):q||p
  const dx=goal.x-d.x,dz=goal.z-d.z,r=hypot(dx,dz)
  let speed=0,pose=d.mode,discovery=false
  const canStep=(x,z)=>!(Math.abs(x)<4.4&&z<2.1&&z>-8.5)&&free(x,z)
  const move=d.mode==='home'||following
  const catchingUp=q&&hypot(p.x-q.x,p.z-q.z)<r
  const stop=stayHome?.37:q?1.13:2.52
  if(!q||stayHome||catchingUp||dist<5.4)waiting=false
  else if(dist>7)waiting=true
  if(move&&!s.riding&&r>stop+.03&&!waiting){
   if(route.length&&hypot(route.at(-1).x-d.x,route.at(-1).z-d.z)<.34)route.pop()
   if(!route.length&&t>retry&&!canStep(d.x+dx*.6/r,d.z+dz*.6/r)){
    route=detour(d,goal,canStep)
    retry=t+.5
   }
   const next=route.at(-1)||goal
   const a=atan2(next.x-d.x,next.z-d.z)
   const cruise=q&&!stayHome?2.45:dist>8?4.65:3.05
   pace=blend(pace,min(cruise,1.9*(r-stop)),4.3,dt)
   let moved=false
   for(const offset of [0,.5,-.5,1,-1,1.48,-1.48]){
    const b=a+offset
    if(!canStep(d.x+sin(b)*.49,d.z+cos(b)*.49))continue
    const root=dog.body
    root.rotation.y=turn(root.rotation.y,b,3.8,dt)
    const facing=max(0,cos(angleDelta(root.rotation.y,b)))
    speed=min(pace*facing,(r-stop)/max(.001,dt))
    d.x+=sin(b)*dt*speed;d.z+=cos(b)*dt*speed
    moved=true;break
   }
   if(!moved){pace=0;route=[]}
   stuck=moved&&(route.length||r>hypot(goal.x-d.x,goal.z-d.z)+dt*.22)?0:stuck+dt
  }else{
   pace=0
   if(stayHome)pose='home'
   if((!q||r>1.7)&&dist>.65&&!stayHome){
    dog.body.rotation.y=turn(dog.body.rotation.y,atan2(p.x-d.x,p.z-d.z),2.1,dt)
   }
  }
  // Recover at an unseen trail point after a vehicle trip or when separated by a building.
  const behind=(d.x-p.x)*sin(yaw)+(d.z-p.z)*cos(yaw)>0
  if(move&&!s.riding&&(dist>64||behind||!dog.body.visible)&&dist>12&&(stayHome?r>2:(stuck>1.1||dist>27||q&&catchingUp))){
   const origin=stayHome?goal:p
   for(let j=0;j<20;j++){
    const a=stayHome?j*2.39:yaw+PI+sin(j*2.39)*1.1,b=stayHome?.18+j*.14:4+j*.12
    const x=origin.x-sin(a)*b,z=origin.z-cos(a)*b
    if(canStep(x,z)){d.x=x;d.z=z;stuck=pace=speed=0;route=[];break}
   }
  }
  if(q&&tracking&&s.patrol.watch?.phase==='trail'&&r<1.7&&speed<.1)pose='dig'
  if(q&&!tracking&&!stayHome&&r<1.6&&dist<8){
   pose='dig';digging+=dt
   if(digging>1.65)discovery=uncover(s)
  }else digging=0
  dog.body.visible=dist<64&&!(s.riding&&following)
  dog.body.position.set(d.x,ground(d.x,d.z),d.z)
  if(dog.body.visible)shade()
  stride+=speed*dt
  if(stride>.86){
   stride=0
   if(Math.abs(d.x)>4.4||d.z>2||d.z< -8.4)mark(s,'dog',d.x,d.z,dog.body.rotation.y)
  }
  dog.pose({speed,mode:pose,petting:petting?1:0},t,dt)
  crates.forEach((g,i)=>g.visible=d.found.includes(i)&&g.position.distanceToSquared(p)<1800)
  return discovery
 }
}
