import {roomAt} from './rooms.mjs'
import {animalCall} from './sound.js'
import * as T from './node_modules/three/build/three.module.js'
import {scene,ground,contact,trunks} from './world.js'
import {blockedTree} from './wilderness.js'
import {group,piece,rod,ball} from './animation.js'
import {species,newAnimal,stepAnimal,mark} from './winter.mjs'
import {create as createFox} from './animal-fox.js'
import {create as createHare} from './animal-hare.js'
import {create as createOwl} from './animal-owl.js'
import {create as createStag} from './animal-stag.js'
import {create as createBear} from './animal-bear.js'
const {sin,cos,hypot,min,max,abs,PI}=Math
const cone=new T.ConeGeometry(.5,1,7)
const round=(...a)=>piece(...a,ball)
// A canvas parcel remains where the animal was last seen.
function fieldBundle(id){
 const base=group(scene),body=group(base),strap=0x663426
 const shade=contact(base,1.35,1.17)
 round(body,0,.181,0,.89,.417,.57,0xa2734b)
 for(const x of [-.227,.227]){
  round(body,x,.176,0,.088,.413,.567,strap)
  piece(body,x,.373,0,.062,.047,.124,0xd3984b)
 }
 rod(body,[.31,0,-.17],[.31,1.08,-.17],.035,0x56372c)
 const ribbon=group(body,.31,.944,-.17)
 piece(ribbon,.17,0,0,.34,.134,.015,0xe66b31)
 piece(ribbon,.22,0,.011,.036,.137,.018,0xffdb87)
 if(id==='elk')round(body,0,.351,.13,.68,.216,.33,0x666653)
 else body.scale.setScalar(.81)
 base.visible=false
 return {base,update(b,t){
  base.visible=!!b
  if(!b)return
  base.position.set(b.x,ground(b.x,b.z),b.z);shade()
  ribbon.rotation.y=.27*sin(t*4)+.48
 }}
}
// Rigged, animated animal models (animals live in animal-*.js; their roots stay
// at ground level facing +Z; wildlife.mjs owns movement and behaviour).
const MODELS={
 fox:h=>createFox(h),
 hare:h=>createHare(h),
 owl:h=>createOwl(h),
 elk:h=>createStag(h,{tint:0xb8a48c}),
 bear:h=>createBear(h)
}
const SHADOW={fox:[.9,2.2],hare:[.55,1.05],owl:[1.0,1.2],elk:[1.9,3.5],bear:[1.7,3.0]}
export function wildlife(){
 const parcels={hare:fieldBundle('hare'),elk:fieldBundle('elk')}
 const rack=group(scene,3.755,2.974,-4.75)
 piece(rack,0,0,0,.089,.092,2.81,0x785036)
 const skins=Array.from({length:4},(_,i)=>{
  const hide=group(rack,0,0,(i-1.5)*.665)
  round(hide,0,-.655,0,.077,1.05,.593,i%2?0xa36c45:0xc39b68)
  for(const z of [-.192,.192]){
   rod(hide,[0,0,z],[0,-.359,z],.021,0xd7b891)
   round(hide,0,-.414,z,.052,.364,.152,0xb28459)
  }
  return hide
 })
 rack.visible=false
 const cooler=group(scene,2.52,.194,.76)
 piece(cooler,0,.262,0,1.1,.518,.595,0x346065)
 piece(cooler,0,.549,0,1.15,.095,.64,0xd8ded5)
 for(const x of [-.332,.332])piece(cooler,x,.49,.313,.08,.173,.035,0xedc178)
 for(const angle of [0,PI/3,-PI/3])piece(cooler,0,.262,.31,.018,.262,.011,0xd6e5ec).rotation.z=angle
 cooler.visible=false
 let nextCall=9
 const actors=Object.keys(species).map((id,i)=>{
  const root=group(scene),actor=MODELS[id](root),shade=contact(root,...SHADOW[id])
  return {id,i,root,actor,shade}
 })
 const axis=new T.Vector3(),to=new T.Vector3()
 return {
  hide(){for(const a of actors)a.root.visible=false;for(const b of Object.values(parcels))b.base.visible=false},
  update(s,p,t,dt,wind,noise,free,yaw,inside){
   rack.visible=!!(s.hunt.drying.length||s.hunt.cured||s.hunt.mitts||s.hunt.carrier)&&hypot(p.x,p.z)<24
   if(rack.visible)skins.forEach((v,i)=>{v.visible=i<s.hunt.drying.length;v.rotation.z=.017*sin(t+i)})
   cooler.visible=s.hunt.box&&hypot(p.x,p.z)<55
   for(const id in parcels)parcels[id].update(s.hunt.bundles[id],t)
   const clear=(x,z)=>!roomAt(s.works,x,z)&&!(abs(x+2)<7&&z<2&&z> -9)&&free(x,z)
   for(const {id,i,root,actor,shade} of actors){
    const w=s.winter
    if(s.hunt.away[id]>s.min){root.visible=false;continue}
    let m=w.animals[id]
    if(!m){
     m=w.animals[id]=newAnimal(id)
     for(let j=0;j<64&&!clear(m.x,m.z);j++){
      m.x=m.tx=species[id].x+sin(j*2.4)*.69*Math.sqrt(j+1)
      m.z=m.tz=species[id].z+cos(j*2.4)*.69*Math.sqrt(j+1)
     }
    }
    root.visible=hypot(m.x-p.x,m.z-p.z)<(s.settings.quality?55:38)
    if(!root.visible)continue
    if(dt&&s.settings.audio&&!inside&&t>=nextCall&&(id==='owl'||id==='fox')){
     const x=m.x-p.x,z=m.z-p.z,d=hypot(x,z)
     if(d<34&&(id==='owl'||m.alert||t-nextCall>4)){
      animalCall(id,d,(x*cos(yaw)-z*sin(yaw))/max(.01,d),wind)
      nextCall=t+17+7*sin(t*3)
     }
    }
    const airborne=m.flight>.4
    stepAnimal(m,id,p,dt,wind,noise,clear)
    if(m.stamp>(id==='hare'?.92:1.34)||airborne&&m.flight<=.4){
     if(m.flight<=.4)mark(s,id,m.x,m.z,m.yaw)
     m.stamp=0
    }
    root.position.set(m.x,ground(m.x,m.z),m.z)
    root.rotation.y=m.yaw
    shade()
    const alert=m.alert>0?1:0
    const grazing=(1-min(1,m.speed*1.55))*(1-m.look)*(1-m.rest)
    actor.pose(id==='owl'
     ?{flight:m.flight,speed:m.speed,look:m.look,alert}
     :{speed:m.speed,alert,look:m.look,rest:m.rest,grazing},t+i*5.79,dt)
   }
  },
  sight(cam,s,only=''){
   cam.getWorldDirection(axis)
   let best=.984,visible=null
   for(const {id,root} of actors){
    if(!root.visible||only&&only!==id||!s.winter.animals[id])continue
    to.copy(root.position).sub(cam.position);to.y+=species[id].size+2*s.winter.animals[id].flight
    const d=to.length(),facing=axis.dot(to.normalize())
    if(facing<=best||d<1||d>36)continue
    let clear=true
    for(let i=.65;i<d-.42;i+=.55){
     const x=cam.position.x+i*to.x,z=cam.position.z+i*to.z,y=cam.position.y+i*to.y
     if(roomAt(s.works,x,z)||ground(x,z)>y||blockedTree(x,z,.44)||trunks.some(([u,v])=>(x-u)**2+(z-v)**2<.24)||abs(x+2)<6&&z<0&&z> -8||s.works.parts.some(b=>b.key==='wall'&&hypot(b.x-x,b.z-z)<.96)){clear=false;break}
    }
    if(clear){best=facing;visible={id,distance:d}}
   }
   return visible
  }
 }
}
