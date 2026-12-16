import * as T from './node_modules/three/build/three.module.js'
import {tailor} from './skin.mjs'
const {sin,cos,PI,max,min,abs,sqrt}=Math
const clamp=T.MathUtils.clamp
const dark=0x172431,rubber=0x201e20,leather=0x754533,brass=0xc58a44,ivory=0xf5dfab
const down=new T.Vector3(0,-1,0)
export function human(role){
 const player=role==='player',hiker=role==='hiker'
 const coat=player?0x345957:hiker?0xd35726:0x197373
 const seam=player?0x203f41:hiker?0x9d391c:0x12464d
 const pant=player?0x384957:hiker?0x354854:0x2a394f
 const root=new T.Group();root.name=role
 const {joint,loft,box,oval,trim,finish}=tailor()
 const pelvis=joint(null,'Pelvis',0,.905,0)
 const spine=joint(pelvis,'Spine',0,.128,0),chest=joint(spine,'Chest',0,.218,0)
 const neck=joint(chest,'Neck',0,.232,0),head=joint(neck,'Head',0,.118,0)
 const legs=[],arms=[]
 for(const side of [-1,1]){
  const label=side<0?'R':'L'
  const hip=joint(pelvis,label+' thigh',side*.102,0,0)
  const knee=joint(hip,label+' shin',0,-.442,0),foot=joint(knee,label+' ankle',0,-.427,0)
  const toe=joint(foot,label+' toe',0,-.045,.106)
  // Soft-shell trousers. The panels share weight through the knee bend.
  loft(hip,[
   [-.695,.071,.074,dark,0,0,knee,1],[-.61,.086,.091,pant,-.01,0,knee,1],
   [-.515,.084,.085,pant,0,0,knee,.96],[-.491,.088,.089,dark,0,0,knee,.83],
   [-.441,.092,.099,0x263542,.009,0,knee,.52],[-.394,.09,.094,dark,0,0,knee,.17],
   [-.369,.097,.097,pant,0,0,knee,.06],[-.34,.091,.092,pant],[-.31,.1,.111,pant],
   [-.175,.113,.121,pant],[-.075,.114,.132,pant,0,0,pelvis,.16],[.056,.119,.135,dark,0,0,pelvis,.68]
  ])
  box(hip,side*.091,-.205,.008,.054,.172,.158,0x293d44)
  box(hip,side*.107,-.151,.008,.034,.063,.17,0x4c6066)
  box(hip,side*.126,-.17,.008,.009,.023,.042,brass)
  trim(hip,[side*.084,-.32,.058],[side*.084,-.275,.076],.007,ivory)
  // Boots, double sole, instep, crossing laces and brass hooks.
  loft(foot,[[-.105,.084,.168,0x171b1e,.067],[-.075,.089,.176,rubber,.069],[-.063,.09,.176,0x987046,.069],
   [-.052,.09,.175,0x382a26,.069],[-.012,.084,.165,0x56372b,.067],[.011,.079,.157,leather,.063],
   [.042,.075,.113,leather,.022],[.093,.079,.089,0x4b2e26],[.18,.084,.095,leather],[.197,.084,.094,dark]])
  oval(toe,0,.022,.069,.154,.073,.132,0x312c29)
  box(foot,0,.1,.082,.073,.165,.029,0x362925)
  for(let j=0;j<4;j++)for(const d of [-1,1]){
   const y=.032+j*.031,z=.119-j*.006
   box(foot,d*.047,y,z-.012,.014,.017,.024,brass)
   trim(foot,[d*.047,y,z],[-d*.047,y+.031,z-.006],.006,0xd4ac76)
  }
  for(const y of [.161,.192])box(foot,0,y,.09,.138,.016,.026,0x252731)
  loft(knee,[[-.27,.086,.094,dark],[-.247,.097,.101,dark],[-.229,.093,.092,pant],[-.17,.102,.107,pant],
   [-.144,.096,.104,0x59645f],[-.126,.101,.109,pant],[-.097,.099,.098,dark]],14)
  box(knee,side*.065,-.145,.077,.028,.029,.026,brass)
  legs.push({side,hip,knee,foot,toe})
 }
 // Lower parka and belt stay visible when the player looks down.
 loft(pelvis,[[-.08,.242,.18,seam],[-.065,.247,.184,dark],[-.047,.25,.185,coat],
  [.043,.24,.17,coat,0,0,spine,.16],[.094,.226,.159,seam,0,0,spine,.47],[.136,.222,.151,coat,0,0,spine,.9]],20)
 box(pelvis,0,.06,.17,.37,.056,.034,dark)
 box(pelvis,0,.061,.194,.073,.045,.02,brass)
 box(pelvis,0,.061,.205,.048,.025,.005,0x392b27)
 for(const side of [-1,1]){
  box(pelvis,side*.151,.022,.143,.097,.112,.058,0x563626)
  box(pelvis,side*.151,.054,.175,.1,.049,.015,leather)
  box(pelvis,side*.151,.038,.184,.023,.021,.005,brass)
 }
 if(!player){
  const rows=[]
  for(let i=0;i<4;i++){
   const h=i*.106
   for(const [dy,r,c] of [[0,0,seam],[.012,.012,coat],[.057,.024,coat],[.097,.012,coat]]){
    const y=h+dy,w=clamp((y-.035)/.26,0,1)
    rows.push([y,.208+.026*sin(y*5)+r,.147+r,c,0,0,chest,w])
   }
  }
  loft(spine,rows,22)
  box(chest,0,.018,.174,.022,.441,.011,dark)
  box(chest,.002,.138,.187,.014,.056,.01,brass)
  box(chest,-.117,.106,.152,.113,.057,.024,seam)
  for(let i=0;i<3;i++)trim(chest,[-.159+i*.028,.094,.166],[-.14+i*.028,.124,.166],.008,ivory)
  // Rucksack secured by two contrasting shoulder straps.
  box(chest,0,-.01,-.205,.393,.508,.235,hiker?0x304656:leather)
  box(chest,0,.137,-.282,.39,.148,.154,seam)
  for(const side of [-1,1]){
   trim(chest,[side*.16,.214,.07],[side*.19,.07,.131],.054,dark,.038)
   trim(chest,[side*.19,.07,.131],[side*.129,-.205,.159],.047,dark,.04)
   box(chest,side*.164,-.049,.155,.05,.041,.023,brass)
   const which=side<0?'R':'L',collar=joint(chest,which+' clavicle',side*.125,.158,0)
   const arm=joint(collar,which+' arm',side*.139,-.011,0)
   const elbow=joint(arm,which+' elbow',0,-.304,0),hand=joint(elbow,which+' wrist',0,-.272,0)
   loft(arm,[[-.579,.074,.073,dark,0,0,elbow,1],[-.534,.081,.082,dark,0,0,elbow,1],
    [-.49,.086,.089,coat,0,0,elbow,1],[-.402,.094,.096,coat,0,0,elbow,.97],
    [-.354,.086,.093,seam,0,0,elbow,.87],[-.301,.084,.091,seam,0,0,elbow,.5],
    [-.263,.092,.098,coat,0,0,elbow,.18],[-.17,.097,.109,coat],
    [-.15,.095,.105,ivory],[-.131,.097,.106,ivory],[-.11,.104,.112,coat],
    [-.01,.108,.126,coat,0,0,collar,.09],[.06,.084,.098,coat,0,0,collar,.3],[.092,.044,.055,seam,0,0,collar,.5]],14)
   oval(hand,0,-.049,0,.118,.181,.143,0x49332b)
   for(let i=0;i<4;i++){
    const finger=joint(hand,which+' finger '+i,0,-.1,.051-.033*i)
    oval(finger,0,-.027,0,.069,.094,.043,0x69402c)
    finger.rotation.z=-side*.43
   }
   const thumb=joint(hand,which+' thumb',-side*.04,-.033,.05)
   oval(thumb,0,-.022,.014,.056,.104,.068,0x66412c)
   arms.push({side,collar,arm,elbow,hand})
  }
  // Hood profile, padded scarf, inset visor and reflected ridgeline.
  oval(head,0,0,-.041,.411,.445,.419,seam)
  oval(head,0,.013,.028,.383,.409,.317,0xe3b980)
  oval(head,0,.013,.065,.336,.355,.281,0x202c36)
  for(let i=0;i<19;i++){
   const a=i/18*PI*1.41-.205*PI
   oval(head,.164*cos(a),.177*sin(a),.115,.063,.061+.01*sin(i*7),.076,i%3?0xeac292:0xcfa373)
  }
  oval(head,0,.037,.179,.331,.151,.126,0x161e23)
  oval(head,0,.041,.2,.304,.119,.102,hiker?0x285a70:0x614026)
  for(const side of [-1,1]){
   trim(head,[side*.115,.061,.23],[side*.056,.071,.249],.014,0xa9d2d5)
   trim(head,[side*.055,.071,.249],[0,.057,.253],.01,0x7aa5b7)
  }
  oval(head,0,-.093,.114,.342,.148,.217,hiker?0x42343b:0x952f24)
  loft(neck,[[-.054,.185,.165,seam],[.012,.219,.19,coat],[.054,.214,.196,seam],[.068,.183,.16,coat]],18)
 }
 const mesh=finish(role+' winter clothing')
 root.add(mesh);mesh.castShadow=!player;mesh.receiveShadow=true
 const rig={player,root,mesh,pelvis,spine,chest,head,neck,legs,arms}
 attachPose(rig)
 return rig
}

// A stance foot travels backwards at walking speed in the local frame.
// The return arc brings the knee up without dragging the toe through snow.
export function stepPath(phase,side,step,amount,run=0){
 const f=(phase+(side<0?1:0))%2
 const lift=f<1?0:sin(PI*(f-1))**2
 const travel=f<1?.5-f:-.5+(f-1)**2*(3-2*(f-1))
 return {travel:step*travel*amount,lift:lift*amount*(.117+.083*run),
  roll:lift*amount*(.12+.31*cos(PI*(f-1)))}
}
// Narrow the return step during a sidestep to leave space for the other boot.
export function footOffset(side,travel,right,crouch=0,sit=0){
 const spread=.139+.027*sit+.024*crouch
 return side*(spread+clamp(side*travel*right*.74,-.023,.166))
}
function attachPose(rig){
 const {player,root,mesh,pelvis,spine,chest,neck,head,legs,arms}=rig
 const target=new T.Vector3(),axis=new T.Vector3(),bend=new T.Vector3(),upper=new T.Vector3(),lower=new T.Vector3()
 const q=new T.Quaternion(),footQ=new T.Quaternion(),angles=new T.Euler()
 const a=.442,b=.427
 let previousGear=false
 const {color,position,skinIndex}=mesh.geometry.attributes
 const folds=[]
 for(let i=0;i<position.count;i++){
  if(legs.some(l=>skinIndex.getX(i)===l.knee.slot)&&position.getY(i)<.37){
   folds.push([i,color.getX(i),color.getY(i),color.getZ(i)])
  }
 }
 rig.pose=({time=0,phase=0,amount=0,step=.664,run=0,forward=1,right=0,sit=0,crouch=0,limp=0,
   floor=()=>0,gaiters=false,look=0,wave=0,cold=0,carry=false,lean=0}={})=>{
  if(previousGear!==gaiters){
   for(const [i,r,g,b] of folds)color.setXYZ(i,gaiters?r*2.7+.09:r,gaiters?g*1.52+.033:g,gaiters?b*.74:b)
   previousGear=gaiters;color.needsUpdate=true
  }
  const stride=phase*PI,sway=sin(stride)*amount,breath=sin(time*2.45)
  const base=(player?.822:.899)-.025*amount*cos(stride*2)-.476*sit-.24*crouch-.036*limp*max(0,sway)
  pelvis.position.set(.03*sway,base,(player?-.32+.062*amount:0)-.098*crouch-.017*amount)
  spine.rotation.set(.044+.06*amount+.091*run+lean+.102*cold+.017*breath,.078*sway,.036*sway)
  chest.rotation.set(.027*breath,.035*sway,.009*cold*sin(24*time))
  neck.rotation.x=-.062-.65*lean+.05*breath
  head.rotation.set(.049*cos(time*2.4)+.083*cold,look,.028*sin(time*1.84))
  for(const leg of legs){
   const {side,hip,knee,foot,toe}=leg
   const frame=stepPath(phase,side,step,amount,run)
   const z=(player?.053-amount*(.166+.109*run):.037)+frame.travel*forward+.419*sit+.088*crouch
   const x=footOffset(side,frame.travel,right,crouch,sit)
   const wy=clamp(floor(root.position.x+x*cos(root.rotation.y)+z*sin(root.rotation.y),
    root.position.z+z*cos(root.rotation.y)-x*sin(root.rotation.y))-root.position.y,-.115,.154)
   const roll=frame.roll*forward
   target.set(x,wy+.105+frame.lift+.134*max(0,roll),z).sub(pelvis.position).sub(hip.position)
   // A steep downhill or the end of a sprint stride can exceed reach.
   // Keep the sole down and shorten just that step in the horizontal plane.
   const limit=a+b-.0001
   const span=Math.hypot(target.x,target.z)
   const k=min(1,sqrt(max(0,limit*limit-target.y*target.y))/max(.0001,span))
   target.x*=k;target.z*=k
   const length=clamp(target.length(),.052,limit)
   axis.copy(target).normalize()
   bend.set(side*(.15+.19*sit),0,1)
   bend.addScaledVector(axis,-bend.dot(axis)).normalize()
   const along=(length*length+a*a-b*b)/(2*length)
   upper.copy(axis).multiplyScalar(along).addScaledVector(bend,sqrt(max(0,a*a-along*along)))
   lower.copy(axis).multiplyScalar(length).sub(upper)
   hip.quaternion.setFromUnitVectors(down,upper.normalize())
   q.setFromUnitVectors(down,lower.normalize())
   knee.quaternion.copy(hip.quaternion).invert().multiply(q)
   footQ.setFromEuler(angles.set(roll,side*.098+right*.16,0,'YXZ'))
   foot.quaternion.copy(q).invert().multiply(footQ)
   toe.rotation.x=-.3*max(0,roll)
  }
  for(const {side,arm,elbow,hand,collar} of arms){
   const raised=wave*(side>0?1:0),lamp=carry&&side<0
   collar.rotation.y=side*.095*sway
   collar.rotation.z=side*raised*.19
   arm.rotation.set(side*(lamp?.23:.41)*amount*cos(stride)-.13-.49*sit-.29*raised,side*.04,
     side*(.12+raised*1.27+.057*amount))
   elbow.rotation.set(-.31-.38*sit-.16*amount-.58*raised,.08*side,side*raised*(1.17+.28*sin(time*6)))
   hand.rotation.set(.08,-side*.22,side*raised*.32*sin(time*7))
  }
 }
}
