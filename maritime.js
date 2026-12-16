import {weatherLight} from './optics.js'
import {field} from './atmosphere.js'
import * as T from './node_modules/three/build/three.module.js'
import {scene,ground,glow,bark,powder} from './world.js'
import {group,piece,rod,block,ball,cylinder} from './animation.js'
import {lostCargo,ports,islands,sea,beach,deckY,wave,cable,islandHeight} from './coast.mjs'
const {sin,cos,PI,hypot,abs,min,max}=Math
const TAU=2*PI,snow=0xe6eef0,cream=0xffefcb,ink=0x172b32,iron=0x42545b,red=0xb33323,teal=0x186560,brass=0xc28b46,wood=0x79432b,rope=0xc9a97b
const cone=new T.ConeGeometry(.5,1,16),rock=new T.IcosahedronGeometry(.5,0)
const ring=new T.TorusGeometry(.415,.083,7,24)
const pole=(g,x,y,z,w,h,c)=>piece(g,x,y,z,w,h,w,c,cylinder)
function lamp(g,x,y,z,d=.2,c=0xffc269){
 const m=piece(g,x,y,z,d,d,d,c,ball)
 m.material.emissive.set(c)
 return glow(x,y,z,d*8,d*8,c,.64,g)
}
// Consolidate repeated static pieces per landmark. Moving parts stay articulated.
function batch(g){
 const byShape=new Map()
 for(const o of g.children.slice()){
  if(!o.isMesh||o.material.emissive?.getHex()!==0||o.material.map||o.material.transparent)continue
  if(!byShape.has(o.geometry))byShape.set(o.geometry,[])
  byShape.get(o.geometry).push(o)
 }
 for(const [shape,list] of byShape){
  if(list.length<3)continue
  const mesh=new T.InstancedMesh(shape,new T.MeshLambertMaterial(),list.length)
  list.forEach((o,i)=>{
   o.updateMatrix();mesh.setMatrixAt(i,o.matrix);mesh.setColorAt(i,o.material.color)
   g.remove(o);o.material.dispose()
  })
  g.add(mesh)
 }
}
function sign(g,text,x,y,z,width,angle=0){
 const canvas=document.createElement('canvas');canvas.width=768;canvas.height=144
 const c=canvas.getContext('2d')
 c.fillStyle='#153338';c.fillRect(0,0,768,144)
 c.strokeStyle='#e3bc76';c.lineWidth=5;c.strokeRect(7,7,754,130)
 c.fillStyle='#fff0ce';c.textAlign='center';c.font='bold 73px sans-serif'
 c.fillText(text.toUpperCase(),384,99,704)
 const tex=new T.CanvasTexture(canvas);tex.colorSpace=T.SRGBColorSpace
 const o=new T.Mesh(new T.PlaneGeometry(width,width*144/768),new T.MeshBasicMaterial({map:tex}))
 o.position.set(x,y,z);o.rotation.y=angle;g.add(o)
}
function water(){
 const uniforms={...weatherLight,surface:{value:field},t:{value:0},gust:{value:0},dark:{value:0},fogColor:{value:scene.fog.color},mist:{value:.012}}
 const m=new T.ShaderMaterial({uniforms,side:T.DoubleSide,
 vertexShader:`uniform float t,gust;
 varying vec3 v;
 void main(){
  vec3 p=(modelMatrix*vec4(position,1.)).xyz;
  p.y+=(.11+.18*gust)*(sin(p.x*.48+p.z*.22+t*1.6)+.61*cos(p.z*.63-p.x*.14+t*2.08)+.32*sin(p.x*1.1+t*3.1));
  v=p;gl_Position=projectionMatrix*viewMatrix*vec4(p,1.);
 }`,
 fragmentShader:`uniform float t,gust,dark,mist;
 uniform sampler2D surface;
 uniform vec3 fogColor,sun,tint;
 varying vec3 v;
 void main(){
  vec2 p=v.xz;
  float d=distance(v,cameraPosition);
  float a=dot(p,vec2(.48,.22))+1.6*t,b=dot(p,vec2(-.14,.63))+2.08*t;
  float l=p.x*1.1+t*3.1;
  float wave=sin(a)+.61*cos(b)+.32*sin(l);
  // Analytic derivatives of the displaced surface keep specular light continuous
  // across triangle boundaries. Two different currents break up the reflection.
  vec2 slope=vec2(.48,.22)*cos(a)-vec2(-.14,.63)*.61*sin(b)+vec2(.352*cos(l),0.);
  vec4 current=texture2D(surface,p*vec2(.018,.048)+t*vec2(.011,-.014));
  vec4 ripples=texture2D(surface,p*vec2(.071,.17)-t*vec2(.024,.031)+current.gr*.024);
  slope=slope*(.11+.18*gust)+(current.rg-.5)*.24+(ripples.rg-.5)*.115;
  vec3 normal=normalize(vec3(-slope.x,1.,-slope.y));
  vec3 eye=normalize(cameraPosition-v);
  vec3 ray=reflect(-eye,normal);
  float fres=pow(1.-clamp(dot(eye,normal),.0,1.),4.);
  vec3 deep=mix(vec3(.002,.021,.054),vec3(.014,.152,.173),clamp(.24+.27*wave+.3*current.r,0.,1.));
  vec3 sky=mix(fogColor,vec3(.036,.115,.22),smoothstep(.0,.68,ray.y));
  vec3 col=mix(deep*(1.-.81*dark),sky*(.52-.26*dark),.12+.84*fres);
  float light=max(0.,dot(ray,sun));
  col+=tint*(3.25*pow(light,580.)+.52*pow(light,34.));
  float foam=smoothstep(1.34,1.94,wave+current.r*.42+ripples.g*.43);
  col+=foam*(.11+.6*gust)*smoothstep(.26,.64,ripples.r)*vec3(.65,.85,.96)*(1.-dark*.81);
  col=mix(col,fogColor,1.-exp(-d*d*mist*mist*.8));
  gl_FragColor=vec4(col,1.);
  #include <colorspace_fragment>
 }`})
 const plane=new T.Mesh(new T.PlaneGeometry(340,340,220,220).rotateX(-PI/2),m)
 scene.add(plane)
 return (p,t,w)=>{
  plane.visible=p.x>155
  plane.position.set(max(390,Math.floor(p.x/3)*3),sea,Math.floor(p.z/3)*3)
  uniforms.t.value=t;uniforms.dark.value=w.night;uniforms.gust.value=w.wind;uniforms.mist.value=scene.fog.density
 }
}
function lifering(g,x,y,z,d){
 const hoop=piece(g,x,y,z,d,d,d,0xf0551b,ring)
 for(const a of [0,PI/2,PI,PI*1.5]){
  piece(g,x+.42*d*cos(a),y+.42*d*sin(a),z,.19*d,.15*d,.177*d,cream).rotation.z=a
 }
 return hoop
}
function line(){
 const towers=[],wheels=[],doors=[]
 const trail=group(scene)
 for(let x=8;x<33;x+=6){
  const z=13.45-.30*x,y=ground(x,z)
  pole(trail,x,y+.67,z,.11,1.52,wood)
  pole(trail,x,y+1.23,z,.12,.19,red)
  pole(trail,x,y+1.43,z,.145,.07,snow)
  if(x===8)sign(trail,'Pine lift   →',x,y+1.28,z+.074,2.85,-.59)
 }
 batch(trail)
 const car=group(scene),body=group(car)
 for(let i=0;i<5;i++){
  const x=34+i*66,y=ground(x,4),top=cable(x)-y
  const g=group(scene,x,y,4),end=i===0||i===4
  towers.push(g)
  for(const s of [-1,1]){
   const z=s*(end?2.36:2.6)
   piece(g,0,top/2,z,.33,top,.33,iron)
   piece(g,0,.4,z,.82,1,.82,0x676863)
   for(let j=1;j<top-2;j+=2.6){
    for(const k of [-1,1])rod(g,[k*.66,j,z],[0,j+2.6,z],.085,iron)
   }
   for(let k of [-1,1])rod(g,[k*.81,0,z],[0,top,z],.16,iron)
   piece(g,0,top-.11,z*.25,1.58,.22,.21,ink)
   const pulley=group(g,0,top+.11,z*.25)
   piece(pulley,0,0,0,.55,.55,.19,iron,ring)
   for(let j=0;j<3;j++)piece(pulley,0,0,0,.51,.06,.06,brass).rotation.z=j*PI/3
   wheels.push(pulley)
  }
  piece(g,0,top+.6,0,.34,.44,5.6,red)
  if(end){
   piece(g,0,top+1,0,5,.36,5.8,ink)
   piece(g,0,top+1.23,0,5.15,.22,6,snow)
   for(let k=0;k<16;k++)piece(g,k*.34-2.55,.09,1.86,.322,.18,2.4,wood)
   for(const k of [-1,1]){
    sign(g,i?'Pine Pass':'Lantern Coast',0,top-.12,2.57*k,3.8,k===1?0:PI)
    lamp(g,1.18*k,top-.54,2.22,.21)
   }
  }
  if(i<4)for(const side of [-.59,.59]){
   for(let j=0;j<18;j++){
    const u=j*66/18,v=(j+1)*66/18
    rod(g,[u,cable(x+u)-y,side],[v,cable(x+v)-y,side],.047,ink)
   }
  }
  batch(g)
 }
 piece(car,0,4.46,0,.133,1.37,.15,iron)
 piece(car,0,5.12,0,1.65,.23,1.52,ink)
 piece(body,0,.13,0,3.4,.31,2.35,ink)
 piece(body,0,3.07,0,3.56,.23,2.52,red)
 piece(body,0,3.23,0,3.58,.13,2.53,snow)
 for(let s of [-1,1]){
  for(let k of [-1,1]){
   piece(body,s*1.58,1.54,k*1.06,.105,2.93,.105,red)
   piece(body,s*1.59,1.97,k*1.055,.084,1.93,.091,cream)
  }
  piece(body,1.6*s,.66,0,.115,.96,2.21,red)
  piece(body,1.6*s,1.11,0,.128,.081,2.24,cream)
  rod(body,[1.49*s,1.28,-1.03],[1.49*s,1.28,1.03],.035,brass)
  const door=group(body)
  doors.push(door)
  piece(door,s*.8,.64,1.07,1.59,.98,.12,red)
  piece(door,s*.8,1.086,1.07,1.59,.075,.132,cream)
  piece(door,s*.04,1.86,1.066,.07,2.2,.09,ink)
  piece(body,s*.75,.59,-.84,1.44,.2,.39,0x754028)
 }
 piece(body,0,.67,-1.08,3.23,.99,.14,red)
 piece(body,0,1.11,-1.08,3.26,.072,.16,cream)
 lifering(body,-.78,.65,1.16,.63)
 lamp(body,0,2.9,0,.14)
 batch(body)
 return (p,c,t,dt)=>{
  const progress=c.car*c.car*(3-2*c.car)
  const x=34+264*progress
  car.position.set(x,cable(x)-5.13,4)
  body.rotation.x=.021*sin(t*1.5)*(c.ride?1:.27)
  towers.forEach((g,i)=>g.visible=abs(p.x-g.position.x)<162&&abs(p.z-4)<124)
  trail.visible=hypot(p.x-18,p.z-8)<88
  car.visible=abs(p.x-x)<128&&abs(p.z-4)<122
  wheels.forEach(w=>w.rotation.z=-x*3.9)
  const open=max(0,1-min(c.car,1-c.car)*21)
  doors.forEach((d,i)=>d.position.x=(i?1:-1)*.86*open)
 }
}

function hut(g,label){
 for(const side of [-1,1]){
  const z=2.53*side
  piece(g,0,1.56,z,7,3.13,.16,red)
  for(let i=0;i<27;i++)piece(g,-3.39+i*.26,1.5,z+.091*side,.036,3.1,.063,0x842d25)
  piece(g,3.44*side,1.52,0,.2,3.15,5.1,red)
  for(let x of [-3.44,3.44])piece(g,x,1.54,z,.23,3.12,.39,cream)
  for(let x of [-2.26,2.26]){
   piece(g,x,1.77,z+.16*side,1.33,1.55,.18,cream)
   const glass=piece(g,x,1.77,z+.27*side,1.12,1.35,.066,brass)
   glass.material.emissive.set(0xfb8220)
   piece(g,x,1.77,z+.31*side,.083,1.43,.057,cream)
   piece(g,x,1.77,z+.31*side,1.22,.082,.057,cream)
   glow(x,1.76,z+.41*side,3.2,3,0xff9834,.4,g)
  }
  for(const [dy,c] of [[0,ink],[.17,snow]])piece(g,0,3.75+dy,side*1.52,7.99,.22,3.56,c).rotation.x=.48*side
  for(let j=0;j<9;j++)piece(g,side*3.43,3.19+j*.15,0,.18,.16,5.21-j*.58,red)
  piece(g,0,1.25,z+.16*side,1.32,2.63,.18,cream)
  piece(g,0,1.15,z+.265*side,1.14,2.44,.09,teal)
  piece(g,.43,1.1,z+.34*side,.1,.1,.07,brass,ball)
  piece(g,0,.07,side*3,1.92,.17,.81,wood)
 }
 piece(g,2,4.35,-.3,.57,1.89,.59,iron)
 sign(g,label,0,2.89,2.78,2.59)
 lamp(g,0,2.53,2.93,.16)
}
function lighthouse(){
 const g=group(scene,317,ground(317,-25),-25)
 const lantern=group(g,0,16.3,0),rotor=group(lantern)
 for(let i=0;i<5;i++){
  const shape=new T.CylinderGeometry(3.2-(i+1)*.233,3.2-i*.233,2.83,24)
  piece(g,0,1.4+2.8*i,0,1,1,1,i%2?red:cream,shape)
  piece(g,0,2.3+2.8*i,3.06-.233*i,.61,.98,.18,ink)
 }
 piece(g,0,1.36,3.11,1.54,2.91,.3,ink)
 piece(g,0,1.26,3.31,1.22,2.6,.19,teal)
 piece(g,0,2.96,3.14,2,.19,.88,ink)
 lamp(g,0,2.66,3.38,.22)
 for(const y of [14.1,14.4,17.92])pole(g,0,y,0,y===17.92?4.7:6.42,.2,y===14.4?snow:ink)
 // The gallery has an open rail and a glass lantern room.
 for(let i=0;i<24;i++){
  const a=i*TAU/24,b=a+TAU/24
  pole(g,3.1*cos(a),14.9,3.1*sin(a),.055,1.18,ink)
  rod(g,[3.1*cos(a),15.46,3.1*sin(a)],[3.1*cos(b),15.46,3.1*sin(b)],.064,ink)
  if(i%3===0)pole(g,1.77*cos(a),16.1,1.77*sin(a),.105,3.6,iron)
 }
 piece(g,0,18.86,0,5.15,2.02,5.15,red,cone)
 pole(g,0,20.4,0,.081,2.5,ink)
 for(let j=0;j<8;j++){
  const lens=pole(rotor,0,(j-3.5)*.24,0,1.6-.09*abs(j-3.5),.22,brass)
  lens.material.emissive.set(0xffcf72)
 }
 const rayGeo=new T.CylinderGeometry(8,.58,82,28,1,true).rotateZ(-PI/2).translate(41,0,0)
 const shaft=new T.Mesh(rayGeo,new T.ShaderMaterial({
  transparent:true,depthWrite:false,side:T.DoubleSide,blending:T.AdditiveBlending,
  vertexShader:'varying float strength;void main(){strength=1.-position.x/82.;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
  fragmentShader:'varying float strength;void main(){gl_FragColor=vec4(1.,.83,.48,.136*strength*strength);}'
 }))
 rotor.add(shaft);glow(0,0,0,13,13,0xffdd8d,.9,rotor)
 batch(g)
 return (s,p,t)=>{
  g.visible=hypot(p.x-317,p.z+25)<165
  rotor.visible=s.coast.lit;rotor.rotation.y=-t*.47
 }
}
function wharf(id,q){
 const island=id!=='quay'
 let lid,bell
 const root=group(scene,q.x,0,q.z)
 const boards=group(root)
 const plank=(x,y,z,w,h,d,c)=>piece(boards,x,y,z,w,h,d,c)
 for(let i=0;i<(island?32:43);i++){
  const x=(island? -1:-17)+i*.42,y=deckY(id,q.x+x)
  plank(x,y-.092,0,.419,.19,2.39,i%3?wood:0x956745).rotation.z=island&&x>3?.3:!island&&x< -12?-.43:0
  if(i%5===1)for(const s of [-1,1]){
   pole(root,x,y-1.42,1.17*s,.188,4.33,wood)
   pole(root,x,y+.62,1.17*s,.204,.088,rope)
   pole(root,x,y+.78,1.17*s,.231,.11,snow)
  }
 }
 batch(boards);boards.children[0].material.map=bark
 const y=deckY(id,q.x)
 pole(root,0,y+1.93,-1,.13,4.27,iron)
 lamp(root,0,y+4.02,-1,.28)
 const angle=island?-PI/2:PI/2
 sign(root,q.name,.081*sin(angle),y+3.1,-1,2.86,angle)
 sign(root,q.name,-.081*sin(angle),y+3.1,-1,2.86,-angle)
 lifering(root,0,y+1.11,-.87,.76)
 const fish=group(root,1,y+.33,-.74)
 for(const a of [-.26,0,.26])piece(fish,a,0,0,.83,.83,.071,iron,ring).rotation.y=PI/2
 for(let j=0;j<10;j++)rod(fish,[-.3,.33*sin(.628*j),.33*cos(.628*j)],[.3,.33*sin(.628*j),.33*cos(.628*j)],.031,rope)
 batch(fish)
 if(island){
  const vertices=[],colors=[],indices=[],n=48
  for(let j=0;j<=16;j++)for(let i=0;i<n;i++){
   const a=i*TAU/n,r=j*.96
   vertices.push(20+cos(a)*r,islandHeight(r)-.04,sin(a)*r)
   const tint=new T.Color(j>12?0x49555a:j>10?0xa9bbc0:snow).multiplyScalar(.78+.18*sin(i+j*81))
   colors.push(...tint.toArray())
   const k=i+j*n,l=(i+1)%n+j*n
   if(j)indices.push(k-n,l,k,l,k-n,l-n)
  }
  const geo=new T.BufferGeometry()
  geo.setAttribute('position',new T.Float32BufferAttribute(vertices,3))
  geo.setAttribute('color',new T.Float32BufferAttribute(colors,3));geo.setIndex(indices);geo.computeVertexNormals()
  const uv=vertices.flatMap((v,i)=>i%3===0?[v/84,vertices[i+2]/84]:[])
  geo.setAttribute('uv',new T.Float32BufferAttribute(uv,2))
  root.add(new T.Mesh(geo,new T.MeshLambertMaterial({map:powder,vertexColors:true,side:T.DoubleSide})))
  for(let i=0;i<30;i++){
   const a=i*2.394
   if(cos(a)<-.91)continue
   const x=20+13.75*cos(a),z=13.75*sin(a),h=1.3+sin(i*1.22)
   piece(root,x,sea+h*.31,z,2.81,h*1.23,2,0x3b4b59,rock).rotation.y=i
   piece(root,x,sea+h*.68,z,2.46,.39,1.74,snow,ball)
  }
  const site=group(root,21,.69,0)
  site.rotation.y=-PI/2
  if(id==='net')hut(site,'Salt House')
  if(id==='ribs'){
   site.rotation.z=.127;site.rotation.x=.24
   for(let j=0;j<8;j++){
    const x=j*1.13-4
    for(const s of [-1,1])rod(site,[x,-.4,0],[x,1.74+.13*cos(j*71),s*(1.71-.046*x*x)],.192,wood)
   }
   for(let k=0;k<4;k++)for(let s of [-1,1])piece(site,0,.15+k*.38,s*(.42+.26*k),9-k*.31,.31,.14,k===3?red:teal)
   rod(site,[0,0,0],[0,8.2,0],.18,wood)
   rod(site,[0,7.8,0],[-4,.81,.38],.032,rope)
   rod(site,[0,7.8,0],[4,.81,.38],.032,rope)
   sign(site,'Kestrel',0,1.17,1.46,2.27)
  }
  if(id==='bell'){
   for(let sign of [-1,1]){
    for(let k of [-1,1])rod(site,[sign*1.55,0,k*1.49],[sign*1.55,5,0],.32,wood)
    piece(site,0,5.48,sign*.84,4.75,.22,2.1,red).rotation.x=.67*sign
    piece(site,0,5.62,sign*.84,4.85,.13,2.1,snow).rotation.x=.67*sign
   }
   piece(site,0,4.86,0,4,.34,.34,wood)
   bell=group(site,0,4.7,0)
   piece(bell,0,-.85,0,1,1,1,brass,new T.CylinderGeometry(.53,.98,1.67,22))
   pole(bell,0,-1.71,0,2.27,.17,brass)
   piece(bell,0,-1.99,0,.42,.49,.42,ink,ball)
  }
  if(id==='buoy'){
   for(const s of [-1,1])for(let a of [-1,1])rod(site,[s*1.36,0,a*1.36],[0,12,0],.144,iron)
   for(let i=0;i<10;i++)pole(site,0,1.19*i,0,3.63-.3*i,.137,i%2?cream:red)
   lamp(site,0,12,0,.28,0xff3f18)
  }
  piece(site,0,.51,3.9,1.31,1.26,.71,0xca5921)
  piece(site,0,1.146,3.9,1.19,.025,.59,ink)
  lid=group(site,0,1.18,3.5)
  piece(lid,0,.04,.4,1.42,.18,.84,0xcb5d2b)
  piece(lid,0,.17,.4,1.37,.092,.8,snow)
  for(const a of [-.48,.48])piece(site,a,.53,4.26,.072,1.19,.045,iron)
  piece(site,0,.72,4.29,.31,.18,.062,brass)
  batch(site)
 }
 batch(root)
 return (s,p,t,dt,w)=>{
  root.visible=hypot(p.x-q.x,p.z-q.z)<145
  if(!root.visible)return
  if(lid)lid.rotation.x=T.MathUtils.damp(lid.rotation.x,s.coast.found.includes(id)?-1.79:0,6,dt)
  if(bell)bell.rotation.x=sin(t*2.15)*(.18+.41*w.wind)
  fish.visible=!!s.coast.traps[id]
  if(fish.visible)fish.position.y=y+.42+.068*sin(t*4)
 }
}

function supplyCrate(parent){
 const g=group(parent)
 for(let i=0;i<5;i++)piece(g,0,.139*i,0,1.3,.135,.91,i%2?0xa66637:0xb97844)
 for(const x of [-.47,.47])piece(g,x,.28,0,.094,.72,.932,ink)
 piece(g,0,.272,.463,.38,.38,.026,cream)
 piece(g,0,.272,.49,.28,.076,.026,red)
 piece(g,0,.272,.49,.076,.28,.026,red)
 batch(g)
 return g
}
function salvage(){
 const g=group(scene)
 supplyCrate(g)
 for(let a of [-1,1])pole(g,a*.82,.16,0,.56,.81,0xcf5023)
 pole(g,0,1.35,0,.068,1.63,iron)
 const flash=lamp(g,0,2.2,0,.25,0xff653b)
 const flag=piece(g,.38,1.71,0,.78,.42,.034,0xe7411a)
 batch(g)
 return (s,p,t,w)=>{
  const q=lostCargo(s)
  g.visible=!!q&&hypot(q.x-p.x,q.z-p.z)<140
  if(!g.visible)return
  flash.material.opacity=.13+.87*max(0,sin(t*4.75))**5
  flash.scale.setScalar(4+flash.material.opacity*6)
  flag.rotation.z=sin(t*8)*.12
  const y=wave(q.x,q.z,t,w.wind)
  g.position.set(q.x,sea+y+.06,q.z)
  g.rotation.set(.16*sin(t*1.6),.35*sin(t*.4),.25*y)
 }
}
function chimney(g){
 const sprites=Array.from({length:8},()=>{
  const f=glow(0,0,0,2,2,0xe0e4eb,.25,g)
  f.material.blending=T.NormalBlending;f.material.fog=true
  return f
 })
 return (t,w)=>sprites.forEach((f,i)=>{
  const k=(i/8+t*.26)%1
  f.position.set(2-k*k*(4+9*w.wind),5.24+4*k-.96*k*w.wind,-.3-.94*k+.19*sin(i+3*k))
  f.scale.setScalar(.81+3.99*k)
  f.material.opacity=.58*(1-k)*min(1,k*14)
 })
}

function skiff(){

 const g=group(scene),hull=group(g)
 const cargo=supplyCrate(hull);cargo.position.set(0,.39,1.62)
 const ends=[[-2.88,.085,1.02],[-2.03,.86,.81],[-.83,1.134,.76],[1.27,1.12,.77],[2.28,.97,.79]]
 for(const side of [-1,1]){
  for(let i=1;i<ends.length;i++){
   const [z,w,h]=ends[i],[v,u,k]=ends[i-1]
   for(const [dy,width,c,thickness] of [[-.61,.78,teal,.68],[-.23,.93,red,.28],[-.07,1,cream,.133],[.03,1,wood,.091]]){
    const len=hypot(z-v,w-u)
    const board=piece(hull,side*(w+u)*width/2,(h+k)/2+dy,(v+z)/2,.124,thickness,len+.055,c)
    board.rotation.order='YXZ'
    board.rotation.y=Math.atan2(side*(w-u)*width,z-v)
    board.rotation.x=Math.atan2(k-h,len)
   }
  }
  rod(hull,[side*1,.83,-1.34],[side*1,1.26,-1.34],.047,iron)
  rod(hull,[side*1,1.26,-1.34],[side*.044,1.37,-2.83],.04,iron)
  lamp(hull,side*1.12,.88,.57,.086,side===1?0x4ffd81:0xf7392a)
  for(let i=0;i<3;i++)piece(hull,side*1.147,.47,i*.77-.49,.63,.63,.49,ink,ring).rotation.y=PI/2
 }
 for(let i=0;i<11;i++)piece(hull,0,.24,i*.379-1.94,i===0?1.28:1.9,.13,.373,i%2?wood:0x916345)
 piece(hull,0,.39,2.24,2.04,.88,.163,teal)
 piece(hull,0,.61,-1.59,1.78,.11,.48,wood)
 piece(hull,0,.85,.39,1.33,1.12,.42,teal)
 piece(hull,0,1.44,.38,1.46,.12,.55,wood)
 const wheel=group(g,0,1.19,.76)
 piece(wheel,0,0,0,.588,.588,.56,ink,ring)
 for(let i=0;i<3;i++)piece(wheel,0,0,0,.475,.027,.023,brass).rotation.z=i*PI/3
 piece(wheel,0,0,.02,.077,.077,.057,brass,ball)
 for(let side of [-1,1]){
  rod(hull,[side*.67,1.41,.4],[side*.67,1.97,.55],.045,iron)
  piece(hull,side*.44,1.26,.621,.211,.211,.05,cream,cylinder).rotation.x=PI/2
  piece(hull,side*.44,1.26,.65,.15,.15,.058,ink,cylinder).rotation.x=PI/2
 }
 rod(hull,[-.69,1.97,.55],[.69,1.97,.55],.047,iron)
 pole(hull,-.9,1.51,1.86,.047,2.23,iron);lamp(hull,-.9,2.67,1.86,.128)
 piece(hull,0,.71,2.48,.63,.77,.64,ink)
 piece(hull,0,.91,2.48,.65,.09,.65,red)
 piece(hull,0,.74,2.827,.56,.58,.08,0x354047)
 lifering(hull,.61,.739,2.35,.76)
 batch(hull)
 const wake=new T.InstancedMesh(ball,new T.MeshBasicMaterial({color:0xc2eced,transparent:true,opacity:.57,depthWrite:false}),108)
 wake.frustumCulled=false;scene.add(wake)
 const m=new T.Object3D(),tracks=[]
 let lastX=0,lastZ=0
 return (s,p,t,w,steer)=>{
  const c=s.coast,b=c.boat,{x,z,yaw,speed}=b
  g.visible=hypot(x-p.x,z-p.z)<95
  wake.visible=g.visible&&c.aboard
  if(!g.visible)return
  const y=wave(x,z,t,w.wind),sway=wave(x+cos(yaw),z-sin(yaw),t,w.wind)-y
  const pitch=wave(x-sin(yaw),z-cos(yaw),t,w.wind)-y
  g.position.set(x,sea+y,z);g.rotation.set(pitch*.72+speed*.003,yaw,sway*.78-steer*speed*.011,'YXZ')
  wheel.rotation.z=-steer*1.17;cargo.visible=c.cargo
  if(!wake.visible){tracks.length=0;return}
  if(hypot(x-lastX,z-lastZ)>.46&&abs(speed)>1){
   tracks.unshift({x,z,yaw,t});lastX=x;lastZ=z
  }
  let n=0
  tracks.length=min(tracks.length,54)
  for(const a of tracks){
   const f=(t-a.t)/2.77
   if(f>1)break
   for(const side of [-1,1]){
    const r=side*(1+3.46*f+.26*sin(a.t*82)),u=a.x+r*cos(a.yaw)+sin(a.yaw),v=a.z-r*sin(a.yaw)+cos(a.yaw)
    m.position.set(u,sea+wave(u,v,t,w.wind)+.039,v)
    m.rotation.y=a.yaw+side*.4;m.scale.set((.63+f)*(1-f),.13*(1-f),1.32*(1-f));m.updateMatrix()
    wake.setMatrixAt(n++,m.matrix)
   }
  }
  wake.count=n;wake.instanceMatrix.needsUpdate=true
 }
}
function village(){
 const g=group(scene,306,ground(306,34),34),smoke=chimney(g)
 g.rotation.y=PI;hut(g,'Keeper');batch(g)
 const shore=group(scene)
 for(let i=-106;i<83;i++){
  const z=i*2.7
  if(abs(z-14)<6)continue
  const x=beach(z)-.44+1.79*sin(i*84),y=ground(x,z)
  const h=1.36+.84*sin(i*59)
  piece(shore,x,y+.05,z,2.32,h,2.64,0x46525b,rock).rotation.y=i
  piece(shore,x,y+h*.32,z,2.17,.54,2.23,snow,ball)
 }
 for(let i=0;i<9;i++){
  const z=-18+i*6.66,x=314.5,y=ground(x,z)
  pole(shore,x,y+1.23,z,.13,2.54,wood)
  pole(shore,x,y+2.6,z,.26,.38,brass)
  pole(shore,x,y+2.83,z,.48,.12,ink)
  lamp(shore,x,y+2.58,z,.28)
 }
 batch(shore)
 return (p,t,w)=>{if(g.visible)smoke(t,w);g.visible=hypot(306-p.x,34-p.z)<110;shore.visible=p.x>189&&p.x<485}
}
export function maritime(){
 const cargo=salvage(),ocean=water(),cabin=line(),boat=skiff(),beacon=lighthouse(),town=village()
 const piers=Object.entries(ports).map(([id,q])=>wharf(id,q))
 return (s,p,t,dt,w,steer)=>{
  cargo(s,p,t,w);ocean(p,t,w);cabin(p,s.coast,t,dt);boat(s,p,t,w,steer)
  beacon(s,p,t);town(p,t,w);piers.forEach(f=>f(s,p,t,dt,w))
 }
}
