import * as T from './node_modules/three/build/three.module.js'
import {scene,ground} from './world.js'
import {group,piece,rod,ball,cylinder} from './animation.js'
import {grid,designs} from './homestead.mjs'
const {cos,sin,PI}=Math
const paint=0xa23e24,wood=0x875338,iron=0x2d3b42,snow=0xd6e4ec,zinc=0x85969a
const glass=new T.MeshBasicMaterial({color:0xffe6a8})
const idle=new T.MeshLambertMaterial({color:0x605545})
const glow=new T.MeshBasicMaterial({color:0x6efac7})
const ghost=new T.MeshBasicMaterial({color:0x8cf5d8,transparent:true,opacity:.38,depthWrite:false})
const cone=new T.ConeGeometry(.5,1,7)
function shed(b,preview=false){
 const root=group(scene),model=group(root)
 const add=(...args)=>piece(model,...args)
 const diodes=[]
 let hub,lit
 switch(b.key){
 case 'kennel':
 case 'rack':{
  const open=b.key==='rack',span=open?.94:.74
  add(0,.1,0,span*2,.24,1.02,wood)
  for(const s of [-1,1]){
   const angle=-s*.48
   add(s*span*.57,1.26,0,span*1.35,.13,1.45,iron).rotation.z=angle
   add(s*span*.57,1.355,0,span*1.38,.095,1.49,snow).rotation.z=angle
   for(const v of [-1,1])add(s*(span-.065),.64,v*.46,.105,1.25,.12,wood)
   for(let j=0;j<6;j++){
    const c=j%2?0x764331:wood
    add(s*(span-.075),.25+j*.15,0,.114,.145,.92,c)
    if(!open)add(s*(.19+span*.5),.25+j*.15,.49,span-.34,.143,.095,paint)
   }
  }
  for(let j=0;j<8;j++)add(0,.3+j*.15,-.5,span*2,.142,.08,wood)
  if(open){
   for(let j=0;j<4;j++)for(let k=0;k<6-j;k++){
    const x=(k-(5-j)/2)*.247
    add(x,.33+j*.214,0,.238,1,.238,wood,cylinder).rotation.x=PI/2
    add(x,.33+j*.214,.52,.217,.024,.217,0xd39763,cylinder).rotation.x=PI/2
   }
  }else{
   add(0,1.14,.47,1.38,.21,.11,paint)
   add(0,.245,0,.98,.12,.95,0x446257)
   add(0,1.31,.55,.72,.24,.055,wood)
   add(0,1.31,.59,.163,.16,.08,0xebca8d,ball)
  }
  break
 }
 case 'turbine':{
  add(0,.18,0,1.19,.47,.85,iron)
  add(0,3.47,0,.155,6.85,.155,zinc,cylinder)
  for(const x of [-.49,.49])rod(model,[x,.14,0],[0,2.1,0],.065,iron)
  add(0,.65,.27,.87,.61,.41,paint)
  for(let i=0;i<5;i++)diodes.push(add(-.28+i*.14,.71,.493,.1,.074,.035,0xf5ea9e))
  add(0,6.72,-.285,.51,.46,1.46,iron,ball)
  add(0,6.814,-1.23,.1,.74,.72,paint)
  hub=group(root,0,6.72,.45)
  for(let i=0;i<3;i++){
   const blade=group(hub);blade.rotation.z=2*PI*i/3
   piece(blade,0,1.08,0,.186,2.16,.062,snow).rotation.y=-.34
   piece(blade,0,2.27,0,.186,.235,.062,paint).rotation.y=-.34
  }
  piece(hub,0,0,.08,.54,.54,.475,paint,ball)
  break
 }
 case 'smoker':
  add(0,1.04,0,1,1.72,.96,iron)
  add(0,1.9,0,1.21,.13,1.16,paint)
  add(0,2.31,0,.29,.86,.29,iron,cylinder)
  add(0,2.76,0,.5,.21,.5,zinc,cone)
  for(const x of [-.39,.39])add(x,.15,0,.096,.46,.74,zinc)
  for(let j=0;j<6;j++)add(0,1.72-j*.182,.487,.91,.175,.064,wood)
  add(.33,1.32,.56,.052,.39,.086,iron)
  lit=add(0,.485,.5,.48,.156,.033,iron)
  break
 case 'tank':
  add(0,.81,0,1.23,1.7,1.23,0x39717b,cylinder)
  for(const y of [.11,1.21,1.65])add(0,y,0,1.33,.091,1.33,iron,cylinder)
  add(0,1.69,0,1.3,.32,1.3,snow,ball)
  add(0,.56,.7,.095,.34,.095,zinc,cylinder).rotation.x=PI/2
  add(0,.68,.746,.26,.057,.055,paint)
  for(let j=0;j<6;j++)diodes.push(add(-.26,.39+j*.18,.58,.087,.104,.04,0x77feff))
  break
 case 'battery':
  add(0,.54,0,1.19,1.13,.77,0x34535a)
  add(0,1.13,0,1.33,.117,.88,zinc)
  add(0,1.24,0,1.32,.14,.93,snow,ball)
  add(0,.72,.403,.98,.44,.038,iron)
  for(let i=0;i<5;i++)diodes.push(add(-.35+i*.175,.71,.436,.118,.22,.025,zinc))
  break
 case 'beacon':
  add(0,1.19,0,.128,2.49,.128,iron,cylinder)
  lit=add(0,2.36,0,.326,.44,.326,snow,cylinder)
  for(const s of [-1,1])add(0,2.36+s*.23,0,.415,.066,.415,iron,cylinder)
  add(0,2.74,0,.6,.35,.6,paint,cone)
  break
 }
 const r=designs[b.key].r
 if(preview){
  const ring=new T.Mesh(new T.RingGeometry(r-.044,r,48),ghost)
  ring.rotation.x=-PI/2;ring.position.y=.095;root.add(ring)
  root.traverse(o=>{if(o.isMesh){if(o.material!==ghost)o.material.dispose();o.material=ghost}})
 }else{
  add(0,-.093,0,r*2.7,.35,r*2.3,snow,ball)
 }
 return {root,update(b,s,g,t,dt,wind){
  root.position.set(b.x,ground(b.x,b.z),b.z);root.rotation.y=b.a
  if(preview)return
  if(hub)hub.rotation.z-=dt*(1.9+wind*5)
  if(lit)lit.material=(b.key==='smoker'?s.smokeUntil>s.min:g.lamps)?glass:idle
  const charge=b.key==='tank'?s.waterTank:g.chargeFraction*5
  diodes.forEach((m,i)=>m.material=i<Math.floor(charge)?glow:idle)
 }}
}
function drop(v){
 scene.remove(v.root)
 v.root.traverse(o=>{if(o.isMesh){
  if(![ghost,glass,idle,glow].includes(o.material))o.material.dispose()
  if(o.geometry.type==='RingGeometry')o.geometry.dispose()
 }})
}
export function works(){
 const installations=new Map(),fixtures=[]
 let preview,kind
 const interior=new T.PointLight(0xffcc88,0,8),porch=new T.PointLight(0xffbe6c,0,8)
 interior.position.set(0,2.57,-3.93);porch.position.set(0,2.65,2.25)
 scene.add(interior,porch)
 const lights=group(scene)
 for(let i=0;i<=20;i++){
  const x=i*.394-3.94,y=3.28-.31*Math.abs(sin(x*.792))
  fixtures.push(piece(lights,x,y-.11,2.16,.102,.145,.102,snow,ball))
  piece(lights,x,y,2.16,.038,.115,.038,iron)
  if(i)rod(lights,[x-.394,3.28-.31*Math.abs(sin((x-.394)*.792)),2.16],[x,y,2.16],.016,iron)
 }
 piece(lights,0,3,-4,.026,.81,.026,iron,cylinder)
 piece(lights,0,2.69,-4,.85,.39,.85,0x1d5152,cone)
 fixtures.push(piece(lights,0,2.47,-4,.26,.27,.26,snow,ball))
 for(let i=0;i<7;i++)piece(lights,-3.68,.64,-1.17+i*.11,.39,.89,.074,zinc)
 const warmth=piece(lights,-3.467,.65,-.85,.024,.35,.78,paint)
 return (s,blueprint,p,t,dt,conditions)=>{
  const g=grid(s,conditions.wind,conditions.night)
  g.chargeFraction=s.power.charge/g.capacity
  lights.visible=g.online&&Math.hypot(p.x,p.z)<55
  interior.intensity=g.lamps?14:0;porch.intensity=g.lamps?17:0
  fixtures.forEach(m=>m.material=g.lamps?glass:idle)
  warmth.material=g.heating?glass:idle
  for(const [b,v] of installations)if(!s.yard.includes(b)){drop(v);installations.delete(b)}
  s.yard.forEach((b,i)=>{
   if(!installations.has(b))installations.set(b,shed(b))
   const v=installations.get(b)
   v.root.visible=i!==blueprint?.index&&Math.hypot(b.x-p.x,b.z-p.z)<74
   v.update(b,s,g,t,dt,conditions.wind)
  })
  if(kind!==blueprint?.key){
   if(preview)drop(preview)
   kind=blueprint?.key;preview=kind?shed(blueprint,true):null
  }
  if(preview){
   ghost.color.set(blueprint.error?0xff653c:0x7affcc)
   preview.update(blueprint)
  }
 }
}
