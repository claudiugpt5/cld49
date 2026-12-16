import {registerTree,shrub} from './forest-detail.js'
import * as T from './node_modules/three/build/three.module.js'
import {routes,outer,forage,pathDist,ranges} from './valley.mjs'
import {edge,ridge,nearest} from './terrain.mjs'
const {sin,cos,abs,max,min,PI,hypot}=Math
const tiles=[],groves=new Map()
const cell=(x,z)=>Math.floor(x/9)+','+Math.floor(z/9)
export function blockedTree(x,z,r){
 for(const i of [-r,r])for(const j of [-r,r]){
  const list=groves.get(cell(x+i,z+j))
  if(list?.some(([u,v])=>(x-u)**2+(z-v)**2<r*r))return true
 }
 return false
}
export function forest(scene,woods,powder,noise,applyMelt,seasonal){
 let seed=4391
 const sample=()=>((seed=seed*16807%2147483647)/2147483647)
 const plane=new T.PlaneGeometry(),m=new T.Object3D()
 const snow=seasonal(new T.MeshLambertMaterial({vertexColors:true,map:powder}))
 const zones=[]
 for(const rows of [[-4,-3,-2,-1,0,1,2,3],[-5,-6,-7]]){
  for(let i=-4;i<4;i++)for(const j of rows)zones.push([i,j])
 }
 for(let i=4;i<7;i++)for(let j=-7;j<4;j++)zones.push([i,j])
 for(const [i,j] of zones){
  if(i>=-1&&i<=0&&j>=-1&&j<=0)continue
  // The added alpine tiles use a separate seed to preserve established trails.
  if(j===-5&&i<4)seed=71243+i
  const x=i*54+27,z=j*54+27,group=new T.Group()
  const geo=new T.PlaneGeometry(54,54,46,46).rotateX(-PI/2)
  const pos=geo.attributes.position,uv=geo.attributes.uv,colors=[]
  const trees=[]
  for(let n=0;n<94;n++){
   const u=x+54*(sample()-.5),v=z+54*(sample()-.5)
   if(ranges.some(r=>hypot(u-r.x,v-r.z)<13)||edge(u,v)<56||nearest(u,v)<10||pathDist(u,v,true)<5||noise(u*.037,v*.037)<.24)continue
   const h=(4+sample()*11)*(v< -220?.56:1)
   if(v< -200&&nearest(u,v)<26||pathDist(u,v)<5)continue
   if(u>211&&(u>325||u>308&&v> -39&&v<22||hypot(u-298,v-4)<13||hypot(u-317,v+25)<12||hypot(u-306,v-34)<10||abs(v-4)<5||abs(v-14)<6||abs(u-312)<3))continue
   if(abs(v-4)<4&&u>53)continue
   trees.push([u,ridge(u,v),v,h])
   const key=cell(u,v)
   if(!groves.has(key))groves.set(key,[])
   groves.get(key).push([u,v])
  }
  for(let n=0;n<pos.count;n++){
   const u=x+pos.getX(n),v=z+pos.getZ(n),d=pathDist(u,v)
   pos.setY(n,ridge(u,v)-.01)
   uv.setXY(n,u/108,v/108)
   let l=.85+.11*noise(u*.2,v*.2)
   if(u>282&&u<330){
    const contact=min(hypot(u-298,v-4)/5.7,hypot(u-306,v-34)/6.7,hypot(u-317,v+25)/6)
    l*=.31+.69*min(1,contact*contact)
   }
   if(u>290&&u<332&&(abs(v-14)<1.9||abs(u-312)<1.9&&v> -26&&v<35||abs(u-298)<1.6&&v>4&&v<14))l*=.68
   if(d<2.3)l*=.71+.1*(pathDist(u,v,true)<2.3?sample():noise(u,v))
   if(abs(d-1.22)<.29)l*=.81
   if(nearest(u,v)<4)l*=.62
   for(const [a,,b] of trees){
    const dd=(u-a-.55)**2+(v-b-.8)**2
    if(dd<9)l*=.52+.05*dd
   }
   colors.push(l*.86,l*.95,l)
  }
  applyMelt(geo,x,z)
  geo.setAttribute('color',new T.Float32BufferAttribute(colors,3));geo.computeVertexNormals()
  group.add(new T.Mesh(geo,snow))
  const conifers=new T.InstancedMesh(plane,woods[Math.abs(i+3*j)%3],trees.length*2)
  trees.forEach(([u,y,v,h],idx)=>{
   registerTree(u,y-.28,v,h)
   m.position.set(u-x,y+h*.5-.28,v-z);m.scale.set(h*.48,h,1)
   for(let f=0;f<2;f++){
    m.rotation.y=idx*1.7+f*PI/2;m.updateMatrix();conifers.setMatrixAt(2*idx+f,m.matrix)
   }
  })
  group.add(conifers);group.position.set(x,0,z);scene.add(group)
  tiles.push(group)
 }
}
export function tileRange(p,wind){
 const radius=152-wind*70
 for(const g of tiles)g.visible=(p.x-g.position.x)**2+(p.z-g.position.z)**2<radius*radius
}
const beams=[],spinners=[],lamps=[]
export function landmarks({part,beam,round,stone,cube,plain,lit,scene,ground,glow,texture}){
 for(const [id,p] of Object.entries(outer)){
  const {x,z,type}=p,y=ground(x,z)
  const block=(u,h,v,w,b,d,c,g=cube,mat=plain)=>part(x+u,y+h,z+v,w,b,d,c,g,mat)
  const post=(u,v,h,c)=>block(u,h/2,v,.21,h,.21,c)
  const red=0x9c4635,frost=0xd4e1f3,iron=0x35434a,oak=0x784c35
  const wall={mill:0xa38558,shop:0x9d4535,rail:0x764331,hut:0x5b7465,relay:0x35616b,base:0xb15b28}[type]
  const wide=type==='rail'?6:3.85
  for(const s of [-1,1]){
   post(s*wide,-2.36,3.8,iron);post(s*wide,1.9,3.8,iron)
   block(s*wide,1.8,-1.7,.2,3.6,1.53,wall)
   block(s*2.7,.83,-1.21,.94,1.68,1.1,oak)
   for(const h of [.23,1.45])block(s*2.7,h,-1.21,1,.1,1.2,iron)
   for(let j=0;j<3;j++)block(s*(1.15+j*.64),2.2,-2.2,.53,.88,.065,0xe89c52,cube,lit)
  }
  for(let j=0;j<16;j++)block(0,.12+j*.23,-2.43,wide*2,.224,.24,wall)
  block(0,3.61,0,wide*2+.8,.22,5.75,iron).rotation.x=.075
  block(0,3.85,0,wide*2+.95,.3,5.85,frost).rotation.x=.075
  block(0,3.29,1.98,wide*2,.36,.19,wall)
  block(0,.59,0,2.4,1.21,1.22,iron)
  block(0,1.24,0,2.5,.1,1.36,oak)
  for(const s of [-1,1])block(s*.62,.66,.63,1.08,.91,.05,wall)
  block(0,1.61,0,1.31,.63,.54,0x1c242c)
  block(-.24,1.67,.28,.59,.22,.02,0xffbc66,cube,lit)
  for(let j=0;j<3;j++)block(.17+j*.17,1.57,.31,.102,.064,.102,0xb0a994,round).rotation.x=PI/2
  block(0,2.95,1.9,.26,.41,.26,0xffd099,round,lit)
  // Weathered enamel station plates and porch bracing
  const enamel=texture(768,96,(ctx,w,h)=>{
   ctx.fillStyle=type==='relay'?'#21535a':'#503127';ctx.fillRect(0,0,w,h)
   ctx.strokeStyle='#d5b886';ctx.lineWidth=3;ctx.strokeRect(5,5,w-10,h-10)
   ctx.font='bold 54px sans-serif';ctx.textAlign='center';ctx.fillStyle='#ffedcd'
   ctx.fillText(p.name.toUpperCase().split('').join(' '),w/2,68,w-50)
   for(let j=0;j<550;j++){ctx.fillStyle='#f9ebce44';ctx.fillRect((j*617)%w,(j*j*17)%h,j%4,1)}
  })
  const plate=new T.Mesh(new T.PlaneGeometry(4.5,.5625),new T.MeshBasicMaterial({map:enamel}))
  plate.position.set(x,y+3.45,z+2.94);scene.add(plate)
  const porch=glow(x,y+2.92,z+2.1,2.1,2.1,0xff983a,.65);porch.material.fog=true
  for(const a of [-1,1]){
   beam(x+a*(wide-.53),y+2.69,z+1.93,1.66,.19,.15).rotation.z=a*-.74
   for(let k=0;k<8;k++){
    const u=a*(wide-.18+sin(k*3)*.51)
    block(u,.04,2.18+cos(k*2)*.53,1.41,.4+.29*sin(k*.63),1.25,frost,stone)
   }
  }
  for(let i=0;i<28;i++){
   const h=.09+.32*(.5+.5*sin(i*234))**3
   block((i/28-.5)*wide*2,3.55-h/2,2.9,.031,h,.041,0xc0d9eb)
  }
  if(type==='relay'||type==='base'){
   const pedestal=type==='base'?24:17
   for(const a of [-1,1])for(const b of [-1,1])post(5.8+a*.86,-4+b*.86,pedestal,red)
   for(let k=0;k<pedestal;k+=2){
    for(const a of [-1,1]){
     block(5.8,k+1,-4+a*.86,.115,2.66,.115,k%4?red:frost).rotation.z=k%4?.71:-.71
     block(5.8+a*.86,k+1,-4,.115,2.66,.115,k%4?red:frost).rotation.x=k%4?.71:-.71
    }
   }
   block(5.8,pedestal,-4,3.1,.2,3.1,iron)
   block(5.8,pedestal+1.6,-4,.14,3.2,.14,iron)
   for(let j=0;j<3;j++)block(5.8,pedestal+1+j*.68,-4,4-j*.65,.1,.1,frost)
   const light=new T.Mesh(stone,new T.MeshBasicMaterial({color:0xff4821}))
   light.scale.setScalar(.54);light.position.set(x+5.8,y+pedestal+3.46,z-4);scene.add(light);lamps.push({light,id})
   block(-5,1.42,-.8,1.4,2.9,1.4,iron,round)
   block(-5,2.9,-.8,1.61,.14,1.61,frost,round)
  }else if(type==='mill'){
   post(-5,-3,10,iron)
   const rotor=new T.Group()
   rotor.position.set(x-5,y+9,z-2.6)
   for(let k=0;k<6;k++){
    const a=k*PI/3
    part(sin(a)*2.1,cos(a)*2.1,0,.47,4,.09,k%2?red:frost,cube,plain,rotor).rotation.z=-a
   }
   scene.add(rotor);spinners.push(rotor)
  }else if(type==='rail'){
   for(let j=-9;j<=9;j++)block(j,.07,-.2,.29,.15,4,oak)
   for(const s of [-1,1]){
    block(0,.15,s*1.4,20,.14,.12,iron)
    for(let i=0;i<3;i++)block(s*(3+i),.55,1.49,1.02,.37,1.02,iron,round).rotation.x=PI/2
   }
  }else if(type==='shop'){
   for(let j=0;j<4;j++){
    block(-5,.61,j*1.11-2,.94,1.2,.94,red,round)
    block(-5,.8,j*1.11-2,.98,.14,.98,frost,round)
   }
   block(5.6,1.16,.5,1.2,2.35,.86,red)
   block(5.6,1.85,.94,.87,.49,.05,0xe3d9b8)
   block(5.6,2.42,.5,1.4,.15,1.07,frost)
  }else{
   block(-2.66,.55,.69,1.25,.84,2.2,oak)
   block(-2.66,1,.69,1.29,.17,2.31,0xb6553c)
   block(2.42,1.35,.64,1,.99,1,iron)
   block(2.42,2.8,.64,.34,4.4,.34,iron,round)
   block(2.42,1.32,1.15,.62,.48,.06,0xff8726,cube,lit)
  }
 }
 for(const r of routes){
  for(let j=11;j<r.len-8;j+=13){
   const x=r.x+(r.u*j+r.v*2.72)/r.len,z=r.z+(r.v*j-r.u*2.72)/r.len,y=ground(x,z)
   if(edge(x,z)<33)continue
   beam(x,y+.73,z,.118,1.6,.118)
   part(x,y+1.53,z,.149,.38,.149,0xeb682d)
   part(x,y+1.38,z,.15,.08,.15,0xffe6bf,cube,lit)
  }
 }
 for(const q of forage){
  const g=new T.Group();scene.add(g);g.position.set(q.x,ground(q.x,q.z),q.z)
  if(q.id==='log'){
   part(0,.23,0,.43,2.42,.43,0x63442b,round,plain,g).rotation.z=PI*.5
   part(0,.41,0,2.51,.19,.4,0xe7f4ff,stone,plain,g)
   part(0,.49,0,.11,.67,.11,0x533627,round,plain,g).rotation.z=.62
  }else shrub(g,q.id==='berry')
  beams.push(g)
 }
}
export function animateLandmarks(p,s,t,wind){
 for(const g of spinners){
  g.visible=g.position.distanceToSquared(p)<1e4
  g.rotation.z=t*.5+wind*2*sin(t)
 }
 lamps.forEach(({light,id})=>{
  const on=id==='station'?s.linked:s.relays[id]
  light.material.color.set(on?0x97ffcf:0xff4821)
  light.visible=on||sin(t*3)>.12
 })
 beams.forEach((g,i)=>g.visible=!(s.gathered[i]>s.min)&&g.position.distanceToSquared(p)<950)
}
