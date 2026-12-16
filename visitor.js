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
 const navy=0x203847,brass=0xf2bc68
 const lamp=group(rig.arms[0].hand,0,-.116,0)
 for(const dir of [-1,1])rod(lamp,[0,.033,0],[dir*.067,-.076,0],.011,navy)
 piece(lamp,0,-.169,0,.145,.193,.145,brass,cylinder).material.emissive.set(0xff9621)
 for(const y of [-.066,-.27])piece(lamp,0,y,.0,.173,.027,.173,navy,cylinder)
 glow(0,-.17,0,.82,.86,0xff9836,.52,lamp)
 const breath=glow(0,-.052,.32,.4,.32,0xc0d7df,.15,head)
 let last='',start=0
 return (s,p,t,shot='')=>{
  root.visible=shot?shot==='arrival'||shot==='rescue':!!s.story.ending&&Math.floor(s.min/1440)>s.story.guestDay&&Math.hypot(p.x,p.z)<31
  if(!root.visible){last='';return}
  const id=shot||'today'
  if(last!==id||t<start){start=t;last=id}
  const age=t-start,u=Math.min(1,age/3.15)
  const travel=1-(1-u)**1.55,walk=1-ease(.63,1,u)
  const z=3.45-1.68*travel,x=.042+.7*travel
  root.position.set(x,porch(x,z),z)
  root.rotation.y=PI-.39-.63*ease(.62,1,u)+cos(t*1.4)*.045
  shadow()
  const wave=ease(.53,1,u)*(1-ease(5.5,7,age))
  rig.pose({time:t,phase:travel*3.1,amount:walk,step:.587,look:.3*sin(t*.82),wave,carry:true,floor:porch})
  // Cancel arm rotations so the lantern hangs under its handle.
  lamp.quaternion.identity()
  for(let b=lamp.parent;b?.isBone;b=b.parent)lamp.quaternion.premultiply(b.quaternion)
  lamp.quaternion.invert()
  lamp.rotateX(.21*cos(travel*PI*3.1-.65)*walk)
  const phase=(age*.53)%1
  breath.position.set(.085*phase,-.075+.215*phase,.34+.43*phase)
  breath.scale.setScalar(.06+.36*phase);breath.material.opacity=.19*sin(phase*PI)
 }
}
