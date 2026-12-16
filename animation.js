import {handleGrip} from './gloves.mjs'
import {ease} from './motion.mjs'
import * as T from './node_modules/three/build/three.module.js'
import {scene,ground,contact,glow,flames} from './world.js'
import {group,piece,rod,block,ball,cylinder} from './shapes.js'
import {herdsUpdate,inFrame} from './herd.js'
import {Batch,G,loft,slab,fanSlab,lathe,sheet,torusGeo,mixHex,shadeHex,lit,unlit} from './anim-kit.js'
export {group,piece,rod,block,ball,cylinder}
export {inFrame}
const {sin,cos,PI,abs,hypot,atan2,min,max,exp,sqrt,pow}=Math
const TAU=2*PI, damp=T.MathUtils.damp
const glassMat=new T.MeshPhongMaterial({color:0x8fb9cf,specular:0xd8f0ff,shininess:110,transparent:true,opacity:.46,depthWrite:false,side:T.DoubleSide})
const lampMat=new T.MeshLambertMaterial({color:0xfff1c8,emissive:0xf5a83c,emissiveIntensity:1.15})
const tailMat=new T.MeshLambertMaterial({vertexColors:true,emissive:0xc22212,emissiveIntensity:.85})
const plantMat=new T.MeshLambertMaterial({vertexColors:true})

// ---------------------------------------------------------------------------
// Gauge pod shared by the parked sled and the first-person dash.
// D is the dial centre; the face looks back toward +Z, tilted up 17°.
// ---------------------------------------------------------------------------
function addGauge(b,D){
 const ny=.296,nz=.955,uy=.955,uz=-.296,rxT=-.3016
 const at=(u,v,w)=>[D[0]+u,D[1]+v*uy+w*ny,D[2]+v*uz+w*nz]
 const pc=at(0,0,-.042)
 b.box(pc[0],pc[1],pc[2],.275,.14,.082,0x1c2429,rxT)
 const bp=at(0,.066,-.03)
 b.box(bp[0],bp[1],bp[2],.25,.02,.085,0x242d33,rxT)
 const dc=at(0,0,.002)
 b.put(G.cyl,dc[0],dc[1],dc[2],0xefe8d4,.100,.014,.100,1.2708)
 const rz=at(0,0,.010)
 b.put(torusGeo(.052,.0065,5,18),rz[0],rz[1],rz[2],0x2a3237,1,1,1,rxT)
 for(let k=0;k<=8;k++){
  const th=PI*(1-k/8),r=.037,maj=k%4===0
  const u=-sin(th)*r,v=cos(th)*r,p=at(u,v,.012)
  b.put(G.box,p[0],p[1],p[2],maj?0x202427:0x565b5e,.007,maj?.017:.011,.004,rxT,0,th)
 }
 // small red redline arc tick near the right end
 {const th=PI*.14,r=.037,p=at(-sin(th)*r,cos(th)*r,.012);b.put(G.box,p[0],p[1],p[2],0xc23e2b,.008,.015,.004,rxT,0,th)}
 const hc=at(0,0,.015)
 b.put(G.cyl,hc[0],hc[1],hc[2],0x222a2f,.022,.012,.022,1.2708)
 return {pos:at(0,0,.020),rx:rxT}
}
let needleGeo=null
function getNeedleGeo(){
 if(needleGeo)return needleGeo
 const n=new Batch()
 n.box(.017,0,0,.050,.0075,.004,0xdc3f26)
 n.box(-.012,0,0,.018,.012,.005,0xdc3f26)
 needleGeo=n.build(lit).geometry
 return needleGeo
}

// ---------------------------------------------------------------------------
// Snowmobile
// ---------------------------------------------------------------------------
let sledKit=null
function buildSledGeo(){
 if(sledKit)return sledKit
 const b=new Batch(),glass=new Batch(),hb=new Batch(),tb=new Batch()
 const RED=0xc23e2b,REDH=0xd04a34,REDD=0xa23324,DARK=0x1d252a,CH=0x222a2f,STEEL=0x8c9496,CHROME=0xb9c2c4,TR=0x1a2024,LUG=0x2a3237

 // ---- track belt: flat base, rounded rear, rising front ramp, lugs, bogies ----
 b.box(0,.095,.22,.50,.085,1.66,TR)
 b.rod([-.25,.168,1.05],[.25,.168,1.05],.133,TR)
 b.box(0,.20,-.86,.50,.085,.60,TR,.42)
 for(const s of [-1,1])b.box(s*.253,.098,.22,.014,.05,1.62,0x2e373c)
 for(let i=0;i<11;i++)b.box(0,.036,-.52+i*.15,.54,.034,.05,LUG)
 for(let k=1;k<=8;k++){
  const a=(-80+k*20)*PI/180
  b.box(0,.168+sin(a)*.130,1.05+cos(a)*.130,.54,.034,.05,LUG,a+PI/2)
 }
 for(const s of [-1,1])for(const z of [-.42,-.14,.14,.42,.70]){
  b.rod([s*.246,.19,z],[s*.306,.19,z],.135,0x14191c)
  b.rod([s*.300,.19,z],[s*.314,.19,z],.078,0xb0b8ba)
  b.rod([s*.312,.19,z],[s*.320,.19,z],.034,0x2b343a)
 }

 // ---- tunnel, running boards, snow flap ----
 b.put(slab([[-.31,.35],[.31,.35],[.255,.60],[-.255,.60]],2.02),0,0,.13,CH)
 b.box(0,.612,.13,.52,.03,2.04,0x2b343a)
 for(const s of [-1,1]){
  b.box(s*.345,.505,.40,.19,.035,1.30,0x1e2529)
  for(let i=0;i<6;i++)b.box(s*.345,.527,-.18+i*.20,.15,.014,.03,0x343e44)
  b.rod([s*.443,.512,-.26],[s*.443,.512,1.07],.016,STEEL)
  b.box(s*.345,.548,-.255,.19,.07,.03,0x232b30)
  b.box(s*.452,.540,.86,.014,.032,.12,0xe9a23a) // amber side reflector
 }
 // ---- seat: sculpted vinyl saddle with piping, seam strap and console ----
 b.put(loft([
  {z:-.44,y:.76,w:.235,h:.11,p:.62},{z:-.24,y:.775,w:.25,h:.125,p:.6},
  {z:.02,y:.78,w:.25,h:.135,p:.6},{z:.40,y:.79,w:.25,h:.15,p:.58},
  {z:.68,y:.80,w:.245,h:.155,p:.56},{z:.82,y:.795,w:.22,h:.135,p:.58},
  {z:.86,y:.77,w:.16,h:.08,p:.6}],(x,y)=>y>.905?0x2b353c:0x1a2126,{seg:14}),0,0,0)
 for(const s of [-1,1]){
  b.rod([s*.238,.80,-.20],[s*.252,.815,.42],.008,0xb07a50)
  b.rod([s*.252,.815,.42],[s*.243,.805,.80],.008,0xb07a50)
 }
 b.box(0,.951,.44,.45,.016,.04,0x10161a,.02)
 b.box(0,.958,.44,.04,.01,.05,0xb9c2c4)
 b.put(loft([{z:-.60,y:.905,w:.19,h:.06,p:.6},{z:-.50,y:.895,w:.25,h:.085,p:.6},{z:-.42,y:.86,w:.27,h:.09,p:.6}],0x1c2429,{seg:12}),0,0,0)
 b.box(0,.26,1.205,.52,.34,.022,0x171d21,-.16)
 b.rod([-.26,.44,1.155],[-.26,.09,1.20],.012,0x2c3439)
 b.rod([.26,.44,1.155],[.26,.09,1.20],.012,0x2c3439)
 b.box(0,.115,1.238,.24,.045,.012,0xe8e2d2,-.16)
 // tail lamp housings
 for(const s of [-1,1]){
  b.box(s*.2,.505,1.158,.16,.075,.03,0x1b2226)
  tb.box(s*.2,.505,1.177,.11,.042,.016,0xff6a4a)
 }

 // ---- rear cargo trunk, straps, tubular rack and platform ----
 const OL=0x4c6359,OL2=0x5b7466
 b.put(loft([
  {z:.80,y:.865,w:.27,h:.165,p:.5},{z:.84,y:.875,w:.30,h:.195,p:.5},
  {z:1.20,y:.875,w:.30,h:.195,p:.5},{z:1.25,y:.865,w:.27,h:.165,p:.5}],OL,{seg:12}),0,0,0)
 b.box(0,1.077,1.025,.60,.03,.44,OL2)
 for(const s of [-1,1]){
  b.box(s*.16,1.097,1.025,.032,.016,.42,0x1b2226)
  b.box(s*.16,.95,.797,.032,.27,.014,0x1b2226)
  b.box(s*.16,.95,1.253,.032,.27,.014,0x1b2226)
  b.box(s*.16,1.0,.787,.046,.046,.02,STEEL)
  b.rod([s*.32,.61,.72],[s*.32,1.0,.72],.018,CH)
  b.rod([s*.32,.61,1.29],[s*.32,1.0,1.29],.018,CH)
  b.rod([s*.32,1.0,.72],[s*.32,1.0,1.29],.018,CH)
  b.rod([s*.21,.695,1.29],[s*.21,.695,1.47],.02,CH)
  b.rod([s*.2,.61,1.13],[s*.21,.695,1.45],.018,CH)
 }
 for(const z of [1.34,1.41,1.47])b.rod([-.225,.695,z],[.225,.695,z],.018,CH)

 // ---- hood: sculpted loft, two-tone pan, crest stripe, flank stripes ----
 const hoodSecs=[
  {z:-1.42,y:.60,w:.17,h:.08,p:.7},
  {z:-1.36,y:.63,w:.26,h:.135,p:.66},
  {z:-1.20,y:.66,w:.35,h:.195,p:.64},
  {z:-.98,y:.675,w:.39,h:.235,p:.62},
  {z:-.78,y:.685,w:.41,h:.265,p:.62},
  {z:-.62,y:.70,w:.405,h:.27,p:.62},
  {z:-.50,y:.71,w:.37,h:.245,p:.62},
  {z:-.44,y:.70,w:.30,h:.19,p:.62},
 ]
 const hoodPaint=(x,y)=>y<.585?DARK:(y>.93&&abs(x)<.15?REDH:RED)
 b.put(loft(hoodSecs,hoodPaint,{seg:16}),0,0,0)
 b.put(loft([
  {z:-1.405,y:.698,w:.048,h:.012,p:.8},{z:-1.36,y:.773,w:.054,h:.014,p:.8},
  {z:-1.20,y:.862,w:.058,h:.014,p:.8},{z:-.98,y:.916,w:.062,h:.014,p:.8},
  {z:-.78,y:.956,w:.066,h:.014,p:.8},{z:-.62,y:.976,w:.066,h:.014,p:.8},
  {z:-.50,y:.962,w:.066,h:.012,p:.8}],0xe8e2d2,{seg:10}),0,0,0)
 for(const s of [-1,1]){
  b.box(s*.404,.708,-.71,.016,.056,.20,0xe8e2d2)
  b.box(s*.392,.705,-.89,.016,.054,.19,0xe8e2d2,0,s*.105,0)
 }

 // ---- belly pan & front bumper ----
 b.box(0,.295,-.72,.44,.27,.78,0x1e262b)
 b.box(0,.44,-.78,.50,.10,.62,0x232c31)
 b.box(0,.152,-.72,.34,.022,.74,0x4c565b)
 b.box(0,.50,-1.28,.28,.16,.34,0x1c2429,-.2)
 for(const s of [-1,1])b.rod([s*.21,.50,-1.27],[s*.25,.50,-1.50],.024,0x1a2125)
 b.rod([-.25,.50,-1.50],[.25,.50,-1.50],.024,0x1a2125)

 // ---- headlight bezel (lens goes in the emissive mesh) ----
 b.box(0,.662,-1.405,.33,.118,.06,0x14191c,-.30)
 hb.box(0,.662,-1.426,.245,.078,.026,0xfff1c8,-.30)

 // ---- windshield glass + rubber trim and struts ----
 const wFn=(u,v)=>{
  const s=u*2-1
  const y=.925+.445*v-.028*v*s*s
  const zc=-.69+.17*v
  const w=.35-.095*v
  const cv=.075-.025*v
  return [s*w,y,zc+cv*s*s]
 }
 glass.add(sheet(10,4,wFn),new T.Matrix4(),0x9fc6da)
 {
  const lo=[-1,-.5,0,.5,1].map(s=>wFn((s+1)/2,0))
  const hi=[-1,-.5,0,.5,1].map(s=>wFn((s+1)/2,1))
  for(let i=0;i<4;i++){
   b.rod(lo[i],lo[i+1],.015,0x171d21)
   b.rod(hi[i],hi[i+1],.009,0x20282d)
  }
  for(const s of [-1,1])b.rod([s*.30,.86,-.645],[s*.255,1.336,-.474],.012,0x1b2226)
  b.box(0,.962,-.585,.42,.022,.055,0x151b1f,-.35) // defroster vent at the glass base
 }

 // ---- handlebar, controls, gauge pod ----
 b.rod([0,.94,-.585],[0,1.13,-.50],.045,CH)
 b.rod([0,1.13,-.50],[0,1.172,-.487],.03,0x2b343a)
 b.rod([0,1.172,-.487],[-.40,1.17,-.462],.021,0x2c353b)
 b.rod([0,1.172,-.487],[.40,1.17,-.462],.021,0x2c353b)
 for(const s of [-1,1]){
  b.rod([s*.285,1.171,-.471],[s*.405,1.17,-.464],.031,0x161c20)
  for(let k=0;k<3;k++)b.rod([s*(.30+k*.035),1.171,-.471+k*.002],[s*(.305+k*.035),1.171,-.470+k*.002],.034,0x222a2f)
  b.rod([s*.405,1.17,-.464],[s*.425,1.17,-.463],.035,0x1d2529)
 }
 b.box(.265,1.195,-.475,.055,.055,.06,CH)
 b.rod([.24,1.185,-.515],[.36,1.165,-.53],.011,CHROME)
 b.box(-.265,1.195,-.46,.05,.05,.06,CH)
 b.box(-.292,1.213,-.44,.022,.018,.022,RED)
 b.put(loft([{z:-.525,y:1.212,w:.085,h:.028,p:.6},{z:-.49,y:1.215,w:.10,h:.042,p:.6},{z:-.452,y:1.21,w:.085,h:.028,p:.6}],0x1b2226,{seg:12}),0,0,0)
 const gauge=addGauge(b,[0,1.188,-.464])

 // ---- exhaust (right side, tucked under the running board) ----
 b.rod([.29,.41,-.56],[.352,.385,-.22],.034,0x3c4549)
 b.rod([.357,.385,-.22],[.357,.385,.36],.044,0x434c51)
 for(const z of [-.15,.02,.19])b.rod([.357,.385,z-.011],[.357,.385,z+.011],.050,0x2a3135)
 b.rod([.357,.385,.36],[.39,.42,.52],.026,0x3c4549)
 b.rod([.39,.42,.52],[.405,.435,.58],.032,0x7d8588)

 // ---- skis, spindles, A-arms, coil-over shocks, tie rods ----
 for(const s of [-1,1]){
  const x=s*.56,SB=0x1b2126
  b.box(x,.045,-.42,.155,.034,1.08,SB)
  b.box(x,.065,-.42,.03,.014,.92,0x39444a)
  b.box(x,.024,-.42,.026,.012,1.02,CHROME)
  let py=.05,pz=-.955
  for(const [ang,len] of [[.20,.17],[.50,.14],[.88,.09]]){
   const my=py+sin(ang)*len/2,mz=pz-cos(ang)*len/2
   b.box(x,my+cos(ang)*.017,mz+sin(ang)*.017,.155,.034,len+.025,SB,ang)
   py+=sin(ang)*len;pz-=cos(ang)*len
  }
  // tip loop handle
  b.rod([x-.055,.118,-1.115],[x-.048,.245,-1.085],.011,0x232b30)
  b.rod([x-.048,.245,-1.085],[x+.048,.245,-1.085],.011,0x232b30)
  b.rod([x+.048,.245,-1.085],[x+.055,.118,-1.115],.011,0x232b30)
  // spindle & pivot block
  b.box(x,.088,-.62,.11,.06,.17,CH)
  b.rod([x,.07,-.62],[x,.47,-.60],.04,0x3a4449)
  b.rod([x,.13,-.62],[x,.17,-.62],.056,0x2c353b)
  b.rod([x,.40,-.60],[x,.44,-.60],.056,0x2c353b)
  // A-arms
  const LX=s*.52
  b.rod([s*.235,.19,-.84],[LX,.17,-.61],.026,0x2c353b)
  b.rod([s*.235,.19,-.40],[LX,.17,-.59],.026,0x2c353b)
  b.ball(LX,.17,-.60,.078,.078,.078,0x323c42)
  b.rod([s*.235,.43,-.78],[s*.49,.44,-.59],.022,0x2c353b)
  b.rod([s*.235,.43,-.42],[s*.49,.44,-.59],.022,0x2c353b)
  b.ball(s*.49,.44,-.59,.068,.068,.068,0x323c42)
  b.rod([s*.17,.34,-.68],[s*.50,.31,-.585],.012,STEEL)
  // coil-over shock
  const sa=[s*.505,.21,-.615],sb=[s*.27,.71,-.56]
  b.rod(sa,sb,.018,0x3a4449)
  b.rod([s*.505,.21,-.615],[s*.49,.255,-.612],.042,0x2a3237)
  b.rod([s*.278,.695,-.561],[s*.288,.662,-.562],.042,0x2a3237)
  b.coil(sa,sb,5,.05,.012,0xd2452c,.22,.74)
 }

 sledKit={
  body:b.build(lit).geometry,
  glass:glass.build(glassMat).geometry,
  head:hb.build(lampMat).geometry,
  tail:tb.build(tailMat).geometry,
  needle:getNeedleGeo(),gauge
 }
 return sledKit
}

let dashKit=null
function buildDashGeo(){
 if(dashKit)return dashKit
 const d=new Batch(),g=new Batch()
 d.put(loft([
  {z:-1.20,y:-.50,w:.26,h:.09,p:.62},
  {z:-1.04,y:-.48,w:.40,h:.145,p:.6},
  {z:-.88,y:-.455,w:.455,h:.17,p:.6},
  {z:-.72,y:-.46,w:.41,h:.145,p:.6},
  {z:-.60,y:-.475,w:.30,h:.095,p:.6}],(x,y)=>y<-.56?0x1d252a:(y>-.36&&abs(x)<.14?0xd04a34:0xc23e2b),{seg:16}),0,0,0)
 d.put(loft([
  {z:-1.19,y:-.404,w:.05,h:.012,p:.8},{z:-1.04,y:-.329,w:.058,h:.014,p:.8},
  {z:-.88,y:-.279,w:.062,h:.014,p:.8},{z:-.72,y:-.309,w:.066,h:.014,p:.8},
  {z:-.61,y:-.373,w:.06,h:.012,p:.8}],0xe8e2d2,{seg:10}),0,0,0)
 g.rod([0,0,0],[-.41,0,0],.024,0x232b30)
 g.rod([0,0,0],[.41,0,0],.024,0x232b30)
 for(const s of [-1,1]){
  g.rod([s*.275,0,0],[s*.405,0,0],.031,0x151b1f)
  g.rod([s*.405,0,0],[s*.425,0,0],.035,0x1d2529)
 }
 g.put(loft([{z:-.055,y:.006,w:.075,h:.03,p:.6},{z:-.02,y:.012,w:.112,h:.046,p:.6},{z:.02,y:.012,w:.112,h:.046,p:.6},{z:.055,y:.006,w:.075,h:.03,p:.6}],0x1b2226,{seg:12}),0,0,0)
 g.box(.24,.012,.05,.055,.06,.065,0x222a2f)
 g.rod([.215,.005,.085],[.35,-.015,.10],.010,0xb9c2c4)
 g.box(-.24,.012,.045,.05,.05,.06,0x222a2f)
 g.box(-.275,.032,.03,.024,.022,.024,0xc23e2b)
 const gauge=addGauge(g,[0,.012,.046])
 dashKit={cowl:d.build(lit).geometry,grips:g.build(lit).geometry,gauge,needle:getNeedleGeo()}
 return dashKit
}

function machine(cam){
 const sled=group(scene),dash=group(cam),grips=group(dash,0,-.224,-.51)
 sled.name='sled';dash.name='dash';grips.name='grips'
 const kit=buildSledGeo(),dk=buildDashGeo()
 const shadow=contact(sled,2.3,4.5)
 sled.add(new T.Mesh(kit.body,lit))
 sled.add(new T.Mesh(kit.glass,glassMat))
 sled.add(new T.Mesh(kit.head,lampMat))
 sled.add(new T.Mesh(kit.tail,tailMat))
 const sNeedle=new T.Mesh(kit.needle,lit)
 sNeedle.position.set(kit.gauge.pos[0],kit.gauge.pos[1],kit.gauge.pos[2])
 sNeedle.rotation.set(kit.gauge.rx,0,PI)
 sled.add(sNeedle)
 const lampHalo=glow(0,.665,-1.48,1.05,.72,0xffc978,.24,sled)
 dash.add(new T.Mesh(dk.cowl,lit))
 grips.add(new T.Mesh(dk.grips,lit))
 const needle=new T.Mesh(dk.needle,lit)
 needle.position.set(dk.gauge.pos[0],dk.gauge.pos[1],dk.gauge.pos[2])
 needle.rotation.set(dk.gauge.rx,0,PI)
 grips.add(needle)
 let lastT=-1,dRoll=0,dPitch=0,shake=0
 return (s,t,steer,speed)=>{
  const v=s.sled
  sled.visible=!s.riding&&cam.position.distanceToSquared(sled.position)<8100
  sled.position.set(v.x,ground(v.x,v.z)+.05,v.z);sled.rotation.y=v.yaw
  if(sled.visible)shadow()
  dash.visible=!!s.riding
  const dt=lastT<0||t<lastT?0:min(.1,t-lastT)
  lastT=t
  const sp=min(1,abs(speed)/11),moving=min(1,abs(speed)/9)
  const th=PI*(1-sp)
  if(dt===0){dRoll=0;dPitch=0;shake=moving;needle.rotation.z=th;sNeedle.rotation.z=th}
  else{
   dRoll=damp(dRoll,-steer*(.025+.03*moving),9,dt)
   dPitch=damp(dPitch,-moving*.012+(steer*steer*moving*.03),8,dt)
   shake=damp(shake,moving,4,dt)
   needle.rotation.z=damp(needle.rotation.z,th,9,dt)
  }
  // subtle engine buzz at idle, stronger rumble under throttle
  dash.position.y=.002*sin(t*39)+.0016*shake*sin(t*53)
  dash.rotation.z=dRoll+.0025*shake*sin(t*47)
  dash.rotation.x=dPitch+.0016*shake*sin(t*61)
  grips.rotation.y=-steer*.217
  lampHalo.material.opacity=.22+.05*sin(t*2.3)+.03*sin(t*41)
 }
}

// ---------------------------------------------------------------------------
// Campfire
// ---------------------------------------------------------------------------
let fireKit=null
function buildFireGeo(){
 if(fireKit)return fireKit
 const b=new Batch(),c=new Batch()
 const pal=[0x676463,0x5e5c60,0x747170,0x6b6661]
 for(let j=0;j<11;j++){
  const a=j/11*TAU+.09*sin(j*3.1),r=.535+.028*sin(j*2.3)
  const w=.30+.055*sin(j*3.7),h=.21+.05*cos(j*2.1),d=.25+.05*sin(j*1.7)
  b.orb(cos(a)*r,h*.40,sin(a)*r,w,h,d,pal[j%4],.2*sin(j),a+j*1.3,.15*cos(j*1.9))
 }
 for(let j=0;j<4;j++){
  const a=j*1.57+.55
  b.orb(cos(a)*.47,.055,sin(a)*.47,.16,.11,.14,pal[(j+1)%4],j,a)
 }
 // ash bed
 b.put(G.cyl,0,.022,0,0x2c2724,.90,.04,.90)
 for(let j=0;j<5;j++){
  const a=j*1.26+.3,r=.15+.08*sin(j*2.1)
  b.orb(cos(a)*r,.044,sin(a)*r,.24,.03,.19,j%2?0x77726b:0x5f5a55,0,a,0)
 }
 for(let j=0;j<6;j++){
  const a=j*1.05
  b.box(cos(a)*.27,.058,sin(a)*.27,.05,.025,.09,0x16110f,0,a*1.7,0)
 }
 // charred logs: bark toward the outer end, blackened toward the fire
 const paintLog=(x,y,z)=>{
  const t=(z+.39)/.78
  let col=t<.28?mixHex(0x6f4129,0x4c2b1c,t/.28):t<.62?mixHex(0x4c2b1c,0x2c1a12,(t-.28)/.34):mixHex(0x2c1a12,0x18110e,(t-.62)/.38)
  return y<0?shadeHex(col,.72):col
 }
 const logGeo=loft([
  {z:-.39,w:.047,h:.047,p:.95},{z:-.33,w:.060,h:.060,p:.95},{z:-.16,w:.067,h:.065,p:.95},
  {z:.02,w:.062,h:.064,p:.95},{z:.2,w:.068,h:.066,p:.95},{z:.33,w:.058,h:.058,p:.95},{z:.39,w:.046,h:.046,p:.95}],paintLog,{seg:9})
 for(let j=0;j<3;j++){
  const a=.55+j*TAU/3
  const ox=cos(a)*.37,oz=sin(a)*.37
  const ix=cos(a+.6)*.075,iz=sin(a+.6)*.075
  b.align(logGeo,[ox,.05,oz],[ix,.36,iz])
  c.orb(ix,.355,iz,.075,.055,.075,j===1?0xff8a24:0xffb23a)
 }
 b.align(logGeo,[-.31,.075,-.10],[.27,.15,.17])
 b.align(logGeo,[-.10,.07,.31],[.13,.16,-.25])
 // glowing coals
 const cp=[0xffb23a,0xff8a24,0xff6a1a,0xd93a12,0x8a2410,0xffd06a]
 for(let j=0;j<18;j++){
  const a=j*2.399,r=.04+.25*(.5+.5*sin(j*1.91+1.2)),sz=.05+.055*(.5+.5*sin(j*2.63))
  c.orb(cos(a)*r,.068+.02*sin(j*1.3),sin(a)*r*.9,sz,sz*.62,sz,cp[j%6],0,a)
 }
 fireKit={base:b.build(lit).geometry,coals:c.build(unlit).geometry}
 return fireKit
}

function campfire(){
 const root=group(scene),fire=group(root)
 const kit=buildFireGeo()
 root.add(new T.Mesh(kit.base,lit))
 const coals=new T.Mesh(kit.coals,unlit);fire.add(coals)
 const tongues=flames.clone()
 tongues.position.set(0,.71,0);tongues.scale.set(.84,.88,1);fire.add(tongues)
 const t2=flames.clone();t2.position.set(-.14,.64,.01);t2.scale.set(.44,.60,1);fire.add(t2)
 const t3=flames.clone();t3.position.set(.15,.62,.012);t3.scale.set(.34,.46,1);fire.add(t3)
 const halo=glow(0,.61,0,2.66,2.21,0xff7c24,.5,fire)
 const core=glow(0,.46,0,1.25,.95,0xffcb66,.34,fire)
 const sparks=Array.from({length:9},(_,j)=>glow(0,0,0,.03+.012*(j%3),.07+.03*(j%2),0xffb337,1,fire))
 return (f,p,t,minute)=>{
  root.visible=!!f&&hypot(f.x-p.x,f.z-p.z)<64
  if(!root.visible)return
  root.position.set(f.x,ground(f.x,f.z),f.z)
  fire.visible=f.until>minute
  if(!fire.visible)return
  fire.rotation.y=atan2(p.x-f.x,p.z-f.z)
  halo.material.opacity=.54+.053*sin(t*12)+.056*sin(t*7)
  core.material.opacity=.30+.06*sin(t*11+1.3)+.04*sin(t*17)
  tongues.scale.y=.88+.04*sin(t*9)
  t2.scale.set(.44+.035*sin(t*9+1),.60+.07*sin(t*7+.5),1);t2.position.x=-.14+.025*sin(t*5.3)
  t3.scale.set(.34+.03*sin(t*11+2),.46+.06*sin(t*8+1.7),1);t3.position.x=.15+.022*sin(t*6.1+1)
  for(let j=0;j<sparks.length;j++){
   const m=sparks[j]
   const life=(t*(.72+.06*(j%3))+j/9)%1
   const a=j*2.4+life*4.2
   const r=(.05+.19*(1-life))*(.55+.45*sin(j*1.7+.6))
   m.position.set(cos(a)*r+life*life*.22,.50+life*(1.05+.25*(j%2)),sin(a)*r*.85+.05)
   const k=sin(PI*Math.pow(life,.8))
   m.material.opacity=min(1,life/.08)*k*.95
   const sc=1-.5*life
   m.scale.set((.032+.012*(j%3))*sc,(.07+.03*(j%2))*sc,1)
  }
 }
}

export function actors(cam){
 const sled=machine(cam),fires=Array.from({length:5},campfire)
 const light=new T.PointLight(0xff9a41,0,7);scene.add(light)
 return (p,s,t,dt,steer,speed)=>{
  sled(s,t,steer,speed)
  for(let i=0;i<fires.length;i++)fires[i](s.fires[i],p,t,s.min)
  let f=null
  for(let i=0;i<s.fires.length;i++){
   const q=s.fires[i]
   if(q.until>s.min&&hypot(p.x-q.x,p.z-q.z)<8){f=q;break}
  }
  light.intensity=f?11+sin(t*12)+.8*sin(t*17.3):0
  if(f)light.position.set(f.x,ground(f.x,f.z)+.86,f.z)
  herdsUpdate(p,t,dt,s)
 }
}

// ---------------------------------------------------------------------------
// Fishing rig
// ---------------------------------------------------------------------------
let rodKit=null
function buildRodKit(){
 if(rodKit)return rodKit
 const SECS=7
 // handle: butt cap, cork rings, reel seat, foam fore grip, reel foot
 const hb=new Batch()
 hb.put(G.cyl,0,0,.135,0x1b2226,.076,.03,.076,PI/2)
 const corks=[0xbb8c57,0xc99a63,0xb98855,0xcc9e68,0xbd8f5b]
 for(let i=0;i<5;i++)hb.put(G.cyl,0,0,.115-i*.019,corks[i],.086+(i%2?.002:0),.0195,.086+(i%2?.002:0),PI/2)
 hb.put(G.cyl,0,0,-.022,0x262e33,.072,.075,.072,PI/2)
 hb.put(G.cyl,0,0,.006,0x8f989a,.082,.03,.082,PI/2)
 hb.put(G.cyl,0,0,-.064,0x8f989a,.079,.022,.079,PI/2)
 hb.put(G.cyl,0,0,-.116,0x1c2429,.07,.085,.07,PI/2)
 hb.put(G.cyl,0,0,-.074,0xb5432c,.076,.012,.076,PI/2)
 hb.box(-.015,-.038,-.055,.035,.03,.13,0x2b3439)
 hb.put(G.cyl,0,0,-.178,0x262d32,.03,.06,.03,PI/2)
 const handleMesh=hb.build(lit)
 // rod sections with thread wraps and line guides
 const secGeo=[]
 let rLast=0
 for(let i=0;i<SECS;i++){
  const sb=new Batch()
  const r0=.0155-.00115*i,r1=.0155-.00115*(i+1)
  rLast=r1
  sb.put(loft([{z:.002,w:r0,h:r0,p:1},{z:-.02,w:r0*.98,h:r0*.98,p:1},{z:-.128,w:r1,h:r1,p:1}],0x242b30,{seg:8}),0,0,0)
  sb.put(G.cyl,0,0,-.011,i%2?0xc79a4a:0xb5432c,r0*2+.0035,.022,r0*2+.0035,PI/2)
  if(i>=1){
   const gr=.0135-.0007*i,gy=-r1-gr*1.02,gz=i===SECS-1?-.123:-.121
   sb.put(torusGeo(gr,.0026,4,10),0,gy,gz,0xb9c2c4)
   sb.rod([0,-r1*.5,-.110],[0,gy+gr*.7,-.117],.0035,0x2a3136)
  }
  secGeo.push(sb.build(lit).geometry)
 }
 // spinning reel
 const rb=new Batch(),R=[-.052,-.068,-.125]
 rb.rod([-.015,-.045,-.05],[-.045,-.068,-.115],.016,0x2b3439)
 rb.put(G.cyl,R[0],R[1],R[2],0x2a3237,.088,.064,.088,0,0,PI/2)
 rb.put(G.ball,R[0]-.03,R[1],R[2]-.004,.05,.078,.07,0x323c42)
 rb.put(G.cyl,R[0],R[1]-.008,-.168,0x454f54,.08,.026,.08,PI/2)
 rb.put(G.cyl,R[0],R[1]-.008,-.192,0xd9cfb4,.064,.04,.064,PI/2)
 rb.put(G.cyl,R[0],R[1]-.008,-.215,0x9aa1a3,.072,.012,.072,PI/2)
 rb.put(G.cyl,R[0],R[1]-.008,-.228,0x22292d,.026,.018,.026,PI/2)
 rb.rod([R[0]+.036,R[1]-.02,-.166],[R[0]+.05,R[1]+.012,-.196],.004,0xb9c2c4)
 rb.rod([R[0]+.05,R[1]+.012,-.196],[R[0]+.02,R[1]+.046,-.206],.004,0xb9c2c4)
 rb.rod([R[0]+.02,R[1]+.046,-.206],[R[0]-.03,R[1]+.044,-.20],.004,0xb9c2c4)
 rb.rod([R[0]-.03,R[1]+.044,-.20],[R[0]-.048,R[1]+.016,-.176],.004,0xb9c2c4)
 // crank with wooden knob
 const cb=new Batch()
 cb.rod([.01,0,0],[-.014,0,0],.014,0x8f989a)
 cb.rod([-.012,0,0],[-.012,.058,0],.010,0x9aa1a3)
 cb.rod([-.012,.058,0],[-.064,.058,0],.007,0x9aa1a3)
 cb.put(G.cyl,-.08,.058,0,0x7a4a2e,.04,.044,.04,0,0,PI/2)
 cb.ball(-.102,.058,0,.03,.04,.04,0x8a5636)
 rodKit={handle:handleMesh.geometry,secGeo,reel:rb.build(lit).geometry,crank:cb.build(lit).geometry,reelPos:R,crankPos:[-.086,R[1],R[2]],tipY:-rLast-.009}
 return rodKit
}

let bobberGeo=null
function getBobberGeo(){
 if(bobberGeo)return bobberGeo
 const RED=0xd93724,CRM=0xefe9da
 const bg=new Batch()
 const prof=[[0,-.088],[.03,-.084],[.052,-.060],[.062,-.030],[.060,.004],[.050,.032],[.034,.052],[.018,.062],[.010,.066],[0,.066]]
 bg.put(lathe(prof,(x,y)=>y<-.03?RED:(y<.004?CRM:RED),14),0,0,0)
 bg.put(G.cyl,0,.10,0,CRM,.016,.07,.016)
 bg.ball(0,.142,0,.03,.032,.03,RED)
 bg.put(G.cyl,0,-.093,0,0x8f989a,.016,.014,.016)
 bobberGeo=bg.build(lit).geometry
 return bobberGeo
}

let troutKit=null
function buildTroutKit(){
 if(troutKit)return troutKit
 const BACK=0x3a554b,MID=0x6f9088,BELLY=0xd8d4bf,FIN=0x49605a,FIN2=0x3c514c,SPOT=0xcfc9a0
 const secs=[
  {z:-.340,y:-.010,w:.014,h:.016,p:.85},
  {z:-.305,y:-.006,w:.034,h:.044,p:.85},
  {z:-.255,y:0,w:.048,h:.070,p:.86},
  {z:-.180,y:.008,w:.056,h:.088,p:.88},
  {z:-.080,y:.010,w:.059,h:.096,p:.9},
  {z:.040,y:.012,w:.054,h:.086,p:.9},
  {z:.150,y:.014,w:.041,h:.064,p:.9},
  {z:.240,y:.014,w:.025,h:.043,p:.9},
  {z:.305,y:.012,w:.013,h:.026,p:.9},
 ]
 const paint=(x,y,z,a,s)=>{
  const t=(y-s.y)/s.h
  if(t>.22)return mixHex(MID,BACK,min(1,(t-.22)/.62))
  if(t<-.18)return mixHex(MID,BELLY,min(1,(-.18-t)/.6))
  return MID
 }
 function bodyAt(z){
  for(let i=0;i<secs.length-1;i++){
   const a=secs[i],b=secs[i+1]
   if(z>=a.z&&z<=b.z){
    const t=(z-a.z)/(b.z-a.z)
    return {y:a.y+(b.y-a.y)*t,w:a.w+(b.w-a.w)*t,h:a.h+(b.h-a.h)*t,p:a.p+(b.p-a.p)*t}
   }
  }
  return secs[secs.length-1]
 }
 function surfX(z,yn){
  const s=bodyAt(z),e=2/s.p,d=min(.999,abs(yn))
  return s.w*pow(max(0,1-pow(d,e)),1/e)
 }
 function spots(batch,list,pivotZ){
  for(const [z,yn,sz] of list){
   const s=bodyAt(z),sx=surfX(z,yn)+.001,sy=s.y+yn*s.h
   for(const s of [-1,1])batch.ball(s*sx,sy,z-pivotZ,.008,sz*.82,sz*1.12,SPOT)
  }
 }
 // --- head / forebody ---
 const s1=secs.slice(0,5).concat([{z:-.02,y:.011,w:.0565,h:.091,p:.9}])
 const b1=new Batch()
 b1.put(loft(s1,paint,{seg:12}),0,0,0)
 for(const s of [-1,1]){
  b1.ball(s*.043,.014,-.212,.014,.084,.058,0x53756f,s*.05,.4,0)
  b1.ball(s*.040,.028,-.272,.020,.036,.036,0xcfc9a4)
  b1.ball(s*.046,.028,-.274,.018,.022,.022,0x14171a)
 }
 b1.box(0,-.014,-.318,.024,.008,.052,0x2c3a35,.06)
 spots(b1,[[-.235,-.18,.026],[-.19,.28,.03],[-.14,-.08,.028],[-.105,.5,.03]],0)
 // pectoral fins
 const pecGeo=slab([[0,-.012],[.028,.052],[.09,.08],[.112,.046],[.086,.014],[.038,-.022]],.008)
 for(const s of [-1,1])b1.putO(pecGeo,s*.046,-.024,-.196,FIN2,1,1,1,0,-PI/2,s*-1.0,'ZYX')
 // pelvic fins
 const pelGeo=slab([[0,0],[.05,-.03],[.088,-.078],[.035,-.058]],.007)
 for(const s of [-1,1])b1.putO(pelGeo,s*.016,-.052,-.03,FIN,1,1,1,0,-PI/2,s*.28,'ZYX')
 // --- mid body ---
 const s2=[{z:-.03,y:.0106,w:.057,h:.092,p:.9},secs[5],secs[6]]
 const b2=new Batch(),P2=-.02
 b2.put(loft(s2,paint,{seg:12}),0,0,-P2)
 const dorsal=slab([[.012,.086],[.03,.16],[.075,.178],[.12,.082]],.012)
 b2.putO(dorsal,0,0,-P2,FIN,1,1,1,0,-PI/2,0)
 spots(b2,[[-.03,.44,.03],[.03,-.2,.026],[.085,.32,.03]],P2)
 // --- rear body ---
 const s3=[{z:.14,y:.0139,w:.0422,h:.0658,p:.9},secs[7],secs[8]]
 const b3=new Batch(),P3=.14
 b3.put(loft(s3,paint,{seg:12}),0,0,-P3)
 const adi=slab([[.21,.052],[.256,.047],[.247,.086]],.009)
 b3.putO(adi,0,0,-P3,FIN,1,1,1,0,-PI/2,0)
 const anal=slab([[.152,-.056],[.228,-.046],[.19,-.108]],.009)
 b3.putO(anal,0,0,-P3,FIN2,1,1,1,0,-PI/2,0)
 spots(b3,[[.18,.28,.026],[.235,-.1,.022]],P3)
 // --- tail fin ---
 const b4=new Batch()
 const tailGeo=fanSlab([0,0],[[0,.03],[.055,.07],[.122,.116],[.156,.108],[.104,.045],[.082,0],[.104,-.042],[.15,-.094],[.12,-.108],[.052,-.066],[0,-.028]],.012)
 b4.putO(tailGeo,0,0,0,FIN,1,1,1,0,-PI/2,0)
 troutKit={
  seg1:b1.build(lit).geometry,seg2:b2.build(lit).geometry,seg3:b3.build(lit).geometry,tail:b4.build(lit).geometry
 }
 return troutKit
}

export function fishing(cam){
 const bobber=group(scene,-25,.12,-10),pole=group(cam,.28,-.45,-.37)
 bobber.name='bobber';pole.name='pole'
 bobber.add(new T.Mesh(getBobberGeo(),lit))
 const kit=buildRodKit()
 pole.add(new T.Mesh(kit.handle,lit))
 const sections=[]
 let parent=group(pole,0,0,-.195)
 for(let i=0;i<kit.secGeo.length;i++){
  const joint=group(parent,0,0,i?-.128:0)
  joint.add(new T.Mesh(kit.secGeo[i],lit))
  sections.push(joint);parent=joint
 }
 const reel=group(pole,kit.reelPos[0],kit.reelPos[1],kit.reelPos[2])
 reel.add(new T.Mesh(kit.reel,lit))
 const crank=group(pole,kit.crankPos[0],kit.crankPos[1],kit.crankPos[2])
 crank.add(new T.Mesh(kit.crank,lit))
 const hold=handleGrip(pole,1,0,0,0,cam)
 const left=group(pole)
 const wind=handleGrip(left,-1,0,0,0,cam)
 // water rings around the float
 const ringGeo=new T.RingGeometry(.86,1,36)
 const rings=[0,1].map(()=>{
  const m=new T.Mesh(ringGeo,new T.MeshBasicMaterial({color:0xd8eef5,transparent:true,opacity:0,depthWrite:false,side:T.DoubleSide}))
  m.rotation.x=-PI/2;scene.add(m);return m
 })
 const cord=new T.Line(new T.BufferGeometry().setFromPoints(Array.from({length:17},()=>new T.Vector3())),new T.LineBasicMaterial({color:0xe8f1ee}))
 scene.add(cord);cord.name='cord'
 const trout=group(scene);trout.name='trout'
 const tk=buildTroutKit()
 trout.add(new T.Mesh(tk.seg1,lit))
 const tSeg2=group(trout,0,0,-.02),tSeg3=group(tSeg2,0,0,.16),tTail=group(tSeg3,0,0,.15)
 tSeg2.add(new T.Mesh(tk.seg2,lit));tSeg3.add(new T.Mesh(tk.seg3,lit));tTail.add(new T.Mesh(tk.tail,lit))
 const tip=new T.Vector3(),hand=new T.Vector3(),linePoint=new T.Vector3()
 let lastT=-1,lastCast=null,landed=0,bend=0,troutWig=0
 return (cast,t,mitts)=>{
  pole.visible=cord.visible=bobber.visible=!!cast;trout.visible=!!cast?.caught
  rings[0].visible=rings[1].visible=false
  if(!cast){lastCast=null;bend=0;landed=0;troutWig=0;lastT=t;return}
  if(lastT<0||t<lastT||cast!==lastCast){landed=0;troutWig=0;bend=0}
  const dt=lastT<0||t<lastT?0:min(.1,t-lastT)
  lastT=t;lastCast=cast
  const age=t-cast.start,bite=ease(0,.14,t-cast.bite)
  const draw=ease(0,.24,age)-ease(.24,.56,age)
  const f=cast.caught?ease(0,1,t-cast.caught):0
  const load=bite*(1-f),snap=sin(21*age)*exp(-4*age)
  const fly=ease(.32,.94,age)
  if(dt===0){landed=fly>.98?1:0;bend=load;troutWig=f}
  else{landed=damp(landed,fly>.98?1:0,12,dt);bend=damp(bend,load,14,dt);troutWig=damp(troutWig,f,10,dt)}
  pole.position.set(.224-.067*f,-.196-.29*(1-ease(0,.27,age))+.052*draw+.075*f,-.507+.093*draw)
  pole.rotation.set(.185+.73*draw+.36*f+.012*sin(t*3)+.019*load*sin(t*22)+.006*bend*sin(t*31),.27+.11*f,-.11+.086*draw)
  for(let i=0;i<sections.length;i++){
   const j=sections[i]
   j.rotation.x=-(.0045+.0095*i)*(load+.5*f+snap*2.2)
   j.rotation.y=(.002+.0032*i)*(snap*2.6*sin(age*17+.7)+load*.5*sin(t*26+.4*i))
  }
  crank.rotation.x=f*PI*6
  pole.updateWorldMatrix(true,true)
  left.position.copy(crank.localToWorld(hand.set(-.086,.058,0)))
  pole.worldToLocal(left.position)
  hold(mitts,.81+.15*load);wind(mitts,.76+.18*f)
  parent.localToWorld(tip.set(0,kit.tipY,-.126))
  const endY=.14+.019*sin(t*4)-bite*.284+.008*bite*sin(t*33)
  bobber.position.copy(tip).lerp(linePoint.set(-25,endY,-10),fly)
  bobber.position.y+=.36*sin(fly*PI)
  bobber.visible=!cast.caught&&age>.32
  bobber.rotation.set(.16*bite*sin(t*21),.5*sin(t*1.7)*landed,.12*sin(t*3.1)*landed)
  if(cast.caught){
   trout.position.copy(bobber.position).lerp(cam.position,f*.71)
   trout.position.y+=.45*sin(f*PI)+.05*sin(f*TAU*2)*(1-f)*f*4
   trout.rotation.set(1.13+.09*sin(t*11)*f,.53*sin(t*13),.44*cos(t*18))
   const w=troutWig
   tSeg2.rotation.set((.16*sin(t*17)+.10*sin(t*9+1))*w,(.14*sin(t*13+1))*w,0)
   tSeg3.rotation.set(.24*sin(t*17-.8)*w,.26*sin(t*13+.4)*w,0)
   tTail.rotation.set(.55*sin(t*23-.6)*w,.38*sin(t*19)*w,0)
  }else{
   tSeg2.rotation.set(0,0,0);tSeg3.rotation.set(0,0,0);tTail.rotation.set(0,0,0)
  }
  const pos=cord.geometry.attributes.position
  const end=cast.caught?trout.position:bobber.position
  const tap=1-fly
  const slack=(1-bite)*(1-f*.88)
  for(let i=0;i<pos.count;i++){
   const k=i/(pos.count-1)
   linePoint.copy(tip).lerp(end,k)
   const sag=(.11+.17*tap)*slack*sin(k*PI)
   const whip=tap*tap*.30*sin(k*PI)*sin(9*k-22*age)
   const breeze=.010*sin(k*PI)*sin(t*2.3+k*4.2)*slack
   pos.setXYZ(i,linePoint.x+breeze,linePoint.y-sag+whip,linePoint.z)
  }
  pos.needsUpdate=true
  // expanding water rings while the float sits on the lake
  const onWater=!cast.caught&&landed>.9
  for(let j=0;j<2;j++){
   const ring=rings[j]
   ring.visible=onWater
   if(!onWater)continue
   const u=(t*(bite>.05?.95:.42)+j*.5)%1
   const sc=.30+u*(bite>.05?.85:.42)
   ring.position.set(bobber.position.x,.069,bobber.position.z)
   ring.scale.set(sc,sc,1)
   ring.material.opacity=(.12+.46*bite)*(1-u)*(1-u)*min(1,u*8)
  }
 }
}

// ---------------------------------------------------------------------------
// Windowsill planter
// ---------------------------------------------------------------------------
function leafGeo(cLight,cDark,cVein,width){
 const cl=new T.Color(cLight),cd=new T.Color(cDark),cm=new T.Color(cVein)
 const bd=[new T.Color(cLight).multiplyScalar(.72),new T.Color(cDark).multiplyScalar(.72),new T.Color(cVein).multiplyScalar(.72)]
 const st=[[0,.05,0],[.2,.72,1],[.48,1,1],[.78,.66,.8],[1,0,0]],pos=[],col=[]
 const push=(p,c)=>{pos.push(p[0],p[1],p[2]);col.push(c.r,c.g,c.b)}
 const tri=(a,ca,b,cb,c,cc)=>{push(a,ca);push(b,cb);push(c,cc)}
 const quad=(a,ca,b,cb,c,cc,d,cd)=>{tri(a,ca,b,cb,c,cc);tri(a,ca,c,cc,d,cd)}
 for(let i=0;i<st.length-1;i++){
  const [t0,f0,r0]=st[i],[t1,f1,r1]=st[i+1]
  const w0=width*.5*f0,w1=width*.5*f1,m0=.105*r0,m1=.105*r1
  const L0=[-w0,0,t0],M0=[0,m0,t0],R0=[w0,0,t0],L1=[-w1,0,t1],M1=[0,m1,t1],R1=[w1,0,t1]
  const L0b=[-w0,0,t0],M0b=[0,m0-.022,t0],R0b=[w0,0,t0],L1b=[-w1,0,t1],M1b=[0,m1-.022,t1],R1b=[w1,0,t1]
  // top
  quad(L0,cl,L1,cl,M1,cm,M0,cm)
  quad(R0,cd,M0,cm,M1,cm,R1,cd)
  // underside
  quad(L0b,bd[0],M0b,bd[2],M1b,bd[2],L1b,bd[0])
  quad(R0b,bd[1],R1b,bd[1],M1b,bd[2],M0b,bd[2])
 }
 const g=new T.BufferGeometry()
 g.setAttribute('position',new T.Float32BufferAttribute(pos,3))
 g.setAttribute('color',new T.Float32BufferAttribute(col,3))
 g.computeVertexNormals();g.computeBoundingSphere()
 return g
}

let gardenKit=null
function buildGardenKit(){
 if(gardenKit)return gardenKit
 // ---------- wooden box with soil and a trowel ----------
 const b=new Batch()
 const WD=0x5a3826,WD2=0x6d452e,P1=0x8f5c3d,P2=0x98643f,P3=0x8a5839
 for(const sx of [-1,1])for(const sz of [-1,1])b.box(sx*.665,.48,sz*.185,.075,.68,.075,WD)
 b.box(0,.155,0,1.30,.03,.40,0x3a271c)
 for(let r=0;r<3;r++){
  const y=.255+r*.205
  b.box(0,y,.205,1.27,.185,.035,[P1,P2,P3][r])
  b.box(0,y,-.205,1.27,.185,.035,[P3,P1,P2][r])
  for(const sx of [-1,1])b.box(sx*.672,y,0,.035,.185,.31,[P2,P3,P1][r])
  for(const sx of [-1,1])for(const sz of [-1,1])b.box(sx*.585,y,sz*.226,.018,.018,.012,0x3b3e40)
 }
 b.box(0,.795,.20,1.44,.052,.08,WD2)
 b.box(0,.795,-.20,1.44,.052,.08,WD2)
 for(const s of [-1,1])b.box(s*.665,.795,0,.08,.052,.33,WD2)
 // feet and lower stretcher
 for(const s of [-1,1])b.box(s*.46,.065,0,.13,.13,.36,WD)
 b.box(0,.075,.165,1.12,.05,.05,WD)
 // soil mound
 b.box(0,.715,0,1.22,.05,.37,0x33231b)
 b.put(loft([{z:-.185,y:.752,w:.585,h:.02,p:.5},{z:-.08,y:.765,w:.61,h:.026,p:.5},{z:.06,y:.762,w:.61,h:.024,p:.5},{z:.185,y:.75,w:.585,h:.02,p:.5}],0x3d2a1f,{seg:12}),0,0,0)
 for(let i=0;i<9;i++){
  const x=sin(i*2.3)*.55,z=sin(i*1.7)*.14
  b.orb(x,.778,z,.06+.03*sin(i),.028,.05+.02*cos(i),i%3?0x2c1e17:0x55423a,0,i)
 }
 for(const [x,z] of [[-.36,.11],[.1,-.12],[.3,.1]])b.orb(x,.782,z,.045,.02,.035,0x7d7a74,0,x*3)
 // trowel resting in the soil
 {
  const px=.40,pz=.07
  b.box(px,.80,pz,.05,.012,.13,0xaeb6b8,.42,-.25,0)
  b.rod([px-.035,.815,pz+.065],[px-.075,.93,pz+.135],.012,0xa9744a)
  b.rod([px-.035,.815,pz+.065],[px-.045,.838,pz+.08],.015,0x9aa1a3)
  b.ball(px-.078,.94,pz+.14,.03,.03,.03,0x8a5a3a)
 }
 // plant tag
 {
  b.rod([-.545,.78,-.13],[-.545,.90,-.135],.008,0x8a6a48)
  b.box(-.545,.915,-.136,.095,.06,.01,0xe4dcc4,0,0,.12)
 }
 const boxMesh=b.build(lit)

 // ---------- plant templates ----------
 const stemGeo=loft([{z:0,w:.6,h:.6,p:1},{z:.5,w:.48,h:.48,p:1},{z:1,w:.3,h:.3,p:1}],0x4f6b3a,{seg:7})
 const stemGeoH=loft([{z:0,w:.45,h:.45,p:1},{z:.5,w:.36,h:.36,p:1},{z:1,w:.24,h:.24,p:1}],0x5c7248,{seg:7})
 const leafB=leafGeo(0x8fbb63,0x5f8f45,0xa9cf7a,.58),leafH=leafGeo(0x9bb38a,0x6d8c66,0xb9cba4,.34)
 const xs=[-.48,-.24,0,.24,.48]
 // berry bushes
 const pb=new Batch(),fb=new Batch(),bb=new Batch()
 for(let i=0;i<5;i++){
  const x=xs[i],hgt=.40+.035*sin(i*1.7)
  pb.putO(stemGeo,x,0,0,0x4f6b3a,.016,.016,hgt,-PI/2,0,0)
  const tiers=[[.075,.17,.20],[.16,.205,.1],[.25,.215,-.28],[.335,.175,-.66]]
  for(let t=0;t<tiers.length;t++){
   const [hy,ls,tilt]=tiers[t]
   for(const o of [0,PI]){
    const az=i*.7+t*2.25+o+.18*sin(i*3+t)
    pb.putO(leafB,x+sin(az)*.012,hy*hgt/.40+.012*sin(t*2+i),cos(az)*.012,undefined,ls,ls,ls*1.08,tilt,az,0,'YXZ')
   }
  }
  // berry clusters tucked under the leaves
  const cl=[[-.06,.19,.055,.058],[.035,.178,.068,.055],[-.025,.285,-.06,.06],[.05,.266,-.05,.052]]
  for(const [dx,dy,dz,s] of cl){
   const ripe=i%2===0
   fb.ball(x+dx,dy,dz,s,s*.92,s,ripe?0xd93a26:0xc73322,0,0,0)
   fb.orb(x+dx-.01,dy+.018,dz+.012,s*.42,s*.36,s*.42,0xf26a4e)
  }
  // blossoms
  for(const [dx,dy,dz] of [[-.03,.35,.02],[.04,.32,-.02],[-.06,.30,-.03]]){
   bb.orb(x+dx,dy,dz,.052,.04,.052,0xf3ecd8,0,dx*9)
   bb.orb(x+dx,dy+.012,dz,.02,.018,.02,0xe9c65a)
  }
 }
 // herbs
 const ph=new Batch(),hb2=new Batch()
 for(let i=0;i<5;i++){
  const x=xs[i],hgt=.32+.03*sin(i*2.1)
  ph.putO(stemGeoH,x,0,0,0x5c7248,.016,.016,hgt,-PI/2,0,0)
  ph.putO(stemGeoH,x+(i%2?-.02:.02),0,.02,0x5c7248,.013,.013,hgt*.86,-PI/2,0,(i%2?-.28:.28))
  const tiers=[[.07,.15,.18,.8],[.15,.175,.02,2.2],[.23,.16,-.34,3.9],[.30,.115,-.68,.6]]
  for(let t=0;t<tiers.length;t++){
   const [hy,ls,tilt,off]=tiers[t]
   for(const o of [0,PI]){
    const az=i*1.1+t*1.9+off+o
    ph.putO(leafH,x+sin(az)*.03,hy*hgt/.36+.012,cos(az)*.03,undefined,ls,ls,ls*1.1,tilt,az,0,'YXZ')
   }
  }
  for(const [dx,dy,dz] of [[0,.335,0],[.035,.31,.03],[-.04,.30,-.02]])
   hb2.orb(x+dx,dy,dz,.048,.036,.048,0xdcd3b8,0,dx*11)
 }
 // stems take a tint from vertex colours so use the shared lit material; build now
 gardenKit={
  box:boxMesh.geometry,
  berryPlants:pb.build(plantMat).geometry,berryFruit:fb.build(lit).geometry,berryBloom:bb.build(lit).geometry,
  herbPlants:ph.build(plantMat).geometry,herbBloom:hb2.build(lit).geometry
 }
 return gardenKit
}

export function garden(){
 const box=group(scene,-2.46,.17,-.87);box.name='planter'
 const kit=buildGardenKit()
 box.add(new T.Mesh(kit.box,lit))
 const plants=group(box,0,.775,0)
 const bPlants=new T.Mesh(kit.berryPlants,plantMat)
 const bFruit=new T.Mesh(kit.berryFruit,lit)
 const bBloom=new T.Mesh(kit.berryBloom,lit)
 const hPlants=new T.Mesh(kit.herbPlants,plantMat)
 const hBloom=new T.Mesh(kit.herbBloom,lit)
 plants.add(bPlants,bFruit,bBloom,hPlants,hBloom)
 return s=>{
  box.visible=!!s.gear.planter
  const c=s.crop
  plants.visible=!!c
  if(!c)return
  const g=min(1,max(0,c.growth/1080)),berry=c.id==='berry'
  plants.scale.set(.74+.26*g,.12+.88*g,.74+.26*g)
  bPlants.visible=berry;bFruit.visible=false;bBloom.visible=false;hPlants.visible=!berry;hBloom.visible=false
  // young growth is a touch lighter, mature foliage deeper
  const k=.88+.12*min(1,g*2.2)
  plantMat.color.setRGB(k*1.04,k*1.02,k*.96)
  if(berry){
   if(c.growth>810){
    const fs=min(1,max(0,(c.growth-810)/270))
    bFruit.visible=true;bFruit.scale.setScalar(.35+.65*ease(0,1,fs))
   }
   const bs=min(1,max(0,(c.growth-330)/120))*min(1,max(0,(840-c.growth)/90))
   if(bs>.02){bBloom.visible=true;bBloom.scale.setScalar(bs)}
  }else{
   const bs=min(1,max(0,(c.growth-540)/140))
   if(bs>.02){hBloom.visible=true;hBloom.scale.setScalar(.4+.6*bs)}
  }
 }
}
