import * as T from './node_modules/three/build/three.module.js'
import {field} from './atmosphere.js'

let seed=2417
const rand=()=>((seed=seed*16807%2147483647)/2147483647)
const {PI,cos,sin,abs}=Math

function paint(w,h,draw){
 const canvas=document.createElement('canvas')
 canvas.width=w;canvas.height=h
 const c=canvas.getContext('2d')
 draw(c,w,h)
 const t=new T.CanvasTexture(canvas)
 t.colorSpace=T.SRGBColorSpace;t.anisotropy=4
 return t
}
function flecks(c,w,h,amount){
 const im=c.getImageData(0,0,w,h),a=im.data
 for(let i=0;i<a.length;i+=4){
  const n=amount*(rand()-.5)
  a[i]+=n;a[i+1]+=n;a[i+2]+=n
 }
 c.putImageData(im,0,0)
}

// Split bark follows the long axis of a cylinder. Each fissure has a pale lip.
export const splitWood=new T.MeshLambertMaterial({map:paint(512,512,(c,w,h)=>{
 c.fillStyle='#bd9d80';c.fillRect(0,0,w,h)
 for(let j=0;j<3200;j++){
  const x=rand()*w,y=rand()*h
  c.lineWidth=.25+rand()**3*9
  c.strokeStyle=rand()<.72?'#29170957':'#fff4ce63'
  c.beginPath();c.moveTo(x,y)
  for(let i=1;i<=8;i++)c.lineTo(x+sin(i*.7+x)*1.8+rand()*2,y+i*7)
  c.stroke()
 }
 for(let i=0;i<64;i++){
  const x=rand()*w,y=rand()*h
  c.fillStyle='#211714a8';c.fillRect(x,y,rand()*3+1,rand()*83+2)
  c.fillStyle='#ffeaca8c';c.fillRect(x-1,y,1,7+rand()*51)
 }
 flecks(c,w,h,52)
})})
export function weathered(material){
 material.onBeforeCompile=shader=>{
  shader.uniforms.detailField={value:field}
  shader.vertexShader='varying vec3 texPlace;varying vec2 blockUV;\n'+shader.vertexShader
   .replace('#include <project_vertex>',`#include <project_vertex>
   texPlace=(vec4(mvPosition.xyz,0.)*viewMatrix).xyz+cameraPosition;
   blockUV=uv;`)
  shader.fragmentShader='varying vec3 texPlace;varying vec2 blockUV;uniform sampler2D detailField;\n'+shader.fragmentShader
   .replace('#include <color_fragment>',`#include <color_fragment>
    vec3 loc=texPlace;
    vec2 sampleAt=vec2(loc.x+loc.z,loc.y);
    vec4 wear=texture2D(detailField,sampleAt*vec2(.34,1.35));
    vec4 veins=texture2D(detailField,sampleAt*vec2(.37,5.1)+wear.r*.12);
    float bands=sin(sampleAt.y*410.+wear.r*36.+veins.r*14.)*(1.-smoothstep(2.,6.,length(cameraPosition-texPlace)));
    float edge=min(blockUV.y,1.-blockUV.y);
    float dust=smoothstep(.57,.84,wear.r)*.35;
    diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.31,.245,.19),dust);
    diffuseColor.rgb*=.31+.8*wear.r+.63*veins.r+.12*bands;
    diffuseColor.rgb*=.73+.27*smoothstep(0.,.065,edge);
    diffuseColor.rgb+=vec3(.048,.026,.008)*exp(-abs(blockUV.y-.965)*110.);
   `)
 }
 return material
}
export const glazing=new T.MeshBasicMaterial({map:paint(256,320,(c,w,h)=>{
 const g=c.createRadialGradient(131,194,3,121,184,215)
 g.addColorStop(0,'#fffdd4');g.addColorStop(.57,'#ffdea6');g.addColorStop(.92,'#c68b69');g.addColorStop(1,'#563947')
 c.fillStyle=g;c.fillRect(0,0,w,h)
 for(let i=0;i<10500;i++){
  const x=rand()*w,y=rand()*h
  if(Math.min(x,w-x,y,h-y)>rand()**3*80)continue
  c.fillStyle=rand()>.42?'#fffad58c':'#63536049';c.fillRect(x,y,1+rand()*4,rand()*8)
 }
 for(let i=0;i<46;i++){
  const x=rand()*w,y=rand()*h
  c.fillStyle='#ffe6ca52';c.fillRect(x,y,rand()*1.8,rand()*90)
 }
 flecks(c,w,h,24)
})})
glazing.color.setRGB(1.7,1.1,.69)

function weave(plaid){
 return new T.MeshLambertMaterial({map:paint(512,512,(c,w,h)=>{
  c.fillStyle=plaid?'#872d25':'#8c3524';c.fillRect(0,0,w,h)
  if(plaid){
   for(let j=0;j<2;j++){
    for(let i=0;i<w;i+=128){
     c.fillStyle='#152329ac';c.fillRect(i,0,61,h)
     c.fillStyle='#e3b8918a';c.fillRect(i+84,0,4,h);c.fillRect(i+92,0,2,h)
     c.fillStyle='#180f0bcc';c.fillRect(i+21,0,12,h)
    }
    c.translate(w,0);c.rotate(PI/2)
   }
  }else{
   for(let j=0;j<4;j++){
    for(const [a,b,color] of [[5,34,'#192427'],[9,3,'#da9a56'],[33,3,'#da9a56'],[41,6,'#d9b685'],[52,3,'#281911']]){
     c.fillStyle=color;c.fillRect(a,a,w-2*a,b)
    }
    for(let i=0;i<24;i++){c.fillStyle='#c8915c';c.fillRect(19+i*20,18,8,7)}
    c.translate(w,0);c.rotate(PI/2)
   }
   for(let j=0;j<5;j++)for(let i=0;i<5;i++){
    c.save();c.translate(96+80*i,96+80*j);c.rotate(PI/4)
    for(const [k,col] of [[27,'#442323'],[23,'#d1a26a'],[19,'#162a31'],[11,'#8e3b24'],[6,'#e6bb7c']]){
     c.fillStyle=col;c.fillRect(-k,-k,2*k,2*k)
    }
    c.restore()
   }
  }
  c.setTransform(1,0,0,1,0,0)
  for(let i=0;i<w;i+=3){
   c.fillStyle='#161b1f44';c.fillRect(i,0,1,h);c.fillRect(0,i,w,1)
  }
  flecks(c,w,h,55)
 })})
}
export const rug=weave(false),blanket=weave(true)

export const landscape=new T.MeshLambertMaterial({map:paint(640,384,(c,w,h)=>{
 const g=c.createLinearGradient(0,0,0,h)
 g.addColorStop(0,'#374f5c');g.addColorStop(.5,'#ffc775');g.addColorStop(1,'#bacecc')
 c.fillStyle=g;c.fillRect(0,0,w,h)
 c.fillStyle='#ffe288';c.beginPath();c.arc(412,144,36,0,2*PI);c.fill()
 for(let j=0;j<4;j++){
  c.fillStyle=['#a39182','#63575a','#334650','#192a2f'][j]
  for(let i=0;i<w;i++){
   const y=95+52*j+sin(i*.018+j)*29+cos(i*.048)*13+rand()*8
   c.fillRect(i,y,1,h-y)
   if(j===3&&rand()<.15){
    const l=rand()*135+13
    for(let k=0;k<l;k++)c.fillRect(i-k*.2,y+k-l,k*.38+rand()*4,2)
   }
  }
 }
 flecks(c,w,h,38)
})})

export const tread=paint(96,192,(c,w,h)=>{
 c.fillStyle='#ffffff'
 c.beginPath();c.roundRect(15,9,66,106,[34,34,17,17]);c.fill()
 c.beginPath();c.roundRect(19,128,58,56,[9,9,22,22]);c.fill()
 c.globalCompositeOperation='destination-out'
 c.strokeStyle='#0009';c.lineWidth=5
 for(let y=22;y<184;y+=16){
  c.beginPath();c.moveTo(20,y);c.lineTo(48,y+9);c.lineTo(76,y);c.stroke()
 }
})
export const textile=paint(256,256,(c,w,h)=>{
 c.fillStyle='#e8e4de';c.fillRect(0,0,w,h)
 for(let i=0;i<256;i+=4){
  c.fillStyle='#2e292828';c.fillRect(0,i,w,1);c.fillRect(i,0,1,h)
 }
 flecks(c,w,h,72)
})
textile.wrapS=textile.wrapT=T.RepeatWrapping

// Keep the thin-ice decals separate. Only the intact sheet gets a sheen.
export function lakeIce(horizon,light){
 const mat=new T.MeshLambertMaterial()
 mat.onBeforeCompile=shader=>{
  Object.assign(shader.uniforms,{iceField:{value:field},skyColor:{value:horizon},iceSun:light.sun,iceTint:light.tint})
  shader.vertexShader='varying vec3 icePos;\n'+shader.vertexShader.replace('#include <project_vertex>',`#include <project_vertex>
   icePos=(modelMatrix*instanceMatrix*vec4(position,1.)).xyz;`)
  shader.fragmentShader='varying vec3 icePos;uniform vec3 iceSun,iceTint,skyColor;uniform sampler2D iceField;\n'+shader.fragmentShader
   .replace('#include <color_fragment>',`#include <color_fragment>
    vec2 uvIce=icePos.xz;
    vec4 frost=texture2D(iceField,uvIce*.13);
    vec4 frostFine=texture2D(iceField,uvIce*.68+frost.r*.16);
    float dust=smoothstep(.43,.88,.79*frost.r+.21*frostFine.r+.06*frostFine.b);
    float scuff=smoothstep(.71,.91,texture2D(iceField,uvIce*vec2(.52,3.8)+frost.r*.6).r);
    diffuseColor.rgb=mix(diffuseColor.rgb*vec3(.44,.67,.78),vec3(.71,.84,.91),dust*.79+scuff*.16);
    diffuseColor.rgb*=.78+.36*frost.g+.09*(frostFine.a-.5);`)
   .replace('#include <opaque_fragment>',`
    vec3 surface=normalize(vec3((frost.b-.5)*.064,1.,(frostFine.g-.5)*.047));
    vec3 eyeRay=normalize(cameraPosition-icePos);
    float glaze=(1.-dust)*(.08+.48*pow(1.-clamp(dot(surface,eyeRay),0.,1.),4.));
    vec3 reflected=reflect(-eyeRay,surface);
    float gleam=pow(max(0.,dot(reflected,iceSun)),135.);
    outgoingLight=mix(outgoingLight,skyColor,glaze)+glaze*gleam*iceTint*4.8;
    #include <opaque_fragment>`)
 }
 return mat
}
export function pennant(scene,x,z,light){
 const mat=new T.MeshLambertMaterial({color:0xe54719,side:T.DoubleSide,map:textile})
 const geo=new T.PlaneGeometry(.89,.46,22,5).translate(.445,0,0)
 const flag=new T.Mesh(geo,mat)
 flag.position.set(x,2.32,z)
 scene.add(flag)
 const coords=geo.attributes.position,rest=coords.array.slice()
 return ()=>{
  const t=light.seconds.value,wind=light.windForce.value
  for(let i=0;i<coords.count;i++){
   const u=rest[i*3],v=rest[i*3+1],wave=u*10.-t*(4+wind*8)+v*2
   coords.setXYZ(i,u*(.95+.03*wind),v+u*(.038*sin(wave)-.12*(1-wind)),u*(.084+.11*wind)*sin(wave+.24*cos(wave*2)))
  }
  coords.needsUpdate=true
  geo.computeVertexNormals()
 }
}
