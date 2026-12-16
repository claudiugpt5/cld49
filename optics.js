import * as T from './node_modules/three/build/three.module.js'

// Linear scene color stays separate from the HUD. The smallest quality tier
// renders straight to the canvas and never allocates offscreen buffers.
export const sunlight=new T.Vector3(-.25,.25,-1).normalize()
export const lightColor=new T.Color()
export const weatherLight={loadSnow:{value:.18},sun:{value:sunlight},tint:{value:lightColor},windForce:{value:0},seconds:{value:0},detailRange:{value:0}}
const vertexShader=`
varying vec2 v;
void main(){v=uv;gl_Position=vec4(position.xy,0.,1.);}`

const blur=`
uniform sampler2D image;
uniform vec2 offset;
uniform bool threshold;
varying vec2 v;
vec3 sampleLight(vec2 uv){
 vec3 c=texture2D(image,uv).rgb;
 float l=max(c.r,max(c.b,c.g));
 return threshold?min(vec3(3.),c)*smoothstep(.42,1.35,l):c;
}
void main(){
 vec3 light=sampleLight(v)*.227027;
 light+=.316216*(sampleLight(v+offset*1.384615)+sampleLight(v-offset*1.384615));
 light+=.070270*(sampleLight(v+offset*3.230769)+sampleLight(v-offset*3.230769));
 gl_FragColor=vec4(light,1.);
}`

const finish=`
uniform sampler2D image,depthTex,blurTex;
uniform vec2 pixel,clip,solar;
uniform float beams,aspect,exposure;
varying vec2 v;
float depthAt(vec2 uv){
 float z=texture2D(depthTex,uv).r;
 return clip.x*clip.y/(clip.y-z*(clip.y-clip.x));
}
// Compare opposite taps so an unoccluded slope does not darken like a crease.
float cavity(vec2 delta,float z,float scale){
 vec2 dz=vec2(z-depthAt(v+delta),z-depthAt(v-delta));
 float edge=smoothstep(.04,.65,(dz.x+dz.y)/scale);
 vec2 weight=smoothstep(vec2(.02),vec2(.65),dz/scale)*(1.-smoothstep(vec2(.28),vec2(1.25),dz));
 return edge*(weight.x+weight.y);
}
float luma(vec3 x){return dot(x,vec3(.2126,.7152,.0722));}
void main(){
 float z=depthAt(v);
 vec3 c=texture2D(image,v).rgb;
 // Resolve fine silhouette edges before adding the light scatter.
 vec3 a=texture2D(image,v+vec2(pixel.x,0.)).rgb,b=texture2D(image,v-vec2(pixel.x,0.)).rgb;
 vec3 d=texture2D(image,v+vec2(0.,pixel.y)).rgb,e=texture2D(image,v-vec2(0.,pixel.y)).rgb;
 vec2 slope=vec2(luma(a-b),luma(d-e));
 float edge=smoothstep(.055,.32,length(slope));
 c=mix(c,(a+b+d+e)*.25,.21*edge);
 if(z<36.){
  float r=clamp(.19/z,.003,.022);
  vec2 stepUV=vec2(r/aspect,r);
  float occlusion=cavity(stepUV*vec2(1.,0.),z,z*r)+cavity(stepUV*vec2(0.,1.),z,z*r)
   +cavity(stepUV*vec2(.36,.36),z,z*r*.5)+cavity(stepUV*vec2(.36,-.36),z,z*r*.5);
  c*=1.-min(.46,occlusion*.11)*(1.-smoothstep(20.,36.,z));
 }
 vec3 glow=texture2D(blurTex,v).rgb;
 c+=glow*.21;
 vec2 delta=solar-v;
 float dist=length(delta*vec2(aspect,1.));
 float grain=fract(52.982*fract(dot(gl_FragCoord.xy,vec2(.06711056,.00583715))));
 if(beams>.001&&dist<.94){
  // March toward the projected sun. Only unobstructed sky scatters light.
  float scatter=0.;
  for(int i=0;i<14;i++){
   float t=(float(i)+grain)/14.;
   vec2 at=v+delta*(t*.89);
   float vis=step(.999973,texture2D(depthTex,at).x);
   scatter+=vis*(1.-t*.79);
  }
  c+=vec3(1.,.51,.22)*scatter*.044*beams*exp(-dist*4.3)*smoothstep(.3,5.,z);
 }
 c*=exposure;
 // Soft shoulder retains color in the fire and in sunlit snow.
 c=max(vec3(0.),c-.002);
 c=c*(1.34*c+.21)/(c*(1.32*c+.64)+.135);
 c=mix(vec3(luma(c)),c,1.055);
 c+=vec3(.003,.006,.012)*exp(-luma(c)*14.);
 gl_FragColor=vec4(max(c,vec3(0.)),1.);
 #include <colorspace_fragment>
 gl_FragColor.rgb+=(grain-.5)/255.;
}`

export function optics(renderer,scene,camera,sun){
 const size=new T.Vector2(),projected=new T.Vector3(),eye=new T.Vector3()
 const hdr=renderer.extensions.has('EXT_color_buffer_float')&&renderer.capabilities.maxTextures>=10
 const type=hdr?T.HalfFloatType:T.UnsignedByteType
 const surface=new T.PlaneGeometry(2,2),ortho=new T.OrthographicCamera(-1,1,1,-1,0,1)
 function pass(fragmentShader,values){
  const uniforms=Object.fromEntries(Object.entries(values).map(([k,value])=>[k,{value}]))
  const mesh=new T.Mesh(surface,new T.ShaderMaterial({uniforms,vertexShader,fragmentShader,depthTest:false,depthWrite:false}))
  mesh.frustumCulled=false
  return mesh
 }
 const haze=pass(blur,{image:null,threshold:false,offset:new T.Vector2()})
 const final=pass(finish,{image:null,depthTex:null,blurTex:null,clip:new T.Vector2(camera.near,camera.far),
  pixel:new T.Vector2(),solar:new T.Vector2(),exposure:1,beams:0,aspect:1})
 const h=haze.material.uniforms,f=final.material.uniforms
 let main,first,second,quality=-1
 renderer.shadowMap.type=T.PCFSoftShadowMap
 // Trees use alpha-tested depth silhouettes. Exclude particles, camera gear,
 // unlit glass and the distant mountain mesh from the depth pass.
 scene.traverse(o=>{
  if(!o.isMesh||o.material.transparent||o.material.isShaderMaterial)return
  if(o.material.isMeshLambertMaterial||o.material.isMeshPhongMaterial||o.material.isMeshStandardMaterial){
   o.receiveShadow=true
   o.castShadow=!o.geometry.attributes.cover&&!o.material.emissive?.getHex()&&o.material.side!==T.BackSide
  }
  if(o.material.alphaTest>.2)o.castShadow=!o.userData.hasShadowProxy
 })
 camera.traverse(o=>{o.castShadow=false})
 function resize(level){
  const old=quality
  quality=level
  renderer.getDrawingBufferSize(size)
  const {x:w,y:hgt}=size
  sun.castShadow=renderer.shadowMap.enabled=quality>0
  if(old!==level){
   sun.shadow.map?.dispose();sun.shadow.map=null
   sun.shadow.mapSize.setScalar(level===2?2048:1024)
   Object.assign(sun.shadow.camera,{left:-24,right:24,top:24,bottom:-24,near:.5,far:107})
   sun.shadow.camera.updateProjectionMatrix()
   sun.shadow.normalBias=.034;sun.shadow.bias=-.00022
   renderer.shadowMap.autoUpdate=false
   renderer.shadowMap.needsUpdate=true
  }
  if(main&&old===level&&main.width===w&&main.height===hgt)return
  main?.dispose();first?.dispose();second?.dispose()
  main=first=second=null
  if(!quality)return
  main=new T.WebGLRenderTarget(w,hgt,{type,depthTexture:new T.DepthTexture(w,hgt)})
  const factor=level===2?4:6
  first=new T.WebGLRenderTarget(Math.ceil(w/factor),Math.ceil(hgt/factor),{type,depthBuffer:false})
  second=first.clone()
  f.image.value=main.texture;f.depthTex.value=main.depthTexture;f.blurTex.value=second.texture
  f.pixel.value.set(1/w,1/hgt);f.aspect.value=w/hgt
 }
 let last=-1
 function render(view=camera){
  if(!main){renderer.render(scene,view);return}
  const now=performance.now()
  if(now-last>(quality===2?40:95)||last<0){
   renderer.shadowMap.needsUpdate=true;last=now
  }
  renderer.setRenderTarget(main)
  renderer.render(scene,view)
  renderer.setRenderTarget(first)
  h.image.value=main.texture;h.threshold.value=true;h.offset.value.set(1.65/first.width,0)
  renderer.render(haze,ortho)
  renderer.setRenderTarget(second)
  h.image.value=first.texture;h.threshold.value=false;h.offset.value.set(0,1.65/first.height)
  renderer.render(haze,ortho)
  renderer.setRenderTarget(null)
  view.getWorldDirection(eye)
  projected.copy(view.position).addScaledVector(sunlight,60).project(view)
  f.solar.value.set(.5+.5*projected.x,.5+.5*projected.y)
  f.beams.value=eye.dot(sunlight)>.4&&Math.abs(projected.x)<1.07&&Math.abs(projected.y)<1.07?
   lightColor.r*(1-weatherLight.windForce.value):0
  f.exposure.value=hdr?1.09:1.04
  renderer.render(final,ortho)
 }
 return {resize,render}
}
