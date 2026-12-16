import {supplyView} from './supplies.mjs'
import {makeGlove} from './gloves.mjs'
import {canine,legIndex} from './motion.mjs'
import {grid as roomGrid,roomAt} from './rooms.mjs'
import {depthAt,reserved} from './carpentry.mjs'
import {weatherLight} from './optics.js'
import {lakeIce,pennant,glazing,weathered,rug,blanket,landscape,splitWood,textile} from './materials.js'
import {localPines,registerTree} from './forest-detail.js'
import {alpineRock,enrichSky,illuminate,snowSurface,treeLight} from './atmosphere.js'
import {gait,stepWolf} from './wildlife.mjs'
import {coastGround} from './coast.mjs'
import {forest,landmarks,tileRange} from './wilderness.js'
import {edge,ridge,lane,approach} from './terrain.mjs'
import {ranges,outer} from './valley.mjs'
import {sites,clearing} from './sites.js'
import * as T from './node_modules/three/build/three.module.js'
export const scene=new T.Scene(), trunks=[], piles=[], boulders=[]
let seed=71
export function rand(){seed=seed*16807%2147483647;return seed/2147483647}
const {sin,cos,abs,min,max,PI,hypot}=Math
const TAU=2*PI, clamp=T.MathUtils.clamp
function texture(w,h,draw){
 const canvas=document.createElement('canvas')
 canvas.width=w;canvas.height=h
 draw(canvas.getContext('2d'),w,h)
 const t=new T.CanvasTexture(canvas)
 t.colorSpace=T.SRGBColorSpace
 return t
}
function grain(ctx,w,h,amount){
 const img=ctx.getImageData(0,0,w,h),d=img.data
 for(let i=0;i<d.length;i+=4){
  const n=(rand()-.5)*amount
  for(let k=0;k<3;k++)d[i+k]+=n
 }
 ctx.putImageData(img,0,0)
}
const bark=texture(512,128,(c,w,h)=>{
 c.fillStyle='#beab94';c.fillRect(0,0,w,h)
 for(let j=0;j<800;j++){
  const y=rand()*h,x=rand()*w
  c.strokeStyle=rand()<.55?'#371d1226':'#fff4d334'; c.lineWidth=.2+rand()*1.7
  c.beginPath();c.moveTo(x,y);c.quadraticCurveTo(x+65,y+rand()*6-3,x+20+rand()*230,y);c.stroke()
 }
 for(let j=0;j<6;j++){
  const x=rand()*w,y=rand()*h
  for(let r=1;r<7;r++){c.strokeStyle='#321a1144';c.beginPath();c.ellipse(x,y,r*3,r*.75,0,0,TAU);c.stroke()}
 }
 const g=c.createLinearGradient(0,0,0,h)
 for(const [k,v] of [[0,.5],[.12,.08],[.65,0],[1,.48]])g.addColorStop(k,'rgba(24,12,8,'+v+')')
 c.fillStyle=g;c.fillRect(0,0,w,h);grain(c,w,h,36)
})
bark.wrapS=bark.wrapT=T.RepeatWrapping;bark.repeat.x=2
const powder=texture(256,256,(c,w,h)=>{
 c.fillStyle='#ededed';c.fillRect(0,0,w,h);grain(c,w,h,32)
})
powder.wrapS=powder.wrapT=T.RepeatWrapping;powder.repeat.set(65,65)
const halo=texture(128,128,c=>{
 const g=c.createRadialGradient(64,64,0,64,64,64)
 for(const [r,v] of [[0,1],[.12,.7],[.46,.21],[1,0]])g.addColorStop(r,'rgba(255,255,255,'+v+')')
 c.fillStyle=g;c.fillRect(0,0,128,128)
})
export function glow(x,y,z,w,h,color,opacity,root=scene){
 const sprite=new T.Sprite(new T.SpriteMaterial({map:halo,color,opacity,depthWrite:false,blending:T.AdditiveBlending}))
 sprite.material.fog=false;sprite.position.set(x,y,z);sprite.scale.set(w,h,1);root.add(sprite);return sprite
}
const cube=new T.BoxGeometry(),stone=new T.IcosahedronGeometry(.5,1),round=new T.CylinderGeometry(.5,.5,1,12)
const frost=0xe6f2ff, timber=0x9b6849, peat=0x533b30
const batches=new Map(),plain=new T.MeshLambertMaterial(),grainMat=weathered(new T.MeshLambertMaterial({map:bark}))
function part(x,y,z,w,h,d,color,geo=cube,mat=plain,root=null){
 const m=new T.Object3D()
 m.position.set(x,y,z);m.scale.set(w,h,d)
 if(root){
  const obj=new T.Mesh(geo,mat.clone());obj.material.color.set(color);obj.position.copy(m.position);obj.scale.copy(m.scale);root.add(obj);return obj
 }
 const id=geo.id+'_'+mat.id
 if(!batches.has(id))batches.set(id,{geo,mat,list:[]})
 batches.get(id).list.push([m,new T.Color(color)])
 return m
}
const beam=(x,y,z,w,h,d,c=timber)=>part(x,y,z,w,h,d,c,cube,grainMat)
function light(x,y,z,c,v,d){
 const l=new T.PointLight(c,v,d);l.position.set(x,y,z);scene.add(l);return l
}
export const sun=new T.DirectionalLight(0xffdfce,1),air=new T.HemisphereLight(0xb9d7ff,0x75849c,1)
sun.position.set(-15,8,-9);scene.add(sun,sun.target,air)
const horizon=new T.Color(),nightSky=new T.Color(0x263e59)
scene.fog=new T.FogExp2(horizon,.026)
const sky=new T.Mesh(new T.SphereGeometry(160,32,24),new T.ShaderMaterial({
 side:T.BackSide,depthWrite:false,
 uniforms:{drift:{value:0},horizon:{value:horizon},night:{value:0},squall:{value:0}},
 vertexShader:`varying vec3 v;void main(){v=position;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`,
 fragmentShader:`varying vec3 v;uniform vec3 horizon,sun;uniform sampler2D skyField;uniform float night,squall,drift;
 void main(){
 vec3 n=normalize(v);
 float d=distance(n,sun);
 float moon=distance(n,normalize(vec3(.58,.47,-1.)));
 vec2 cell=floor(n.xy*276.);
 float stars=step(.998,fract(sin(dot(cell,vec2(13.13,15.43)))*49732.))*smoothstep(.15,.55,n.y);
 
 float dark=night*night;
 float daytime=smoothstep(-.06,.16,sun.y);
 vec3 top=mix(vec3(.016,.08,.2),vec3(.001,.004,.019),dark);
 float altitude=max(0.,n.y);
 vec3 col=mix(horizon,top,1.-exp(-altitude*4.45));
 float dusk=1.-smoothstep(.19,.62,sun.y);
 vec3 scatter=mix(vec3(.83,.88,1.),vec3(1.,.43,.166),dusk);
 col+=scatter*exp(-d*4.2)*daytime*(.45+dusk*.59);
 float disc=1.-smoothstep(.023,.026,d);
 col+=daytime*(vec3(3.6,2.4,1.35)*disc+vec3(1.,.66,.25)*2.64*exp(-d*17.));
 col+=dark*(stars*.38+vec3(.68,.81,1.)*(.25*exp(-moon*10.)+1.42*(1.-smoothstep(.021,.023,moon))));
 // Long bands of illuminated stratus, drifting at two speeds.
 vec2 q=n.xz/(altitude+.085)*vec2(.115,.24)+vec2(drift*.076,0.);
 float cloud=texture2D(skyField,q).r*.74+texture2D(skyField,q*3.1-drift*.038).r*.26;
 float edge=texture2D(skyField,q+vec2(.003,.007)).r;
 float cover=smoothstep(.45,.68,cloud)*smoothstep(.055,.24,altitude);
 vec3 cloudShade=mix(vec3(.26,.35,.49),vec3(.013,.029,.064),dark);
 cloudShade+=scatter*daytime*(.29+1.1*exp(-d*3.4))*(.82+2.55*(edge-cloud));
 col=mix(col,cloudShade,cover*.88);
 col=mix(col,horizon*(.96-.47*altitude+cloud*.18),squall);
 // Layers of thin rays sweep across the sky on clear nights.
 float clear=night*night*(1.-squall)*smoothstep(.07,.34,n.y);
 if(clear>.002){
  float u=n.x+.23*n.z;
  float fold=sin(u*6.+drift)+.39*sin(u*13.-drift*.7);
  float lower=.38+.108*fold+.043*sin(u*19.+fold+drift);
  float h=n.y-lower;
  float ray=u*84.+sin(8.*u+drift)*6.+2.*h+drift;
  float stream=.75+.14*sin(ray)+.09*sin(ray*2.7)+.05*sin(ray*7.);
  float glow=smoothstep(-.046,.029,h)*exp(-max(0.,h)*7.5);
  vec3 tint=mix(vec3(.016,.37,.22),vec3(.27,.071,.38),smoothstep(.03,.31,h));
  col+=clear*stream*tint*glow*(.71+.28*sin(9.*u+drift));
 }
 gl_FragColor=vec4(col,1.);
 #include <colorspace_fragment>
 }`
}))
enrichSky(sky.material)
scene.add(sky)
const grid=Float32Array.from({length:65536},rand)
function noise(x,z){
 const a=Math.floor(x),b=Math.floor(z),s=x-a,t=z-b,u=s*s*(3-2*s),v=t*t*(3-2*t)
 const at=(i,j)=>grid[(i&255)+256*(j&255)]
 return (1-v)*((1-u)*at(a,b)+u*at(a+1,b))+v*((1-u)*at(a,b+1)+u*at(a+1,b+1))
}
const backdrop=new T.Group();scene.add(backdrop)
// Irregular ridgelines beyond the forest
for(let k=0;k<2;k++){
 const vertices=[],colors=[],indices=[],n=640
 for(let i=0;i<=n;i++){
  const a=i/n*TAU,x=sin(a),z=-cos(a)
  const peak=4+k*6+noise(x*6,z*6+k*19)*19+noise(x*28,z*28)*6+rand()*2
  for(let j=0;j<=16;j++){
   let f=j/16,r=38+25*k+f*20+noise(x*45+f*5,z*45)*7
   vertices.push((r+48)*x,j===0?-38:peak*f*1.65-6,(r+48)*z)
   const l=(f>.68+rand()*.28?.83:.44)*(.9+.1*rand())
   colors.push(l*.85,l*.95,l)
   let b=17*i+j
   if(i*j)indices.push(b-18,b-1,b,b-18,b,b-17)
  }
 }
 const geo=new T.BufferGeometry()
 geo.setAttribute('position',new T.Float32BufferAttribute(vertices,3));geo.setAttribute('color',new T.Float32BufferAttribute(colors,3));geo.setIndex(indices);geo.computeVertexNormals()
 backdrop.add(new T.Mesh(geo,alpineRock(horizon,k)))
}
export {bark,powder}
const trail=(x,z)=>abs(x+.33*z+.32*sin(z*.7))
let foundations=[],northWorks=null
const smallRocks=[]
function graded(x,z,y){
 if(!foundations.length||x< -14||x>2||z< -14||z>0)return y
 let dist=3
 for(const q of foundations)dist=min(dist,max(abs(x-q.x),abs(z-q.z)))
 return y*clamp((dist-1.42)/.92,0,1)
}
let snowCells=null,roofed=false,surfaceDepth=0,lastSnow=null
export let snowRevision=0
function drift(x,z){
 const edgeFade=clamp((50-max(abs(x),abs(z)))*.21,0,1)
 if(!surfaceDepth||!edgeFade)return 0
 const yard=clamp((max(abs(x)-9,abs(z+3)-8))*.22,0,1)
 const shore=clamp((hypot(x+25,z+10)-8)*.6,0,1)
 const road=z>0?clamp((trail(x,z)-.48)*.7,.12,1):1
 return edgeFade*yard*shore*road*surfaceDepth*(.53+.47*noise(x*.16,z*.16))
}
export function ground(x,z){
 const base=naturalGround(x,z)+drift(x,z)
 return graded(x,z,snowCells&&abs(x)<26&&abs(z)<26?base+depthAt(snowCells,x,z):base)
}
function naturalGround(x,z){
 if(x>315)return coastGround(x,z,ridge(x,z))
 if(edge(x,z)>=54)return ridge(x,z)
 const f=clamp((54-edge(x,z))/12,0,1)*clamp(max(abs(x)-4.5,abs(z+4)-6),0,1)
 const hills=min(1.7,max(0,hypot(x,z)-10)*.15)
 const t=z>0?clamp((trail(x,z)-.58)*.6,0,1):1
 return (approach(x,z)?.45:1)*clamp(clearing(x,z)*.4,0,1)*f*(.035*noise(4*x,4*z)+t*(.09+.38*noise(.57*x,.57*z)+hills*noise(.11*x,.11*z)))
}
// Build needle clusters on drooping boughs, with patches of snow on their upper surfaces.
function pine(variant){
 return texture(512,1024,(c,w,h)=>{
  c.fillStyle='#372f30';c.beginPath();c.moveTo(244,h);c.lineTo(256,0);c.lineTo(268,h);c.fill()
  c.lineCap='round'
  function line(x,y,u,v,s,col){
   c.lineWidth=s;c.strokeStyle=col;c.beginPath();c.moveTo(x,y);c.lineTo(u,v);c.stroke()
  }
  for(let i=0;i<200;i++){
   const t=(200-i)/200,a=i*2.4,s=.15+.85*t**.75
   const len=(.56+rand()*.45)*214*s*(variant===1?.79:1)
   const dx=cos(a)*len,dy=(.1+rand()*.35)*len-19+sin(a)*len*.18
   const base=20+t*(variant===2?895:835)+rand()*12
   const bright=rand()*.33+sin(a)*.12+(1-t)*.16
   const ink=bright<.17?'#112330':bright<.36?'#233a42':'#344e53'
   line(256,base,256+dx,base+dy,4*s,ink)
   for(let j=0;j<20;j++){
    const u=j/20,x=256+dx*u,y=base+dy*u+sin(PI*u)*11*s
    const l=(.4+rand()*.65)*(1.2-u*.6)*s*49
    const ex=x+l*(rand()-.5+cos(a)*.85),ey=y+l*(rand()*.83+.08)-10
    line(x,y,ex,ey,9*s,ink)
    for(let b=0;b<9;b++){
     const v=b/9,xx=x+(ex-x)*v,yy=y+(ey-y)*v
     line(xx,yy,xx+(rand()-.5)*27*s,yy+rand()*22*s-4,s*2.2,ink)
    }
   }
   if(rand()<.24)continue
   const shade=clamp(Math.round(97+bright*175+rand()*28),84,224)
   for(let j=0;j<19;j++){
    const u=j/19,x=256+dx*u,y=base+dy*u+sin(PI*u)*11*s
    if(rand()<.15)continue
    const l=(.35+rand()*.8)*s
    line(x,y,x+cos(a)*18*l,y+(rand()*15-10)*l,15*l,'rgb('+shade+','+(shade+13)+','+(shade+19)+')')
    line(x,y-5*l,x+cos(a)*12*l,y-8*l,7*l,'rgb('+(shade+28)+','+(shade+38)+','+(shade+46)+')')
   }
  }
 })
}
const forms=[[],[],[]]
for(let j=0;j<860;j++){
 let x=rand()*112-56,z=rand()*112-56
 if(j<5)[x,z]=[[-10,9.5],[5.3,6.6],[-5.65,1],[6,-3],[-10.5,15]][j]
 if(clearing(x,z)<1||z<14&&z>-34&&abs(x+5.4+.25*(16-z))<2.1+(16-z)*.135||abs(x)<5.4&&z>-11&&z<5||z>0&&trail(x,z)<3||z>4&&z<18&&abs(x+3)<5.3||trunks.some(([u,v])=>(x-u)**2+(z-v)**2<2.8))continue
 const h=j<5?11:4+rand()*13
 trunks.push([x,z])
 forms[j%3].push([x,ground(x,z)-.1,z,h])
}
const liftTrail=(x,z)=>abs(z-14.75+.3*x)
const openPatch=(x,z)=>reserved(x,z,.65)||x>1&&x<34&&liftTrail(x,z)<2.45||x>=34&&abs(z-4)<4||hypot(x-34,z-4)<8||approach(x,z)||ranges.some(q=>hypot(x-q.x,z-q.z)<13)||hypot(x+9,z-8)<2.2
for(let i=trunks.length-1;i>=0;i--)if(openPatch(...trunks[i]))trunks.splice(i,1)
const woods=forms.map((trees,k)=>{
 trees=trees.filter(([x,,z])=>!openPatch(x,z))
 const mat=new T.MeshBasicMaterial({map:pine(k),alphaTest:.39,side:T.DoubleSide,color:0xbbcde0})
 const forest=new T.InstancedMesh(new T.PlaneGeometry(),mat,trees.length*2)
 const m=new T.Object3D()
 trees.forEach(([x,y,z,h],i)=>{
  registerTree(x,y,z,h)
  m.position.set(x,y+h/2,z);m.scale.set(h*.49,h,1)
  for(let j=0;j<2;j++){
   m.rotation.y=(j-.5)*1.57+.5*sin(i)
   m.updateMatrix();forest.setMatrixAt(i*2+j,m.matrix)
  }
 })
 scene.add(forest);return treeLight(mat)
})
// Store melt patterns per vertex so each season costs one uniform change.
const thaw={value:0}
function applyMelt(geo,x,z){
 const pos=geo.attributes.position,cover=[]
 for(let i=0;i<pos.count;i++){
  const u=x+pos.getX(i),v=z+pos.getZ(i)
  const patch=noise(u*.092,v*.092)*.76+noise(u*.57,v*.57)*.33
  const elevation=clamp(1-pos.getY(i)*.032,0,1)
  cover.push(hypot(u+25,v+10)<8.6?0:patch*elevation)
 }
 geo.setAttribute('cover',new T.Float32BufferAttribute(cover,1))
}
function seasonal(mat){
 mat.onBeforeCompile=shader=>{
  snowSurface(shader)
  shader.uniforms.melt=thaw
  shader.vertexShader='attribute float cover; uniform float melt;\n'+shader.vertexShader.replace('#include <color_vertex>',`#include <color_vertex>
   float moss=smoothstep(.86,1.04,cover+melt)*step(.01,melt);
   vColor.rgb*=mix(vec3(1.),vec3(.29,.32,.135),moss);`)
 }
 return mat
}
forest(scene,woods,powder,noise,applyMelt,seasonal)
export const growPines=localPines(scene,bark)
const terrain=new T.PlaneGeometry(108,108,220,220).rotateX(-PI/2)
const pos=terrain.attributes.position,colors=[]
for(let i=0;i<pos.count;i++){
 const x=pos.getX(i),z=pos.getZ(i),t=trail(x,z)
 pos.setY(i,ground(x,z)-.01)
 const ao=clamp(max(abs(x)-4,abs(z+4)-4)*.35,0,1)
 let l=(.66+.3*noise(x*.42,z*.42)+.05*rand())*(.31+.69*ao)
 if(z>1&&t<.84+rand()*.24)l*=.71+rand()*.18
 if(lane(x,z)||x>1&&x<34&&liftTrail(x,z)<.83)l*=.77
 colors.push(l*.86,l*.95,l)
}
applyMelt(terrain,0,0)
terrain.setAttribute('color',new T.Float32BufferAttribute(colors,3));terrain.computeVertexNormals()
// Ground contact and long dusk shadows are painted once, keeping the mobile renderer single pass.
let soil
const occlusion=texture(2048,2048,(c,w,h)=>{
 c.fillStyle='white';c.fillRect(0,0,w,h)
 c.translate(w/2,h/2);c.scale(w/108,h/108);soil=c
})
occlusion.colorSpace=T.NoColorSpace
const snowMat=seasonal(new T.MeshLambertMaterial({vertexColors:true,map:powder,aoMap:occlusion}))
scene.add(new T.Mesh(terrain,snowMat))
const initialSnow=pos.array.slice()
export function settleSnow(s){
 const w=s.works,depth=Math.round((s.winter.powder-.07)*50)/50
 if(lastSnow===w.snow&&depth===surfaceDepth)return
 surfaceDepth=depth;lastSnow=w.snow
 terrainEdits(w)
}
export function terrainEdits(w){
 northWorks=w
 foundations=Object.keys(w.plan.tiles).map(k=>roomGrid[k])
 for(const {rock,x,z} of smallRocks)rock.visible=foundations.every(q=>abs(q.x-x)>1.43||abs(q.z-z)>1.43)
 // Keep the firewood pile and its respawn identity when the lot expands.
 const stack=piles[6]
 if(stack){
  const x=w.plan.tiles.A1?-14:-12
  stack.position.set(x,ground(x,-11)-.06,-11)
 }
 snowRevision++
 snowCells=Object.keys(w.snow).length?w.snow:null
 const tint=terrain.attributes.color
 for(let j=8;j<=212;j++)for(let i=8;i<=212;i++){
  const n=j*221+i,x=pos.getX(n),z=pos.getZ(n)
  const d=snowCells&&abs(x)<26&&abs(z)<26?depthAt(snowCells,x,z):0
  pos.setY(n,graded(x,z,initialSnow[n*3+1]+d+drift(x,z)))
  const c=1+Math.min(0,d)*1.48
  tint.setXYZ(n,colors[n*3]*c,colors[n*3+1]*c,colors[n*3+2]*c)
 }
 pos.needsUpdate=tint.needsUpdate=true
 terrain.computeVertexNormals()
}

function shadow(x,z,w,d,a,rotation=0){
 soil.save();soil.translate(x,z);soil.rotate(rotation);soil.scale(w,d)
 const g=soil.createRadialGradient(0,0,0,0,0,1)
 g.addColorStop(0,'rgba(0,0,0,'+a+')');g.addColorStop(.54,'rgba(0,0,0,'+(a*.43)+')');g.addColorStop(1,'rgba(0,0,0,0)')
 soil.fillStyle=g;soil.fillRect(-1,-1,2,2);soil.restore()
}
const shadowMat=new T.MeshBasicMaterial({map:halo,color:0x10213b,transparent:true,opacity:.65,depthWrite:false})
const flat=new T.PlaneGeometry().rotateX(-PI/2)
// Ground the small moving actors even on sloping trails.
export function contact(root,width,length){
 const mesh=new T.Mesh(flat,shadowMat)
 mesh.scale.set(width,1,length);mesh.position.y=.045
 root.add(mesh)
 const up=new T.Vector3(0,1,0),n=new T.Vector3()
 return ()=>{
  const {x,z}=root.position
  n.set(ground(x-.24,z)-ground(x+.24,z),.48,ground(x,z-.24)-ground(x,z+.24)).normalize()
  mesh.quaternion.setFromUnitVectors(up,n.applyAxisAngle(up,-root.rotation.y))
 }
}
function shade(x,y,z,w,d,root){part(x,y,z,w,1,d,0x243450,flat,shadowMat,root)}
shadow(34,4,5.75,5.51,.91)
for(const [x,z] of trunks){
 if(abs(x)>30||abs(z)>30)continue
 let y=ground(x,z)
 shadow(x,z,2.4,2.4,.74);shadow(x+1.6,z+3.1,1.4,6,.14,-.48)
 part(x,y,z,1.9,.72,1.8,frost,stone)
}
for(let j=0;j<150;j++){
 let x=rand()*45-23,z=rand()*44-22
 if(clearing(x,z)<1||abs(x)<4.6&&z>-10&&z<3||trail(x,z)<1.9)continue
 let y=ground(x,z),r=.3+rand()*1.8
 if(openPatch(x,z))continue
 shadow(x,z,r*.89,r*.89,.82);shadow(x+.44*r,z+.75*r,r*.69,r*1.4,.13,-.51)
 if(r>1)boulders.push([x,z,.44*r])
 let rock=null
 if(x>-13&&x<1&&z< -1&&z> -13&&r<=1){
  rock=new T.Group();scene.add(rock);smallRocks.push({rock,x,z})
 }
 part(x,y-.05*r,z,r,.74*r,r*.83,0x474952,stone,plain,rock).rotation.y=x
 part(x,y+.18*r,z,r*1.03,.47*r,r*.88,frost,stone,plain,rock).rotation.set(.08*sin(z),x,.09*cos(x))
}
for(let j=0;j<175;j++){
 const z=rand()*25-6,x=rand()*28-14
 if(abs(x)<4.3&&z<2||trail(x,z)<1.12)continue
 for(let k=0;k<16;k++){
  const h=.12+rand()*.38
  const blade=part(x+rand()*.16,ground(x,z)+h*.32,z+rand()*.14,.006,h,.006,rand()<.4?0x99805b:0x49392b)
  blade.rotation.z=rand()*1.15-.48;blade.rotation.x=rand()-.5
 }
}
// Split rail fence following the edge of the trail
for(let j=0;j<6;j++){
 const x=3.45-.29*j,z=2.7+j*2.35,y=ground(x,z)
 shadow(x+.38,z+.69,.21,1.37,.47,-.5)
 beam(x,y+.55,z,.2,1.35,.2,peat)
 part(x,y+1.23,z,.32,.16,.34,frost,stone)
 if(j===4)break
 const dy=ground(x-.29,z+2.35)-y
 for(let h of [.4,.94]){
  const rail=beam(x-.24,y+h+dy/2,z+1.18,2.52,.14,.12)
  rail.rotation.set(0,1.448,-Math.atan2(dy,2.35),'YXZ')
  part(x-.24,y+h+.09+dy/2,z+1.18,2.48,.06,.15,frost).rotation.copy(rail.rotation)
 }
}
for(let j=0;j<30;j++){
 const z=1.8+j*.56,x=-z*.33-.32*sin(z*.7)+(j%2?.13:-.13)
 shadow(x,z,.136,.266,.52,-.32)
 shadow(x+.04,z-.12,.13,.115,.39,-.32)
}
shadow(0,1.4,6,2.25,.84)
for(let i=0;i<11;i++)shadow(i*.14,2+i*.24,4.7,1.53,.1)
// Timber shell and covered porch
const westPanel=new T.Group()
scene.add(westPanel)
export function openWing(w){
 westPanel.visible=!w.floor
 roofed=!!w.roof
}
for(let j=0;j<36;j++)beam(0,.1,-7.95+j*.27,8.36,.18,.264,j%3?timber:0x805034)
for(let j=0;j<14;j++){
 const y=.32+j*.226,c=new T.Color(timber).multiplyScalar(.69+rand()*.45)
 beam(0,y,-8,8.46,.225,.36,c)
 for(let s of [-1,1]){
  if(s<0&&j<10){
   beam(-4,y,-5.7,5.15,.225,.34,c).rotation.y=PI/2
   beam(-4,y,-.55,1.65,.225,.34,c).rotation.y=PI/2
   part(-4,y,-2.25,1.75,.225,.34,c,cube,grainMat,westPanel).rotation.y=PI/2
  }else beam(s*4,y,-4,8.55,.225,.34,c).rotation.y=PI/2
  beam(s*2.52,y,0,3.54,.225,.34,c)
 }
 if(j>=10)beam(0,y,0,1.52,.23,.34,c)
}
for(let j=0;j<12;j++){
 for(let z of [0,-8])beam(0,3.48+j*.21,z,8.05-j*.664,.21,.26)
}
const lit=new T.MeshBasicMaterial()
// Some snow hangs over the eaves. Use a separate deterministic pattern so
// the pre-existing procedural map and forage positions never move.
for(const s of [-1,1]){
 for(let j=0;j<26;j++){
  const u=j*.174
  part(u*s,6.17-u*.636+.025*sin(j*3),2.08,.56,.27+.085*sin(j*4),.37,frost,stone).rotation.z=-s*.567
 }
 for(const v of [-1,1]){
  const x=s*2.48+v*1.04
  for(let j=0;j<4;j++)beam(x,1.22+j*.38,.246,.31,.361,.071,0x405453)
  beam(x,1.79,.312,.058,1.51,.069,peat).rotation.z=-v*.128
  for(const h of [1.32,2.24])beam(x,h,.34,.36,.065,.037,0x25231c)
  for(const h of [1.04,2.64])part(s*2.48,h+.066,.287,1.95,.126,.31,frost,stone)
 }
 for(let j=0;j<4;j++){
  const h=3.68+j*.14
  beam(s*(1.04+j*.127),h,.18,.062,.77,.081,peat).rotation.z=-s*.57
 }
 for(const h of [.46,2.69]){
  beam(s*3.84,h,1.48,.29,.135,.29,0x282320)
  part(s*3.84,h,1.64,.044,.044,.026,0xca9f73,stone)
 }
}
beam(0,3.55,1.76,1.16,.65,.1,peat)
for(const s of [-1,1])beam(s*.17,3.58,1.825,.57,.047,.026,0xe3c7a2).rotation.z=-s*.76
beam(0,3.375,1.83,.62,.042,.024,0xf2bc69)
part(0,3.69,1.83,.085,.085,.026,0xffcb71,stone,lit)
for(const x of [-2.4,2.4]){
 for(const i of [-1,1])beam(x+i*.23,4.23,.177,.097,1.34,.097,peat).rotation.z=-Math.sign(x)*.568
}

function lantern(x,y,z){
 part(x,y,z,.135,.3,.135,0xffecb2,round,lit)
 for(const s of [-1,1]){
  part(x,y+.166*s,z,.22,.07,.22,0x211c1a,round)
  part(x+.078*s,y,z,.018,.32,.018,0x1b1716)
 }
 part(x,y+.23,z,.11,.08,.11,peat,round)
 glow(x,y,z+.09,1.6,1.7,0xff9a32,.5)
 light(x,y,z+.19,0xffa347,7.3,5.3)
}
for(const s of [-1,1]){
 const angle=-s*.567
 beam(2.26*s,4.48,-3.35,5.55,.28,10.8,peat).rotation.z=angle
 part(2.26*s,4.78,-3.35,5.6,.38,10.95,frost).rotation.z=angle
 beam(2.26*s,4.48,2.1,5.55,.35,.19).rotation.z=angle
 beam(3.84*s,1.8,1.48,.24,3.45,.24,peat)
 beam(2.94*s,2.86,1.5,2.1,.19,.16).rotation.z=-s*.68
 beam(2.7*s,1.02,1.5,2.3,.14,.19)
 part(2.7*s,1.12,1.5,2.28,.08,.21,frost)
 for(let i=0;i<7;i++)beam(s*(1.68+.333*i),.6,1.5,.087,.8,.087,peat)
 beam(s*.82,1.46,.18,.17,2.57,.2,peat)
 for(let i=0;i<39;i++){
  const a=rand()*4.52,h=.06+rand()**3*.47
  part(a*s,5.89-a*.636-h*.5,2.237,.054,h,.059,0xd2e5eb,newIce()).rotation.z=PI
 }
 for(const side of [-1,1]){
  const x=s*2.48,z=side*.205
  beam(x,1.8,z,1.72,1.59,.08,peat)
  for(let u of [-1,0,1])for(let v of [-1,1]){
   part(x+u*.48,1.8+.336*v,z+side*.046,.438,.625,.025,v===1?0xffebbd:0xf9bd89,cube,glazing)
  }
  beam(x,1.03,z,1.92,.1,.4)
  beam(x,2.61,z,1.88,.12,.27)
  glow(x,1.85,z+side*.18,3.35,3.2,0xff8a26,.55)
 }
 light(s*2.5,1.55,1.32,0xffa653,10.8,6.9)
 for(let i=0;i<12;i++){
  part(s*(1.8+rand()*2.9),.09,1.9+rand()*.32,1.35,.27+rand()*.46,.95,frost,stone)
 }
}
var icicle
function newIce(){return icicle??=new T.ConeGeometry(.5,1,6)}
beam(0,3.4,1.5,8.5,.24,.26,peat)
beam(0,2.57,.16,1.96,.21,.22)
beam(0,4.56,.18,.19,2.43,.2,peat)
beam(0,.064,1.88,2.8,.12,.42)
lantern(-1.18,1.93,.44)
const door=new T.Group();scene.add(door);door.position.set(-.75,.19,0)
for(let j=0;j<8;j++)part(.095+j*.187,1.145,0,.184,2.3,.093,0x966240,cube,grainMat,door)
for(let s of [-1,1]){
 for(let y of [.29,1.97])part(.46,y,s*.055,.9,.09,.028,0x221f1c,cube,plain,door)
 part(1.31,1.08,s*.087,.14,.14,.14,0xe29d49,stone,plain,door)
}
export function doorAngle(a){door.rotation.y=a*1.53}
const masonry=0xb3a99a
const brick=weathered(new T.MeshLambertMaterial({map:texture(256,128,(c,w,h)=>{
 const g=c.createLinearGradient(0,0,0,h)
 for(const [a,col] of [[0,'#44403e'],[.065,'#f3eddf'],[.12,'#c7c0ba'],[.9,'#ada79f'],[1,'#52483f']])g.addColorStop(a,col)
 c.fillStyle=g;c.fillRect(0,0,w,h)
 for(let i=0;i<1200;i++){
  const x=i%40,y=Math.floor(i/40)
  c.fillStyle='rgba(20,18,16,'+noise(43+x/6,15+y/6)*.36+')';c.fillRect(x*6.4,y*4.27,6.6,4.4)
 }
 // Texture jitter is independent of the scene seed.
 const saved=seed;grain(c,w,h,78);seed=saved
})}))
for(let j=0;j<30;j++){
 const w=j<10?2.54:max(.97,2.54-(j-10)*.34)
 for(let k=0;k<3;k++){
  if(j<7&&j>0&&k===1)continue
  const side=j<7&&j>0
  part(side?(k-1)*1.025:(k-1)*w/3,.31+j*.238,-7.46,side?.49:w/3-.01,.232,1.12+rand()*.1,new T.Color(masonry).multiplyScalar(.72+rand()*.53),cube,brick)
 }
}
part(0,7.44,-7.46,1.19,.18,1.43,frost)
part(0,1.08,-7.66,1.72,1.51,.16,0x0e0c0c)
part(0,.27,-6.79,2.98,.2,1.36,masonry,cube,brick)
beam(0,2.03,-6.76,3.04,.21,.51,peat)
lantern(1.1,2.35,-6.69)
for(let j=0;j<5;j++)beam(0,3.44,-j*1.75,8,.27,.25,peat)
for(let s of [-1,1]){
 beam(-3.04,.58,-4.95+s*1.48,1.59,.84,.12)
 beam(-3.04+s*.73,.43,-4.95,.1,.53,2.92)
}
part(-3,.66,-4.95,1.49,.21,2.9,0xc0ad99)
part(-3,.8,-4.58,1.52,.17,2.16,0xffffff,cube,blanket)
part(-3,.926,-5.49,1.54,.114,.34,0xe2ddd1,cube,blanket).rotation.x=.075
part(-3,.88,-6.05,1.16,.31,.64,0xded5bf,stone)
beam(3.03,1,-4.8,1.55,.15,3.3)
for(let s of [-1,1])for(let t of [-1,1])beam(3.03+s*.65,.58,-4.8+t*1.4,.15,.93,.15)
for(let j=0;j<4;j++)beam(3.45,1.13+.113*j,-5.7,.74,.1,.54,j%2?peat:0x53463f).rotation.y=rand()*.45
lantern(2.7,1.28,-4.52)
part(0,.202,-4,3.14,.015,3.45,0xffffff,cube,rug)
// A small alpine print, drying hooks, cookware and a trimmed weaving.
beam(-2.51,2.08,-7.75,1.95,1.23,.14,peat)
part(-2.51,2.08,-7.659,1.82,1.1,.044,0xf8e5c4)
part(-2.51,2.08,-7.618,1.66,.96,.04,0xffffff,cube,landscape)
beam(2.58,2.58,-7.74,2.11,.12,.19,peat)
for(let i=0;i<3;i++){
 const x=1.94+i*.59,r=[.42,.51,.36][i],y=1.85+sin(i*4.8)*.16
 part(x,2.51,-7.59,.05,.05,.22,0x473632)
 part(x,(2.51+y)/2,-7.56,.058,2.51-y,.048,0x271c19)
 part(x,y,-7.54,r,.115,r,i===1?0x35312e:0xaf6336,round).rotation.x=PI/2
 part(x,y,-7.48,r*.81,.017,r*.81,i===1?0x242529:0x764027,round).rotation.x=PI/2
}
for(let j=0;j<7;j++){
 const x=2.44+j*.137
 beam(x,2.93,-7.67,.113,.52+.085*cos(j*22),.29,[0x614736,0x475850,0x763528][j%3])
 part(x,3.05,-7.514,.112,.019,.012,0xf0b961)
}
beam(2.58,2.63,-7.66,2.26,.084,.41)
for(let i=0;i<34;i++)for(const s of [-1,1]){
 part((i-16.5)*.09,.209,-4+s*1.761,.046,.006,.094+.028*sin(14*i),0xd6ac75)
}
for(const s of [-1,1])for(let i=0;i<3;i++){
 const h=1.64+i*.07
 part(s*(.55+i*.088),2.141+h*.056,-6.69,.097,.142+.047*cos(i*24),.108,0xc7996b,round)
}
for(let i=0;i<3;i++){
 beam(2.86,1.09+i*.013,-4.41,.84,.012,.59,0xd3c099).rotation.y=.11*sin(i*3.6)
}
for(let j=0;j<5;j++){
 const x=2.48+j*.074
 part(x,1.181,-4.13,.027,.022,.38,j%2?0xa9522b:0x61362b,round).rotation.set(1.58,j*.12,.06)
}
const endgrain=new T.MeshLambertMaterial({map:texture(128,128,(c,w,h)=>{
 c.fillStyle='#ffe2be';c.fillRect(0,0,w,h)
 for(let r=2;r<68;r+=1.2+rand()*2){
  c.strokeStyle='rgba(52,29,18,'+(.08+rand()*.42)+')';c.lineWidth=.5+rand()
  c.beginPath();c.ellipse(60,63,r,r*.96,.22,0,TAU);c.stroke()
 }
 for(let i=0;i<6;i++){
  const a=rand()*TAU,r=rand()*39+19
  c.strokeStyle='#421c13ac';c.beginPath();c.moveTo(64+r*cos(a),64+r*sin(a));c.lineTo(64+65*cos(a),64+65*sin(a));c.stroke()
 }
 grain(c,w,h,47)
})})
function log(x,y,z,len,r,root){
 part(x,y,z,2*r,len,2*r,0xb1805f,round,splitWood,root).rotation.z=PI/2
 for(let s of [-1,1])part(x+s*len*.5,y,z,r*1.76,.012,r*1.76,0xd9a97b,round,endgrain,root).rotation.set(x*17+z*13,0,PI/2)
}
for(let i=0;i<3;i++)log(0,.49+(i===2?.22:0),-6.78+i%2*.25,1.23,.135)
for(const side of [-1,1]){
 part(side*.47,.481,-6.46,.035,.28,.036,0x292321)
 part(side*.47,.58,-6.46,.084,.084,.084,0x352821,stone)
}
part(0,.433,-6.462,1.15,.048,.045,0x191719)
for(const [x,z] of [[-6,13.2],[1.24,5.47],[-4.4,2.6],[7,10],[-13,3],[9,-7],[-12,-11],[11,-4]]){
 const root=new T.Group();root.position.set(x,ground(x,z)-.06,z);root.rotation.y=x<0?-.79:.68;scene.add(root);piles.push(root)
 shade(0,.086,0,3.54,3.54,root)
 for(let i=0;i<4;i++)for(let j=0;j<4-i;j++){
  const y=.16+i*.25,b=(j-(3-i)*.5)*.303
  log(rand()*.17,y,b,1.24+rand()*.2,.146+rand()*.013,root)
  if(j===0||j===3-i)for(let k=0;k<4;k++){
   const off=i*11+j*7+k*3.67
   part(-.43+k*.33,y+.14+.013*cos(off),b,.48,.082+.051*sin(off),.256,frost,stone,plain,root).rotation.y=.2*sin(off)
  }
 }
}
// Batch moveable firewood separately so gathering removes the complete stack.
for(const root of piles){
 const groups=new Map()
 for(const m of [...root.children]){
  const id=m.geometry.id+'_'+m.material.map?.id
  if(!groups.has(id))groups.set(id,[])
  groups.get(id).push(m);root.remove(m)
 }
 for(const items of groups.values()){
  const mat=items[0].material.clone();mat.color.set(0xffffff)
  const group=new T.InstancedMesh(items[0].geometry,mat,items.length)
  items.forEach((m,i)=>{m.updateMatrix();group.setMatrixAt(i,m.matrix);group.setColorAt(i,m.material.color)})
  root.add(group)
 }
}
const flutter=pennant(scene,sites.lake.x+.8,sites.lake.z,weatherLight)
// North and south supply shelters open towards the trail.
for(const [id,{x,z}] of Object.entries(sites)){
 if(id==='lake'){
  part(x,.032,z,16.3,.062,15.2,0x7094a9,round,lakeIce(horizon,weatherLight))
  part(x,.073,z,.89,.036,.89,0x192f3b,round)
  for(let i=0;i<34;i++){
   const a=i/34*TAU
   part(x+7.82*cos(a),.02,z+7.25*sin(a),2.4,.42+sin(i)*.27,2.1,frost,stone)
  }
  beam(x+.8,1.3,z,.065,2.6,.065)
  for(const h of [.134,.415])part(x-1,h,z,.611,.041,.611,0x293740,round)
  for(const h of [2.15,2.49])part(x+.8,h,z,.094,.052,.094,0xd5a36d,round)
  part(x+.8,2.605,z,.11,.08,.11,frost,stone)
  part(x-1,.27,z,.59,.56,.59,0x57483c,round)
  part(x-1,.56,z,.62,.045,.62,0x96815e,round)
  continue
 }
 const ranger=id==='post',wall=ranger?0x517672:0xad6143
 for(const sign of [-1,1]){
  for(const end of [-1,1])beam(x+sign*2.35,1.62,z+end*1.98,.24,3.35,.24)
  for(let j=0;j<12;j++)beam(x+sign*2.34,.14+j*.26,z-1,2.15,.252,.18,wall).rotation.y=Math.PI/2
 }
 for(let j=0;j<12;j++)beam(x,.14+j*.26,z-2.1,4.85,.252,.16,wall)
 for(let j=0;j<2;j++)part(x,3.31+j*.18,z,5.64,.18,4.92,j?frost:peat).rotation.x=.075
 beam(x,2.88,z+2,5,.3,.2)
 for(let i=0;i<4;i++)beam(x,.18+i*.235,z,1.83,.227,1.02,wall)
 beam(x,1.04,z,1.96,.14,1.1)
 for(let sign of [-1,1])part(x+sign*.69,.58,z+.53,.085,1.04,.05,0x23252a)
 part(x,.81,z+.56,.22,.21,.05,0xd5984a)
 part(x,1.43,z-1.92,1.75,1.36,.06,0xc0ad87)
 for(let i=0;i<4;i++)part(x-.6+.39*i,1.43,z-1.86,.31,.51,.04,0xe5dcc4).rotation.z=sin(i)*.16
 if(ranger){
  beam(x+2,5.8,z-1,.12,6.6,.12)
  for(let j=0;j<3;j++)part(x+2,8.77-j*.38,z-1,1.1+.36*j,.076,.085,0x3e4242)
  part(x+2,9.1,z-1,.14,.18,.14,0xff653e,round,lit)
  glow(x+2,9.2,z-1,.95,.95,0xff4332,.82)
 }else{
  for(let i=0;i<4;i++)for(let j=0;j<4-i;j++)log(x,.23+i*.4,z+3.1+j*.48+i*.24,4.31,.24)
 }
 for(let j=0;j<4;j++)part(x-1.76,.5+j*.52,z-.62,.85,.48,.86,0x735644)
 part(x,2.49,z+.24,.32,.43,.32,0xffcb74,round,lit)
 glow(x,2.46,z+.4,2.48,2.48,0xff9421,.59)
}
// Cabinet, shelves, books, enamel kettle and drying rail
for(let y of [.48,1.2,1.92,2.64])beam(3.49,y,-1.7,.58,.082,1.83)
for(let z of [-2.57,-.83])beam(3.49,1.49,z,.55,2.37,.092)
for(let i=0;i<7;i++){
 const h=.29+sin(i)*.052
 part(3.42,1.245+h/2,-2.36+i*.125,.35,h,.107,[0x914937,0x365353,0x9b8659][i%3])
}
for(let j=0;j<4;j++){
 part(3.4,2.1,-2.32+j*.32,.24,.28,.24,0x6a8b7a,round)
 part(3.4,2.25,-2.32+j*.32,.25,.04,.25,0x413b30,round)
}
for(let j=0;j<2;j++){
 const x=2.64+j*.41
 part(x,1.19,-3.63,.24,.22,.24,0xaec4ba,round)
 part(x,1.31,-3.63,.25,.023,.25,0x344c55,round)
}
// June's enamel kettle. The lid and the teaspoon carry the family call sign.
part(2.62,1.255,-3.69,.325,.272,.325,0x316462,round)
part(2.62,1.397,-3.69,.337,.036,.337,0xe6cc99,round)
part(2.62,1.434,-3.69,.068,.071,.068,0x2a2a27,stone)
part(2.441,1.289,-3.69,.094,.223,.094,0x316462,round).rotation.z=.76
for(const sign of [-1,1])part(2.62+sign*.118,1.459,-3.69,.022,.201,.022,0x3e3027,round).rotation.z=sign*.33
part(2.62,1.55,-3.69,.19,.026,.027,0x3e3027)
part(2.54,1.163,-3.411,.019,.016,.264,0xbfa885).rotation.y=.83
part(2.442,1.165,-3.49,.065,.016,.084,0xd3c0a3,stone)
beam(-3.68,2.25,-.78,.14,.16,1.12)
for(let i=0;i<4;i++)part(-3.55,2.24,-.39-i*.24,.34,.071,.071,peat)
part(-3.52,1.71,-.86,.19,1,.48,0x325052)
part(-3.53,1.65,-.48,.15,1.13,.22,0x94613c)
for(let j=0;j<3;j++)log(-2.39,.33+j*.28,-1.22,.93,.14)

landmarks({part,beam,round,stone,cube,plain,lit,scene,ground,glow,texture})
for(const {geo,mat,list} of batches.values()){
 const group=new T.InstancedMesh(geo,mat,list.length)
 list.forEach(([m,c],i)=>{m.updateMatrix();group.setMatrixAt(i,m.matrix);group.setColorAt(i,c)})
 scene.add(group)
}
export function daylight(p,night,wind,hour,phase,t){
 tileRange(p,wind);backdrop.position.set(p.x,min(p.y-1.6,6)-53*clamp((p.x-205)/108,0,1),p.z)
 backdrop.visible=p.x<315
 sky.position.copy(p)
 sky.material.uniforms.drift.value=t*.014
 sky.material.uniforms.squall.value=wind
 sky.material.uniforms.night.value=night
 illuminate(sun,air,scene,p,horizon,night,wind,hour,t)
 if(hypot(p.x-sites.lake.x,p.z-sites.lake.z)<48)flutter()
 thaw.value=phase.temp>10?.61:phase.temp>5?.29:0
 const spring=phase.temp>5
 for(const m of woods)m.color.set(spring?0x71a388:0x9abce1).lerp(new T.Color(0x5276a2),night*night)
}
const fire=light(0,1.03,-5.99,0xff7926,0,9)
const flare=glow(0,.96,-6.27,3,2.4,0xff6a17,.75)
export const flames=new T.Mesh(new T.PlaneGeometry(1.44,1.37),new T.ShaderMaterial({
 uniforms:{t:{value:0}},transparent:true,depthWrite:false,blending:T.AdditiveBlending,
 vertexShader:`varying vec2 v;void main(){v=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`,
 fragmentShader:`varying vec2 v;uniform float t;
 float hash(vec2 p){return fract(sin(dot(p,vec2(41.47,12.37)))*12435.);}
 float vapor(vec2 p){
 vec2 a=floor(p),f=fract(p);f=f*f*(3.-2.*f);
 return mix(mix(hash(a),hash(a+vec2(1.,0.)),f.x),mix(hash(a+vec2(0.,1.)),hash(a+1.),f.x),f.y);
 }
 void main(){
 float y=v.y,x=v.x-.5;
 vec2 q=vec2(x*7.,y*4.-3.*t);
 float fume=vapor(q)*.6+vapor(q*2.7)*.28+vapor(q*6.9)*.12-.5;
 float h=y+.1*sin(y*13.-t*4.+cos(x*9.))+fume*.5;
 x+=y*(.07*sin(9.*y-t*5.)+.053*sin(14.*h-t*2.));
 float f=.95+fume*1.34-abs(x)*2.24-y*.89+.175*sin(x*43.+t*3.+h*3.)+.09*sin(x*79.-t*4.+y*4.);
 float m=smoothstep(.04,.21,f)*smoothstep(0.,.16,y)*(1.-smoothstep(.64,1.,y))*(1.-smoothstep(.35,.5,abs(x)));
 gl_FragColor=vec4(1.,.17+.77*smoothstep(.27,.75,f),.08+.54*smoothstep(.5,.91,f),m);
 }`
}))
flames.position.set(0,1.21,-6.53);scene.add(flames)
const embers=Array.from({length:11},()=>glow(0,0,0,.041,.105,0xffbb4a,1))
const smoke=Array.from({length:12},()=>{
 const s=new T.Sprite(new T.SpriteMaterial({map:halo,color:0x9ca9b9,transparent:true,depthWrite:false}))
 scene.add(s);return s
})
export const wolf=new T.Group();scene.add(wolf);wolf.position.set(13,0,9)
const fur=(x,y,z,w,h,d,c=0x5c5958,g=stone)=>part(x,y,z,w,h,d,c,g,plain,wolf)
fur(0,.74,0,.49,.59,1.46)
fur(0,.85,.39,.55,.73,.68,0x44464a).rotation.x=.4
fur(0,1.03,.68,.49,.48,.56)
fur(0,.96,.93,.28,.24,.46,0xb7a894)
fur(0,1.02,1.13,.16,.12,.1,0x171717)
const wolfShade=contact(wolf,1.52,2.77),brush=new T.Group()
brush.position.set(0,.86,-.57);wolf.add(brush)
part(0,-.39,0,.225,.94,.228,0x514f50,stone,plain,brush)
part(0,-.741,0,.15,.25,.16,0x333740,stone,plain,brush)
const legs=[],wolfGait=gait(),wolfClips=canine()
for(const s of [-1,1]){
 fur(.153*s,1.26,.59,.19,.33,.2,0x434752,icicle).rotation.z=-s*.18
 fur(.145*s,1.065,.895,.052,.045,.045,0xffbb33)
 for(const z of [-.42,.42]){
  const hip=new T.Group()
  hip.position.set(.147*s,.72,z);wolf.add(hip)
  part(0,-.11,0,.21,.53,.39,0x5c5958,stone,plain,hip)
  const ankle=new T.Group()
  hip.add(ankle);ankle.position.y=-.35
  part(0,-.15,0,.129,.44,.155,0x9b9082,stone,plain,ankle)
  part(0,-.33,.041,.161,.136,.241,0x3e3836,stone,plain,ankle)
  legs.push({hip,ankle,index:legIndex(s,z>0)})
 }
}
export function patrol(p,dt,t,active,scent=0){
 const w=wolf.position,m=wolfGait
 const danger=stepWolf(m,w,p,dt,t,active,scent)
 wolf.rotation.y=m.yaw
 const clip=wolfClips(t,m.phase,m.weight,m.speed)
 w.y=ground(w.x,w.z)+.29*(clip[0]+clip[1])
 brush.rotation.x=1.48+clip[5]
 brush.rotation.z=clip[4]*.73+.085*sin(t*2.7)
 if(wolf.visible)wolfShade()
 for(const {hip,ankle,index} of legs){
  hip.rotation.x=.83*clip[index]
  ankle.rotation.x=.86*clip[index+1]
 }
 return danger
}
const flakes=new Float32Array(3000*3),snowGeo=new T.BufferGeometry()
for(let i=0;i<flakes.length;i++)flakes[i]=rand()*24-12
snowGeo.setAttribute('position',new T.BufferAttribute(flakes,3))
const storm=new T.Points(snowGeo,new T.PointsMaterial({map:halo,size:.106,depthWrite:false,transparent:true,opacity:.85}))
storm.frustumCulled=false;scene.add(storm)
export function effects(p,t,dt,wind,fuel,night,phase){
 const burn=min(1,fuel/5)
 flames.visible=flare.visible=fuel>0
 flames.material.uniforms.t.value=t
 flames.scale.y=.35+.65*burn;flames.position.y=.48+.73*flames.scale.y
 fire.intensity=burn*(22+2.7*sin(13*t)+1.85*sin(17*t)+1.98*sin(4*t))
 fire.position.x=.17*sin(5*t)+.06*cos(14*t)
 flare.material.opacity=burn*(.49+.08*sin(t*9))
 embers.forEach((s,i)=>{
  const a=(i*.39+t*(.41+i*.017))%1
  s.position.set(.56*sin(i*7)+a*.13*sin(t*4+i),.64+a*1.22,-6.27)
  s.visible=burn>0;s.material.opacity=burn*(1-a)
 })
 smoke.forEach((s,i)=>{
  const a=(i/12+t*.13)%1
  s.position.set(a*(3+wind*8),7.48+4*a,-7.46+sin(t*.7+a*8)*a)
  s.scale.setScalar(.97+a*3.3);s.material.rotation=.45*sin(t*.71+i*4);s.material.opacity=.52*(1-a)*burn
 })
 const rain=phase.temp>10&&wind>.1
 snowGeo.setDrawRange(0,Math.min(3000,Math.round(1550*phase.snow+wind*2200)))
 storm.material.opacity=.91-.43*night+.36*wind
 storm.material.size=rain?.04:.082+.055*wind
 const shelter=Object.values(outer).find(q=>abs(q.x-p.x)<16&&abs(q.z-p.z)<16)
 const ceiling=shelter?ground(shelter.x,shelter.z)+3.6:0
 for(let i=0;i<flakes.length;i+=3){
  flakes[i]+=dt*(.67+wind*6+.52*sin(i+t))
  flakes[i+1]-=dt*(rain?8:1)*(1.15+(i%7)*.15)
  for(let j=0;j<3;j++){
   const k=i+j,center=j===0?p.x:j===1?p.y+3:p.z
   if(flakes[k]<center-12)flakes[k]+=24*Math.ceil((center-12-flakes[k])/24)
   if(flakes[k]>center+12)flakes[k]-=24*Math.ceil((flakes[k]-center-12)/24)
  }
  if(shelter&&abs(flakes[i]-shelter.x)<3.93&&abs(flakes[i+2]-shelter.z)<2.65&&flakes[i+1]<ceiling)flakes[i+1]=ceiling+10
  if(foundations.length&&flakes[i+1]<3.1){
   const q=roomAt(northWorks,flakes[i],flakes[i+2])
   if(q&&northWorks.plan.tiles[q.id].roof)flakes[i+1]=12
  }
  if(roofed&&flakes[i]<-3.8&&flakes[i]>-8.3&&flakes[i+2]>-4.3&&flakes[i+2]<.3&&flakes[i+1]<3.4)flakes[i+1]=-5
  if(abs(flakes[i])<4.64&&flakes[i+2]>-8.8&&flakes[i+2]<2.13&&flakes[i+1]<5.9)flakes[i+1]=-5
  if(flakes[i+1]<3.5&&((abs(flakes[i]-19)<2.8&&abs(flakes[i+2]+22)<2.5)||(abs(flakes[i]-23)<2.8&&abs(flakes[i+2]-22)<2.5)))flakes[i+1]=-5
 }
 snowGeo.attributes.position.needsUpdate=true
}

const liner=new T.Group();scene.add(liner)
for(const s of [-1,1]){
 for(const i of [-1,1])part(s*2.48+i*.82,1.85,-.43,.34,1.94,.18,0x537065,cube,plain,liner)
 part(s*2.48,2.86,-.4,2.23,.14,.15,peat,cube,plain,liner)
}
const pot=new T.Group();scene.add(pot);pot.position.set(0,1.14,-6.23)
part(0,0,0,.62,.36,.62,0x292a2b,round,plain,pot)
part(0,.18,0,.67,.05,.67,0x7f8075,round,plain,pot)
part(0,.24,0,.12,.1,.12,0x2d251e,round,plain,pot)
part(0,.52,0,.025,.59,.025,0x171719,round,plain,pot)
export const supplies=supplyView(scene)
const pantry=new T.Group();scene.add(pantry)
for(let i=0;i<5;i++)part(3.38,.67,-2.35+i*.32,.23,.29,.23,0xb48449,round,plain,pantry)
export function syncWorld(s){
 pot.visible=!!s.pot;liner.visible=s.sealed
 piles.forEach((g,i)=>g.visible=!(s.cut[i]>s.min))
 pantry.children.forEach((m,i)=>m.visible=i<Object.values(s.bench).reduce((a,b)=>a+b,0))
 supplies.sync(s.placed)
}

export function gloves(camera,createPoses){
 const root=new T.Group()
 root.name='First person'
 root.matrixAutoUpdate=false
 camera.add(root)
 scene.add(camera)
 const hands=[makeGlove(root,-1),makeGlove(root,1)]
 // An enamel mug, held in both hands as the player takes a sip.
 const mug=new T.Group()
 root.add(mug)
 const rim=new T.TorusGeometry(.056,.0037,8,36)
 part(0,0,0,.112,.105,.112,0xa7cec9,round,plain,mug)
 part(0,.052,0,.11,.004,.11,0x552709,round,plain,mug)
 part(0,.054,0,1,1,1,0x293d47,rim,plain,mug).rotation.x=PI/2
 part(.057,-.002,0,.54,.67,1,0x8db3aa,new T.TorusGeometry(.054,.011,7,24),plain,mug)
 part(0,-.038,0,.114,.006,.114,0x2a4652,round,plain,mug)
 const steam=Array.from({length:4},()=>glow(0,0,0,1,1,0xc3e1ef,0,mug))
 const pose=createPoses(root,hands,mug,steam)
 let walk=0,run=0,lastYaw,lag=0,shift=0
 return ({gesture,dt,moving,running,riding,steer,stride,time,hidden,mitts,panel=0,steady=false})=>{
  root.visible=!hidden
  const yaw=camera.rotation.y
  const turn=lastYaw===undefined?0:clamp(yaw-lastYaw,-.15,.15)
  lastYaw=yaw
  if(hidden){walk=run=lag=shift=0;supplies.clear();return}
  walk=T.MathUtils.damp(walk,moving?1:0,9,dt)
  run=T.MathUtils.damp(run,running?1:0,8,dt)
  lag=steady?0:clamp(lag*Math.exp(-dt*11)+turn*.11,-.041,.041)
  // Off-axis projection centres the gloves in the clear part of the screen
  // while a menu is open. Move them smoothly back when it closes.
  shift=panel||T.MathUtils.damp(shift,0,13,dt)
  const scale=riding?1:.58
  const offset=shift*camera.aspect*Math.tan(camera.fov*PI/360)
  const clearance=['sip','eat','saw','camera'].includes(gesture?.name)?.063:0
  const depth=shift?Math.min(.42,Math.max(clearance,.27/Math.max(.15,(1-shift)*camera.aspect)-.29)):clearance
  root.matrix.set(scale,0,scale*offset,-scale*offset*depth,0,scale,0,0,0,0,scale,-scale*depth,0,0,0,1)
  root.matrixWorldNeedsUpdate=true
  const point=pose(gesture,dt,walk,run,stride,time,lag,mitts)
  if(gesture?.source)root.updateWorldMatrix(true,false)
  supplies.update(gesture,root,point)
  if(riding){
   for(const {hand,close,side,sleeve} of hands){
    sleeve.visible=true;hand.visible=true
    hand.position.set(side*.295,-.22,-.505+side*steer*.065)
    hand.rotation.set(-.25,side*.22,-side*.4)
    sleeve.position.set(side*.337,-.284,-.357+side*steer*.065)
    sleeve.rotation.set(1.21,side*.23,0)
    sleeve.scale.y=.39
    close(.93)
   }
  }
 }
}

export function breath(cam){
 const wisps=Array.from({length:5},(_,i)=>{
  const sprite=glow(0,0,0,1,1,0xc3dce6,0,cam)
  sprite.material.blending=T.NormalBlending
  return sprite
 })
 let cycle=0
 return (dt,temp,run,wind,visible)=>{
  cycle=(cycle+dt*(run?.57:.28))%1
  wisps.forEach((f,i)=>{
   const u=cycle*2.15-i*.052
   f.visible=visible&&temp<0&&u>0&&u<1
   if(!f.visible)return
   const spread=.083+u*(.29+.044*i)
   f.scale.set(spread,spread*.79,1)
   f.position.set((.03*sin(i*3.9+u*3)+.19*wind*u)*u,-.118+.099*u+.025*cos(i*4+u*4)*u,-.24-.48*u)
   f.material.opacity=sin(PI*u)*(.042+min(1,-temp/24)*.049)
  })
 }
}
