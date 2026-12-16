import {ease} from './motion.mjs'
import {scene,ground,glow,contact} from './world.js'
import {group,piece,cylinder,rod} from './animation.js'
import {human} from './human.mjs'
const {sin,cos,PI}=Math
const porch=(x,z)=>{const u=ease(2.26,1.94,z);return ground(x,z)*(1-u)+.196*u}
export function visitor(){
 const rig=human('visitor'),{root,head}=rig
 scene.add(root)
 const shadow=contact(root,1.6,2.1)
 const navy=0x203847,brass=0xd9a04a
 const lamp=group(rig.arms[0].hand,0,-.116,0)
 // Storm lantern: bail handle, vented cap, glowing glass in a wire guard, base.
 for(const dir of [-1,1]){
  rod(lamp,[0,.036,0],[dir*.062,-.02,0],.009,navy)
  rod(lamp,[dir*.062,-.02,0],[dir*.07,-.062,0],.009,navy)
 }
 piece(lamp,0,.036,0,.034,.024,.034,brass,cylinder)
 piece(lamp,0,-.062,0,.172,.026,.172,navy,cylinder)
 piece(lamp,0,-.085,0,.132,.03,.132,brass,cylinder)
 piece(lamp,0,-.106,0,.16,.018,.16,navy,cylinder)
 piece(lamp,0,-.192,0,.124,.158,.124,0xffb347,cylinder).material.emissive.set(0xff8c1a)
 piece(lamp,0,-.192,0,.07,.166,.07,0xffe2a6,cylinder).material.emissive.set(0xffb040)
 for(let i=0;i<4;i++){
  const a=i*PI/2+PI/4
  rod(lamp,[.074*cos(a),-.106,.074*sin(a)],[.074*cos(a),-.272,.074*sin(a)],.007,navy)
 }
 piece(lamp,0,-.272,0,.168,.03,.168,navy,cylinder)
 piece(lamp,0,-.292,0,.12,.018,.12,brass,cylinder)
 glow(0,-.19,0,.9,.95,0xff9836,.55,lamp)
 const breath=glow(0,-.052,.32,.4,.32,0xc0d7df,.15,head)
 let last='',start=0
 return (s,p,t,shot='')=>{
  root.visible=shot?shot==='arrival'||shot==='rescue':!!s.story.ending&&Math.floor(s.min/1440)>s.story.guestDay&&Math.hypot(p.x,p.z)<31
  if(!root.visible){last='';return}
  const id=shot||'today'
  if(last!==id||t<start){start=t;last=id}
  const age=t-start,u=Math.min(1,age/3.15)
  const travel=1-(1-u)**1.55,walk=1-ease(.68,1,u)
  const settle=ease(.72,1,u)*(1-ease(.98,1.1,u))
  const z=3.45-1.68*travel,x=.042+.7*travel
  root.position.set(x,porch(x,z)-.012*settle,z)
  root.rotation.y=PI-.39-.63*ease(.62,1,u)+cos(t*1.4)*.045*(.4+.6*walk)
  shadow()
  // Walk in, settle, wave shoulder-led with a pause, then lower the arm.
  const wave=ease(2.85,3.45,age)*(1-ease(5.7,6.7,age))*(.9+.1*sin(t*2.2))
  const lean=.05*Math.sin(PI*ease(.62,.98,u))-.02*settle
  const look=(.24*Math.sin(t*.72+.4)+.06)*(1-.45*wave)
  rig.pose({time:t,phase:travel*3.1,amount:walk,step:.587,look,wave,carry:true,floor:porch,lean})
  // Cancel arm rotations so the lantern hangs under its handle.
  lamp.quaternion.identity()
  for(let b=lamp.parent;b?.isBone;b=b.parent)lamp.quaternion.premultiply(b.quaternion)
  lamp.quaternion.invert()
  lamp.rotateX(.2*cos(travel*PI*3.1-.65)*walk+.03*sin(t*1.7)*(1-walk))
  const phase=(age*.5)%1
  breath.position.set(.07*phase,-.075+.2*phase,.29+.42*phase)
  breath.scale.setScalar(.05+.34*phase);breath.material.opacity=.18*sin(phase*PI)
 }
}
