// Motion uses seconds and metres. The survival clock can jump during sleep or crafting.
const {sin,cos,atan2,hypot,min,max,abs,PI,exp}=Math
export const blend=(v,target,response,dt)=>v+(target-v)*(1-exp(-response*dt))
export const angleDelta=(a,b)=>atan2(sin(b-a),cos(b-a))
export function turn(a,b,rate,dt){
 const diff=angleDelta(a,b)
 return a+Math.sign(diff)*min(abs(diff),rate*dt)
}
export function gait(yaw=0){
 return {yaw,speed:0,phase:0,weight:0}
}

// Change heading before striding forward, and arrive without stepping past the goal.
function move(m,q,dx,dz,dt,pace,rate,stop,accel,stride){
 const d=hypot(dx,dz),remaining=max(0,d-stop)
 if(remaining>.03&&pace>0){
  m.yaw=turn(m.yaw,atan2(dx,dz),rate,dt)
 }
 const facing=d>.001?max(0,(dx*sin(m.yaw)+dz*cos(m.yaw))/d):0
 const target=min(pace,remaining*2.7)*facing
 m.speed+=max(-accel*dt,min(accel*dt,target-m.speed))
 const step=min(remaining,m.speed*dt)
 if(dt&&step<m.speed*dt)m.speed=step/dt
 q.x+=sin(m.yaw)*step
 q.z+=cos(m.yaw)*step
 m.phase+=step*2*PI/stride
 m.weight=blend(m.weight,min(1,m.speed/.55),7,dt)
}

export function deerMotion(i){
 return {...gait(i*2.4),phase:i,alert:0,wait:2.8+(i*1.73)%4,round:0,walking:false,head:-1.07}
}
export function stepDeer(m,q,p,gx,gz,i,dt,t,riding){
 const dx=q.x-p.x,dz=q.z-p.z,dist=hypot(dx,dz)
 if(dist<(riding?17:8))m.alert=2.25
 else m.alert=max(0,m.alert-dt)
 if(m.alert>0){
  m.walking=false;m.wait=2.6
  move(m,q,dx,dz,dt,3.35,3.6,0,5,2.52)
 }else{
  m.wait=max(0,m.wait-dt)
  // Hold a fixed destination until arrival. A moving threshold used to toggle
  // the entire grazing pose on consecutive frames as the herd wandered.
  if(!m.walking&&!m.wait){
   const a=i*1.62+(++m.round)*2.4
   m.tx=gx+3.45*sin(a);m.tz=gz+2.86*cos(a)
   m.walking=true
  }
  if(m.walking&&hypot(m.tx-q.x,m.tz-q.z)<.32){
   m.walking=false;m.wait=4.8+1.6*sin(i+2*m.round)
  }
  move(m,q,m.walking?m.tx-q.x:0,m.walking?m.tz-q.z:0,dt,m.walking?.68:0,1.42,.13,1.56,1.63)
 }
 const grazing=-1.07+.13*sin(.96*t+i)
 if(dist<10)m.watching=true
 else if(dist>12)m.watching=false
 const raised=m.alert>0||m.watching||m.walking
 m.head=blend(m.head,raised?.06:grazing,m.alert>0?5.3:2.55,dt)
}

export function stepWolf(m,w,p,dt,t,active,scent=0){
 const d=hypot(w.x-p.x,w.z-p.z)
 const danger=active&&p.z>2.8&&d<7+2.5*scent&&hypot(w.x-11,w.z-8)<13
 if(active){
  // Aim just inside the patrol boundary even when the player is beyond it.
  const k=min(1,12.65/max(.01,hypot(p.x-11,p.z-8)))
  const x=danger?11+k*(p.x-11):10+3*cos(t*.25)
  const z=danger?8+k*(p.z-8):8+4*sin(t*.25)
  move(m,w,x-w.x,z-w.z,dt,danger?1.87:.87,danger?3.6:1.75,danger?1.2:.12,3,1.44)
 }else{
  m.speed=0;m.weight=0
 }
 return danger?d:Infinity
}
