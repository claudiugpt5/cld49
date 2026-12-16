import * as T from './node_modules/three/build/three.module.js'
import {sunlight,lightColor,weatherLight} from './optics.js'

// A single, tileable field supplies wind-carved snow, ice, clouds and wood.
function noiseField(){
 const n=512,data=new Uint8Array(n*n*4)
 let seed=3814
 const grid=Float32Array.from({length:65536},()=>((seed=seed*16807%2147483647)/2147483647))
 function field(x,y,period){
  const u=x*period/n,v=y*period/n,i=u|0,j=v|0
  const dx=u-i,dy=v-j,a=dx*dx*(3-2*dx),b=dy*dy*(3-2*dy)
  const k=period-1,p=i&k,q=(i+1)&k,r=(j&k)*256,s=((j+1)&k)*256
  return ((1-a)*grid[p+r]+a*grid[q+r])*(1-b)+((1-a)*grid[p+s]+a*grid[q+s])*b
 }
 for(let y=0;y<n;y++)for(let x=0;x<n;x++){
  const i=(y*n+x)*4
  let sum=0
  for(let f=4,m=.49;f<=256;f*=2,m*=.53)sum+=field(x,y,f)*m
  data[i]=Math.min(255,sum*255)
  data[i+1]=255*field(x,y,16)
  data[i+2]=255*field(x,y,128)
  data[i+3]=255*((seed=seed*16807%2147483647)/2147483647)
 }
 const map=new T.DataTexture(data,n,n)
 map.wrapS=map.wrapT=T.RepeatWrapping
 map.generateMipmaps=true;map.minFilter=T.LinearMipmapLinearFilter;map.magFilter=T.LinearFilter
 map.needsUpdate=true
 return map
}
export const field=noiseField()
const base=new T.Color(),moon=new T.Vector3(.58,.47,-1).normalize()
const axis=new T.Vector3(),center=new T.Vector3(),right=new T.Vector3(),up=new T.Vector3()
const {sin,cos,max,min,exp,PI}=Math

export function illuminate(sun,air,scene,p,horizon,night,wind,hour,t){
 const a=(hour-18)*PI/12
 sunlight.set(-.245*cos(a)+.77*sin(a),.253-.92*sin(a),-cos(a)).normalize()
 const noon=max(0,min(1,(sunlight.y-.16)*1.62))
 const dark=night*night,clear=(1-wind)*(1-wind)
 const daylight=T.MathUtils.smoothstep(sunlight.y,-.06,.19)
 const peach=exp(-Math.pow((sunlight.y-.16)*3.3,2))
 weatherLight.seconds.value=t;weatherLight.windForce.value=wind
 horizon.set(0xa6cde2).lerp(base.set(0xffaf7b),peach).lerp(base.set(0x21395e),dark)
 horizon.lerp(base.set(0x8fa6bb).lerp(new T.Color(0x435f7a),dark),wind)
 scene.fog.color.set(0x9dbbd1).lerp(base.set(0xe4b5a4),peach*.62).lerp(base.set(0x314968),dark).lerp(horizon,wind*.86)
 scene.fog.density=.0115-.0025*T.MathUtils.clamp((p.x-260)/60,0,1)+wind*.049+wind**6*(.011+.008*Math.sin(t*.66))
 lightColor.set(0xffa05d).lerp(base.set(0xffefd7),noon).multiplyScalar(daylight*(1-dark)*clear)
 sun.color.set(0xffa566).lerp(base.set(0xffefd3),noon).lerp(base.set(0x8cbeff),1-daylight)
 sun.intensity=clear*(.64*(1-daylight)+(4.85-noon*1.72)*daylight*(1-dark))+wind*.15
 air.color.set(0xabcaff).lerp(base.set(0xc9e3ff),noon).lerp(base.set(0x89b6ef),dark)
 air.groundColor.set(0x7488a7).lerp(base.set(0xcaab94),noon*.55).lerp(base.set(0x394467),dark)
 air.intensity=(1.34+.3*noon)*(1-.69*dark)+wind*.33
 // Quantize the focus in light space to keep static shadows stable while walking.
 axis.copy(sunlight).lerp(moon,1-daylight);axis.y=max(.185,axis.y);axis.normalize()
 right.set(axis.z,0,-axis.x).normalize();up.crossVectors(axis,right)
 const unit=48/sun.shadow.mapSize.x
 center.copy(p)
 for(const v of [right,up,axis]){
  const dist=p.dot(v)
  center.addScaledVector(v,Math.round(dist/unit)*unit-dist)
 }
 sun.target.position.copy(center);sun.position.copy(center).addScaledVector(axis,55)
}

export function enrichSky(material){
 Object.assign(material.uniforms,{skyField:{value:field},sun:{value:sunlight}})
}

export function snowSurface(shader){
 Object.assign(shader.uniforms,weatherLight,{surfaceField:{value:field}})
 shader.vertexShader='varying vec3 place;\n'+shader.vertexShader.replace('#include <begin_vertex>',`#include <begin_vertex>
 place=(modelMatrix*vec4(position,1.)).xyz;`)
 shader.fragmentShader='varying vec3 place;uniform sampler2D surfaceField;uniform vec3 sun,tint;\n'+shader.fragmentShader
 .replace('#include <normal_fragment_maps>',`#include <normal_fragment_maps>
 vec2 q=place.xz;
 vec4 layer=texture2D(surfaceField,q*.071);
 vec4 ridges=texture2D(surfaceField,q*vec2(.088,.56)+.37*layer.r);
 vec4 crystal=texture2D(surfaceField,q*.45);
 float pack=clamp((.77-vColor.g)*2.1,0.,1.);
 float depth=length(vViewPosition);
 float micro=1.-smoothstep(4.,24.,depth);
 vec2 slope=(ridges.rg-.5)*vec2(.055,.138)+(layer.gr-.5)*.11+(crystal.ba-.5)*micro*(.072+.18*pack);
 normal=normalize(normal+mat3(viewMatrix)*vec3(slope.x,0.,slope.y));
 diffuseColor.rgb*=.79+.41*layer.r+.18*(ridges.r-.5)+micro*((crystal.b-.5)*.29+(crystal.a-.5)*.21);
 diffuseColor.rgb*=mix(vec3(1.),vec3(.81,.9,1.),pack*.47);
 `)
 .replace('#include <opaque_fragment>',`
 vec3 toEye=normalize(cameraPosition-place);
 float halfAngle=max(0.,dot(normal,mat3(viewMatrix)*normalize(sun+toEye)));
 float visibility=smoothstep(.002,.19,reflectedLight.directDiffuse.r);
 float dust=pow(max(0.,dot(-toEye,sun)),10.);
 float sparkle=smoothstep(.77,.94,crystal.a)*smoothstep(.43,.75,crystal.b)*micro;
 outgoingLight+=tint*visibility*(.19*pow(halfAngle,24.)+.115*dust+sparkle*(.38+2.7*dust));
 #include <opaque_fragment>`)
}

export function alpineRock(horizon,layer){
 return new T.ShaderMaterial({
  uniforms:{...weatherLight,horizon:{value:horizon},field:{value:field},distant:{value:layer}},
  side:T.DoubleSide,
  vertexShader:`varying vec3 ridgePos,ridgeNorm;
   void main(){ridgePos=position;ridgeNorm=normal;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`,
  fragmentShader:`varying vec3 ridgePos,ridgeNorm;
   uniform sampler2D field;
   uniform vec3 sun,tint,horizon;
   uniform float windForce,distant;
   void main(){
    vec3 n=normalize(ridgeNorm);
    vec3 ray=normalize(ridgePos);
    vec2 p=vec2(atan(ray.x,-ray.z)*2.546,ridgePos.y*.032);
    vec4 stone=texture2D(field,p+vec2(.02*ridgePos.y,.0));
    vec4 cliff=texture2D(field,p*vec2(3.3,1.2)+stone.r*.24);
    float strata=stone.r*.66+cliff.r*.34;
    float snow=smoothstep(.46,.555,strata+max(n.y,0.)*.097+.008*(ridgePos.y-29.)+.071*(cliff.b-.5));
    float face=clamp(dot(n,sun)*.6+.48,0.,1.);
    vec3 rock=mix(vec3(.066,.086,.14),vec3(.69,.77,.9),snow)*(.37+.72*strata);
    vec3 color=rock*(vec3(.26,.39,.61)*(.23+.81*horizon.b)+tint*face*1.14);
    float haze=clamp(.3+.23*distant+.77*exp(-max(0.,ridgePos.y)*.092),0.,1.);
    color=mix(color,horizon,haze);
    color+=tint*.72*exp(-length(ray-sun)*6.);
    gl_FragColor=vec4(mix(color,horizon,windForce),1.);
    #include <colorspace_fragment>
   }`
 })
}

export function treeLight(mat){
 mat.onBeforeCompile=shader=>{
  Object.assign(shader.uniforms,weatherLight)
  shader.vertexShader='uniform float seconds,windForce,detailRange; varying vec2 crown;\n'+shader.vertexShader
   .replace('#include <project_vertex>',`
    vec4 wp=modelMatrix*instanceMatrix*vec4(0.,0.,0.,1.);
    float fade=smoothstep(detailRange-6.,detailRange-1.,distance(wp.xz,cameraPosition.xz));
    transformed.x*=fade;
    float k=uv.y*uv.y*fade;
    transformed.x+=k*(.003+.021*windForce)*sin(seconds*1.47+wp.x*.44+wp.z*.11);
    crown=vec2(uv.y,fract(wp.x*.37+wp.z*.83));
    #include <project_vertex>`)
  shader.fragmentShader='uniform vec3 sun,tint;varying vec2 crown;\n'+shader.fragmentShader
   .replace('#include <color_fragment>',`#include <color_fragment>
    float snow=smoothstep(.047,.45,sampledDiffuseColor.g);
    float side=dot(normalize(vec3((vMapUv.x-.5)*2.,.35,.27)),sun);
    float rim=smoothstep(.22,.55,abs(vMapUv.x-.5)/max(.26,1.-vMapUv.y));
    diffuseColor.rgb*=.57+.32*crown.x+.25*crown.y;
    diffuseColor.rgb+=tint*(.015+.65*snow)*(.09+max(0.,side)*.31+rim*.59)*(.45+crown.x);
    `)
 }
 return mat
}
