import * as T from './node_modules/three/build/three.module.js'
import {tailor} from './skin.mjs'
const {sin,cos,PI}=Math
const leather=0x9f5d31,seam=0x542e21,patch=0x77412b,hemp=0xd6ab71
// Bind in the same vertical frame as the human rig, then turn the wrist
// towards the camera's forward axis. The thumb faces the opposite palm.
export function makeGlove(parent,side){
 const {joint,loft,box,oval,trim,finish}=tailor()
 const wrist=joint(null,'Wrist'),palm=joint(wrist,'Palm',0,-.071,0)
 const hand=new T.Group(),lining=new T.Group(),fingers=[]
 hand.name=side>0?'right glove':'left glove'
 parent.add(hand)
 loft(wrist,[
  [-.076,.063,.049,patch],[-.056,.065,.055,leather],[-.041,.067,.056,seam],
  [-.033,.069,.056,hemp],[-.027,.073,.06,patch],[-.012,.067,.065,0x283c3b],
  [.017,.071,.07,0x273c3e],[.028,.084,.085,0x172b32],[.048,.084,.084,0x3a6060],
  [.051,.085,.085,0xb47c43],[.064,.086,.084,0xd19c56],[.071,.086,.085,0x456565],
  [.089,.085,.085,0x314d50],[.117,.076,.077,0x22383d]],18)
 for(let i=0;i<24;i++){
  const a=i*PI/12
  trim(wrist,[.067*cos(a),-.015,.067*sin(a)],[.071*cos(a),.018,.071*sin(a)],.003,0x182b32)
 }
 box(wrist,side*.018,-.042,-.057,.042,.024,.009,0x442d22)
 box(wrist,side*.018,-.042,-.063,.028,.017,.007,0xc28b46)
 loft(palm,[[-.093,.054,.023,patch],[-.082,.064,.029,leather],
  [-.052,.065,.038,leather],[-.021,.061,.043,leather],[.014,.06,.044,patch,0,0,wrist,.7]],18)
 oval(palm,0,-.044,-.035,.101,.078,.016,0x633827)
 for(const x of [-.041,.041]){
  trim(palm,[x,-.068,-.037],[x,-.024,-.041],.0035,hemp)
  for(let i=0;i<5;i++)box(palm,x*.87,-.065+.009*i,-.041,.0023,.005,.002,0xb8834d)
 }
 for(let i=0;i<4;i++){
  const x=side*(i-1.5)*.029,ratio=[.93,1,.927,.762][i]
  const knuckle=joint(palm,'Digit '+i+' base',x,-.078+.006*(i===3),-.006)
  const middle=joint(knuckle,'Digit '+i+' middle',0,-.038*ratio,0)
  const tip=joint(middle,'Digit '+i+' tip',0,-.029*ratio,0)
  loft(knuckle,[
   [-.095*ratio,.007,.008,seam,0,0,tip,1],[-.089*ratio,.013,.014,patch,0,0,tip,1],
   [-.078*ratio,.014,.017,patch,0,0,tip,1],[-.066*ratio,.014,.016,seam,0,0,tip,.6],
   [-.055*ratio,.015,.017,leather,0,0,middle,1],[-.041*ratio,.015,.018,leather,0,0,middle,.81],
   [-.038*ratio,.014,.017,seam,0,0,middle,.48],[-.034*ratio,.016,.018,leather,0,0,middle,.09],
   [-.012,.016,.02,leather],[0,.016,.02,patch,0,0,palm,.27],[.014,.016,.021,patch,0,0,palm,.9]],10)
  trim(knuckle,[0,-.024,-.019],[0,-.01,-.02],.0021,hemp)
  fingers.push({knuckle,middle,tip})
 }
 const thumb=joint(palm,'Opposing thumb',-side*.043,-.004,.012)
 const end=joint(thumb,'Thumb tip',0,-.051,0)
 loft(thumb,[[-.093,.011,.011,seam,0,0,end,1],[-.086,.02,.018,patch,0,0,end,1],
  [-.067,.021,.022,patch,0,0,end,.95],[-.052,.021,.021,seam,0,0,end,.48],
  [-.041,.023,.024,leather],[-.025,.024,.026,leather],[0,.025,.026,patch],[.014,.019,.02,patch]],12)
 const shell=finish('Waxed leather')
 shell.rotation.x=PI/2
 hand.add(shell,lining)
 const fur=tailor(),cuff=fur.joint(null,'Cuff')
 for(let i=0;i<18;i++){
  const a=i*PI/9
  fur.oval(cuff,.065*cos(a),.061*sin(a),-.018,.044,.044,.062+.018*sin(i*3),i%3?0xe8c695:0xc19867)
 }
 fur.oval(cuff,0,.033,-.124,.127,.062,.141,0x8e5732)
 fur.box(cuff,0,.064,-.117,.066,.007,.049,0xb58552)
 lining.add(fur.finish('Fur lining'))
 function close(curl,pinch=false){
  const c=T.MathUtils.clamp(curl,0,1)
  palm.rotation.x=-.088*c
  for(let i=0;i<4;i++){
   const {knuckle,middle,tip}=fingers[i]
   const f=T.MathUtils.clamp(c*(pinch&&i===0?.73:1)+.038*i,0,1)
   knuckle.rotation.set(-.86*f,0,side*(i-1.5)*(.101-.09*f))
   middle.rotation.x=-1.24*f
   tip.rotation.x=-.08-.71*f
  }
  thumb.rotation.set(-.31-.66*c,side*(.21+.53*c),side*(-.82+.95*c),'ZXY')
  end.rotation.set(-.36-.4*c,0,side*(.17+.54*c))
 }
 close(.22)
 return {hand,side,fingers,lining,thumb,end,close}
}

// Mount a glove on a moving handle. The grip point stays on the handle
// regardless of its rotation while the sleeve always leads out of frame.
export function handleGrip(tool,side,x,y,z,cam){
 const glove=makeGlove(tool,side)
 const {hand,close,lining}=glove
 const anchor=new T.Vector3(x,y,z),axis=new T.Vector3(0,1,0),v=new T.Vector3()
 const sleeve=new T.Mesh(new T.CylinderGeometry(.077,.092,1,12),new T.MeshLambertMaterial({color:0x355653}))
 tool.add(sleeve)
 hand.rotation.set(-.12,side*.86,-side*1.27)
 hand.position.set(side*.044,.008,.148).applyQuaternion(hand.quaternion).add(anchor)
 return (mitts,pressure)=>{
  close(pressure);lining.visible=!!mitts
  cam.localToWorld(v.set(side*.36,-.49,-.148))
  tool.worldToLocal(v)
  v.sub(hand.position)
  sleeve.position.copy(hand.position).addScaledVector(v,.5)
  sleeve.scale.y=v.length()+.045
  sleeve.quaternion.setFromUnitVectors(axis,v.normalize())
 }
}
