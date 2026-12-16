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
 // Snow-capped boulder she rests on while waiting by the trail.
 piece(seat,0,.15,-.08,.66,.37,.6,0x4c676b,ball)
 piece(seat,0,.335,-.085,.54,.125,.48,0xdfe9ee,ball)
 piece(seat,0,.055,.2,.42,.15,.22,0xe3edf2,ball)
 piece(seat,-.29,.11,.13,.2,.25,.2,0x44605f,ball)
 piece(seat,.3,.09,.16,.15,.2,.17,0x55716f,ball)
 piece(seat,-.3,.228,.13,.17,.065,.17,0xe6eef2,ball)
 piece(seat,.3,.188,.16,.13,.05,.15,0xe6eef2,ball)
 const puff=piece(head,0,0,0,.1,.1,.1,0xd7e9f4,ball)
 puff.material.transparent=true;puff.material.depthWrite=false
 const tracks=makeTrail()
 let previous,previousStride=0,motion=0,recovery=0,rise=0,waveArm=0
 return (s,p,t,dt,wind)=>{
  const w=s.patrol.watch
  tracks(w,p,t,wind)
  const q=dispatch(s),dx=p.x-q.x,dz=p.z-q.z
  const rescued=s.patrol.pickup>s.min
  root.visible=(rescued||onCall(s))&&Math.hypot(dx,dz)<45&&!(w?.phase==='trail'&&w.clue<2)
  if(!root.visible)return
  const standing=!!w&&['escort','safe'].includes(w.phase)
  const toPlayer=Math.atan2(dx,dz)
  if(w!==previous){
   previous=w;previousStride=w?.stride||0;motion=0;recovery=0;rise=standing?1:0;waveArm=0
   root.rotation.y=toPlayer
  }
  const distance=w?.stride||0
  motion=blend(motion,distance-previousStride>.001?1:0,10,dt)
  previousStride=distance
  recovery=blend(recovery,rescued?1:0,1.35,dt)
  const facing=standing&&motion>.12?w.heading:toPlayer
  root.rotation.y=turn(root.rotation.y,facing,3,dt)
  root.position.set(q.x,ground(q.x,q.z),q.z)
  shade()
  // Rise takes about a second; she leans onto her knees before straightening.
  rise=Math.max(0,Math.min(1,rise+(standing?1:-1)*dt*1.05))
  const upright=rise*rise*(3-2*rise),sit=1-upright
  seat.visible=sit>.04
  seat.position.z=-.31*upright
  const cold=w&&!rescued?Math.min(1,.32+(100-w.warmth)/70):0
  // Track the player with the head, clamped so the neck never twists too far.
  let look=toPlayer-root.rotation.y
  look=Math.atan2(Math.sin(look),Math.cos(look))
  look=Math.max(-1,Math.min(1,look))*(standing?.5:.62)
  // She waves when the player is close and she is still seated; otherwise she
  // hunches over the fire warming her hands and shivering.
  const near=rescued||w?.phase==='trail'?0:Math.max(0,Math.min(1,(8.2-Math.hypot(dx,dz))/2.6))
  waveArm=blend(waveArm,near,2.8,dt)
  const wave=sit*waveArm*(.86+.14*Math.sin(t*2.35))
  const limp=upright*(rescued?0:1)
  const lean=.3*Math.sin(rise*Math.PI)-recovery*.054+.045*motion*upright
  rig.pose({time:t,phase:distance/.57,step:.57,amount:motion*upright,sit,cold,limp,
   lean,floor:ground,look,wave})
  puff.visible=!!w
  if(w){
   const age=(t*.57)%1
   puff.position.set(wind*age*.45,-.085+.29*age,.27+age*.36)
   puff.scale.setScalar((.045+.3*age)*(1+.25*cold))
   puff.material.opacity=.3*Math.sin(age*Math.PI)*(1-.35*recovery+.3*cold)
  }
 }
}
