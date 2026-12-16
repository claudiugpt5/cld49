import * as T from './node_modules/three/build/three.module.js'
import {human} from './human.mjs'
import {tailor} from './skin.mjs'
const {sin,cos,PI}=Math

function snowshoe(side){
 const {joint,trim,box,finish}=tailor()
 const mount=joint(null,'Binding')
 const rim=0xc38642,lace=0x9a7148
 function point(a){return [.108*cos(a),.039*Math.max(0,sin(a))**4,.06+.33*sin(a)]}
 for(let i=0;i<24;i++)trim(mount,point(i*PI/12),point((i+1)*PI/12),.016,rim)
 for(let i=-9;i<=9;i++){
  const z=.06+i*.033,x=.106*Math.sqrt(1-(i/10)**2)
  const y=.039*Math.max(0,i/10)**4
  trim(mount,[-x,y,z],[x,y,z],.005,lace)
 }
 for(const i of [-1,0,1])trim(mount,[i*.044,0,-.213],[i*.044,.021,.34],.007,lace)
 box(mount,0,.026,.065,.185,.049,.186,0x243330)
 box(mount,0,.145,.079,.161,.021,.045,0x9a5c2e)
 box(mount,side*.075,.155,.079,.034,.016,.047,0xe3ad63)
 return finish('Ash snowshoe')
}
export function outfit(scene,cam,floor){
 const rig=human('player'),{root,legs}=rig
 scene.add(root);root.visible=false
 const shoes=legs.map(({foot,side})=>{
  const binding=snowshoe(side)
  binding.position.set(0,-.099,0)
  foot.add(binding);binding.visible=false
  return binding
 })
 let amount=0,run=0,crouch=0,forward=1,right=0
 function hide(){root.visible=false;amount=run=crouch=0}
 function update(s,movement,dt,time,stride,visible){
  if(!visible){hide();return}
  const damp=T.MathUtils.damp
  amount=damp(amount,movement.moving?1:0,12,dt)
  run=damp(run,movement.run?1:0,9,dt)
  crouch=damp(crouch,movement.stalking?1:0,8,dt)
  if(movement.moving){
   forward=damp(forward,movement.forward,17,dt)
   right=damp(right,movement.right,17,dt)
  }
  root.visible=cam.rotation.x<-.51
  if(!root.visible)return
  const p=cam.position,yaw=cam.rotation.y,feet=floor(p.x,p.z)
  const shoesOn=s.gear.shoes&&s.condition.shoes>0&&movement.deep
  for(const binding of shoes)binding.visible=!!shoesOn
  root.position.set(p.x-.022*sin(yaw),feet+(shoesOn?.022:0),p.z-.022*cos(yaw))
  root.rotation.y=yaw+PI
  rig.pose({time,phase:stride,step:movement.step,amount,run,crouch,forward,right,
   limp:s.trek.sprain>0?1:0,gaiters:!!s.trek.gaiters?.on,floor})
 }
 return {update,hide,rig}
}
