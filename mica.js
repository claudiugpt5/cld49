import {canine,legIndex} from './motion.mjs'
import {mark} from './winter.mjs'
import {blend,turn,angleDelta} from './wildlife.mjs'
import {searchTarget} from './rescue.mjs'
import * as T from './node_modules/three/build/three.module.js'
import {scene,ground,contact} from './world.js'
import {caches,uncover} from './homestead.mjs'
import {group,piece,rod,ball} from './animation.js'
const {cos,sin,PI,hypot,min,max,atan2}=Math
const black=0x20232b,grey=0x48515b,white=0xf6ebd4,collar=0xd04c22
const ear=new T.ConeGeometry(.5,1,6)
function model(){
 const body=group(scene),torso=group(body),head=group(torso,0,.79,.43)
 const fur=(obj,x,y,z,w,h,d,c)=>piece(obj,x,y,z,w,h,d,c,ball)
 fur(torso,0,.57,0,.405,.49,1.08,grey)
 fur(torso,0,.72,0,.36,.25,1.01,black)
 fur(torso,0,.476,0,.321,.276,.87,white)
 fur(torso,0,.6,.306,.466,.64,.54,white).rotation.x=.26
 fur(torso,0,.734,.316,.49,.18,.52,collar).rotation.x=.44
 fur(torso,0,.674,.565,.089,.092,.03,0xffcb58)
 fur(head,0,.11,.03,.45,.433,.445,grey)
 fur(head,0,.122,.16,.122,.33,.23,white)
 fur(head,0,.014,.254,.261,.166,.26,white)
 fur(head,0,.045,.36,.118,.089,.082,black)
 const jaw=fur(head,0,-.055,.261,.188,.071,.203,black)
 const tongue=fur(head,0,-.097,.313,.094,.094,.055,0xc8776f)
 const eyes=[],ears=[],legs=[]
 for(const side of [-1,1]){
  const pivot=group(head,.139*side,.235,0)
  ears.push(pivot)
  piece(pivot,0,.126,0,.208,.27,.15,grey,ear).rotation.z=-side*.19
  piece(pivot,0,.118,.054,.127,.188,.079,0xcc9d86,ear).rotation.z=-side*.19
  fur(head,.119*side,.044,.142,.239,.23,.186,white)
  fur(head,.111*side,.136,.215,.111,.075,.038,black)
  const eye=group(head,.111*side,.135,.234)
  eyes.push(eye)
  fur(eye,0,0,0,.071,.055,.027,0x86c4d6)
  fur(eye,-.002*side,0,.012,.035,.052,.025,black)
  fur(eye,-.008*side,.011,.024,.012,.014,.008,white)
  for(const z of [-.32,.292]){
   const hip=group(body,side*.138,.54,z)
   const ankle=group(hip,0,-.264,z<0?.075:0)
   fur(hip,0,-.087,z<0?.02:0,.172,.39,z<0?.259:.167,z<0?grey:white)
   fur(ankle,0,-.112,0,.105,.311,.101,white)
   fur(ankle,0,-.227,.034,.116,.111,.178,white)
   legs.push({hip,ankle,index:legIndex(side,z>0),phase:z*side>0?0:PI,front:z>0})
  }
 }
 const tail=group(torso,0,.62,-.43)
 fur(tail,0,.152,-.139,.171,.524,.179,grey).rotation.x=-.612
 fur(tail,0,.348,-.172,.184,.324,.19,white).rotation.x=.75
 const gait=canine()
 let phase=0,weight=0,sit=0,tailPhase=0,digging=0,nap=0,still=0
 return {body,pose(t,dt,speed,mode,petting){
  const dig=mode==='dig',rest=['lost','stay','home'].includes(mode)&&speed<.1
  still=rest&&!petting?still+dt:0
  nap=blend(nap,still>7&&mode==='home'?1:0,4,dt)
  const shake=rest&&!petting&&still>1&&still<1.86?sin((still-1)*3.65)*sin(still*31):0
  sit=blend(sit,rest?1:0,6,dt)
  digging=blend(digging,dig?1:0,7,dt)
  weight=blend(weight,min(1,speed/.8),8,dt)
  const run=min(1,speed/3.6)
  phase+=speed*dt*2*PI/(1.17+.85*run)
  tailPhase+=dt*(petting?9:4.1)
  torso.position.y=-.22*sit+.006*sin(t*2.35)+weight*.018*sin(phase*2)
  const clip=gait(t,phase,weight,speed),free=(1-sit)*(1-digging)
  torso.position.y+=.23*(clip[0]+clip[1])*free-nap*.108
  torso.rotation.x=.51*(clip[0]-clip[1])*free+.36*digging-.12*sit+nap*.29
  torso.rotation.z=.14*shake
  tail.rotation.z=sin(tailPhase)*(petting?.74:.33)
  head.rotation.x=blend(head.rotation.x,dig?.59:petting?-.32:nap*.54+.07*sin(t*1.72)+clip[3]*.48*free,6,dt)
  head.rotation.z=blend(head.rotation.z,petting?.27:.15*sit*sin(t*.71)+shake*.98,6,dt)
  tongue.visible=mode!=='lost'&&!dig&&nap<.4
  jaw.position.y=-.055+.009*sin(t*7)
  head.rotation.y=blend(head.rotation.y,(1-weight)*(dig||petting?0:clip[2]*.68),6,dt)
  const blink=T.MathUtils.smoothstep(Math.abs((t+.87)%4.13-.1),.012,.108)
  eyes.forEach((o,i)=>{
   o.scale.y=.035+.965*blink*(1-nap)
   const twitch=(t+i*.39)%3.9
   ears[i].rotation.x=-.24*weight-.48*Math.exp(-17*twitch)*sin(twitch*33)
   ears[i].rotation.z=(2*i-1)*(.13*sin(t*1.83)-.51*(petting?1:0)-.16*digging)
  })
  for(const leg of legs){
   leg.hip.position.y=.54+.42*clip[leg.front?1:0]*free-.22*sit-.079*nap
   const walk=clip[leg.index]*.81*(1-sit)+sit*(leg.front?-.92:1.04)
   leg.hip.rotation.x=leg.front?walk*(1-digging)+digging*.66*sin(t*11+leg.phase):walk
   leg.ankle.rotation.x=clip[leg.index+1]*.89*free+sit*(leg.front?.86:-1.55)
  }
 }}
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
 const dog=model(),shade=contact(dog.body,1.35,2.1),crates=caches.map((q,i)=>{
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
  dog.pose(t,dt,0,'stay',false)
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
  dog.pose(t,dt,speed,pose,petting)
  crates.forEach((g,i)=>g.visible=d.found.includes(i)&&g.position.distanceToSquared(p)<1800)
  return discovery
 }
}
