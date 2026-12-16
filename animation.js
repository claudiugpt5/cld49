import {handleGrip} from './gloves.mjs'
import {ease} from './motion.mjs'
import {deerMotion,stepDeer} from './wildlife.mjs'
import {herdPosition} from './north.mjs'
import {ranges} from './valley.mjs'
export {group,piece,rod,block,ball,cylinder}
import * as T from './node_modules/three/build/three.module.js'
import {blockedTree} from './wilderness.js'
import {scene,ground,trunks,contact,glow,flames} from './world.js'
const {sin,cos,PI,abs,hypot}=Math
const block=new T.BoxGeometry(),ball=new T.IcosahedronGeometry(.5,1),cylinder=new T.CylinderGeometry(.5,.5,1,14)
const black=0x172025,red=0xc6432d,cream=0xe6e1d1,metal=0x8c9496
function group(parent,x=0,y=0,z=0){
 const g=new T.Group();g.position.set(x,y,z);parent.add(g);return g
}
function piece(parent,x,y,z,w,h,d,c,shape=block){
 const m=new T.Mesh(shape,new T.MeshLambertMaterial({color:c}))
 m.position.set(x,y,z);m.scale.set(w,h,d);parent.add(m);return m
}
function rod(parent,a,b,w,c){
 const dir=new T.Vector3(...b).sub(new T.Vector3(...a))
 const obj=piece(parent,...a,w,dir.length(),w,c,cylinder)
 obj.position.addScaledVector(dir,.5)
 obj.quaternion.setFromUnitVectors(new T.Vector3(0,1,0),dir.normalize())
 return obj
}
function machine(cam){
 const sled=group(scene),dash=group(cam),grips=group(dash,0,-.224,-.51)
 const shadow=contact(sled,2.4,4.7)
 const lamp=piece(sled,0,.8,-1.23,.42,.13,.06,0xffdb94)
 lamp.material.emissive.set(0xfab854)
 piece(sled,0,.24,.41,.53,.45,1.56,black)
 for(let i=0;i<11;i++)piece(sled,0,.055,i*.15-.36,.61,.09,.055,0x354047)
 piece(sled,0,.53,.13,.74,.24,2.1,red)
 piece(sled,0,.74,.44,.62,.31,1.24,black,ball)
 piece(sled,0,.72,-.76,.86,.54,1.14,red,ball)
 piece(sled,0,.53,-1.16,.65,.25,.25,black)
 piece(sled,0,.79,1.02,.61,.45,.48,0x4c6359)
 for(const sign of [-1,1]){
  const x=sign*.59
  for(let j=0;j<4;j++){
   const z=j*.38-.15
   piece(sled,sign*.275,.239,z,.331,.056,.331,0x41494b,cylinder).rotation.z=PI/2
   piece(sled,sign*.309,.239,z,.128,.03,.128,metal,cylinder).rotation.z=PI/2
  }
  rod(sled,[x,.07,-1.23],[sign*.3,.43,-.92],.042,black)
  rod(sled,[x,.15,-1.51],[x,.32,-1.3],.038,red)
  rod(sled,[x,.32,-1.3],[x,.083,-1.16],.038,red)
  piece(sled,sign*.26,.545,1.19,.184,.078,.045,0xff4029)
  piece(sled,sign*.38,.484,.396,.102,.049,1.32,metal)
  piece(sled,sign*.32,.8,1.014,.042,.16,.22,0x26373a)
  piece(sled,sign*.194,.86,1.276,.091,.088,.027,metal)
  rod(sled,[sign*.354,.9,-.758],[sign*.354,1.298,-.56],.03,black)
  piece(sled,x,.065,-.83,.14,.08,1.25,black)
  piece(sled,x,.144,-1.52,.14,.08,.36,black).rotation.x=.55
  rod(sled,[x,.07,-.9],[sign*.23,.68,-.72],.066,metal)
  rod(sled,[x,.07,-.85],[sign*.26,.48,-.32],.048,black)
  piece(sled,sign*.398,.57,-.47,.02,.08,.96,cream)
  piece(sled,sign*.194,.8,1.02,.05,.5,.5,black)
  rod(sled,[0,1.07,-.33],[sign*.45,1.17,-.28],.06,black)
  rod(grips,[0,0,0],[sign*.41,0,0],.046,black)
  piece(grips,sign*.22,0,0,.039,.056,.055,red)
 }
 rod(sled,[0,.77,-.36],[0,1.08,-.33],.09,black)
 for(let i=0;i<4;i++)piece(sled,0,.463+.056*i,-1.291,.512,.018,.016,metal)
 piece(sled,0,1.3,-.56,.74,.03,.04,black)
 piece(sled,0,.94,1.018,.643,.084,.507,0x374940)
 const glass=piece(sled,0,1.1,-.66,.72,.44,.045,0x4b6a79)
 glass.rotation.x=.45;glass.material.transparent=true;glass.material.opacity=.66
 piece(dash,0,-.47,-.91,.92,.4,.7,red,ball)
 piece(grips,0,.004,0,.195,.134,.078,black).rotation.x=-.25
 const dial=piece(grips,0,.012,.046,.09,.026,.09,cream,cylinder)
 dial.rotation.x=1.27
 const needle=group(grips,0,.014,.061)
 piece(needle,.016,0,0,.038,.004,.004,red)
 return (s,t,steer,speed)=>{
  const v=s.sled
  sled.visible=!s.riding&&cam.position.distanceToSquared(sled.position)<8100
  sled.position.set(v.x,ground(v.x,v.z)+.05,v.z);sled.rotation.y=v.yaw
  if(sled.visible)shadow()
  dash.visible=!!s.riding;dash.position.y=.002*sin(t*39)
  grips.rotation.y=-steer*.217;needle.rotation.z=PI*(1-abs(speed)/11)
 }
}
function campfire(){
 const root=group(scene),fire=group(root)
 const tongues=flames.clone()
 tongues.position.set(0,.71,0);tongues.scale.set(.84,.88,1);fire.add(tongues)
 const halo=glow(0,.61,0,2.66,2.21,0xff7c24,.5,fire)
 const sparks=Array.from({length:7},()=>glow(0,0,0,.037,.086,0xffb337,1,fire))
 for(let j=0;j<10;j++)piece(root,.54*cos(j*.628),.09,.54*sin(j*.628),.33,.24,.26,0x676463,ball)
 for(let j=0;j<5;j++){
  const sign=j%2?1:-1
  piece(root,0,.14+j*.033,(j-2)*.11,.137,.88,.137,0x5d3528,cylinder).rotation.z=sign*1.41
 }
 return (f,p,t,minute)=>{
  root.visible=!!f&&hypot(f.x-p.x,f.z-p.z)<64
  if(!root.visible)return
  root.position.set(f.x,ground(f.x,f.z),f.z)
  fire.visible=f.until>minute
  if(!fire.visible)return
  fire.rotation.y=Math.atan2(p.x-f.x,p.z-f.z)
  halo.material.opacity=.54+.053*sin(t*12)+.056*sin(t*7)
  sparks.forEach((m,j)=>{
   const life=(t*.82+j/7)%1
   m.position.set(.19*sin(j*12+life*3)+life*life*.27,.49+life*1.14,.09)
   m.material.opacity=sin(PI*life)
  })
 }
}
function deer(x,z,i){
 const root=group(scene,x,0,z),body=group(root),head=group(body,0,1.06,-.53),legs=[]
 const shadow=contact(root,1.96,3.55),ears=[]
 herds.push({root,index:i})
 const brown=i%2?0x865638:0x9a6849
 piece(body,0,1,0,.54,.67,1.57,brown,ball)
 piece(body,0,.92,.59,.53,.69,.6,brown,ball)
 const tail=piece(body,0,1.01,.86,.24,.4,.26,cream,ball)
 piece(head,0,.32,-.17,.35,.92,.42,brown,ball).rotation.x=-.52
 piece(head,0,.67,-.42,.34,.36,.53,brown,ball)
 piece(head,0,.59,-.666,.23,.19,.28,0x574033,ball)
 for(const s of [-1,1]){
  piece(head,.14*s,.7,-.51,.049,.048,.048,black,ball)
  ears.push(piece(head,.17*s,.858,-.34,.119,.315,.093,brown,ball))
  if(i%2===0){
   rod(head,[s*.09,.8,-.4],[s*.34,1.34,-.26],.039,0xb49b77)
   for(let j=0;j<2;j++)rod(head,[s*(.16+.065*j),.94+j*.14,-.34],[s*(.29+.09*j),1.16+j*.14,-.55],.025,0xb49b77)
  }
  for(const a of [-1,1]){
   const hip=group(root,.151*s,.98,a*.51),knee=group(hip,0,-.49,0)
   piece(hip,0,-.16,0,.142,.66,.23,brown,ball)
   rod(knee,[0,0,0],[0,-.47,0],.064,0x453731)
   piece(knee,0,-.442,-.026,.082,.09,.136,black)
   legs.push({hip,knee,phase:s*a>0?0:PI})
  }
 }
 const herd=Math.floor(i/2),range=ranges[herd],q=root.position
 let m,journey
 return (p,t,dt,s)=>{
  const center=herdPosition(range,herd,s.min)
  const gx=x-range.x+center.x,gz=z-range.z+center.z
  if(journey!==s){
   journey=s;m=deerMotion(i)
   q.x=gx+sin(i)*3;q.z=gz+cos(i)*2
  }
  stepDeer(m,q,p,gx,gz,i,dt,t,s.riding)
  root.visible=hypot(q.x-p.x,q.z-p.z)<72
  if(!root.visible)return
  root.rotation.y=m.yaw+PI
  q.y=ground(q.x,q.z)
  const motion=m.weight,run=Math.min(1,m.speed/3.35)
  shadow()
  tail.rotation.x=-.3-.64*run-.17*sin(i+t*2.83)
  body.scale.z=1+.009*sin(t*2.5+i)*(1-motion)
  ears.forEach((ear,j)=>{
   const twitch=(t+i*.751+j*.22)%4.67
   ear.rotation.z=(1-2*j)*(.78-.36*motion+.37*sin(twitch*28)*Math.exp(-9*twitch))
  })
  body.position.y=.008*sin(t*1.65+i)+motion*(.016+.028*run)*sin(m.phase*2)
  head.rotation.x=m.head+.032*motion*sin(m.phase*2-.55)
  head.rotation.y=(1-motion)*.12*sin(t*.71+i)
  for(const l of legs){
   const f=m.phase+l.phase
   l.hip.rotation.x=motion*(.32+.25*run)*sin(f)
   l.knee.rotation.x=motion*(.36+.19*run)*Math.max(0,cos(f))
  }
 }
}
export function actors(cam){
 const sled=machine(cam),fires=Array.from({length:5},campfire)
 const animals=[[-20,18],[-16,22],[52,42],[55,38],[-83,-51],[-88,-52],[104,-100],[112,-103],[-69,110],[-69,116]].map(([x,z],i)=>deer(x,z,i))
 const light=new T.PointLight(0xff9a41,0,7);scene.add(light)
 return (p,s,t,dt,steer,speed)=>{
  sled(s,t,steer,speed)
  fires.forEach((update,i)=>update(s.fires[i],p,t,s.min))
  const f=s.fires.find(f=>f.until>s.min&&hypot(p.x-f.x,p.z-f.z)<8)
  light.intensity=f?11+sin(t*12):0
  if(f)light.position.set(f.x,ground(f.x,f.z)+.86,f.z)
  animals.forEach(fn=>fn(p,t,dt,s))
 }
}
export function fishing(cam){
 const bobber=group(scene,-25,.12,-10),pole=group(cam,.28,-.45,-.37)
 piece(bobber,0,.03,0,.125,.18,.125,0xd63121,ball)
 piece(bobber,0,.14,0,.028,.12,.028,cream)
 // The casting hand and reel move with the handle. Bend the upper rod
 // in short segments and attach the line to the actual animated tip.
 rod(pole,[0,0,.135],[0,0,-.224],.041,0x854124)
 rod(pole,[0,0,.1],[0,0,-.116],.051,black)
 const sections=[]
 let parent=group(pole,0,0,-.195)
 for(let i=0;i<6;i++){
  const joint=group(parent,0,0,i?-.13:0)
  rod(joint,[0,0,.004],[0,0,-.131],.018-.002*i,i%2?0xa35b31:metal)
  sections.push(joint);parent=joint
 }
 const reel=group(pole,-.049,-.061,-.127)
 piece(reel,0,0,0,.089,.092,.057,metal,cylinder).rotation.z=PI/2
 const crank=group(reel,-.046,0,0)
 rod(crank,[0,0,0],[0,.055,0],.011,black)
 rod(crank,[0,.055,0],[-.077,.055,0],.022,0x84472d)
 const hold=handleGrip(pole,1,0,0,0,cam)
 const left=group(pole)
 const wind=handleGrip(left,-1,0,0,0,cam)
 const cord=new T.Line(new T.BufferGeometry().setFromPoints(Array.from({length:13},()=>new T.Vector3())),new T.LineBasicMaterial({color:0xbad1d5}))
 scene.add(cord)
 const trout=group(scene)
 piece(trout,0,0,0,.13,.19,.61,0x668883,ball)
 const fin=group(trout,0,0,.233)
 piece(fin,0,0,.098,.043,.19,.174,0x8c6651,ball)
 for(const side of [-1,1])piece(trout,side*.046,.036,-.207,.034,.043,.044,black,ball)
 const tip=new T.Vector3(),hand=new T.Vector3(),linePoint=new T.Vector3()
 return (cast,t,mitts)=>{
  pole.visible=cord.visible=bobber.visible=!!cast;trout.visible=!!cast?.caught
  if(!cast)return
  const age=t-cast.start,bite=ease(0,.14,t-cast.bite)
  const draw=ease(0,.24,age)-ease(.24,.56,age)
  const f=cast.caught?ease(0,1,t-cast.caught):0
  const load=bite*(1-f),snap=sin(21*age)*Math.exp(-4*age)
  pole.position.set(.224-.067*f,-.196-.29*(1-ease(0,.27,age))+.052*draw+.075*f,-.507+.093*draw)
  pole.rotation.set(.185+.73*draw+.36*f+.012*sin(t*3)+.019*load*sin(t*22),.27+.11*f,-.11+.086*draw)
  for(let i=0;i<sections.length;i++)sections[i].rotation.x=-(.006+.012*i)*(load+.48*f+snap*2)
  crank.rotation.x=f*PI*6
  left.position.copy(crank.localToWorld(hand.set(-.085,.055,0)))
  pole.worldToLocal(left.position)
  hold(mitts,.81+.15*load);wind(mitts,.76+.18*f)
  parent.localToWorld(tip.set(0,0,-.13))
  const fly=ease(.32,.94,age)
  bobber.position.copy(tip).lerp(linePoint.set(-25,.14+.019*sin(t*4)-bite*.284,-10),fly)
  bobber.position.y+=.36*sin(fly*PI)
  bobber.visible=!cast.caught&&age>.32
  if(cast.caught){
   trout.position.copy(bobber.position).lerp(cam.position,f*.71);trout.position.y+=.45*sin(f*PI)
   trout.rotation.set(1.13,.53*sin(t*13),.44*cos(t*18))
   fin.rotation.y=.82*sin(t*26)
  }
  const pos=cord.geometry.attributes.position
  const end=cast.caught?trout.position:bobber.position
  for(let i=0;i<pos.count;i++){
   const k=i/(pos.count-1)
   linePoint.copy(tip).lerp(end,k)
   pos.setXYZ(i,linePoint.x,linePoint.y-(.114+.19*(1-fly))*(1-bite)*sin(k*PI),linePoint.z)
  }
  pos.needsUpdate=true
  cord.frustumCulled=false
 }
}
const herds=[]
export function inFrame(cam){
 const axis=cam.getWorldDirection(new T.Vector3())
 let closest=null,best=.953
 for(const {root,index} of herds){
  if(!root.visible)continue
  const to=root.position.clone().sub(cam.position);to.y+=1
  const d=to.length(),facing=axis.dot(to.normalize())
  if(facing<=best||d<2||d>39)continue
  let clear=true
  for(let i=1;i<d-1;i+=1){
   const x=cam.position.x+to.x*i,z=cam.position.z+to.z*i
   if(blockedTree(x,z,.68)||trunks.some(([u,v])=>(x-u)**2+(z-v)**2<.64)||ground(x,z)>cam.position.y+i*to.y||Math.abs(x)<4&&z<0&&z>-8){clear=false;break}
  }
  if(clear){best=facing;closest={id:Math.floor(index/2),distance:Math.round(d)}}
 }
 return closest
}
export function garden(){
 const box=group(scene,-2.46,.17,-.87)
 for(const s of [-1,1]){
  piece(box,s*.57,.36,0,.11,.73,.11,0x523626)
  piece(box,0,.67,s*.21,1.39,.26,.055,0x956042)
 }
 piece(box,0,.72,0,1.3,.09,.43,0x33231b)
 const plants=group(box,0,.78,0),fruit=group(plants)
 for(let i=0;i<5;i++){
  const x=(i-2)*.24
  piece(plants,x,.165,0,.025,.41,.026,0x43532e)
  for(const s of [-1,1]){
   piece(plants,x+s*.065,.22+.08*s,0,.21,.103,.119,0x629148,ball).rotation.z=s*.62
   piece(fruit,x+s*.06,.318,-.06,.082,.084,.093,0xd9472a,ball)
  }
 }
 return s=>{
  box.visible=!!s.gear.planter
  plants.visible=!!s.crop
  if(s.crop){plants.scale.y=.12+.88*s.crop.growth/1080;fruit.visible=s.crop.id==='berry'&&s.crop.growth>810}
 }
}
