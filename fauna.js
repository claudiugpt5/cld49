import {canine,legIndex} from './motion.mjs'
import {roomAt} from './rooms.mjs'
import {animalCall} from './sound.js'
import * as T from './node_modules/three/build/three.module.js'
import {scene,ground,contact,trunks} from './world.js'
import {blockedTree} from './wilderness.js'
import {group,piece,rod,ball} from './animation.js'
import {species,newAnimal,stepAnimal,mark} from './winter.mjs'
const {sin,cos,hypot,min,max,abs,PI}=Math
const black=0x241d1c,white=0xf4eee2,coal=0x393337
const cone=new T.ConeGeometry(.5,1,7)
const round=(...a)=>piece(...a,ball)
function eye(parent,x,y,z,sz,gold=false){
 const iris=group(parent,x,y,z)
 round(iris,0,0,0,sz,sz,sz,gold?0xf9aa27:black)
 if(gold)round(iris,0,0,sz*.35,sz*.52,sz*.69,sz*.46,black)
 round(iris,sz*.12,sz*.2,sz*.43,sz*.19,sz*.19,sz*.19,white)
 return iris
}
function mammal(id){
 const fox=id==='fox',hare=id==='hare',elk=id==='elk',bear=id==='bear'
 const [h,width,depth,leg,c,dark]={
  fox:[.31,.27,.68,.26,0xcc5721,0x542a24],
  hare:[.28,.26,.38,.085,0xe3e6e2,0xa9a59f],
  elk:[.81,.66,1.58,.91,0x9a6844,0x4a332d],
  bear:[.86,.87,1.65,.36,0x473634,0x291f22]
 }[id]
 const root=group(scene),body=group(root),shade=contact(root,width*2.7,depth*1.9)
 const y=leg+h*.41,neck=group(body,0,0,depth*.34)
 round(body,0,0,0,width,h,depth,c)
 round(body,0,h*.04,-depth*.28,width*.92,h*.97,depth*.6,elk?0xd4a374:c)
 round(body,0,-h*.23,depth*.19,width*.9,h*.6,depth*.69,fox||hare?white:dark)
 const H=elk?.43:bear?.48:fox?.253:.196
 round(neck,0,H*(elk?.53:.15),H*.21,H*1.1,H*(elk?2.36:1.28),H*(elk?1.38:1.05),elk?dark:c).rotation.x=.34
 const head=group(neck,0,H*(elk?1.48:bear?.39:.65),H*(elk?.59:.63))
 round(head,0,0,0,H*1.04,H,H,c)
 round(head,0,-H*.17,H*.42,H*.71,H*.52,H*(hare?.44:elk?1.25:.84),bear||elk?0xb58a65:white)
 round(head,0,-H*.11,H*(hare?.64:elk?1:.81),H*.29,H*.21,H*.24,hare?0x84585a:black)
 const ears=[],eyes=[],legs=[]
 for(const side of [-1,1]){
  const ear=group(head,side*H*.31,H*.34,0),length=H*(hare?1.24:bear?.31:.62)
  ears.push(ear)
  const shape=fox?cone:ball
  piece(ear,0,length*.34,0,H*.36,length,H*.24,hare||fox?black:dark,shape)
  piece(ear,0,length*.29,H*.045,H*.33,length*.86,H*.237,hare?white:c,shape)
  piece(ear,0,length*.26,H*.14,H*.185,length*.7,H*.087,hare?0xd9b7ac:dark,shape)
  if(fox)round(head,side*H*.34,-H*.15,H*.22,H*.41,H*.31,H*.49,white)
  eyes.push(eye(head,side*H*.31,H*.06,H*.386,H*(hare?.21:.137),fox))
  if(elk){
   let a=[side*.12,.16,-.02]
   for(let j=0;j<5;j++){
    const b=[side*(.29+j*.091),.3+j*.128,-.09-j*.11]
    rod(head,a,b,.059-.007*j,0xb99872)
    rod(head,b,[b[0]+side*.07,b[1]+.17+.08*sin(j),b[2]+.16],.029,0xe3cf9e)
    a=b
   }
  }
  for(const front of [true,false]){
   const hip=group(root,side*width*.286,y,depth*(front?.266:-.286))
   const shin=group(hip,0,-y*.53,0),w=width*(elk?.225:bear?.329:.31)
   const thigh=hare&&!front?2.32:1.5
   round(hip,0,-y*.2,0,w*thigh,y*.86,w*thigh*1.27,c)
   round(shin,0,-y*.18,0,w*.84,y*.55,w,fox||elk?dark:c)
   round(shin,0,-y*.394,w*.23,w,y*.17,w*(hare?2.4:1.57),hare?white:black)
   legs.push({hip,shin,front,index:legIndex(side,front),offset:hare?(front?0:PI):(front===(side>0)?0:PI)})
  }
 }
 const tail=group(body,0,.03,-depth*.39)
 if(fox){
  round(tail,0,-.045,-.21,.17,.19,.56,c)
  round(tail,0,-.06,-.426,.137,.132,.243,white)
 }else if(!bear)round(tail,0,0,-.038,H*.48,H*.55,H*.47,hare?white:dark)
 const gait=fox?canine():null
 return {root,pose(m,t){
  const effort=min(1,m.speed*1.55),cycle=m.phase
  const lift=effort*(hare?.156*max(0,sin(cycle)):.041*abs(sin(cycle)))
  const level=y+lift-y*(hare?.13:.37)*m.rest
  body.position.y=level+.008*sin(t*2.4)
  body.rotation.z=.034*effort*cos(cycle)
  body.rotation.x=hare?-.21*effort*cos(cycle):.011*sin(t*2)
  const browse=(1-effort)*(1-m.look)*(.5+.5*cos(t*1.36))
  neck.rotation.x=browse*(elk?2.08:bear?.96:.81)+.32*m.rest-.14*m.look
  head.rotation.y=(.08+.37*m.look)*sin(t*1.18)
  tail.rotation.y=.27*sin(t*2.3)+.21*effort*sin(cycle)
  tail.rotation.x=-.44+.43*effort+.09*sin(t*2)
  const blink=min(1,abs((t%4.17)-.17)*15)
  ears.forEach((ear,i)=>{
   ear.rotation.z=(2*i-1)*(-.31+.14*sin(t*2+i)+.12*m.look)
   ear.rotation.x=-effort*(hare?1.14:.36)-.09*sin(t*4.1+i)
   eyes[i].scale.y=max(.04,blink*(1-.82*m.rest))
  })
  const clip=gait?.(t,cycle,effort,m.speed)
  if(clip){
   body.position.y+=y*(clip[0]+clip[1])*.45-lift
   body.rotation.x+=(clip[0]-clip[1])*.48
   head.rotation.y+=clip[2]*.86
   neck.rotation.x=clip[3]*.85+.22*browse+.32*m.rest
   tail.rotation.y=clip[4]
   tail.rotation.x=clip[5]
  }
  for(const {hip,shin,offset,index,front} of legs){
   if(clip){
    hip.position.y=level-lift+y*clip[front?1:0]*.78
    hip.rotation.x=clip[index]*.9+m.rest*.75
    shin.rotation.x=clip[index+1]*.93-.88*m.rest
    continue
   }
   hip.position.y=level
   hip.rotation.x=(.46+.33*min(1,m.speed/4))*effort*sin(cycle+offset)+m.rest*.91
   shin.rotation.x=-.68*effort*max(0,cos(cycle+offset))-.97*m.rest
  }
  shade()
 }}
}
function snowyOwl(){
 const root=group(scene),body=group(root),head=group(body,0,.23,.062)
 const wings=[],eyes=[],shade=contact(root,1.06,1.23)
 round(body,0,0,0,.376,.56,.399,white)
 round(head,0,0,0,.396,.32,.334,0xc0c1ba)
 for(const side of [-1,1]){
  round(head,.086*side,0,.093,.23,.26,.185,white)
  eyes.push(eye(head,side*.074,.019,.179,.062,true))
  piece(body,.081*side,-.243,.062,.105,.041,.14,coal,ball)
  const wing=group(body,.159*side,.123,0)
  round(wing,.24*side,0,-.055,.563,.126,.31,0xe9e9e2)
  for(let i=0;i<6;i++){
   const feather=group(wing,side*(.25+.031*i),0,.055-.049*i)
   feather.rotation.y=side*(.045+i*.13)
   round(feather,side*.14,0,0,.44,.056,.11,white)
   round(feather,side*.315,.002,0,.105,.044,.091,coal)
  }
  for(let i=0;i<3;i++)round(body,side*.072,-.118+i*.068,.171,.071,.021,.022,0x777574)
  wings.push(wing)
 }
 piece(head,0,-.051,.18,.057,.086,.07,black,cone).rotation.x=PI
 round(body,0,-.123,-.195,.221,.1,.326,white)
 return {root,pose(m,t){
  const f=m.flight
  body.position.y=.267+f*(2.03+.19*sin(t*3))
  body.rotation.x=.81*f
  head.rotation.x=-.77*f+.07*sin(t*2.3)
  head.rotation.y=(1-f)*1.61*Math.tanh(2.6*sin(t*.71))
  for(let i=0;i<2;i++){
   const w=wings[i]
   w.rotation.z=(2*i-1)*(-1.39*(1-f)+f*(.19+.57*sin(t*9)*max(0,cos(t*1.72))))
   w.rotation.x=-.41*f
   w.scale.x=.54+.46*f
   eyes[i].scale.y=max(.04,min(1,abs((t%3.8)-.42)*12))
  }
  shade()
 }}
}
// A canvas parcel remains where the animal was last seen.
function fieldBundle(id){
 const base=group(scene),body=group(base),strap=0x663426
 const shade=contact(base,1.35,1.17)
 round(body,0,.181,0,.89,.417,.57,0xa2734b)
 for(const x of [-.227,.227]){
  round(body,x,.176,0,.088,.413,.567,strap)
  piece(body,x,.373,0,.062,.047,.124,0xd3984b)
 }
 rod(body,[.31,0,-.17],[.31,1.08,-.17],.035,0x56372c)
 const ribbon=group(body,.31,.944,-.17)
 piece(ribbon,.17,0,0,.34,.134,.015,0xe66b31)
 piece(ribbon,.22,0,.011,.036,.137,.018,0xffdb87)
 if(id==='elk')round(body,0,.351,.13,.68,.216,.33,0x666653)
 else body.scale.setScalar(.81)
 base.visible=false
 return {base,update(b,t){
  base.visible=!!b
  if(!b)return
  base.position.set(b.x,ground(b.x,b.z),b.z);shade()
  ribbon.rotation.y=.27*sin(t*4)+.48
 }}
}
export function wildlife(){
 const parcels={hare:fieldBundle('hare'),elk:fieldBundle('elk')}
 const rack=group(scene,3.755,2.974,-4.75)
 piece(rack,0,0,0,.089,.092,2.81,0x785036)
 const skins=Array.from({length:4},(_,i)=>{
  const hide=group(rack,0,0,(i-1.5)*.665)
  round(hide,0,-.655,0,.077,1.05,.593,i%2?0xa36c45:0xc39b68)
  for(const z of [-.192,.192]){
   rod(hide,[0,0,z],[0,-.359,z],.021,0xd7b891)
   round(hide,0,-.414,z,.052,.364,.152,0xb28459)
  }
  return hide
 })
 rack.visible=false
 const cooler=group(scene,2.52,.194,.76)
 piece(cooler,0,.262,0,1.1,.518,.595,0x346065)
 piece(cooler,0,.549,0,1.15,.095,.64,0xd8ded5)
 for(const x of [-.332,.332])piece(cooler,x,.49,.313,.08,.173,.035,0xedc178)
 for(const angle of [0,PI/3,-PI/3])piece(cooler,0,.262,.31,.018,.262,.011,0xd6e5ec).rotation.z=angle
 cooler.visible=false
 let nextCall=9
 const actors=Object.keys(species).map((id,i)=>({id,i,...(id==='owl'?snowyOwl():mammal(id))}))
 const axis=new T.Vector3(),to=new T.Vector3()
 return {
  hide(){for(const a of actors)a.root.visible=false;for(const b of Object.values(parcels))b.base.visible=false},
  update(s,p,t,dt,wind,noise,free,yaw,inside){
   rack.visible=!!(s.hunt.drying.length||s.hunt.cured||s.hunt.mitts||s.hunt.carrier)&&hypot(p.x,p.z)<24
   if(rack.visible)skins.forEach((v,i)=>{v.visible=i<s.hunt.drying.length;v.rotation.z=.017*sin(t+i)})
   cooler.visible=s.hunt.box&&hypot(p.x,p.z)<55
   for(const id in parcels)parcels[id].update(s.hunt.bundles[id],t)
   const clear=(x,z)=>!roomAt(s.works,x,z)&&!(abs(x+2)<7&&z<2&&z> -9)&&free(x,z)
   for(const {id,i,root,pose} of actors){
    const w=s.winter
    if(s.hunt.away[id]>s.min){root.visible=false;continue}
    let m=w.animals[id]
    if(!m){
     m=w.animals[id]=newAnimal(id)
     for(let j=0;j<64&&!clear(m.x,m.z);j++){
      m.x=m.tx=species[id].x+sin(j*2.4)*.69*Math.sqrt(j+1)
      m.z=m.tz=species[id].z+cos(j*2.4)*.69*Math.sqrt(j+1)
     }
    }
    root.visible=hypot(m.x-p.x,m.z-p.z)<(s.settings.quality?55:38)
    if(!root.visible)continue
    if(dt&&s.settings.audio&&!inside&&t>=nextCall&&(id==='owl'||id==='fox')){
     const x=m.x-p.x,z=m.z-p.z,d=hypot(x,z)
     if(d<34&&(id==='owl'||m.alert||t-nextCall>4)){
      animalCall(id,d,(x*cos(yaw)-z*sin(yaw))/max(.01,d),wind)
      nextCall=t+17+7*sin(t*3)
     }
    }
    const airborne=m.flight>.4
    stepAnimal(m,id,p,dt,wind,noise,clear)
    if(m.stamp>(id==='hare'?.92:1.34)||airborne&&m.flight<=.4){
     if(m.flight<=.4)mark(s,id,m.x,m.z,m.yaw)
     m.stamp=0
    }
    root.position.set(m.x,ground(m.x,m.z),m.z)
    root.rotation.y=m.yaw
    pose(m,t+i*5.79)
   }
  },
  sight(cam,s,only=''){
   cam.getWorldDirection(axis)
   let best=.984,visible=null
   for(const {id,root} of actors){
    if(!root.visible||only&&only!==id||!s.winter.animals[id])continue
    to.copy(root.position).sub(cam.position);to.y+=species[id].size+2*s.winter.animals[id].flight
    const d=to.length(),facing=axis.dot(to.normalize())
    if(facing<=best||d<1||d>36)continue
    let clear=true
    for(let i=.65;i<d-.42;i+=.55){
     const x=cam.position.x+i*to.x,z=cam.position.z+i*to.z,y=cam.position.y+i*to.y
     if(roomAt(s.works,x,z)||ground(x,z)>y||blockedTree(x,z,.44)||trunks.some(([u,v])=>(x-u)**2+(z-v)**2<.24)||abs(x+2)<6&&z<0&&z> -8||s.works.parts.some(b=>b.key==='wall'&&hypot(b.x-x,b.z-z)<.96)){clear=false;break}
    }
    if(clear){best=facing;visible={id,distance:d}}
   }
   return visible
  }
 }
}
