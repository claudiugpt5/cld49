import {makeTrail} from './trail.js'
import {turn,blend} from './wildlife.mjs'
import {scene,ground,contact} from './world.js'
import {group,piece,ball} from './animation.js'
import {dispatch,onCall} from './rescue.mjs'
import {human} from './human.mjs'

export function hiker(){
 const rig=human('hiker'),{root,head}=rig
 scene.add(root)
 const shade=contact(root,1.93,2.46),seat=group(root)
 piece(seat,0,.168,-.075,.637,.411,.58,0x44655b,ball)
 const puff=piece(head,0,0,0,.1,.1,.1,0xd7e9f4,ball)
 puff.material.transparent=true;puff.material.depthWrite=false
 const tracks=makeTrail()
 let previous,previousStride=0,motion=0,recovery=0,rise=0
 return (s,p,t,dt,wind)=>{
  const w=s.patrol.watch
  tracks(w,p,t,wind)
  const q=dispatch(s),dx=p.x-q.x,dz=p.z-q.z
  const rescued=s.patrol.pickup>s.min
  root.visible=(rescued||onCall(s))&&Math.hypot(dx,dz)<45&&!(w?.phase==='trail'&&w.clue<2)
  if(!root.visible)return
  const standing=!!w&&['escort','safe'].includes(w.phase)
  if(w!==previous){
   previous=w;previousStride=w?.stride||0;motion=0;recovery=0;rise=standing?1:0
   root.rotation.y=Math.atan2(dx,dz)
  }
  const distance=w?.stride||0
  motion=blend(motion,distance-previousStride>.001?1:0,10,dt)
  previousStride=distance
  recovery=blend(recovery,rescued?1:0,1.35,dt)
  const facing=standing&&motion>.12?w.heading:Math.atan2(dx,dz)
  root.rotation.y=turn(root.rotation.y,facing,3,dt)
  root.position.set(q.x,ground(q.x,q.z),q.z)
  shade()
  rise=Math.max(0,Math.min(1,rise+(standing?1:-1)*dt*1.12))
  const upright=rise*rise*(3-2*rise),sit=1-upright
  seat.visible=sit>.04
  seat.position.z=-.31*upright
  const cold=w&&!rescued?Math.min(1,.32+(100-w.warmth)/70):0
  const look=Math.atan2(dx,dz)-root.rotation.y
  rig.pose({time:t,phase:distance/.57,step:.57,amount:motion*upright,sit,cold,limp:1,
   lean:.29*Math.sin(rise*Math.PI)-recovery*.054,floor:ground,look:.52*Math.sin(look),
   wave:sit*(.84+.16*Math.sin(t*2.3))*(1-recovery)})
  puff.visible=!!w
  if(w){
   const age=(t*.57)%1
   puff.position.set(wind*age*.45,-.08+.28*age,.29+age*.34)
   puff.scale.setScalar(.05+.33*age)
   puff.material.opacity=.32*Math.sin(age*Math.PI)
  }
 }
}
