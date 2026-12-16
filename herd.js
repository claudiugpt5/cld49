// Meadow, valley and summit deer herds (presentation only; motion comes from wildlife.mjs).
import * as T from './node_modules/three/build/three.module.js'
import {deerMotion,stepDeer} from './wildlife.mjs'
import {herdPosition} from './north.mjs'
import {ranges} from './valley.mjs'
import {scene,ground,trunks,contact} from './world.js'
import {blockedTree} from './wilderness.js'
import {group} from './shapes.js'
import {create as createDeer} from './animal-deer.js'
import {create as createStag} from './animal-stag.js'
const {sin,cos,PI,hypot}=Math
// Even indices are antlered stags (Quaternius stag at 0.9x), odd indices are does.
const COAT=[
 {stag:true,tint:undefined,scale:0.9},
 {stag:false,tint:undefined},
 {stag:true,tint:0xdbc4ab,scale:0.9},
 {stag:false,tint:0xdccab4}
]
function deer(x,z,i){
 const root=group(scene),look=COAT[i%COAT.length]
 const actor=look.stag?createStag(root,{scale:look.scale,tint:look.tint}):createDeer(root,{tint:look.tint})
 const shadow=contact(root,look.stag?1.9:1.5,look.stag?3.3:2.6)
 herds.push({root,index:i})
 const herd=Math.floor(i/2),range=ranges[herd],q=root.position
 let m,journey
 return (p,t,dt,s)=>{
  const center=herdPosition(range,herd,s.min)
  const gx=x-range.x+center.x,gz=z-range.z+center.z
  if(journey!==s){
   journey=s;m=deerMotion(i)
   q.x=gx+sin(i)*3;q.z=gz+cos(i)*2
  }
  stepDeer(m,q,p,gx,gz,i,dt,t,s.riding)
  root.visible=hypot(q.x-p.x,q.z-p.z)<72
  if(!root.visible)return
  root.rotation.y=m.yaw
  q.y=ground(q.x,q.z)
  shadow()
  const alert=m.alert>0?1:0
  const grazing=Math.max(0,Math.min(1,(-m.head-.05)/1.0))
  actor.pose({speed:m.speed,alert,grazing:alert?0:grazing,look:m.watching||alert?1:0,rest:0},t+i*5.79,dt)
 }
}
export const herds=[]
export function herdsUpdate(p,t,dt,s){ for(const fn of herdFns)fn(p,t,dt,s) }
const herdFns=[[-20,18],[-16,22],[52,42],[55,38],[-83,-51],[-88,-52],[104,-100],[112,-103],[-69,110],[-69,116]].map(([x,z],i)=>deer(x,z,i))
export function inFrame(cam){
 const axis=cam.getWorldDirection(new T.Vector3())
 let closest=null,best=.953
 for(const {root,index} of herds){
  if(!root.visible)continue
  const to=root.position.clone().sub(cam.position);to.y+=1
  const d=to.length(),facing=axis.dot(to.normalize())
  if(facing<=best||d<2||d>39)continue
  let clear=true
  for(let i=1;i<d-1;i+=1){
   const x=cam.position.x+to.x*i,z=cam.position.z+to.z*i
   if(blockedTree(x,z,.68)||trunks.some(([u,v])=>(x-u)**2+(z-v)**2<.64)||ground(x,z)>cam.position.y+i*to.y||Math.abs(x)<4&&z<0&&z>-8){clear=false;break}
  }
  if(clear){best=facing;closest={id:Math.floor(index/2),distance:Math.round(d)}}
 }
 return closest
}
