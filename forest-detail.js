import * as T from './node_modules/three/build/three.module.js'
import {weatherLight} from './optics.js'

// A separate random sequence keeps scenery detail independent of the playable map.
let seed=8307
const rand=()=>((seed=seed*16807%2147483647)/2147483647)
const {PI,sin,cos,hypot}=Math
const trees=[]
export const registerTree=(x,y,z,h)=>trees.push({x,y,z,h})

// Branch texture drawn from the trunk (left) to the tip (right). The two
// halves of the atlas are for sheltered needles and snow-laden branch tops.
function spray(){
 const image=document.createElement('canvas')
 image.width=1024;image.height=1024
 const c=image.getContext('2d')
 c.lineCap='round'
 function line(x,y,u,v,r,color){
  c.strokeStyle=color;c.lineWidth=r;c.beginPath();c.moveTo(x,y);c.lineTo(u,v);c.stroke()
 }
 for(let row=0;row<2;row++){
  const y0=256+512*row
  line(0,y0,954,y0,14,'#48382e')
  for(let i=0;i<80;i++){
   const k=i/80,x=k*910,y=y0+sin(k*11)*11+rand()*18-9
   const side=i%2?1:-1,length=(.36+rand()*.83)*(1-.82*k*k)
   const dx=length*(87+rand()*83),dy=side*length*143
   line(x,y,x+dx,y+dy,6,'#37463c')
   for(let j=0;j<20;j++){
    const u=j/20,ax=x+dx*u,ay=y+dy*u
    const l=length*(1.15-.65*u),tipX=ax+l*(35+rand()*49),tipY=ay+(rand()-.36)*83*l*side
    const green=['#112c2a','#244141','#375654','#496560'][i%4]
    line(ax,ay,tipX,tipY,9,green)
    for(let b=0;b<14;b++){
     const v=b/14,xx=ax+v*(tipX-ax),yy=ay+v*(tipY-ay)
     line(xx,yy,xx+(9+rand()*21)*l,yy+(rand()-.5)*53*l,2.7,b%3?green:'#688077')
    }
   }
   if(rand()<(row?.46:.91))continue
   const r=(12+rand()*26)*length
   for(let j=0;j<13;j++){
    const f=j/13,px=x+dx*f,py=y+dy*f
    const size=r*(1-f*.47)*(.76+rand()*.48)
    line(px,py,px+size,py+side*size*.48,size*1.35,'#90a9bb')
    line(px,py-5,px+size,py+side*size*.43-5,size*1.12,'#e1eaf2')
    line(px,py-9,px+size*.87,py+side*size*.4-9,size*.65,'#fbfcff')
   }
  }
 }
 const tex=new T.CanvasTexture(image)
 tex.colorSpace=T.SRGBColorSpace;tex.anisotropy=4
 return tex
}

function boughs(){
 const positions=[],uv=[],colors=[],indices=[]
 for(let i=0;i<106;i++){
  const t=i/106,a=2.4*i+rand()*.5
  const root=.115+.865*t+.037*rand()
  const length=(.134+.106*rand())*Math.pow(1-t,.72)+.012
  const width=length*(.23+rand()*.14),tilt=(rand()-.5)*1.25
  const drop=.03+.36*rand()-.38*t
  const frosted=rand()<.66?1:0,bright=.65+.35*rand()
  for(let j=0;j<=4;j++)for(let side=-1;side<=1;side++){
   const u=j/4,r=u*length,b=side*width
   const y=root-r*drop-.046*length*sin(PI*u)+b*tilt-Math.abs(b)*.5+.018*u*u
   positions.push(r*cos(a)-b*sin(a),y,r*sin(a)+b*cos(a))
   uv.push(u,(frosted+.5+.49*side)*.5)
   const v=bright*(.34+.67*u+.2*t)
   colors.push(v*.91,v*.98,v)
   if(j===0||side===-1)continue
   const n=positions.length/3-1
   indices.push(n-4,n-1,n,n-4,n,n-3)
  }
 }
 const geo=new T.BufferGeometry()
 for(const [key,data,size] of [['position',positions,3],['uv',uv,2],['color',colors,3]])
  geo.setAttribute(key,new T.Float32BufferAttribute(data,size))
 geo.setIndex(indices);geo.computeVertexNormals()
 return geo
}
export function localPines(scene,bark){
 const count=140,mat=new T.MeshLambertMaterial({map:spray(),vertexColors:true,side:T.DoubleSide,alphaTest:.39})
 mat.onBeforeCompile=shader=>{
  Object.assign(shader.uniforms,weatherLight)
  shader.vertexShader='uniform float windForce,seconds,loadSnow;\n'+shader.vertexShader.replace('#include <begin_vertex>',`#include <begin_vertex>
   float gust=sin(seconds*1.9+instanceMatrix[3].x*.53+position.y*4.);
   transformed.x+=position.y*position.y*gust*(.002+windForce*.018);
   transformed.y+=uv.x*uv.x*(.004*gust*(.24+windForce)-loadSnow*.013);
   transformed.x+=windForce*gust*.004*position.y;`)
  shader.fragmentShader=shader.fragmentShader.replace('#include <normal_fragment_begin>',`#include <normal_fragment_begin>
   normal=normalize(normal+mat3(viewMatrix)*vec3(0.,1.24,0.));`)
 }
 const crowns=new T.InstancedMesh(boughs(),mat,count)
 // The crossed pine cutouts also serve as lightweight shadow casters.
 crowns.userData.hasShadowProxy=true
 const stems=new T.InstancedMesh(new T.CylinderGeometry(.004,.019,1,9),new T.MeshLambertMaterial({map:bark,color:0x684433}),count)
 const obj=new T.Object3D()
 for(const group of [crowns,stems]){
  group.instanceMatrix.setUsage(T.DynamicDrawUsage);group.frustumCulled=false
  scene.add(group)
 }
 let cx=Infinity,cz=Infinity,previous=-1
 return (p,quality)=>{
  if(Math.abs(cx-p.x)+Math.abs(cz-p.z)<.75&&previous===quality)return
  cx=p.x;cz=p.z;previous=quality
  const radius=[0,24,32][quality]
  weatherLight.detailRange.value=radius
  let n=0
  if(radius)for(const {x,y,z,h} of trees){
   const dx=x-cx,dz=z-cz
   if(dx*dx+dz*dz>radius*radius)continue
   const k=Math.min(1,(radius-hypot(dx,dz))*.16)
   obj.rotation.y=x*3+z
   obj.position.set(x,y,z);obj.scale.set(h*k,h,h*k)
   obj.updateMatrix();crowns.setMatrixAt(n,obj.matrix)
   obj.position.y=y+h*.45;obj.updateMatrix();stems.setMatrixAt(n,obj.matrix)
   if(++n===count)break
  }
  for(const g of [crowns,stems]){
   g.count=n;g.visible=n>0;g.instanceMatrix.needsUpdate=true
  }
 }
}

// One instanced draw per patch. Keeping the patch under its forage group
// preserves gathering and regrowth without redrawing individual leaves.
const leafShape=new T.IcosahedronGeometry(.5,0)
const leafMaterial=new T.MeshLambertMaterial()
export function shrub(group,berries){
 const mesh=new T.InstancedMesh(leafShape,leafMaterial,280)
 const m=new T.Object3D(),color=new T.Color()
 let n=0
 function sprig(x,y,z,w,h,d,azimuth,lean,c){
  m.position.set(x,y,z);m.rotation.set(lean,azimuth,0,'YXZ');m.scale.set(w,h,d)
  m.updateMatrix();mesh.setMatrixAt(n,m.matrix);mesh.setColorAt(n++,color.set(c))
 }
 for(let i=0;i<16;i++){
  const a=i*2.4,r=.24+rand()*.45,y=1.09-.68*r+rand()*.19
  const x=r*sin(a),z=r*cos(a)
  sprig(x*.5,y*.43,z*.5,.05,hypot(r,y)*1.24,.05,a,Math.atan2(r,y),0x6a4834)
  for(let j=0;j<10;j++){
   const k=.48+.048*j,b=a+j*2.4
   sprig(x*k+.098*sin(b),y*k,z*k+.098*cos(b),.105,.075,.366,b,-.48-rand()*.52,
    [0x254735,0x426847,0x366257,0x577655][j%4])
  }
  sprig(x,y+.045,z,.31,.095,.34,a,.18,0xe4f1fa)
  if(berries)for(let j=0;j<5;j++){
   const b=j*2.4
   sprig(x+.072*sin(b),y-.066-.1*rand(),z+.072*cos(b),.093,.097,.097,a,0,j%2?0xa5121f:0xe33823)
  }
 }
 mesh.count=n;group.add(mesh)
}
