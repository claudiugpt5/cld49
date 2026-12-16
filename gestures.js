import {transferPose} from './supplies.mjs'
import * as T from './node_modules/three/build/three.module.js'
import {group,piece,rod,ball,cylinder} from './animation.js'
import {textile} from './materials.js'
import {ease} from './motion.mjs'
const {sin,cos,PI,max,min}=Math
const TAU=2*PI,iron=0x46525b,cream=0xffdeb0,copper=0xc77d38,wood=0x874329
const soft=(g,...args)=>piece(g,...args,ball)
const can=(g,...args)=>piece(g,...args,cylinder)

// Reuse the same gloves for gameplay and paused activities. All dimensions
// below are in metres, relative to the camera. Each grip targets the palm.
export function actions(root,hands,mug,steam){
 function prop(id){const g=group(root);g.visible=false;g.name=id;return g}
 const log=prop('log')
 can(log,0,0,0,.137,.46,.137,wood).rotation.z=PI/2
 for(const x of [-.232,.232]){
  can(log,x,0,0,.122,.008,.122,cream).rotation.z=PI/2
  can(log,x*1.022,0,0,.081,.003,.081,0xd3985f).rotation.z=PI/2
 }
 for(let i=0;i<9;i++){
  const a=i*TAU/9
  piece(log,0,.063*sin(a),.063*cos(a),.43,.012,.021,i%2?0x4c261d:0x64371d).rotation.x=-a
 }
 const packet=prop('packet')
 piece(packet,0,0,0,.159,.105,.113,0x537a74).material.map=textile
 for(const x of [-.051,.051])piece(packet,x,0,0,.014,.112,.12,0xb5804c)
 piece(packet,0,.054,.013,.157,.01,.082,0x7d9481)
 const snow=prop('snow')
 for(let i=0;i<11;i++)soft(snow,.052*sin(i*3),.015*sin(i*8),.044*cos(i*3),.093,.082,.084,i%3?0xe8f4ff:0xb6d5e0)
 const sprig=prop('sprig')
 rod(sprig,[0,0,0],[.008,.124,0],.011,wood)
 for(let i=0;i<7;i++){
  const x=.032*(i%2?1:-1)
  soft(sprig,x,.056+.01*i,.021*sin(i*4),.031,.078,.024,0x637b4a).rotation.z=-x*29
  if(i<4)soft(sprig,x*.54,.054+.013*i,.021,.029,.03,.029,0xb33221)
 }
 const bread=prop('bread')
 soft(bread,0,0,0,.114,.064,.13,0xc5783f)
 for(const x of [-.033,0,.033])soft(bread,x,.026,.008,.016,.008,.075,0xf2bc73).rotation.y=.3
 const bowl=prop('bowl')
 can(bowl,0,0,0,.179,.092,.179,0x87aba8)
 for(const y of [.045,-.043])can(bowl,0,y,0,.185,.009,.185,iron)
 can(bowl,0,.051,0,.167,.006,.167,0x973e1d)
 for(let i=0;i<8;i++)soft(bowl,.061*sin(i),.053,.055*cos(i),.029,.007,.031,i%2?0x577441:0xf5bd6f)
 const spoon=prop('spoon')
 rod(spoon,[0,-.116,0],[0,.098,0],.013,cream)
 soft(spoon,0,-.118,0,.044,.018,.062,wood)
 const hammer=prop('mallet')
 can(hammer,0,.041,0,.032,.334,.032,0xad6a34)
 can(hammer,0,.194,0,.09,.156,.09,iron).rotation.x=PI/2
 for(const z of [-.075,.075])can(hammer,0,.194,z,.098,.018,.098,0x98a3a2).rotation.x=PI/2
 const board=prop('board')
 piece(board,0,0,0,.51,.047,.152,0xb4723b)
 for(let i=0;i<6;i++)piece(board,.02*sin(i),.024,(i-2.5)*.021,.39+.045*sin(i),.001,.002,0x935229)
 can(board,.088,.028,0,.017,.014,.017,iron)
 const saw=prop('saw')
 piece(saw,0,0,-.163,.006,.078,.38,0x919caa)
 for(let i=0;i<15;i++)piece(saw,0,-.038,-.338+i*.022,.006,.016,.016,iron).rotation.x=PI/4
 piece(saw,0,.01,.02,.036,.101,.082,wood)
 const band=prop('band')
 can(band,0,0,0,.091,.076,.091,0xf1dfbb).rotation.z=PI/2
 can(band,.039,0,0,.044,.004,.044,0x69402f).rotation.z=PI/2
 const cloth=prop('cloth')
 piece(cloth,0,0,0,.212,.036,.14,0xa4764a).material.map=textile
 for(let i=0;i<9;i++)piece(cloth,-.093+i*.022,.019,.022,.005,.004,.019,cream).rotation.y=.47
 const radio=prop('radio')
 piece(radio,0,0,0,.106,.161,.064,0x304649)
 piece(radio,0,.039,.034,.081,.041,.005,0xa4cfb9)
 for(let i=0;i<5;i++)piece(radio,0,-.012-.011*i,.034,.071,.005,.006,0x101f22)
 can(radio,.035,.086,0,.025,.025,.025,iron)
 can(radio,-.036,.14,0,.009,.14,.009,iron)
 const camera=prop('camera')
 piece(camera,0,0,0,.208,.116,.089,0x343b3c)
 piece(camera,0,0,.045,.112,.076,.009,0x567377)
 can(camera,0,0,-.079,.082,.101,.082,0x26373a).rotation.x=PI/2
 can(camera,.072,.062,.007,.023,.02,.023,copper)
 const fish=prop('fish')
 soft(fish,0,0,0,.243,.076,.067,0x8d6750)
 soft(fish,-.121,0,0,.065,.09,.025,0x613b21)
 const socket=new T.Vector3()
 function hold(side,prop,x,y,z,rx,ry,rz,c,up){
  socket.set(x,y,z).applyQuaternion(prop.quaternion).add(prop.position)
  palm(side,socket.x,socket.y,socket.z,rx,ry,rz,c,up)
 }
 const center=new T.Vector3(),grip=new T.Vector3(),axis=new T.Vector3(0,1,0),point=new T.Vector3()
 for(const h of hands){
  h.sleeve=can(root,0,0,0,.139,.4,.139,0x355653)
  h.sleeve.material.map=textile
  h.hand.name=h.side>0?'right glove':'left glove'
 }
 let shown=[]
 function at(g,x,y,z,rx=0,ry=0,rz=0){
  g.visible=true;g.position.set(x,y,z);g.rotation.set(rx,ry,rz)
  shown.push(g)
 }
 function palm(side,x,y,z,rx,ry,rz,curl,weight){
  const h=hands[side>0?1:0],{hand,sleeve}=h
  hand.visible=sleeve.visible=weight>.001
  if(!hand.visible)return
  hand.rotation.set(rx,ry,rz)
  grip.set(0,0,.143).applyQuaternion(hand.quaternion)
  hand.position.set(x,y,z).add(grip)
  // Connect the cuff to an elbow below the viewport, independently of wrist flex.
  point.set(side*.37,-.53,-.154).sub(hand.position)
  sleeve.position.copy(hand.position).addScaledVector(point,.5)
  sleeve.scale.y=point.length()+.045
  sleeve.quaternion.setFromUnitVectors(axis,point.normalize())
  h.close(curl,precision&&side>0)
 }
 let precision=false
 return function pose(gesture,dt,walk,run,phase,time,lag,mitts){
  for(const g of shown)g.visible=false
  shown.length=0
  for(const h of hands){h.hand.visible=h.sleeve.visible=false;h.lining.visible=!!mitts}
  mug.visible=false
  const {name,item,u=0}=gesture||{}
  precision=['stir','eat','tune','sew','wrap'].includes(name)
  const up=ease(0,.29,u)*(1-ease(.71,1,u)),lower=.45*(1-up)
  const wave=sin(TAU*u),stroke=sin(TAU*2*u),beat=sin(PI*u)**2
  const left=(x,y,z,rx=.04,ry=-.36,rz=.67,c=.7)=>palm(-1,x,y-lower,z,rx,ry,rz,c,up)
  const right=(x,y,z,rx=.04,ry=.36,rz=-.67,c=.7)=>palm(1,x,y-lower,z,rx,ry,rz,c,up)
  const show=(obj,x,y,z,...angles)=>at(obj,x,y-lower,z,...angles)
  // Blend locomotion into the beginning and end of hand actions.
  if(gesture?.source){
   const out=name==='place'
   const {grip,lower,reach}=transferPose(out,u)
   center.set(.026*wave,-.085-.155*reach-lower,-.438-.347*reach)
   const size=item==='log'?.17:['fish','smoked'].includes(item)?.128:['water','tea','beans','gas','meal','jam','chowder','broth'].includes(item)?.081:.114
   for(const side of [-1,1]){
    palm(side,center.x+side*(size+.063*(1-grip)),center.y-.013-.34*(1-grip)**3,center.z+.016,
     .09-.17*reach,.27*side,-.99*side,.11+.79*grip,1)
   }
   return center
  }
  if(!name||walk>.005&&up<.04){
   for(const side of [-1,1]){
    const swing=side*sin(phase*PI),sway=sin(time*2.7)*.004
    const y=-.45+walk*(.158+.047*swing)+run*(.06+.029*swing)+sway-(name?up*4.5:0)
    palm(side,side*(.321-.054*run)+lag,y,-.485-.063*swing*walk,.13+run*.21,.33*side,-.41*side,.35+.42*run,walk)
   }
  }else if(name==='sip'||name==='pour'){
   const pour=name==='pour',lift=ease(.16,.55,u)*(1-ease(.59,.87,u))
   const x=pour?.1-.045*lift:.082*(1-lift),y=-.12+(pour?.135:.052)*lift,z=-.48+(pour?-.058:.14)*lift
   show(mug,x,y,z,pour?-.62*lift:.73*lift*lift,.08,pour?1.06*lift:.05*wave)
   mug.children[1].material.color.setHex(item==='tea'?0x6a3719:0x779da3)
   steam.forEach((v,i)=>{
    const f=(u*2.6+i*.25)%1
    v.visible=item==='tea'
    v.position.set(.018*sin(i*3+9*f),.07+.17*f,-.055*f)
    v.scale.set(.07+.07*f,.11+.11*f,1);v.material.opacity=sin(PI*f)*.14
   })
   hold(-1,mug,-.078,-.031,.02,.06,-.25,1.12+.27*lift,.84,up)
   hold(1,mug,.105,-.008,.014,.16+.15*lift,.22,-1.05+.14*wave,.96,up)
  }else if(name==='stir'){
   const a=TAU*2.15*u,x=-.041+.043*cos(a),z=-.494+.036*sin(a)
   show(bowl,-.041,-.131,-.494)
   show(spoon,x+.041,-.002+.008*stroke,z,.19,-.1,-.38)
   left(-.158,-.146,-.488)
   hold(1,spoon,.041,.023,.024,-.05,.48,-.64,.94,up)
  }else if(name==='eat'||name==='share'){
   const bite=ease(.15,.5,u)*(1-ease(.56,.88,u)),share=name==='share'
   const x=.124-.112*bite,y=-.135+bite*(share?.038:.103),z=-.46+bite*(share?-.265:.108)
   if(['broth','meal','chowder','beans','jam'].includes(item)){
    show(bowl,-.126,-.166,-.517)
    left(-.238,-.172,-.496)
    show(spoon,x-.023,y-.009,z,-.11,.41,-1.34)
   }else if(share||u<.57)show(share||item==='smoked'?fish:item==='berry'?sprig:bread,x,y,z,-.12,.16,-.25)
   if(spoon.visible)hold(1,spoon,.017,.068,.035,.16,.43,-.85,.89,up)
   else right(x+.061,y-.041,z+.046,.13,.43,-.77,share?1-bite*.75:.88)
  }else if(name==='hammer'||name==='saw'){
   const cut=name==='saw',impact=(u-.11)*TAU*2.4
   const lift=.5+.5*cos(impact),tap=lift**2,slide=.103*sin(impact)
   show(board,0,-.157-.006*tap,-.548)
   left(-.177,-.141,-.527,.06,-.34,.72)
   if(cut){
    show(saw,.107+slide*.53,-.079-.02*lift,-.411+slide*.82,.04,.56,-.09)
    hold(1,saw,.047,.005,.037,.12,.43,-.76,.93,up)
   }else{
    const y=-.036+.089*(1-tap),z=-.397-.018*tap
    show(hammer,.095,y,z,-.45-1.11*tap,.03,-.08)
    hold(1,hammer,.042,.005,.018,.17-.27*tap,.36,-.79,.96,up)
   }
  }else if(name==='wrap'||name==='sew'){
   const sew=name==='sew',x=-.02+.046*wave,y=-.076+.037*stroke
   show(sew?cloth:band,sew?-.035:x,sew?-.096:y,-.49,sew?.15:u*9,.11,-.13)
   left(-.095,-.124,-.48,.06,-.48,1.09,.38)
   right(x+.062,y,-.45+.063*wave,-.07,.62,-.52,.55+.26*stroke)
  }else if(name==='warm'){
   for(const side of [-1,1]){
    const rub=.035*stroke*side
    palm(side,side*(.147-.091*beat),-.083+rub-lower,-.525-rub,.4,.18*side,-1.37*side,.19+.21*beat,up)
   }
  }else if(name==='tune'||name==='camera'){
   const photo=name==='camera',z=photo?-.5+.13*beat:-.445
   show(photo?camera:radio,photo?0:-.048,-.077+.064*beat,z,0,.04*wave)
   left(-.144,-.103+.064*beat,z)
   right(.112-.051*(!photo?beat:0),-.039+.064*beat,z+.014,.05,.38,-.46+.31*stroke,.53)
  }else if(name==='turn'||name==='open'||name==='pet'){
   const pet=name==='pet',push=ease(.08,.47,u)*(1-ease(.64,.99,u))
   right(.198-.14*push+(pet?.039*stroke:0),-.17+push*(pet?.051:.137),-.427-.235*push+(pet?.064*stroke:0),pet?-.28:.12,.33,-.36+(pet?0:.91*beat),pet?.17:.12+.71*beat)
  }else if(name!=='rest'){
   const out=name==='feed'||name==='place',wooden=name==='feed'||item==='log'||item==='deadwood'
   const obj=wooden?log:name==='snow'?snow:['berry','herbs'].includes(item)?sprig:item==='fish'?fish:packet
   const travel=out?ease(.25,.68,u):1-ease(.32,.68,u)
   const x=.048*wave,y=-.088-.089*travel,z=-.438-.247*travel
   const holding=out?u<.82:u>.18
   if(holding){
    const fetch=out?ease(.6,.81,u):1-ease(.18,.39,u)
    show(obj,x,y-.22*fetch,z-.16*fetch,.06,.12*wave,wooden?.038:.135*wave)
   }
   const grasp=out?1-ease(.57,.74,u):ease(.21,.41,u)
   const wide=(wooden?.176:.099)+.06*(1-grasp)
   left(x-wide,y-.028,z+.018,.03,-.29,.88,.18+.78*grasp)
   right(x+wide,y-.028,z+.018,.03,.29,-.88,.18+.78*grasp)
  }
 }
}
