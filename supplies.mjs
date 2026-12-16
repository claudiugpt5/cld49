import * as T from './node_modules/three/build/three.module.js'
import {ease,mix} from './motion.mjs'

// A single display model per supply type, shared by inventory transfers
// and objects in the world. The save owns only the final position.
const block=new T.BoxGeometry(),round=new T.CylinderGeometry(.5,.5,1,16),soft=new T.SphereGeometry(.5,12,8)
const templates=new Map(),paint=new Map()
function part(root,type,x,y,z,w,h,d,c){
 if(!paint.has(c))paint.set(c,new T.MeshLambertMaterial({color:c}))
 const m=new T.Mesh(type,paint.get(c))
 m.position.set(x,y,z);m.scale.set(w,h,d);root.add(m)
 return m
}
function model(id){
 const g=new T.Group()
 const add=(...args)=>part(g,...args)
 if(id==='log'){
  add(round,0,0,0,.142,.54,.142,0x6a3722).rotation.z=Math.PI/2
  for(const s of [-1,1]){
   add(round,s*.272,0,0,.124,.006,.124,0xe3aa68).rotation.z=Math.PI/2
   add(round,s*.276,0,0,.082,.003,.082,0xbd8042).rotation.z=Math.PI/2
  }
  for(let i=0;i<7;i++)add(block,0,.067*Math.sin(i),.067*Math.cos(i),.49,.012,.02,0x472517).rotation.x=-i
 }else if(['water','tea','gas'].includes(id)){
  add(round,0,-.013,0,.098,.172,.098,id==='gas'?0xc2542e:id==='tea'?0x79a47f:0x498894)
  for(const y of [-.094,.06])add(round,0,y,0,.101,.012,.101,0x223342)
  add(round,0,.083,0,.071,.036,.071,0xaba58e)
  add(round,0,.106,0,.061,.018,.061,0x364146)
 }else if(['beans','jam','meal','broth','chowder'].includes(id)){
  add(round,0,0,0,.111,.14,.111,id==='beans'?0xac412b:0x597a68)
  for(const y of [-.068,.068])add(round,0,y,0,.116,.01,.116,0xb7b4a3)
  add(round,0,.013,0,.113,.034,.113,0xe4c084)
 }else if(['fish','smoked'].includes(id)){
  add(soft,0,0,0,.35,.091,.106,id==='fish'?0x5d8288:0xa3613c)
  add(soft,-.171,0,0,.084,.063,.13,0xa57951)
 }else if(['snow','berry','herbs'].includes(id)){
  const scale=id==='snow'?1:.71
  for(let i=0;i<7;i++)add(soft,.05*Math.cos(i),.012*Math.sin(2*i),.05*Math.sin(i),
    scale*.096,scale*.077,scale*.086,id==='snow'?0xe6f2ff:id==='berry'?0x9f3026:0x52824d)
 }else{
  add(block,0,0,0,.178,.114,.125,['aid','wrap'].includes(id)?0xdfccb0:0x57736a)
  for(const x of [-.058,.058])add(block,x,0,0,.017,.12,.128,0x905330)
  if(id==='aid'){
   add(block,0,.061,0,.017,.008,.072,0xb83520)
   add(block,0,.061,0,.067,.008,.017,0xb83520)
  }
 }
 const bounds=new T.Box3().setFromObject(g)
 g.userData={id,base:-bounds.min.y,width:bounds.max.x-bounds.min.x}
 return g
}
export function supply(id){
 if(!templates.has(id))templates.set(id,model(id))
 return templates.get(id).clone()
}
export function transferPose(out,u){
 const distance=out?ease(.46,.79,u):1-ease(.21,.54,u)
 const grip=out?1-ease(.42,.64,u):ease(.32,.54,u)
 const lower=.48*(out?1-ease(0,.27,u):ease(.73,1,u))
 const reach=out?ease(.22,.62,u):1-ease(.38,.78,u)
 return {distance,grip,lower,reach}
}
export function supplyView(scene){
 const storage=new T.Group(),moving=new T.Group()
 storage.name='Placed supplies';moving.name='In hand'
 scene.add(storage,moving)
 const objects=new Map()
 let displayed=null,hidden=null
 const carried=new T.Vector3(),land=new T.Vector3(),turn=new T.Quaternion(),yaw=new T.Euler()
 function clear(){
  if(hidden)hidden.visible=true
  moving.visible=false;hidden=null
 }
 function sync(list){
  for(const [item,m] of objects)if(!list.includes(item)){storage.remove(m);objects.delete(item)}
  for(const item of list){
   let m=objects.get(item)
   if(!m){
    m=supply(item.id)
    objects.set(item,m);storage.add(m)
   }
   m.position.set(item.x,item.y+m.userData.base,item.z)
   m.rotation.y=item.a
  }
 }
 function update(gesture,view,palmPoint){
  clear()
  const item=gesture?.source
  if(!item||!palmPoint||gesture.u>=1)return
  const out=gesture.name==='place'
  if(out){
   hidden=objects.get(item)
   if(!hidden)return
   hidden.visible=false
  }
  if(displayed?.userData.id!==item.id){
   moving.clear();displayed=supply(item.id);moving.add(displayed)
  }
  moving.visible=true
  const {distance}=transferPose(out,gesture.u)
  land.set(item.x,item.y+displayed.userData.base,item.z)
  carried.copy(palmPoint).applyMatrix4(view.matrixWorld)
  moving.position.lerpVectors(carried,land,distance)
  moving.position.y+=.13*Math.sin(distance*Math.PI)
  turn.setFromEuler(yaw.set(0,item.a,0))
  moving.quaternion.copy(view.parent.quaternion).slerp(turn,distance)
  moving.scale.setScalar(mix(.58,1,distance))
 }
 return {sync,update,clear,moving,storage}
}
