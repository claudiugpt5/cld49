import * as T from './node_modules/three/build/three.module.js'
import {ease,mix} from './motion.mjs'

// A single display model per supply type, shared by inventory transfers
// and objects in the world. The save owns only the final position.
const block=new T.BoxGeometry(),round=new T.CylinderGeometry(.5,.5,1,16),soft=new T.SphereGeometry(.5,12,8)
const shoulder=new T.CylinderGeometry(.33,.5,1,16),lowRound=new T.CylinderGeometry(.5,.5,1,10)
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
 const across=(...a)=>{const m=add(...a);m.rotation.z=Math.PI/2;return m}
 const along=(...a)=>{const m=add(...a);m.rotation.x=Math.PI/2;return m}
 if(id==='log'){
  // Split firewood: bark plates, pale split face and ringed end grain.
  across(round,0,0,0,.128,.53,.136,0x6a3722)
  for(let i=0;i<9;i++){
   const a=i*2*Math.PI/9+.18
   const m=add(block,0,.064*Math.sin(a),.068*Math.cos(a),.5,.032,.014,[0x4c2618,0x5c301c,0x76452a][i%3]);m.rotation.x=-a
  }
  add(block,0,.058,0,.48,.016,.042,0xd2a06a)
  for(const s of [-1,1]){
   across(round,s*.265,0,0,.122,.008,.122,0xe3aa68)
   across(round,s*.270,0,0,.096,.004,.096,0xc48a4c)
   across(round,s*.274,0,0,.07,.004,.07,0xd39a5a)
   across(round,s*.278,0,0,.042,.004,.042,0xb47a40)
   across(round,s*.282,0,0,.018,.003,.018,0xdcaa6e)
   add(block,s*.285,.024,0,.003,.003,.064,0x6a3d22).rotation.x=.5
  }
  add(soft,-.075,.056,.034,.038,.028,.042,0x5a3320)
 }else if(id==='water'||id==='tea'){
  // Glass bottle with a shoulder, metal cap and a paper label band.
  const glass=id==='tea'?0x6f9c77:0x498894,label=id==='tea'?0xe4d6ae:0xd6e4e2
  add(round,0,-.02,0,.098,.15,.098,glass)
  add(shoulder,0,.068,0,.098,.04,.098,glass)
  add(round,0,.095,0,.044,.03,.044,glass)
  add(round,0,.082,0,.055,.012,.055,0x223342)
  add(round,0,.114,0,.056,.02,.056,id==='tea'?0x3f6145:0x33556a)
  add(round,0,.126,0,.044,.006,.044,0x666e66)
  add(round,0,-.024,0,.101,.062,.101,label)
  add(round,0,-.046,0,.102,.008,.102,id==='tea'?0x3f6145:0x2f5a70)
  add(round,0,-.004,0,.102,.006,.102,id==='tea'?0x3f6145:0x2f5a70)
  if(id==='tea'){add(soft,0,-.024,.051,.03,.034,.006,0x3f6145);add(block,0,-.024,.054,.006,.022,.004,0xe4d6ae).rotation.z=.5}
  else{add(soft,0,-.024,.051,.03,.022,.006,0x4f93b5);add(soft,.006,-.031,.053,.012,.008,.004,0xbfe2ef)}
  add(round,0,-.098,0,.09,.01,.09,glass)
 }else if(id==='gas'){
  // Steel fuel canister with handle arch, angled spout and embossed cross.
  add(block,0,-.012,0,.118,.168,.074,0xc2542e)
  add(block,0,.082,0,.098,.026,.058,0xb04a28)
  add(block,0,-.098,0,.124,.016,.08,0x8f3a22)
  add(block,.014,.108,0,.078,.014,.026,0x8f3a22)
  add(block,.054,.1,0,.014,.03,.014,0x8f3a22)
  add(block,0,.002,.039,.078,.078,.004,0xa84626).rotation.z=Math.PI/4
  add(block,0,.002,.039,.078,.078,.004,0xa84626).rotation.z=-Math.PI/4
  add(block,0,.002,-.039,.07,.07,.004,0x9c3e22).rotation.z=Math.PI/4
  const spout=add(lowRound,.058,.112,0,.024,.062,.024,0x9aa4a6);spout.rotation.z=-.55
  const cap=add(lowRound,.082,.137,0,.03,.018,.03,0x36444a);cap.rotation.z=-.55
  add(round,0,.072,0,.07,.012,.07,0x9c3e22)
 }else if(id==='beans'){
  // Tinned beans: red label, silver rims, lid tab and a row of beans.
  add(round,0,0,0,.11,.14,.11,0xa8402a)
  for(const y of [-.07,.07])add(round,0,y,0,.117,.012,.117,0xb8b5a4)
  add(round,0,.076,0,.098,.006,.098,0xc9c6b4)
  add(block,.018,.081,.012,.036,.005,.012,0x9a988a)
  add(round,0,.012,0,.112,.056,.112,0xe4c988)
  add(round,0,.031,0,.113,.008,.113,0x8f3523)
  add(round,0,-.007,0,.113,.008,.113,0x8f3523)
  for(let i=0;i<4;i++)add(soft,-.03+i*.02,.012,.056,.02,.012,.008,0x7e2f1e)
 }else if(id==='jam'){
  // Squat glass jar of berry jam with a cloth cap tied with twine.
  add(round,0,-.008,0,.096,.112,.096,0x7c2634)
  add(round,0,-.02,0,.1,.06,.1,0xd9c9a4)
  add(soft,0,-.02,.05,.036,.032,.008,0x7c2634)
  add(round,0,.05,0,.104,.014,.104,0x8f2e3c)
  add(round,0,.062,0,.094,.02,.094,0xd9b07a)
  add(round,0,.05,0,.106,.008,.106,0xc9a066)
  add(round,0,-.062,0,.09,.008,.09,0x5f1f2a)
 }else if(id==='meal'||id==='broth'||id==='chowder'){
  // Stew tins: each with its own colour scheme and emblem.
  const body=id==='meal'?0x4f7763:id==='broth'?0x3f6353:0x6f9bb0
  const band=id==='meal'?0xe6d3a4:id==='broth'?0xd9a441:0xe9e2cf
  const trim=id==='meal'?0x2e4b3d:id==='broth'?0x8a5a22:0x2f5d76
  add(round,0,0,0,.112,.142,.112,body)
  for(const y of [-.071,.071])add(round,0,y,0,.118,.012,.118,0xb8b5a4)
  add(round,0,.077,0,.099,.006,.099,0xc9c6b4)
  add(block,.018,.082,.012,.036,.005,.012,0x9a988a)
  add(round,0,.004,0,.114,.072,.114,band)
  add(round,0,.043,0,.115,.009,.115,trim)
  add(round,0,-.035,0,.115,.009,.115,trim)
  if(id==='meal'){
   add(soft,0,.004,.057,.046,.016,.006,0x4f7763)
   add(soft,-.026,.006,.058,.018,.016,.006,0x4f7763)
   add(soft,.004,.004,.059,.006,.006,.004,0xe6d3a4)
  }else if(id==='broth'){
   add(soft,0,-.004,.057,.044,.02,.006,0xf0e0b8)
   add(round,0,.012,.058,.03,.008,.006,0x8a5a22)
   add(soft,0,.02,.058,.012,.008,.004,0x4f8a4e)
  }else{
   add(soft,0,.002,.057,.044,.018,.006,0xe08a3a)
   add(soft,-.014,.01,.059,.012,.012,.004,0xf1e6c8)
   add(soft,.012,.008,.059,.012,.012,.004,0xf1e6c8)
  }
 }else if(id==='fish'||id==='smoked'){
  // Whole trout: belly, back, fins, eye and gill line.
  const smoked=id==='smoked'
  const back=smoked?0x8c4a2a:0x5d7f86,belly=smoked?0xd39b5c:0xcfd6c6,fin=smoked?0x6e3a20:0x62786f
  add(soft,0,.004,0,.34,.086,.066,back)
  add(soft,.008,-.014,0,.29,.05,.056,belly)
  add(soft,.135,.008,0,.086,.062,.044,smoked?0x9a5630:0x6f8f95)
  add(soft,0,.038,-.006,.12,.022,.036,smoked?0x743c20:0x4e6c73)
  const t1=add(soft,-.165,.022,0,.085,.022,.06,fin);t1.rotation.z=.6
  const t2=add(soft,-.165,-.014,0,.085,.022,.06,fin);t2.rotation.z=-.6
  add(soft,-.012,.056,0,.08,.032,.016,fin)
  add(soft,.04,-.03,.026,.05,.016,.01,fin).rotation.z=-.35
  add(soft,.04,-.03,-.026,.05,.016,.01,fin).rotation.z=.35
  add(soft,.13,.022,.024,.026,.026,.016,0xe8e2cf)
  add(soft,.135,.022,.033,.013,.013,.008,0x161a1a)
  add(soft,.137,.025,.038,.005,.005,.004,0xffffff)
  add(soft,.112,.002,.03,.036,.008,.022,smoked?0x5d3018:0x3f5459).rotation.y=.5
  for(let i=0;i<6;i++)add(soft,-.1+i*.034,.03-.006*(i%2),.022*Math.sin(i*2.3),.016,.012,.014,smoked?0x5f3119:0x3b555c)
 }else if(id==='snow'){
  for(let i=0;i<5;i++){const a=i*2*Math.PI/5;add(soft,.052*Math.cos(a),-.004+.006*Math.sin(2*i),.046*Math.sin(a),.092,.07,.086,i%2?0xdcebf5:0xe9f3fa)}
  for(let i=0;i<4;i++){const a=i*Math.PI/2+.6;add(soft,.03*Math.cos(a),.03,.03*Math.sin(a),.072,.052,.07,0xf2f8fd)}
  add(soft,0,.05,0,.05,.034,.05,0xfbfdff)
  add(soft,.026,.058,.012,.014,.01,.014,0xffffff)
 }else if(id==='berry'||id==='herbs'){
  if(id==='berry'){
   for(let i=0;i<7;i++){
    const a=i*2*Math.PI/7
    add(soft,.05*Math.cos(a)*(i?1:.2),.036+.012*Math.sin(i*2),.046*Math.sin(a)*(i?1:.2),i?0.056:.068,i?0.056:.064,i?0.056:.062,i%2?0x9f3026:0xb63c2c)
   }
   add(soft,.004,.07,.01,.018,.014,.018,0xd35a44)
   add(soft,.045,.066,-.01,.062,.018,.034,0x4c7a45).rotation.z=.5
   add(soft,-.04,.06,.018,.056,.016,.03,0x5b8a51).rotation.z=-.5
  }else{
   // Bundle of pine tips: twigs fanned with needle sprays.
   for(let k=0;k<3;k++){
    const sp=k===0?-1:k===1?1:0,rx=.16*k,rz=(k-1)*.45
    for(let i=0;i<5;i++){
     const y=.04+i*.022,x=rz*(.03+i*.02)
     add(soft,x+.026,y+.01,0,.024,.075,.022,i%2?0x4e6c40:0x648553).rotation.z=-.55+rz*.6+rx
     add(soft,x-.022,y+.016,.012,.022,.066,.02,0x567a49).rotation.z=.5+rz*.6
    }
    add(soft,rz*.075,.15,0,.02,.06,.018,0x5d8050).rotation.z=rz*.5
   }
   add(round,0,.012,0,.034,.07,.034,0x6b4a2e)
   add(round,0,.012,0,.038,.016,.038,0xc9a066)
  }
 }else{
  // Packed supplies: medkit (aid), poultice bundle (wrap) or a strapped crate (other).
  if(id==='aid'){
   add(block,0,0,0,.182,.118,.126,0xe2d1b5)
   add(block,0,.036,.064,.168,.034,.004,0xefe2c9)
   add(block,0,-.004,.065,.034,.088,.004,0xb83520)
   add(block,0,-.004,.067,.088,.03,.004,0xb83520)
   add(block,0,.061,.02,.066,.012,.03,0x905330)
   for(const s of [-1,1]){
    add(block,s*.06,.062,0,.02,.008,.126,0x905330)
    add(block,s*.09,0,.05,.012,.06,.004,0xb8a88c)
   }
   add(block,0,-.06,0,.172,.008,.118,0xbfae92)
  }else if(id==='wrap'){
   // Poultice: folded cloth pad, bandage roll and a twine tie.
   add(block,0,-.03,0,.16,.05,.12,0xcdbb9a)
   add(block,0,-.006,0,.14,.02,.1,0xdccbaa)
   along(round,.0,.028,-.012,.074,.13,.074,0xefe0c2)
   for(const x of [-.03,.03])along(round,x,.028,-.012,.078,.01,.078,0xc9a066)
   add(round,.066,.028,-.012,.05,.014,.05,0xd9c7a4)
   add(block,0,-.057,.0,.166,.006,.124,0xa8946f)
   add(soft,-.04,-.004,.054,.034,.02,.008,0x5b8a51)
   add(soft,-.02,-.002,.055,.03,.018,.008,0x6f9c60)
  }else{
   add(block,0,0,0,.178,.114,.125,0x57736a)
   for(const x of [-.058,.058])add(block,x,0,0,.017,.122,.13,0x905330)
   add(block,0,0,.064,.166,.018,.006,0x47615a)
   add(block,0,.061,0,.14,.012,.1,0x64827a)
   add(block,0,.069,0,.06,.01,.03,0x905330)
   add(block,.0,-.004,.066,0,.006,.006,0x3d564f)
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
 if(out){
  // Lift out of the pack, extend, open the fingers, let the item settle away.
  return {
   distance:ease(.5,.86,u),
   grip:1-ease(.44,.66,u),
   lower:.48*(1-ease(0,.26,u)),
   reach:ease(.2,.62,u)
  }
 }
 // Reach for the item, close as it arrives, draw it back in and lower it away.
 return {
  distance:1-ease(.18,.55,u),
  grip:ease(.34,.56,u),
  lower:.48*ease(.76,1,u),
  reach:1-ease(.34,.76,u)
 }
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
