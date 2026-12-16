import * as T from './node_modules/three/build/three.module.js'
import {scene,ground,glow} from './world.js'
import {stations,iceSpots,azimuth,fractureScale} from './north.mjs'
import {group,piece,rod,ball,cylinder} from './animation.js'
const {sin,cos,hypot,PI,min,max}=Math
const dark=0x263345,snow=0xdceafb,rust=0xe45821,brass=0xe9a332
const rock=new T.IcosahedronGeometry(.5,0)
const prism=new T.CylinderGeometry(.3,.56,1,7)
const wedge=new T.CylinderGeometry(.59,.59,1,3).rotateX(-PI/2)
const markers=[]
function cliff(root,ice){
 for(let side of [-1,1]){
  const h=ice?9:side===1?10:15
  for(let i=0;i<8;i++){
   const height=h*(1-.092*i)+.43*sin(i*7)
   const x=side*(4.4+i*.99),z=sin(i*4.8)*1.8
   const c=ice?[0x73adc5,0x5389a5,0x8dcce0]:[0x475465,0x6a7584,0x394857]
   const tower=piece(root,x,height/2-2,z,4.4,height+4,4,c[i%3],prism)
   tower.rotation.z=side*(ice?.11:-.081)+.06*sin(i*8)
   tower.rotation.y=i
   piece(root,x-Math.sin(tower.rotation.z)*(height/2+2),height,z,3.8,1.04,3.62,snow,ball)
  }
  for(let i=0;i<7;i++){
   const x=side*(2.5+i*1.41),z=2+cos(i*7)*2
   piece(root,x,.07,z,3,2.1,3,ice?0x94c9d6:0x495767,rock).rotation.y=i
   piece(root,x,.81,z,2.8,.78,2.47,snow,ball)
  }
 }
 if(ice){
  for(let i=-6;i<=6;i++){
   const x=i*.67,y=8.91-x*x*.083
   piece(root,x,y,0,1.5,3.6+cos(i*5)*.51,3.6,0x88bfd4,rock).rotation.z=x*.12
   piece(root,x,y+1.01,0,2.86,1.29,4.24,snow,ball)
   piece(root,x,y-1.22,1.14,.36,1.7+.61*sin(i*9),.43,0x95d3ec,prism).rotation.x=PI
  }
 }
}
function observatory(root){
 const mast=group(root,0,8.5,0)
 for(let s of [-1,1]){
  for(let k of [-1,1])rod(root,[s*3,-1,k*2],[s*.89,8.5,k*.83],.42,dark)
  for(let j=0;j<4;j++)rod(root,[s*(3-j*.5),j*2,1.9-j*.28],[-s*(2.5-j*.5),j*2+2,1.62-j*.28],.133,0xa84b30)
 }
 piece(root,0,7.86,0,4,.85,3.8,dark,cylinder)
 const dish=group(mast,0,.81,0);dish.rotation.x=.82
 const geo=new T.LatheGeometry(Array.from({length:10},(_,i)=>new T.Vector2(i*.62,i*i*.023)),32)
 const surface=new T.Mesh(geo,new T.MeshLambertMaterial({color:0xc2d0d6,side:T.DoubleSide,flatShading:true}));dish.add(surface)
 for(let j=0;j<16;j++){
  const a=j*PI/8,x=5.56*cos(a),z=5.56*sin(a)
  rod(dish,[0,-.17,0],[x,1.79,z],.081,dark)
  if(j%4===0)rod(dish,[x,1.85,z],[0,4.3,0],.09,dark)
 }
 piece(dish,0,4.4,0,.91,.85,.91,rust,cylinder)
 return mast
}
function camp(root){
 const tent=group(root,-3.3,0,-1.7)
 tent.rotation.y=.53
 piece(tent,0,.52,0,3.2,1.95,2.92,0xc34c1b,wedge)
 piece(tent,0,.53,1.48,2.43,1.78,.05,brass,wedge)
 piece(tent,0,.37,1.525,1.71,1.22,.04,0x462e23,wedge)
 piece(tent,0,.044,1.71,1.66,.08,.54,0x67452a)
 rod(tent,[0,1.63,1.53],[0,1.23,1.53],.024,dark)
 const lampGlass=piece(tent,0,1.14,1.58,.15,.23,.15,brass,cylinder)
 lampGlass.material.emissive.set(0xffcc66)
 glow(0,1.16,1.7,1.63,1.54,0xffa023,.87,tent)
 for(let y of [.99,1.28])piece(tent,0,y,1.58,.21,.057,.21,dark,cylinder)
 for(const x of [-1,1]){
  for(const z of [-1.53,1.53])rod(tent,[0,1.68,z],[1.68*x,0,z],.059,dark)
  for(const z of [-1,1])rod(tent,[0,1.66,z*1.48],[x*2.18,.06,z*2.28],.017,brass)
  piece(tent,1.54*x,.032,0,.7,.26,3.57,snow,ball)
 }
 rod(tent,[0,1.68,-1.54],[0,1.68,1.54],.116,snow)
 for(let i=0;i<3;i++){
  const a=PI*2*i/3+.74
  rod(root,[cos(a)*.67,0,sin(a)*.67],[0,1.28,0],.059,brass)
 }
 piece(root,0,1.28,0,.45,.129,.45,dark,cylinder)
 piece(root,0,1.53,0,.42,.41,.42,rust)
 rod(root,[0,1.53,-.42],[0,1.53,.39],.27,dark)
 const lamp=piece(root,0,1.55,.406,.167,.167,.05,brass,ball)
 piece(root,1.32,.34,0,1.21,.68,.74,0x38625f)
 piece(root,1.32,.71,0,1.25,.12,.77,dark)
 piece(root,1.32,.82,0,1.26,.18,.81,snow,ball)
 for(let x of [.91,1.73])piece(root,x,.58,.38,.096,.27,.04,brass)
 rod(root,[2.32,0,-.53],[2.32,3.85,-.53],.09,dark)
 const flag=group(root,2.32,3.4,-.53)
 piece(flag,.58,0,0,1.16,.68,.04,rust)
 piece(flag,.27,0,0,.144,.696,.051,snow)
 return {tent,flag,lamp}
}
function outpost([id,q]){
 const root=group(scene,q.x,ground(q.x,q.z),q.z)
 const {tent,flag,lamp}=camp(root)
 const [x,z]=q.mark,y=ground(q.x+x,q.z+z)-root.position.y
 const landmark=group(root,x,y,z)
 landmark.rotation.y=azimuth(id)
 let mast
 if(id==='array')mast=observatory(landmark)
 else cliff(landmark,id==='glass')
 const target=group(landmark,0,0,5)
 rod(target,[0,-3,0],[0,5.5,0],.19,dark)
 for(let i=0;i<4;i++)piece(target,0,i+.69,0,.214,.45,.214,rust,cylinder)
 piece(target,0,5.11,0,1.13,1.13,.14,rust).rotation.z=PI/4
 const bulb=piece(target,0,5.14,.165,.49,.49,.23,brass,ball)
 bulb.material.emissive.set(0xff950b)
 const flare=glow(0,5.14,.31,4,4,0xffb032,.96,target)
 markers.push({id,root,target})
 return (s,p,t,wind)=>{
  const d=hypot(q.x-p.x,q.z-p.z)
  root.visible=d<110
  if(!root.visible)return
  tent.visible=s.traverse.aligned===id&&s.gear.tent
  flag.rotation.y=.3+.3*sin(t*(3+wind*5))
  flag.scale.x=.8+.14*cos(t*5)
  lamp.material.emissive.set(s.traverse.logs[id]?0x58ecc4:0xff9a32)
  if(mast)mast.rotation.y=.9*sin(t*.24)
  flare.material.opacity=.64+.35*sin(t*4)
 }
}
export function occupied(x,z,s){
 if(z> -204)return false
 return markers.some(({id,root})=>{
  const q=stations[id],dx=x-q.x,dz=z-q.z
  if(hypot(dx,dz)<.79||hypot(dx-1.32,dz)<.77||s.traverse.aligned===id&&hypot(dx+3.3,dz+1.7)<1.9)return true
  const a=azimuth(id),u=(dx-q.mark[0])*cos(a)-(dz-q.mark[1])*sin(a),v=(dz-q.mark[1])*cos(a)+(dx-q.mark[0])*sin(a)
  return Math.abs(v)<4&&Math.abs(u)<(id==='array'?3.4:12)&&!(id!=='array'&&Math.abs(u)<1.9)
 })
}
function ice(){
 const canvas=document.createElement('canvas');canvas.width=canvas.height=512
 const ctx=canvas.getContext('2d')
 const g=ctx.createRadialGradient(256,256,0,256,256,256)
 for(const [k,c] of [[0,'#1c344b'],[.56,'#29546c'],[.83,'#417487de'],[1,'#5589a000']])g.addColorStop(k,c)
 ctx.fillStyle=g;ctx.fillRect(0,0,512,512)
 for(let j=0;j<11;j++){
  let a=j*2.4,x=242,y=260
  ctx.beginPath();ctx.moveTo(x,y)
  for(let i=0;i<10;i++){
   const b=a+.49*sin(j*27+i*8)
   x+=cos(b)*26;y+=sin(b)*26
   ctx.lineTo(x,y)
   if(i%3===2){ctx.lineTo(x+cos(b+1)*45,y+sin(b+1)*45);ctx.moveTo(x,y)}
  }
  ctx.strokeStyle='#aed6e4ad';ctx.lineWidth=1+j%3;ctx.stroke()
 }
 const mat=new T.MeshLambertMaterial({map:new T.CanvasTexture(canvas),transparent:true,depthWrite:false})
 mat.map.colorSpace=T.SRGBColorSpace
 const patches=iceSpots.map(([x,z,r],i)=>{
  const obj=new T.Mesh(new T.PlaneGeometry(r*2,r*2),mat)
  obj.position.set(x,.068,z);obj.rotation.x=-PI/2;obj.rotation.z=i*1.64;scene.add(obj)
  return obj
 })
 return (s,p,t,w)=>{
  for(const o of patches)o.scale.setScalar(fractureScale(s))
  mat.opacity=.86+Math.min(.14,s.iceStress*.1)
 }
}
function flock(){
 const flock=group(scene),wings=[]
 const wing=new T.BufferGeometry()
 wing.setAttribute('position',new T.Float32BufferAttribute([0,0,0,.45,.06,.12,1,0,.46,.39,0,.43,0,0,.25],3))
 wing.setIndex([0,1,4,1,3,4,1,2,3])
 const feathers=new T.MeshBasicMaterial({side:T.DoubleSide,color:0x27323a})
 for(let i=0;i<9;i++){
  const j=Math.ceil(i/2),bird=group(flock,j*(i%2?2.16:-2.3),sin(i*7)*.81,j*2.22)
  piece(bird,0,0,0,.19,.16,1.1,0x25282b,ball)
  for(let side of [-1,1]){
   const w=new T.Mesh(wing,feathers);w.scale.x=side;bird.add(w);wings.push(w)
  }
 }
 let pass=-1,x,y,z
 return (s,p,t,w)=>{
  const travel=t%81
  if(pass!==Math.floor(t/81)){
   pass=Math.floor(t/81);x=p.x;y=p.y;z=p.z
  }
  flock.visible=travel<30&&w.wind<.4&&w.night<.6
  if(!flock.visible)return
  flock.position.set(x-49+travel*3.55,y+12+.25*sin(t*.68),z-23-travel*.57);flock.rotation.y=-1.41
  wings.forEach((v,i)=>v.rotation.z=v.scale.x*(.13+.44*sin(t*6.8+Math.floor(i/2)*1.82)*max(0,min(1,1+sin(t*.91+Math.floor(i/2)*.026)*1.35))))
 }
}
export function alpine(){
 const posts=Object.entries(stations).map(outpost),lake=ice(),geese=flock()
 return (s,p,t,w)=>{
  for(const update of posts)update(s,p,t,w.wind)
  lake(s,p,t,w);geese(s,p,t,w)
 }
}
