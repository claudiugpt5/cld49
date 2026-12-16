import * as T from './node_modules/three/build/three.module.js'
import {scene,ground,bark,powder,snowRevision} from './world.js'
import {weatherLight} from './optics.js'
import {group,piece,rod,ball,cylinder} from './animation.js'
import {stamps,maxStamps,markAlpha} from './winter.mjs'
import {tread} from './materials.js'
const {cos,sin,abs,PI,hypot}=Math
const widths=[.205,1.51,.144,.146,.33,.94,.197,.29]
const lengths=[.388,.94,.165,.178,.44,.44,.255,.32]
// One atlas and one draw for all prints. Forward on the atlas is +Z in the world.
function tracks(){
 const atlas=document.createElement('canvas')
 atlas.width=1024;atlas.height=128
 const ctx=atlas.getContext('2d')
 function oval(x,y,w,h,r=0){
  ctx.beginPath();ctx.ellipse(x,y,w,h,r,0,2*PI);ctx.fill()
 }
 for(let i=0;i<stamps.length;i++){
  ctx.save();ctx.translate(i*128,0);ctx.fillStyle='#fff'
  switch(stamps[i]){
   case 'boot':ctx.drawImage(tread.image,0,0,128,128);break
   case 'sled':
    for(const x of [13,111])ctx.fillRect(x,0,5,128)
    for(let j=0;j<128;j+=16)ctx.fillRect(38,j,52,10)
    break
   case 'hare':
    for(const d of [-1,1]){oval(64+d*27,37,12,28,d*.09);oval(64+d*11,91+d*7,8,12)}
    break
   case 'owl':
    for(const d of [-1,1]){
     for(let j=0;j<6;j++)oval(64+d*(26+6*j),74-6*j,2.4,22-j*1.6,d*.24)
     for(let j=-1;j<2;j++)oval(64+d*9+j*3,87,1.49,14,j*.18)
    }
    break
   case 'elk':
    for(const d of [-1,1]){oval(64+d*21,53,17,37,-d*.24);oval(64+d*26,106,7,9)}
    break
   default:{
    const count=i===7?5:4
    oval(64,78,i===3?25:32,count===5?32:22)
    for(let j=0;j<count;j++){
     const a=j-(count-1)*.5
     oval(64+a*21,29+a*a*6,9,13,-a*.17)
     oval(64+a*22,12+a*a*6,2,4,-a*.17)
    }
   }
  }
  ctx.restore()
 }
 const g=new T.BufferGeometry(),indices=[]
 const attr=(name,n)=>{const a=new T.BufferAttribute(new Float32Array(maxStamps*4*n),n);g.setAttribute(name,a);return a}
 const pos=attr('position',3),uv=attr('uv',2),rgba=attr('color',4)
 for(let i=0;i<maxStamps*4;i+=4)indices.push(i,i+1,i+2,i,i+2,i+3)
 g.setIndex(indices)
 const mat=new T.MeshBasicMaterial({map:new T.CanvasTexture(atlas),vertexColors:true,transparent:true,side:T.DoubleSide,depthWrite:false,polygonOffset:true,polygonOffsetFactor:-1,polygonOffsetUnits:-1})
 mat.forceSinglePass=true
 const mesh=new T.Mesh(g,mat);mesh.frustumCulled=false;scene.add(mesh)
 let last=null,buried=-1,ox=0,oz=0,previous='',cachedSnow=null
 return (s,p)=>{
  const w=s.winter,list=w.marks,bucket=Math.floor(w.burial*220),snow=snowRevision
  const key=s.settings.quality
  if(list.at(-1)===last&&previous===key&&cachedSnow===snow&&buried===bucket&&hypot(ox-p.x,oz-p.z)<8)return
  last=list.at(-1);previous=key;buried=bucket;ox=p.x;oz=p.z;cachedSnow=snow
  let n=0
  for(const stamp of list){
   const [kind,x,z,a]=stamp,i=stamps.indexOf(kind)
   if(hypot(x-ox,z-oz)>(s.settings.quality?48:30))continue
   const c=cos(a),b=sin(a),fade=markAlpha(w,stamp)
   for(let j=0;j<4;j++){
    const u=j===1||j===2?1:0,v=j<2?1:0
    const l=widths[i]*(u-.5),f=lengths[i]*(v-.5)
    const X=x+c*l+b*f,Z=z+c*f-b*l
    pos.setXYZ(n,X,ground(X,Z)+(i===1?.032:.019),Z)
    uv.setXY(n,(i+.01+.98*u)/8,v)
    rgba.setXYZW(n,.027,.063,.112,fade*(i===1?.43:.71))
    n++
   }
  }
  g.setDrawRange(0,n*1.5)
  pos.needsUpdate=uv.needsUpdate=rgba.needsUpdate=true
 }
}
function obstruction(){
 const down=group(scene),slide=group(scene)
 const trunk=piece(down,0,.39,0,.77,7.08,.77,0x76513a,cylinder)
 trunk.material.map=bark;trunk.rotation.z=PI*.5
 for(const sign of [-1,1]){
  piece(down,sign*3.55,.39,0,.65,.03,.65,0xb08351,cylinder).rotation.z=PI*.5
  piece(down,sign*3.57,.39,0,.45,.03,.45,0x86552c,cylinder).rotation.z=PI*.5
 }
 for(let i=0;i<12;i++){
  const x=i*.586-3.18
  rod(down,[x,.42,0],[x-.4,1.14+.27*sin(i*3),.67*cos(i*4)],.11,0x594537)
  piece(down,x,.697,0,1.05,.34,.73,0xdbe7ed,ball)
  piece(slide,x,.32,.25*cos(i*4),2.2,1.8+.75*cos(i*2),1.85,0xdce9ef,ball).rotation.x=.4*sin(i)
  piece(slide,x,.12,.87*cos(i),.87,.74,.98,0xb8cedd,ball)
 }
 return (r,p)=>{
  const active=r&&!r.warning&&hypot(r.x-p.x,r.z-p.z)<76
  down.visible=!!active&&r.kind==='tree';slide.visible=!!active&&r.kind==='slide'
  if(!active)return
  const obj=down.visible?down:slide,dx=3*cos(r.angle),dz=-3*sin(r.angle)
  obj.position.set(r.x,ground(r.x,r.z),r.z)
  obj.rotation.order='YXZ'
  obj.rotation.y=r.angle
  obj.rotation.z=Math.atan2(ground(r.x+dx,r.z+dz)-ground(r.x-dx,r.z-dz),6)
 }
}
export function snowfield(){
 const print=tracks(),damage=obstruction(),roof=group(scene)
 for(const sign of [-1,1]){
  const sheet=piece(roof,2.26*sign,5.03,-3.35,5.655,.12,10.98,0xeeeef1)
  sheet.rotation.z=-sign*.567;sheet.material.map=powder
  for(let j=0;j<10;j++)piece(roof,4.59*sign,3.54,j*1.13-8.42,.51,.28+.13*sin(j*12.23),1.67,0xd7e3ed,ball)
 }
 return (s,p,r)=>{
  weatherLight.loadSnow.value=s.winter.roof
  roof.position.y=-.17+.28*s.winter.roof
  roof.visible=abs(p.x)<72&&abs(p.z)<72&&s.winter.roof>.04
  print(s,p);damage(r,p)
 }
}
