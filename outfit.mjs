import * as T from './node_modules/three/build/three.module.js'
import {human} from './human.mjs'
import {tailor} from './skin.mjs'
const {sin,cos,PI,max,sqrt}=Math
// Height of the snowshoe deck under the boot sole.
const LIFT=.028

function snowshoe(side){
 const {joint,trim,box,finish}=tailor()
 const mount=joint(null,'Binding')
 const rim=0xc38642,rimLo=0xb07438,lace=0xa57b4e,laceHi=0xc39a68,strap=0x5e3728,brass=0xc58a44,brassHi=0xe0ad63
 // Teardrop ash frame with a gently upturned toe. Geometry is in the binding
 // frame: y = 0 is the boot sole plane, the frame hangs below it.
 const point=(a,i)=>{
  const s=sin(a),c=cos(a),taper=s<0?.74+.26*(1+s):1
  const x=.116*c*taper,z=.06+.335*s,y=-.02+.056*max(0,s)**3
  return [x,y,z]
 }
 for(let i=0;i<26;i++){
  const a=i*PI/13
  trim(mount,point(a,i),point(a+PI/13,i+1),.017,i%2?rim:rimLo,.015)
 }
 // Rawhide deck lacing: cross bars and a woven diagonal.
 for(let i=-9;i<=9;i++){
  const u=i/9.6,z=.06+i*.034
  const x=.112*sqrt(max(0,1-u*u))*(i<0?.74+.26*(1+i/9):1)
  const y=-.014+.058*max(0,i/9)**3
  trim(mount,[-x,y,z],[x,y,z],.0055,i%2?lace:laceHi,.006)
  if(i>-9&&i<8&&(i&1)){
   const u2=(i+1)/9.6,z2=z+.034
   const x2=.112*sqrt(max(0,1-u2*u2))*((i+1)<0?.74+.26*(1+(i+1)/9):1)
   trim(mount,[-x,y,z],[x2,y+.004,z2],.004,lace,.004)
   trim(mount,[x,y,z],[-x2,y+.004,z2],.004,lace,.004)
  }
 }
 // Longitudinal cord under the boot.
 for(const x of [-.03,.03])trim(mount,[x,-.002,-.17],[x,.008,.29],.006,laceHi,.006)
 // Footbed plate, then straps that wrap the boot above the sole plane.
 box(mount,0,-.007,.055,.155,.012,.215,0x2a3230)
 box(mount,0,-.001,.055,.12,.008,.16,0x38423f)
 trim(mount,[-.094,.012,.156],[.094,.012,.156],.032,strap,.016)
 box(mount,side*.082,.014,.156,.03,.04,.022,brass)
 box(mount,side*.088,.014,.156,.012,.02,.026,brassHi)
 box(mount,0,.042,.082,.182,.032,.03,strap)
 box(mount,side*.074,.046,.082,.03,.04,.022,brass)
 box(mount,0,.026,-.064,.158,.036,.024,strap)
 trim(mount,[0,.004,.214],[0,.012,.262],.05,strap,.016)
 box(mount,side*.05,.03,.02,.018,.02,.02,0x8c8c84)
 return finish('Ash snowshoe')
}
export function outfit(scene,cam,floor){
 const rig=human('player'),{root,legs}=rig
 scene.add(root);root.visible=false
 const shoes=legs.map(({foot,side})=>{
  const binding=snowshoe(side)
  binding.position.set(0,-.105,0)
  foot.add(binding);binding.visible=false
  return binding
 })
 let amount=0,run=0,crouch=0,limp=0,forward=1,right=0
 const floorPlain=(x,z)=>floor(x,z)
 const floorLifted=(x,z)=>floor(x,z)+LIFT
 function hide(){root.visible=false;amount=run=crouch=limp=0}
 function update(s,movement,dt,time,stride,visible){
  if(!visible){hide();return}
  const damp=T.MathUtils.damp
  amount=damp(amount,movement.moving?1:0,12,dt)
  run=damp(run,movement.run?1:0,9,dt)
  crouch=damp(crouch,movement.stalking?1:0,8,dt)
  limp=damp(limp,s.trek.sprain>0?1:0,7,dt)
  if(movement.moving){
   forward=damp(forward,movement.forward,17,dt)
   right=damp(right,movement.right,17,dt)
  }
  root.visible=cam.rotation.x<-.51
  if(!root.visible)return
  const p=cam.position,yaw=cam.rotation.y,feet=floor(p.x,p.z)
  const shoesOn=s.gear.shoes&&s.condition.shoes>0&&movement.deep
  for(const binding of shoes)binding.visible=!!shoesOn
  root.position.set(p.x-.022*sin(yaw),feet,p.z-.022*cos(yaw))
  root.rotation.y=yaw+PI
  rig.pose({time,phase:stride,step:movement.step,amount,run,crouch,forward,right,
   limp,gaiters:!!s.trek.gaiters?.on,floor:shoesOn?floorLifted:floorPlain})
 }
 return {update,hide,rig}
}
