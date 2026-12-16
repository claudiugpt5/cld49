import {footOffset} from './human.mjs'
import {outfit} from './outfit.mjs'
import {actions} from './gestures.js'
import {gestureClock,animationFor} from './motion.mjs'
import {tabs,keys as shortcuts,icon,rankInteractions} from './interface.mjs'
import {layers,sew,treat,injuryPace,castPlan} from './expedition.mjs'
import {quarry,selectHunt,focusDecision,freshTrail,finishHunt,gatherBundle,storage,prepare,scent,smokeGame,collectSmoke} from './hunt.mjs'
import {grid,roomAt,roomBlocked,slideDoor,renovate,furnishing,wallGap,fixture,stoke,climate,localHeat} from './rooms.mjs'
import {wildlife} from './fauna.js'
import {snowfield} from './snowfield.js'
import {mark,nearestSign,signText,logAnimal,species,routeAlert,routeDistance,clearRoute} from './winter.mjs'
import {visitor} from './visitor.js'
import {goal,acts,complete,finished,guest} from './story.mjs'
import {cinema} from './cinema.js'
import {filmDog} from './mica.js'
import {builder} from './structures.js'
import {snap,pieces,roomParts,extend,wingBlock,construct,siteError,snowError,shovel,mill,reclaim,blockedBy,roomCollision,inWing,distanceTo,reserved,depthAt,windbreak} from './carpentry.mjs'
import {contactSound,shovelSound} from './sound.js'
import {supplies,terrainEdits} from './world.js'
import {installGame} from './install.js'
import {optics} from './optics.js'
import {maritime} from './maritime.js'
import {reachCargo,hoist,unload,ports,shoreSites,islands,landBlocked,callLift,embark,sail,dock,mooring,restoreBeacon,tradeCatch,tendPot,cable,liftStep,sea,deckY,wave,pierAt} from './coast.mjs'
import {chime,coastAudio} from './sound.js'
import {alpine,occupied} from './alpine.js'
import {align,azimuth,errorAngle,border,iceStep,wear,stations,newTraverse,nearStation} from './north.mjs'
import {bringHome,fieldDay,recordNight,resupply,campCook,fieldRepair} from './survival.mjs'
import {crack} from './sound.js'
import {hiker} from './hiker.js'
import {exportSave,readSave} from './portable.mjs'
import {tendWatch} from './survival.mjs'
import {whistle} from './sound.js'
import {startWatch,watching,watchFire,lead,escortStep,investigate,searchTarget,onCall,dispatch,nearbyFire,accept,trackHiker,answerCall} from './rescue.mjs'
import {works} from './cabin.js'
import {companion} from './mica.js'
import {designs,install,fits,dismantle,caches,rescue,pet,share,sniff} from './homestead.mjs'
import {outer,builds,forage,relays,limit} from './valley.mjs'
import {actors,fishing,garden,inFrame} from './animation.js'
import {edge,lane,nearest} from './terrain.mjs'
import {blockedTree,animateLandmarks} from './wilderness.js'
import {sow,harvest,build,transmit,upgradeSled,salvage,lightCamp,supplyRun} from './survival.mjs'
import * as T from './node_modules/three/build/three.module.js'
import {breath,settleSnow,effects,patrol,boulders,scene,sun,growPines,trunks,ground,daylight,piles,doorAngle,wolf,syncWorld,gloves} from './world.js'
import {listen,foot,creak,wood,sound,quiet,actionSound,ping,motor,dogSound} from './sound.js'
import {items,advance,moveItem,weather,fresh,capacity,weight,feed,consume,cook,save,load,recover,clock,day,clamp} from './survival.mjs'
import {sites,destinations} from './sites.js'
import {render} from './journal.js'
const $=id=>document.getElementById(id)
const cam=new T.PerspectiveCamera(56,1,.045,190),p=cam.position
const renderer=new T.WebGLRenderer({antialias:true})
document.body.append(renderer.domElement)
let s=recover()||fresh()
let focus={progress:0,ready:false}
const gestures=gestureClock(name=>{if(s.settings.audio)contactSound(name)})
let actionCount=0
let roadBlock=null,runner=0,tracksHint='',nextSign=0
const wildlifeView=wildlife(),snowView=snowfield()
const exhale=breath(cam),hands=gloves(cam,actions),animate=actors(cam),rod=fishing(cam),planter=garden()
const seaside=maritime(),highlands=alpine(),grounds=works(),mica=companion(),traveller=hiker()
const builderView=builder(cam),visit=visitor()
const lens=optics(renderer,scene,cam,sun)
const film=cinema(cam,lens,sceneFrame,finishChapter)
let scope=null,plunge=0
let blueprint=null,petUntil=0
let speed=0,steer=0,cast=null,fishingReturn=0
function resize(){
 const scale=[.76,1.3,1.8][s.settings.quality]
 renderer.setPixelRatio(Math.min(scale,devicePixelRatio,Math.sqrt(2350000/(innerWidth*innerHeight))))
 renderer.setSize(innerWidth,innerHeight)
 lens.resize(s.settings.quality)
 cam.aspect=innerWidth/innerHeight;cam.updateProjectionMatrix()
}
onresize=resize
cam.rotation.order='YXZ'
let keys={},joy=null,look=null,dx=0,dz=0,lx,ly,ox,oy,push=false
let elapsed=0,energy=100,started=false,tired=false,page='',saving=true,lastSave=0
let target,message='',until=0,door=0,opening=false,stride=0,tilt=-.025,bob=0
const stick=$('stick'),act=$('act')
const dist=(x,z)=>Math.hypot(x-p.x,z-p.z)
const plot=()=>roomAt(s.works,p.x,p.z)
let lastRoom,previousPlan,previousWing,air
function airHere(){
 const id=plot()?.id
 if(!id)return null
 if(id!==lastRoom||s.works.plan!==previousPlan||s.works.wing.roof!==previousWing){
  lastRoom=id;previousPlan=s.works.plan;previousWing=s.works.wing.roof
  air=climate(s.works,id)
 }
 return air
}
const inCabin=()=>Math.abs(p.x)<4&&p.z<0&&p.z>-8||!!s.works.wing.roof&&inWing(s,p.x,p.z)
const inside=()=>inCabin()||!!airHere()?.sealed
function buildingWeather(){
 const annex=airHere()
 return {annex,inside:inCabin()||!!annex?.sealed,roof:!!s.works.plan.tiles[plot()?.id]?.roof}
}
const onBoards=(x,z)=>roomAt(s.works,x,z)||inWing(s,x,z)||s.works.parts.some(b=>b.key==='walk'&&Math.abs(x-b.x)<1&&Math.abs(z-b.z)<1)
function floorHeight(x,z){
 const deck=roomAt(s.works,x,z)||Math.abs(x)<4.2&&z<1.94&&z>-8.1||inWing(s,x,z)
 return deck?.19:ground(x,z)+(onBoards(x,z)?.18:0)
}
const boots=outfit(scene,cam,floorHeight)
function restore(){
 boots.hide();supplies.clear()
 document.body.classList.toggle('solidHud',s.settings.contrast)
 $('welcome').hidden=true
 plunge=0;$('waterline').hidden=true;endScope();speed=steer=0;cast=null;fishingReturn=0;motor(-1);endPlacement();petUntil=0
 p.fromArray(s.pos);cam.rotation.y=s.pos[3];cam.rotation.x=tilt=s.pos[4]
 wolf.position.set(s.wolf[0],0,s.wolf[1])
 door=dist(0,0)<2.06?1:0;doorAngle(door)
 energy=100;tired=false;gestures.clear();until=0
 focus={progress:0,ready:false};runner=0;tracksHint='';nextSign=0;roadBlock=routeAlert(s);settleSnow(s)
 builderView.sync(s);resize();syncWorld(s)
}
function snapshot(){
 if(!scope)s.pos=[...p.toArray(),cam.rotation.y,blueprint?.originalTilt??tilt]
 s.wolf=[wolf.position.x,wolf.position.z]
}
function persist(slot='auto'){
 snapshot();lastSave=elapsed
 saving=save(s,slot)
 return saving
}
function begin(){
 if(s.health<=0)return
 if(s.settings.audio)listen()
 if(!started){
  started=true;document.body.classList.add('playing')
  say('Day '+day(s.min)+'  ·  '+(p.x>275?'Lantern Coast':s.min===1080?'Gather logs and warm the cabin':'Pine Pass'),3.5)
 }
}
function say(msg,duration=2.2){message=msg;until=elapsed+duration}
function clearInput(){keys={};resetStick();look=null}
const trailPages=[]
let packFilter='All'
function navigate(name,root=false){
 if(root)trailPages.length=0
 else if(page&&name!==page){
  const found=trailPages.findIndex(v=>v.page===name)
  if(found>=0)return goBack(found)
  if(!['review','recover','load','new'].includes(page))trailPages.push({page,top:$('sheet').scrollTop})
 }
 begin();book(name)
}
function goBack(index=trailPages.length-1){
 if(index<0)return book('')
 const [entry]=trailPages.splice(index)
 book(entry.page)
 $('sheet').scrollTop=entry.top
}
function book(name,note=''){
 if(!name||!page){trailPages.length=0;packFilter='All'}
 if(name!=='review')incoming=null
 if(name==='bag'&&s.coast.aboard)name='skiff'
 if(name==='bag'&&(s.coast.ride||s.coast.deck))name='map'
 clearInput()
 const reset=name!==page
 page=name
 if(page){
  motor(-1);snapshot()
  if(reset&&page==='floorplan')editor={id:plot()?.id||'D4',tab:'shell',turn:0}
  $('back').hidden=!trailPages.length
  render(s,page,inside(),note,reset,editor,packFilter)
 }else{
  $('panel').hidden=true
  if(note)say(note)
  tick(0)
 }
}
function action(motion,item,source){
 if(motion&&s.health)gestures.start(motion,item,source)
 actionCount++
 syncWorld(s);persist()
}
function place(id){
 if(id==='game')return 'Store raw meat in the icebox'
 if(!s.bag[id]||id==='wool'&&s.lining)return
 if(s.placed.length>=64)return 'Pick up a placed item first.'
 const x=p.x-Math.sin(cam.rotation.y)*1.04,z=p.z-Math.cos(cam.rotation.y)*1.04
 const table=x>2.27&&x<3.75&&z>-5.15&&z<-3.99
 if(!table&&!free(x,z)||Math.abs(x)<1.1&&Math.abs(z)<.55||s.placed.some(o=>Math.hypot(x-o.x,z-o.z)<.43))return 'Face a clear spot a step ahead.'
 const y=table?1.08:roomAt(s.works,x,z)?.24:inWing(s,x,z)?.22:onBoards(x,z)?ground(x,z)+.22:Math.abs(x)<4.2&&z<1.8&&z>-8?.22:ground(x,z)+.04
 s.placed.push({id,x,y,z,a:cam.rotation.y});s.bag[id]--
 return ''
}
function campIndex(){return Number(page.slice(4))}
function sitePreview(){
 const b=blueprint
 if(!b)return
 if(b.custom)return placePreview(b)
 const d=designs[b.key],distAhead=b.key==='turbine'?5.1:3.26
 b.x=p.x-distAhead*Math.sin(cam.rotation.y)
 b.z=p.z-distAhead*Math.cos(cam.rotation.y)
 b.a=cam.rotation.y+b.turn
 const r=d.r
 b.error=fits(s,b,b.index)
 if(inside())b.error='Step outside to build'
 if(!b.error){
  const y=ground(b.x,b.z)
  const spot=(x,z)=>free(x,z,false,b.index)&&Math.abs(ground(x,z)-y)<.44&&!piles.some(o=>(o.position.x-x)**2+(o.position.z-z)**2<1.6)
  if(!spot(b.x,b.z))b.error='Find clear ground'
  for(let i=0;i<12&&!b.error;i++){
   const a=i*Math.PI/6
   if(!spot(b.x+Math.sin(a)*r,b.z+Math.cos(a)*r))b.error='Find clear, level ground'
  }
 }
 $('setBuild').disabled=!!b.error
}
function startSite(key,index=-1){
 if(s.riding||!s.health||cast)return
 blueprint={key,index,turn:0,originalTilt:tilt}
 cam.fov=key==='turbine'?88:60
 cam.updateProjectionMatrix()
 tilt=key==='turbine'?.32:-.19
 $('construction').hidden=false
 $('rotateBuild').textContent='Rotate'
 $('setBuild').textContent=index<0?'Build':'Move'
 book('')
}
function endPlacement(){
 if(!blueprint)return
 tilt=blueprint.originalTilt
 cam.fov=56;cam.updateProjectionMatrix()
 blueprint=null;$('construction').hidden=true
}
function cancelSite(note=''){
 endPlacement()
 clearInput();tick(0)
 if(note)say(note)
}
function confirmSite(){
 if(!blueprint)return
 sitePreview()
 if(blueprint.error)return
 if(blueprint.custom)return confirmPiece(blueprint)
 const {key,index,x,z,a}=blueprint
 if(!install(s,{key,x,z,a},index))return cancelSite('Check the building supplies')
 advance(s,index<0?designs[key].time:5,{inside:false})
 wood();action('hammer')
 cancelSite(designs[key].name+(index<0?' built':' moved'))
}
$('construction').onpointerdown=e=>e.stopPropagation()
$('cancelBuild').onclick=()=>cancelSite()
$('rotateBuild').onclick=turnPlan
$('setBuild').onclick=confirmSite
function homeAction(op,key){
 let msg='',next=page
 const d=s.dog
 switch(op){
 case 'watch':
  if(startWatch(s)){
   msg='Fog Point · Follow Mica to the orange cloth';next='';dogSound()
  }else msg='Check the forecast and Mica’s energy'
  break
 case 'inspect':
  if(investigate(s)){
   const w=s.patrol.watch
   if(w.phase==='found'){next='watch';msg='“My knee hurts. I can walk if you go slowly.”'}
   else{
    next='';msg=w.clue===1?'Fresh tracks · Follow the trail northeast':'A whistle off the trail · Follow Mica'
    if(w.clue===2&&s.settings.audio)whistle()
    else dogSound()
   }
  }
  break
 case 'lead':
  if(lead(s)){next='';msg='Walk to Elk Lookout · Stay within 12 m';ping(740)}
  break
 case 'refuel':{
  const fire=watchFire(s)
  if(fire&&s.bag.log&&fire.until-s.min<360){
   s.bag.log--;fire.until=Math.max(s.min,fire.until)+180;wood();msg='Three hours of fuel added'
  }
  break
 }
 case 'tend':{
  const n=tendWatch(s)
  next='watch'
  msg=!watching(s)?watchResult():!n?'Check your supplies and condition':
   watchFire(s)?.until<=s.min?'The fire died. Add a log or escort Nell.':'Waited '+Math.ceil(n)+' min · Check your supplies'
  break
 }
 case 'dispatch':case 'retrace':
  if(inside()||s.riding)msg='Step outside on foot first'
  else if(op==='dispatch'?accept(s):trackHiker(s)){
   next='';msg='Follow Mica · '+dispatch(s).region;dogSound()
  }
  break
 case 'assist':{
  const fire=nearbyFire(s)
  if(answerCall(s)){
   advance(s,20,{inside:false,camp:fire})
   msg='Pickup confirmed · supplies sent to your cupboard';next='';ping(880)
  }
  break
 }
 case 'plan':startSite(key);return true
 case 'relocate':startSite(s.yard[key].key,Number(key));return true
 case 'remove':
  if(dismantle(s,Number(key))){
   if(s.waypoint.startsWith('yard'))s.waypoint=''
   next='projects';msg='Supplies returned to the cupboard';wood()
  }
  break
 case 'switch':s.power[key]=!s.power[key];ping(462);break
 case 'bottle':
  if(s.waterTank>=1){
   const err=moveItem(s,{water:1},s.bag,'water')
   if(!err)s.waterTank--
   msg=err||'Water packed';actionSound('serve')
  }
  break
 case 'split':
  if(s.woodDay!==day(s.min)){
   advance(s,30,{inside:false});s.woodDay=day(s.min)
   s.bench.log=(s.bench.log||0)+2;wood();msg='Two loads stacked in the cupboard'
  }
  break
 case 'smoke':
  if(s.bag.log&&s.bag.fish&&!s.smokeUntil){
   s.bag.log--;s.bag.fish--;s.smokeUntil=s.min+180;wood()
  }
  break
 case 'smokeGame':
  if(smokeGame(s)){wood();msg='Game drying for three hours'}
  break
 case 'smoked':
  msg=collectSmoke(s)
  break
 case 'rescue':
  if(dist(d.x,d.z)<3.15&&rescue(s)){msg='Mica is following you';next='';dogSound()}
  break
 case 'order':
  d.mode=key;d.trail=-1;next=''
  if(key==='follow'){ping(1100);msg='Mica is following'}
  else msg=key==='home'?'Mica is heading home':'Mica will wait here'
  break
 case 'pet':
  msg=d.bond<5&&pet(s)?'Mica trusts you more':'Mica leans into your hand'
  petUntil=elapsed+1.4;dogSound();next='';break
 case 'treat':
  if(share(s)){msg='Mica is ready to travel';dogSound();next=''}
  break
 case 'search':
  if(inside()||s.riding)msg='Step outside on foot first'
  else if(sniff(s)){s.waypoint='dog';dogSound();next='';msg='Follow Mica to '+caches[d.trail].name}
  break
 default:return false
 }
 if(!s.health){next='';paint=true}
 action();book(next,msg)
 return true
}

function sight(id){
 if(!nearStation(s,id))return
 gestures.clear();petUntil=0
 const q=stations[id],a=azimuth(id)
 scope={id,tilt,yaw:cam.rotation.y,position:p.clone()}
 const [x,z]=q.mark
 p.set(q.x+Math.sin(a)*1.22,ground(q.x,q.z)+2.05,q.z+Math.cos(a)*1.22)
 cam.rotation.y=a+(id==='glass'?.82:-.91)
 tilt=Math.atan2(ground(q.x+x,q.z+z)+5.14-p.y,Math.hypot(x,z)-5+1.22)
 cam.fov=43;cam.updateProjectionMatrix()
 $('sight').hidden=false
 book('')
}
function endScope(){
 if(!scope)return
 p.copy(scope.position);tilt=scope.tilt;cam.rotation.y=scope.yaw
 cam.fov=56;cam.updateProjectionMatrix();scope=null
 $('sight').hidden=true
}
function finishSight(lock){
 if(!scope)return
 const {id}=scope
 if(lock&&!align(s,id,cam.rotation.y))return
 endScope()
 if(lock){ping();action()}
 book(id,lock?'Aligned · recorder ready':'')
}
$('leaveSight').onclick=()=>finishSight(false)
$('lockSight').onclick=()=>finishSight(true)
$('sight').onpointerdown=e=>e.stopPropagation()
function explore(op,key){
 let result='',next=page
 const f=s.fires[campIndex()]
 switch(op){
 case 'track':
  s.waypoint=s.waypoint===key?'':key
  next='';result=s.waypoint?'Bearing set':'Bearing cleared';break
 case 'sow':
  if(sow(s,key))result='Planted · keep the cabin warm'
  break
 case 'sight':sight(page);return true
 case 'renew':
  if(newTraverse(s))result='A new survey is ready'
  break
 case 'record':
  if(recordNight(s,page)){
   next='traverse';result=Object.keys(s.traverse.logs).length===3?'Traverse complete · alpine lining fitted':'Reading secured · '+clock(s.min)
   ping(877)
  }else result='Rest interrupted · check food, water and warmth'
  break
 case 'fieldday':
  result=fieldDay(s,page)?'Night watch · 20:00':'Check shelter, warmth, food and water'
  break
 case 'restock':
  result=resupply(s,page,key)?items[key][0]+' packed':'Check pack space and stock'
  break
 case 'mend':
  if(fieldRepair(s,key,inside())){result='Repaired · condition 100%';wood()}
  break
 case 'fieldcook':
  result=campCook(s,f,key)?items[key][0]+' packed':'Check ingredients, fire and pack space'
  break
 case 'irrigate':
  if(s.crop&&s.bag.water){s.bag.water--;s.crop.water=840;result='Soil watered'}
  break
 case 'harvest':
  if(harvest(s))result='Six portions placed in storage'
  break
 case 'build':
  if(build(s,key)){result=builds[key][0]+' complete';wood()}
  break
 case 'salvage':
  if(salvage(s,page)){result='Supplies added to storage';wood()}
  break
 case 'tune':
  if(transmit(s,page,Number($('dial').value))){result='Relay online · '+Object.keys(s.relays).length+' / 3';ping()}
  break
 case 'link':
  if(page==='station'&&relays.every(k=>s.relays[k])){
   s.linked=true;result='Pine Pass connected · supply runs unlocked';ping(1050);next='plans'
  }
  break
 case 'deliver':
  if(supplyRun(s,page)){result='Supplies exchanged · collect rewards from storage';ping()}
  break
 case 'bunk':
  if(page==='hut'&&s.bag.log){s.bag.log--;advance(s,120,{inside:false,sleep:true,camp:{until:s.min+120}});result='Rested at Elk Lookout'}
  break
 case 'campfire':{
  const assisting=onCall(s)&&['hiker','dispatch','watch'].includes(page)
  const q=dispatch(s)
  const buildAt=(x,z)=>!reserved(x,z,1)&&free(x,z)&&!pierAt(x,z)&&!(Math.abs(x)<5&&z<3&&z>-10)
   &&Math.hypot(x+25,z+10)>=8&&nearest(x,z)>=6
   &&(!onCall(s)||Math.hypot(x-q.x,z-q.z)>1.3)&&lightCamp(s,x,z)
  let built=false
  if(assisting){
   const angle=Math.atan2(p.x-q.x,p.z-q.z)
   for(let i=0;i<12&&!built;i++){
    const a=angle+(watching(s)?Math.PI/3:Math.PI/2)+i*Math.PI/6
    built=buildAt(q.x+2*Math.sin(a),q.z+2*Math.cos(a))
   }
  }else built=buildAt(p.x-1.6*Math.sin(cam.rotation.y),p.z-1.6*Math.cos(cam.rotation.y))
  if(!built)return book(page,'Find open ground away from buildings, ice or other fires. Refill an old fire if there’s one nearby.')
  next=assisting&&watching(s)?'watch':'';result='Camp built · 3 hours of heat';wood();break
 }
 case 'stoke':
  if(f&&s.bag.log&&f.until-s.min<360){s.bag.log--;f.until=Math.max(f.until,s.min)+180;wood()}
  break
 case 'rest':case 'nap':
  advance(s,op==='rest'?30:120,{inside:false,camp:f,sleep:op==='nap'})
  result='Warmth '+Math.round(s.warmth)+'% · Rest '+Math.round(s.rest)+'%';break
 case 'clear':
  s.fires.splice(campIndex(),1);if(s.waypoint.startsWith('fire'))s.waypoint=''
  next='';result='Camp cleared';break
 case 'fix':
  if(upgradeSled(s)){result='Snowmobile running · half a tank';wood()}
  break
 case 'gas':
  if(s.bag.gas&&s.sled.fuel<100){s.bag.gas--;s.sled.fuel=Math.min(100,s.sled.fuel+50)}
  break
 case 'ride':
  if(s.sled.ready&&s.sled.fuel>0){
   runner=0;s.riding=true;cam.rotation.y=s.sled.yaw;tilt=-.092
   p.set(s.sled.x,ground(s.sled.x,s.sled.z)+1.4,s.sled.z)
   if(s.waypoint==='sled')s.waypoint=''
   next='';result='Push forward to drive · sideways to steer'
  }
  break
 case 'park':
  dismount();next='';break
 case 'fish':{
  if(weight(s.bag)+items.fish[1]>capacity(s))return book(page,'Make room for a trout first.')
  if(!s.bag.line||s.nextFish>s.min)return
  const a=Math.atan2(p.x+25,p.z+10)
  p.x=-25+Math.sin(a)*2;p.z=-10+Math.cos(a)*2
  const fromYaw=cam.rotation.y,fromTilt=tilt
  const angle=Math.atan2(Math.sin(a-fromYaw),Math.cos(a-fromYaw))
  const bait=key==='bait',plan=castPlan(bait,weather(s.min).wind)
  if(bait){if(!s.bag.berry)return;s.bag.berry--}
  cast={...plan,angle,fromYaw,fromTilt,start:elapsed,bite:elapsed+plan.wait+Math.random()*(bait?1.5:3)}
  next='';actionSound('snow');break
 }
 default:return false
 }
 if(!s.health){next='';paint=true}
 action();book(next,result)
 return true
}
function dismount(){
 s.riding=false;speed=steer=0;motor(-1)
 for(const a of [1,-1,2,-2,0]){
  const x=p.x+Math.cos(cam.rotation.y+a*1.57)*1.65,z=p.z-Math.sin(cam.rotation.y+a*1.57)*1.65
  if(free(x,z)){p.x=x;p.z=z;break}
 }
 tilt=-.12
}
function reel(){
 if(cast.caught)return
 if(elapsed<cast.bite||elapsed>cast.bite+cast.window){
  endCast(false)
 }else{
  cast.caught=elapsed
  actionSound('snow')
 }
}
function endCast(caught){
 const {minutes,cooldown}=cast
 cast=null;fishingReturn=.44
 advance(s,minutes,{inside:false})
 if(caught){
  s.bag.fish=(s.bag.fish||0)+1;s.nextFish=s.min+cooldown
  say('Lake trout · return in '+cooldown+' min')
 }else say('The trout slipped away')
 action()
}
function steerSled(dt){
 const stickX=clamp(dx+(keys.KeyD?1:0)-(keys.KeyA?1:0),-1,1)
 const throttle=clamp(-dz+(keys.KeyW?1:0)-(keys.KeyS?1:0),-1,1)
 steer=T.MathUtils.damp(steer,stickX,8,dt)
 const road=lane(p.x,p.z)
 speed=T.MathUtils.damp(speed,throttle*(.58+.0042*s.condition.sled)*(throttle<0?4:road?11:8),throttle?2.45:4.7,dt)
 cam.rotation.y-=steer*dt*(1.9-.045*Math.abs(speed))
 const d=dt*speed,a=cam.rotation.y
 const x=p.x-Math.sin(a)*d,z=p.z-Math.cos(a)*d
 if(free(x,z,true)&&free((x+p.x)*.5,(z+p.z)*.5,true)){
  const distance=dist(x,z)
  runner+=distance
  while(runner>=.8){
   runner-=.8
   const u=x-(x-p.x)*runner/distance,v=z-(z-p.z)*runner/distance
   if(!onBoards(u,v)&&!pierAt(u,v))mark(s,'sled',u,v,a+Math.PI)
  }
  p.x=x;p.z=z
 }else speed=0
 const v=s.sled
 v.x=p.x;v.z=p.z;v.yaw=a
 wear(s,'sled',Math.abs(speed)*dt*(road?.021:.049))
 v.fuel=Math.max(0,v.fuel-dt*(1.55-.0055*s.condition.sled)*(.022+Math.abs(speed)*(road?.061:.085)))
 p.y=T.MathUtils.damp(p.y,ground(p.x,p.z)+1.39,16,dt)
 cam.rotation.z=s.settings.steady?0:-steer*speed*.006
 cam.rotation.x=tilt+(s.settings.steady?0:.005*Math.sin(elapsed*24))
 if(s.settings.audio)motor(Math.abs(speed)/11)
 if(!v.fuel){dismount();say('Out of fuel · check the map for the garage');persist()}
 return {}
}
function guide(){
 const node=$('guide')
 if(!s.waypoint){if(node.firstChild)node.replaceChildren();return}
 const pin=s.waypoint==='story'?goal(s).pin:s.waypoint
 const q=pin.startsWith('wild')?species[pin.slice(4)]:pin.startsWith('box')?{...ports[pin.slice(3)],x:ports[pin.slice(3)]?.x+17,name:'Field case'}:destinations(s)[pin]
 if(!q){s.waypoint='';return}
 const d=dist(q.x,q.z)
 if(pin.startsWith('room')&&(d<.82||plot()?.id===pin.slice(4))){s.waypoint='';node.replaceChildren();return}
 const angle=Math.atan2(q.x-p.x,p.z-q.z)+cam.rotation.y
 if(!node.firstChild)node.innerHTML='<span>↑</span> <b></b>'
 node.firstChild.style.transform='rotate('+angle+'rad)'
 const text=(pin.startsWith('wild')?q.home:q.name)+' · '+Math.round(d)+' m'
 if(node.lastChild.textContent!==text)node.lastChild.textContent=text
}

function coastAction(op,key){
 const c=s.coast
 let next=page,msg=''
 switch(op){
 case 'deliver':
  if(unload(s)){msg='Cargo landed · ration, patch kit and scrap sent home';chime()}
  break
 case 'lift':
  if(!callLift(s,page))return true
  cam.rotation.y=c.ride===1?-1.57:1.57;tilt=-.12
  s.waypoint='';next='';chime();break
 case 'embark':
  if(!embark(s,page))return true
  if(!s.waypoint){
   const nextPort=islands.slice(0,3).find(id=>!c.found.includes(id))
   s.waypoint=c.cargo?'quay':nextPort||(!c.lit?'quay':!c.mast?'buoy':'')
  }
  cam.rotation.y=c.boat.yaw;tilt=c.helm?-.14:-.29
  next='';msg='Forward to sail · sideways to turn';break
 case 'helm':
  c.helm=!c.helm;tilt=c.helm?-.14:-.29;cam.rotation.y=c.boat.yaw
  next='';break
 case 'find':
  if(!islands.includes(key)||dist(ports[key].x+17,ports[key].z)>3.4||c.found.includes(key))return true
  advance(s,12,{inside:false,roof:true});c.found.push(key)
  c.mast=key==='buoy'||c.mast
  msg=c.mast&&key==='buoy'?'Offshore weather feed restored':ports[key].part+' secured'
  s.waypoint=key;chime();break
 case 'rotate':
  c.rings[key]=(c.rings[key]+1)%4;ping(320+Number(key)*111);break
 case 'ignite':
  if(restoreBeacon(c)){
   chime();msg='Beacon lit · faster skiff engine fitted';s.waypoint=''
  }else msg='Check the prism bearings against the three clues'
  break
 case 'gallery':
  c.deck=true;p.set(319.62,ground(317,-25)+16.04,-25);cam.rotation.y=-1.24;tilt=-.25
  next='';break
 case 'pot':
  if(c.traps[page]&&weight(s.bag)+.64>capacity(s))return book(page,'Leave 0.64 kg free for the catch.')
  switch(tendPot(s,page)){
   case 'set':msg='Pot set · return in two hours';wood();break
   case 'haul':s.bag.crab=(s.bag.crab||0)+2;msg='Two snow crabs packed';actionSound('take');break
  }
  break
 case 'trade':
  if(tradeCatch(s)){msg='Fuel, medicine, canvas and wire sent to your cabin';chime()}
  break
 case 'dinner':
  if(c.rations!==day(s.min)){
   c.rations=day(s.min);s.food=clamp(s.food+58);s.water=clamp(s.water+40);s.warmth=clamp(s.warmth+42)
   msg='Hot soup and tea';actionSound('serve')
  }
  break
 case 'stay':
  advance(s,Number(key),{inside:false,roof:true,camp:{until:s.min+Number(key)+1},sleep:true})
  msg='Awake · '+clock(s.min);break
 default:return false
 }
 if(!s.health){next='';paint=true}
 action();book(next,msg);return true
}
function seaTravel(dt){
 const c=s.coast
 if(c.ride){
  const done=liftStep(c,dt),x=34+264*c.car*c.car*(3-2*c.car)
  p.set(x,cable(x)-3.17,4)
  cam.rotation.x=tilt;cam.rotation.z=.017*Math.sin(elapsed*1.5)
  if(done){
   p.z=6.9;p.y=ground(x,p.z)+1.64;cam.rotation.z=0;chime()
   if(c.car){s.waypoint='quay';say('Lantern Coast · follow the bearing to the pier')}
   else{s.waypoint='home';say('Pine Pass')}
   persist()
  }
  return {roof:true}
 }
 if(c.aboard){
  const b=c.boat,old=b.yaw
  const throttle=clamp(-dz+(keys.KeyW?1:0)-(keys.KeyS?1:0),-1,1)
  steer=T.MathUtils.damp(steer,clamp(dx+(keys.KeyD?1:0)-(keys.KeyA?1:0),-1,1),7,dt)
  const wind=weather(s.min).wind
  if(!sail(c,dt,throttle,steer,wind)&&!mooring(c))say('Shallows · reverse and turn',1)
  cam.rotation.y+=b.yaw-old
  if(look===null&&Math.abs(throttle)>.2){
   const diff=b.yaw-cam.rotation.y
   cam.rotation.y+=Math.atan2(Math.sin(diff),Math.cos(diff))*minTurn(dt)
  }
  const swell=wave(b.x,b.z,elapsed,wind)
  p.set(b.x,sea+swell+2.18,b.z)
  cam.rotation.x=tilt+.015*Math.sin(elapsed*2)
  cam.rotation.z=c.helm?-.04*steer+.025*Math.cos(elapsed*1.7):0
 }else{
  cam.rotation.x=tilt;cam.rotation.z=0
 }
 return {}
}
const minTurn=dt=>Math.min(1,dt*2.7)
function seaInteract(id){
 const c=s.coast
 if(id==='hoist'){
  if(!hoist(s)){say('Release the throttle to haul aboard');return true}
  wood();say('Cargo aboard · land at Lantern Quay')
 }else if(id==='descend'){
  c.deck=false;p.set(317,ground(317,-20.4)+1.64,-20.4);cam.rotation.y=0;tilt=-.1
 }else if(id==='dock'){
  if(!dock(c))return true
  const q=ports[c.berth]
  p.set(q.x,deckY(c.berth,q.x)+1.64,q.z)
  cam.rotation.y=c.berth==='quay'?1.57:-1.57;tilt=-.13;cam.rotation.z=steer=0
  s.waypoint=c.berth==='quay'?(c.lit?'':'tower'):c.found.includes(c.berth)?'':'box'+c.berth
  wood();say(c.berth==='quay'?(c.cargo?'Tap Lantern Quay to unload':'Lantern Quay'):c.found.includes(c.berth)?ports[c.berth].name:'Follow the pier to the orange case')
 }else return false
 action();return true
}
function drawWorld(){
 const c=s.coast
 if(!c.aboard)return lens.render()
 const anchor=p.clone(),b=c.boat
 if(c.helm){
  p.x+=1.46*Math.sin(b.yaw);p.z+=1.46*Math.cos(b.yaw)
 }else{
  p.x+=7.1*Math.sin(cam.rotation.y);p.z+=7.1*Math.cos(cam.rotation.y);p.y+=1.74
 }
 lens.render()
 p.copy(anchor)
}

let incoming=null
function transfer(op,key){
 if(op==='export'){
  const state=key==='manual'||key==='shelter'?load(key):s
  if(!state)return book('files','No checkpoint found')
  const a=document.createElement('a')
  a.href=URL.createObjectURL(new Blob([exportSave(state)],{type:'application/json'}))
  a.download='Whiteout-day-'+day(state.min)+'-'+key+'.json'
  a.click()
  setTimeout(()=>URL.revokeObjectURL(a.href),30000)
 }else if(op==='import'){
  const picker=document.createElement('input')
  picker.type='file';picker.accept='.json,application/json'
  picker.onchange=async()=>{
   const file=picker.files[0]
   if(!file)return
   try{
    if(file.size>8*1024*1024)throw Error()
    const parsed=readSave(await file.text())
    if(page!=='files')return
    incoming=parsed.state
    book('review')
    $('fileSummary').textContent='Day '+day(incoming.min)+' · '+clock(incoming.min)+' · Exported '+parsed.date.toLocaleString()
   }catch{
    if(page==='files')book('files','Invalid or unsupported save. Both slots are unchanged.')
   }
  }
  picker.click()
 }else if(op==='applyFile'&&page==='review'&&incoming){
  const ok=save(incoming,'manual')
  book('settings',ok?'Imported. Load the checkpoint to switch journeys.':'Storage full or unavailable. Checkpoint unchanged.')
 }
}
function watchResult(){
 return {camp:'Pickup confirmed · Supplies at home',escort:'Nell reached Elk Lookout · Supplies at home',
  expired:'Time ran out · Rangers took over',cold:'Nell got too cold · Rangers took over'}[s.patrol.lastWatch]
}
let editor={id:'D4',tab:'shell',turn:0}
function planAction(op,key){
 if(page!=='floorplan'||!onFoot())return
 if(op==='plot'){
  if(grid[key]&&!grid[key].base)editor.id=key
 }else if(op==='section')editor.tab=key
 else if(op==='direction')editor.turn=Number(key)
 else{
  const [kind,value]=key.split('-')
  const result=renovate(s,editor.id,kind,value,editor.turn)
  if(result.error)return book(page,result.error)
  if(kind==='remove')editor.tab='shell'
  const {cost,minutes}=result
  advance(s,minutes,buildingWeather())
  if(s.settings.audio)wood()
  action()
  return book(s.health?page:'',(cost<0?-cost+' boards returned':cost?cost+' boards used':'Refitted')+' · '+minutes+' min')
 }
 book(page)
 $('sheet').scrollTop=0
 const list=document.querySelector('.inspector')
 if(list&&op!=='direction')list.scrollTop=0
}
function huntAction(op,key){
 const h=s.hunt
 let msg='',next=page
 snapshot()
 if(op==='pursue'){
  if(!selectHunt(s,key))return book('hunting','Choose an available animal on foot in Pine Pass')
  focus={progress:0,ready:false};next=''
  msg=key==='stop'?'Hunt ended':'Follow the bearing · stop and watch the '+key
 }else if(op==='finishHunt'){
  const id=h.target,view=wildlifeView.sight(cam,s,id),survey=s.winter.reward
  if(page!=='choice'||!focus.ready||!finishHunt(s,id,view,focus.progress))return book('','Lost sight · try again')
  const complete=h.hauls
  advance(s,quarry[id].minutes,{inside:false})
  next='';focus={progress:0,ready:false}
  if(s.settings.audio){foot(false);ping(360)}
  msg=(!survey&&s.winter.reward?'Survey complete':'Hunt '+complete)+' · Follow the orange flag to your bundle'
 }else if(op==='studyOnly'){
  if(page!=='choice')return
  const view=wildlifeView.sight(cam,s,h.target)
  if(!view)return book('','Lost sight')
  const survey=s.winter.reward,recorded=logAnimal(s,h.target,view.distance)
  selectHunt(s,'stop');chime();next=''
  msg=!survey&&s.winter.reward?'Survey complete · open the field journal':recorded?'Sighting recorded · animal left undisturbed':'Animal left undisturbed · kept your closest sighting'
 }else if(op==='harvest'){
  if(!page.startsWith('bundle'))return
  const id=page.slice(6)
  if(!gatherBundle(s,id,key,capacity(s)-weight(s.bag)))return book(page,'Check pack space and stand close to the bundle')
  const fire=s.fires.find(f=>dist(f.x,f.z)<2.9)
  advance(s,key==='meat'?6:12,{inside:false,camp:fire})
  if(s.settings.audio)actionSound('take')
  msg=key==='meat'?'Meat packed · cook or chill it':'Hide packed · dry it at home'
  if(!h.bundles[id])next=''
 }else if(op==='chill'){
  if(!storage(s,key==='in',capacity(s)-weight(s.bag)))return book(page,'Check storage and pack space near home')
  msg=key==='in'?'One portion chilled':'One portion packed'
 }else if(op==='prepare'){
  if(key==='box'&&(dist(2.52,.76)<1.02||s.placed.some(v=>Math.hypot(v.x-2.52,v.z-.76)<1)))return book(page,'Clear the right side of the porch first')
  if(!prepare(s,key))return book(page,'Check supplies and return home on foot')
  advance(s,key==='dry'?5:key==='box'?20:35,buildingWeather())
  if(s.settings.audio)wood()
  msg={dry:'Hide hung to dry',box:'Icebox built on the front porch',mitts:'Fur mitts equipped',carrier:'Lined satchel equipped'}[key]
 }else if(op==='lean'){
  h.lean=!h.lean;msg=h.lean?'Lean Winter enabled':'Standard survival restored'
 }
 if(!s.health){next='';paint=true}
 action();book(next,msg)
}
function huntFrame(dt,movement){
 const id=s.hunt.target,bar=$('stalk')
 const active=!!id&&onFoot()&&!inside()&&!blueprint&&!cast&&!scope&&!plunge&&started&&s.health>0&&p.x<275
 bar.hidden=!active
 if(!active){focus={progress:0,ready:false};return}
 const view=wildlifeView.sight(cam,s,id)
 const near=freshTrail(s,id,p.x,p.z)
 focus=focusDecision(s,view,movement.moving,focus.progress,dt,near)
 const d=dist(species[id].x,species[id].z)
 show('quarry',quarry[id].name+(view?' · '+Math.ceil(view.distance)+' m':''))
 show('approach',movement.run?'Running · noisy':d>32?'Reach the habitat':focus.reason)
 $('still').style.width=Math.round(100*focus.progress)+'%'
}
// Trigger a visible action only when the command actually changed the world.
// A failed recipe, full pack or navigation command never plays a success pose.
function run(cmd){
 const [op,key]=cmd.split(':'),motion=animationFor(op,key)
 if(!motion)return execute(cmd)
 const before=actionCount,item=op==='harvest'&&!key?s.crop?.id:key||op
 const signature=()=>JSON.stringify([s.min,s.bag,s.hunt.cache.length,s.sled.fuel,s.fuel,s.pot,
  s.works.boards,s.works.parts.length,s.lining,s.trek,s.dog.bond,s.power,s.relays,s.linked,s.coast.rings,s.coast.lit,s.coast.traps,s.coast.rations,s.coast.lastTrade,s.crop])
 const prior=signature()
 execute(cmd)
 if(actionCount!==before&&s.health&&onFoot()&&!scope&&!cast&&!blueprint&&
   (prior!==signature()||op==='pet'||op==='order'||op==='gate')){
  gestures.start(motion,item,op==='drop'?s.placed.at(-1):undefined)
 }
}
function execute(cmd){
 const [op,key]=cmd.split(':')
 let result='',next=page
 if(op==='harvest'&&page.startsWith('bundle')||['pursue','finishHunt','studyOnly','chill','prepare','lean'].includes(op))return huntAction(op,key)
 if(['plot','section','direction','edit'].includes(op))return planAction(op,key)
 if(op==='stoke'&&page==='heater'){
  if(stoke(s,plot()?.id)){lastRoom=null;if(s.settings.audio)wood();action();return book('heater','Three hours of heat added')}
  return book(page,'Bring a log or wait for the stove to burn down')
 }
 if(['export','import','applyFile'].includes(op))return transfer(op,key)
 if(op==='scene'||op==='replay')return playChapter(op==='scene'?s.story.chapter:Number(key),op==='replay')
 if(op==='storyMode'){s.story.quiet=!s.story.quiet;if(s.story.quiet&&s.waypoint==='story')s.waypoint='';persist();return book('story')}
 if(op==='storyGuide'){s.story.quiet=false;s.waypoint='story';persist();return book('','Follow the bearing')}
 if(['saw','shape','wing','deadwood','makeShovel','gate','reclaim','guest'].includes(op))return buildingAction(op,key)
 if(op==='title'){book('');started=false;welcomeScreen();return}
 if(op==='install'){installGame();return navigate('install')}
 if(op==='page')return navigate(key)
 if(op==='filter'){packFilter=key;return book('bag')}
 if(op==='contrast'){s.settings.contrast=!s.settings.contrast;document.body.classList.toggle('solidHud',s.settings.contrast);persist();return book(page)}
 if(op==='layer'||op==='treat'&&key||op==='sew'){
  if(!onFoot())return book(page,'Return to land on foot first.')
  if(op==='treat'&&treat(s,key))result='Recovery time reduced'
  if(op==='layer'&&Object.hasOwn(layers,key)&&s.trek[key])s.trek[key].on=!s.trek[key].on
  if(op==='sew'){
   const minutes=s.trek[key]?10:20
   if(!sew(s,key,inside()))return book(page,'Check supplies and move inside')
   advance(s,minutes,buildingWeather());result=layers[key].name+' · ready'
  }
  if(!s.health)paint=true
  action();return book(s.health?page:'',result)
 }
 if((s.coast.ride||s.coast.deck||s.coast.aboard)&&!['use','save','sound','track','quality','helm','confirm','load','new'].includes(op))return
 if(coastAction(op,key)||homeAction(op,key)||explore(op,key)!==false)return
 if(op==='new'||op==='load')return navigate(op)
 if(op==='confirm'){
  const state=key==='new'?fresh():load(key==='recover'?'shelter':'manual')
  if(!state)return book('settings','Checkpoint unavailable')
  s=state;restore();persist();started=false;quiet();begin();book('')
  if(key==='new'){save(s,'chapter');welcomeScreen()}
  else save(s,'chapter')
  return
 }
 if(op==='save')return book(page,persist('manual')?'Checkpoint saved':'Storage unavailable')
 if(op==='sound'){
  s.settings.audio=!s.settings.audio
  if(s.settings.audio)listen();else quiet()
 }
 if(op==='steady')s.settings.steady=!s.settings.steady
 if(op==='takefit'&&(['bench','camp','post','trunk'].includes(page)||outer[page])){
  const stock=page==='trunk'?s.bench:s[page]
  let count=0
  for(const id of Object.keys(stock))while(stock[id]&&!moveItem(s,stock,s.bag,id))count++
  result=count?count+' packed · '+weight(s.bag).toFixed(1)+' kg':'Nothing else fits'
  if(count)actionSound('take')
 }
 if(op==='quality'){s.settings.quality=(s.settings.quality+1)%3;resize()}
 if(op==='drop'&&s.riding)return book(page,'Park before placing supplies.')
 if(op==='drop'){result=place(key);if(!result)next=''}
 const box=page==='trunk'?'bench':page
 if(op==='take')result=moveItem(s,page.startsWith('cache')?s.buried[Number(page.slice(5))]:s[box],s.bag,key)
 if(op==='store')result=moveItem(s,s.bag,s[box],key)
 if(op==='use'){
  consume(s,key);result=items[key][0]+' · updated'
 }
 if(op==='snow'){
  result=moveItem(s,{snow:1},s.bag,'snow')||'Snow packed for boiling'
 }
 if(op==='feed'&&feed(s)){result='The fire catches';wood()}
 if(op==='cook'&&cook(s,key))result='Cooking started. Tend the pot or return later.'
 if(op==='wait'&&s.pot)advance(s,Math.min(s.pot.left,s.fuel),{near:true})
 if(op==='serve'&&s.pot&&!s.pot.left){
  result=moveItem(s,{[s.pot.id]:1},s.bag,s.pot.id)
  if(!result){result=items[s.pot.id][0]+' packed';s.pot=null}
 }
 if(op==='warm'){advance(s,20,{near:true});result='Warmth '+Math.round(s.warmth)+'%'}
 if(op==='repair'&&s.bag.tools&&s.bag.cloth>=2&&!s.sealed){
  advance(s,60);s.bag.cloth-=2;s.sealed=true;result='Window linings fitted'
 }
 if(op==='sleep'){
  const n=advance(s,Number(key)*60,{...buildingWeather(),sleep:true})
  result=n<Number(key)*60-.01?'Rest interrupted · check warmth, food and water':'Day '+day(s.min)+' · Woke at '+clock(s.min)
  next=''
 }
 if(['use','snow','take','store','serve','fish','repair','cook'].includes(op))actionSound(op,key)
 if(!s.health){next='';paint=true}
 action();book(next,result)
}
$('panel').onpointerdown=e=>e.stopPropagation()
$('panel').onclick=e=>{
 const b=e.target.closest('button')
 if(e.target===$('panel')||b?.id==='close')book('')
 else if(b?.id==='back')goBack()
 else if(b?.dataset.do){
  if(b.parentElement===$('tabs'))navigate(b.dataset.do.slice(5),true)
  else run(b.dataset.do)
 }
}
$('panel').oninput=e=>{
 if(e.target.id==='dial'){
  const d=Math.abs(outer[page].channel-Number(e.target.value))
  $('signal').textContent=Math.max(0,100-3*d)+'%'
  $('sheet').querySelector('[data-do="tune"]').disabled=d>2||!s.bag.kit
  if(d<=2)ping(900)
 }
 if(e.target.id==='sensitivity'){s.settings.sensitivity=Number(e.target.value);persist()}
}
function commandButton(id,html,fn){
 const node=$(id)
 node.innerHTML=html
 node.onpointerdown=e=>e.stopPropagation()
 node.onclick=e=>{
  e.stopPropagation()
  if(s.health&&!scope&&!cast&&!blueprint&&!plunge&&!film.active&&$('welcome').hidden)fn()
 }
}
for(const [id,k] of Object.entries({pack:'bag',fieldShortcut:'field',buildShortcut:'buildMenu',mapShortcut:'map',journalShortcut:'logbook'})){
 commandButton(id,icon(k)+'<span>'+tabs[k]+'</span>',()=>navigate(k,true))
}
$('back').innerHTML=icon('back')
const vitalKeys=['health','warmth','food','water','rest']
commandButton('vitals',vitalKeys.map(k=>'<span>'+icon(k)+'<i><b id="meter'+k+'"></b></i></span>').join(''),()=>navigate('body',true))
let alternatives=[],preferred=null
function cycleTarget(){
 if(alternatives.length<2)return
 const i=alternatives.findIndex(v=>v.key===target?.key)
 preferred=alternatives[(i+1)%alternatives.length].key
 target=closest()
 act.lastChild.textContent=target?.label||''
}
commandButton('switchTarget',icon('next')+'<span id="optionCount"></span>',cycleTarget)
function closest(){
 alternatives=[]
 const hit=findTarget()
 if(alternatives.length){
  const {current,ranked}=rankInteractions(alternatives,preferred)
  alternatives=ranked
  if(current.key!==preferred)preferred=null
  return current
 }
 preferred=null
 return hit
}
function findTarget(){
 if(blueprint||scope||plunge>0||s.coast.ride)return null
 if(s.coast.deck)return {id:'descend',label:'Descend'}
 if(s.coast.aboard){
  if(reachCargo(s))return {id:'hoist',label:Math.abs(s.coast.boat.speed)>2?'Slow down':'Haul aboard'}
  const id=mooring(s.coast)
  return id?{id:'dock',label:'Dock · '+ports[id].name}:{id:'skiff',label:'Chart'}
 }
 if(cast)return {id:'reel',label:cast.caught?'Landed':elapsed>=cast.bite?'Reel in':'Wait…'}
 if(s.riding)return {id:'park',label:'Park'}
 for(const [kind,b] of Object.entries(s.hunt.bundles))if(dist(b.x,b.z)<2.65)return {id:'bundle'+kind,label:'Collect '+kind}
 if(focus.ready&&s.hunt.target)return {id:'huntingChoice',label:'Hunt '+s.hunt.target}
 // Prefer nearby placed objects, then the closest accessible work area.
 let best=null,score=Infinity
 function add(id,label,x,z,r,index){
  const d=dist(x,z)
  if(d>=r)return
  // Prefer what the player faces. Keep other items selectable without moving.
  const aim=((p.x-x)*Math.sin(cam.rotation.y)+(p.z-z)*Math.cos(cam.rotation.y))/Math.max(.15,d)
  const value=d-.72*aim-(id==='pickup'?.8:0)
  const hit={id,label,index,key:[id,index,x,z].join('/'),score:value}
  alternatives.push(hit)
  if(value<score){score=value;best=hit}
 }
 s.placed.forEach((v,i)=>{
  const facing=(v.x-p.x)*-Math.sin(cam.rotation.y)+(v.z-p.z)*-Math.cos(cam.rotation.y)
  if(facing>-.1)add('pickup','Take '+items[v.id][0].toLowerCase(),v.x,v.z,1.48,i)
 })
 const here=plot(),plan=s.works.plan
 if(here||Math.abs(p.x+6)<9&&Math.abs(p.z+7)<7){
  let doorHit=null,doorScore=Infinity
  for(const key in plan.walls){
   const wall=plan.walls[key]
   if(wall!=='door'&&wall!=='open')continue
   const gap=wallGap(key,p.x,p.z)
   if(gap.along>1.15||gap.across>1.78)continue
   const [x,z]=key.split('_').map(Number),d=dist(x,z)
   const facing=(p.x-x)*Math.sin(cam.rotation.y)+(p.z-z)*Math.cos(cam.rotation.y)
   if((facing>d*.43||d<.41)&&d<doorScore){
    doorHit={id:'slide',index:key,label:wall==='door'?'Open door':'Close door'};doorScore=d
   }
  }
  if(doorHit)alternatives.push({...doorHit,key:'door/'+doorHit.index,score:-2})
  if(here){
   const t=plan.tiles[here.id]
   if(t.item){
    const f=fixture(here,t)
    add('furnish',furnishing[t.item][2],f.x,f.z,1.76,t.item)
   }
   return null
  }
 }
 if(inWing(s,p.x,p.z)){
  if(s.works.wing.cot||s.story.ending==='haven')add('bed','Spare bunk',-7.18,-2.71,1.87)
  if(s.works.wing.desk||s.story.ending==='studio')add('story','Writing desk',-5.77,-.59,1.57)
  if(finished(s))add('guestbook',s.story.ending==='haven'?'Guest book':'Radio log',-6,-2,2.1)
 }
 if(!inside())s.works.parts.forEach((v,i)=>{
  if(v.key==='gate')add('swing',v.open?'Close gate':'Open gate',v.x,v.z,2.36,i)
  if(v.key==='bench')add('seat','Rest · 15 min',v.x,v.z,1.88,i)
 })
 if(inside()){
  if(s.gear.planter)add('garden','Window planter',-2.46,-.87,1.9)
  add('bed','Sleep',-2.65,-4.88,2.22)
  add('bench','Workbench',2.62,-4.65,2.24)
  add('trunk','Cupboard',3.3,-1.69,1.95)
  add('fire','Hearth',0,-6.58,2.92)
 }else{
  if(watching(s)){
   const h=searchTarget(s),w=s.patrol.watch
   if(w.phase==='trail')add('inspect',w.clue<2?'Inspect cloth':'Help Nell',h.x,h.z,3.5)
   else add('watch','Help Nell',h.x,h.z,3.5)
  }else if(onCall(s)){
   const h=dispatch(s)
   add('hiker','Help '+h.name,h.x,h.z,3.2)
  }
  for(const [id,q] of Object.entries(shoreSites))add(id,q.name,q.x,q.z,id==='tower'||id==='haven'?5.9:4.7)
  for(const [id,q] of Object.entries(ports))add(id,q.name,q.x,q.z,4.8)
  for(const id of islands)add('box'+id,s.coast.found.includes(id)?'Field notes':'Open case',ports[id].x+17,ports[id].z,3.35)
  for(const [id,q] of Object.entries(stations))add(id,q.name,q.x,q.z,4)
  s.yard.forEach((v,i)=>add('yard'+i,designs[v.key].name,v.x,v.z,designs[v.key].r+1.67))
  s.dog.found.forEach(i=>add('cache'+i,'Open cache',caches[i].x,caches[i].z,2.4))
  if(s.hunt.box)add('provisions','Icebox',2.52,.76,1.94)
  add('sled','Snowmobile',s.sled.x,s.sled.z,2.85)
  s.fires.forEach((v,i)=>add('fire'+i,'Trail camp',v.x,v.z,2.7))
  forage.forEach((v,i)=>{if(!(s.gathered[i]>s.min))add('gather',v.id==='log'?'Gather wood':v.id==='herbs'?'Pick pine tips':'Pick berries',v.x,v.z,2.5,i)})
  for(const [id,v] of Object.entries(outer))if(p.z>v.z-1.82)add(id,v.name,v.x,v.z,3.8)
  for(const [id,v] of Object.entries(sites))add(id,id==='lake'?'Fish':v.name,v.x,v.z,2.8)
  piles.forEach((g,i)=>{if(g.visible)add('wood','Take logs',g.position.x,g.position.z,3.42,i)})
 }
 if(!inside()){
  const d=s.dog
  if(d.mode==='lost'||(d.x-p.x)*Math.sin(cam.rotation.y)+(d.z-p.z)*Math.cos(cam.rotation.y)<0)add('dog','Mica',d.x,d.z,3)
 }
 if(!inside()&&!best){
  if(roadBlock&&!roadBlock.warning&&routeDistance(roadBlock,p.x,p.z)<3.1)
   return {id:'clearRoute',label:roadBlock.kind==='tree'?'Clear log · 18 min':'Dig out · 28 min'}
  const photo=inFrame(cam)
  if(photo)best={id:'photo',label:'Photograph',photo}
  else{
   const animal=wildlifeView.sight(cam,s)
   if(animal)best={id:'observe',label:'Study '+animal.id+' · '+Math.round(animal.distance)+' m',animal}
  }
 }
 return best
}
function use(){
 if(!s.health){
  if(bringHome(s)){
   restore();persist();begin();tick(0);say('Brought home by the valley · Three hours later',5);return
  }
  const checkpoint=deathSave()
  s=checkpoint||fresh();restore();started=false;persist();begin();tick(0);return
 }
 begin()
 const hit=closest()
 if(!hit)return
 const {id,index}=hit
 if(id==='huntingChoice')return book('choice')
 if(id==='slide'){
  snapshot()
  if(!slideDoor(s,index))return say('Clear the doorway first')
  lastRoom=null
  if(s.settings.audio)creak()
  action('open');return
 }
 if(id==='furnish'){
  if(index==='chair'){
   advance(s,15,buildingWeather());s.rest=clamp(s.rest+8);action('rest');say('Rested for 15 minutes');return
  }
  if(index==='bed'&&!airHere()?.sealed)return say('Finish the roof and close exterior doors before sleeping',4)
  action();return book({bed:'bed',shelf:'signs',desk:'story',chest:'trunk',stove:'heater'}[index])
 }
 if(id==='observe'){
  const {id:kind,distance}=hit.animal,earned=s.winter.reward
  if(!logAnimal(s,kind,distance))return say('Already recorded · move closer for a better sighting')
  if(s.waypoint==='wild'+kind)s.waypoint=''
  chime();action()
  return say(!earned&&s.winter.reward?'Survey complete · 12 boards and 3 rations at home':species[kind].name+' · '+Object.keys(s.winter.sightings).length+' of 5 in your field journal',4)
 }
 if(id==='clearRoute'){
  snapshot()
  if(!clearRoute(s))return say('Craft a shovel at the cabin workbench first')
  const tree=roadBlock.kind==='tree'
  if(tree)wood();else shovelSound()
  const u=p.x+(roadBlock.x-p.x)*.58,v=p.z+(roadBlock.z-p.z)*.58
  builderView.strike({x:u,y:ground(u,v)+.13,z:v,dig:!tree})
  if(s.waypoint==='roadblock')s.waypoint=''
  advance(s,tree?18:28,{inside:false})
  roadBlock=routeAlert(s);action(tree?'saw':'snow')
  return say(tree?'Road open · 3 logs at home':'Trail open · 2 recovered rations at home',4)
 }
 if(id==='swing'){say(gateAction(index));action('open');return}
 if(id==='seat'){advance(s,15,{inside:false});s.rest=clamp(s.rest+8);action('rest');say('Rested for 15 minutes');return}
 if(id==='inspect'){snapshot();homeAction('inspect');return}
 if(seaInteract(id))return
 if(id==='photo'){
  const {id:herd,distance}=hit.photo
  if(s.album[herd]?.distance<=distance)return say('Move closer to improve this photo')
  lens.render()
  const frame=document.createElement('canvas')
  frame.width=540;frame.height=Math.round(540/cam.aspect)
  frame.getContext('2d').drawImage(renderer.domElement,0,0,frame.width,frame.height)
  s.album[herd]={url:frame.toDataURL('image/jpeg',.79),day:day(s.min),distance}
  document.body.animate([{filter:'brightness(1.7)'},{filter:'brightness(1)'}],240)
  gestures.start('camera');persist()
  return say('Photographed · '+Object.keys(s.album).length+' / 5 herds')
 }
 if(id==='reel')return reel()
 if(id==='park'){dismount();action();return}
 if(id==='gather'){
  const item=forage[index].id
  const error=moveItem(s,{[item]:1},s.bag,item)
  if(error)return say(error)
  s.gathered[index]=s.min+1440
  advance(s,4,{inside:false});actionSound('take');action('gather',item);say(items[item][0]+' gathered');return
 }
 if(id==='wood'||id==='pickup'){
  const source=id==='pickup'?s.placed[index]:null
  const item=id==='wood'?'log':source.id
  const error=moveItem(s,{[item]:1},s.bag,item)
  if(error)return say(error)
  if(id==='wood'){s.cut[index]=s.min+1440;wood()}
  else{s.placed.splice(index,1);actionSound('take')}
  action(item==='log'?'carry':'gather',item,source);say(s.min<1081?'Open Journal for routes':items[item][0]+' · '+s.bag[item]+' in pack')
 }else{
  if(sites[id]||outer[id])s.visits[id]=true
  if(id===s.waypoint||(id==='bench'||id==='trunk')&&s.waypoint==='home')s.waypoint=''
  action();book(id)
 }
}
act.onpointerdown=e=>e.stopPropagation()
act.onclick=use
onkeydown=e=>{
 if(film.active){if(!e.repeat&&['Enter','Space'].includes(e.code)){e.preventDefault();film.next()}return}
 if(!$('welcome').hidden)return
 if(scope){
  if(e.code==='Escape')finishSight(false)
  if(e.code==='KeyE'||e.code==='Enter')finishSight(true)
  return
 }
 if(blueprint&&['Escape','KeyR','KeyB','KeyI','KeyE','Enter'].includes(e.code)){
  if(e.repeat)return
  if(e.code==='KeyR')turnPlan()
  else if(e.code==='KeyE'||e.code==='Enter')confirmSite()
  else cancelSite()
  return
 }
 if(cast){if(e.code==='KeyE'&&!e.repeat)reel();return}
 if(blueprint||plunge||e.metaKey||e.ctrlKey||e.altKey)return
 if(!e.repeat&&s.health){
  if(e.code==='Escape')return page?goBack():navigate('settings',true)
  if(e.code==='KeyQ'&&!page)return cycleTarget()
  const dest=shortcuts[e.code]
  if(dest)return page===dest?book(''):navigate(dest,true)
 }
 if(page||!['KeyW','KeyA','KeyS','KeyD','KeyE','ShiftLeft','ShiftRight'].includes(e.code))return
 keys[e.code]=true;begin()
 if(e.code==='KeyE'&&!e.repeat)use()
}
onkeyup=e=>keys[e.code]=false
function resetStick(){
 joy=null;dx=dz=0;push=false
 stick.classList.remove('active');stick.style.cssText='';stick.firstChild.style.transform=''
}
onpointerdown=e=>{
 if(film.active||!$('welcome').hidden||page||!s.health||cast||e.button!==0)return
 begin()
 if(!scope&&joy===null&&(stick.contains(e.target)||(e.pointerType!=='mouse'&&e.clientX<innerWidth*.42))){
  joy=e.pointerId
  const r=stick.getBoundingClientRect()
  ox=stick.contains(e.target)?r.left+47:e.clientX
  oy=stick.contains(e.target)?r.top+47:e.clientY
  stick.style.cssText='left:'+(ox-47)+'px;top:'+(oy-47)+'px'
  stick.classList.add('active');move(e)
 }else if(look===null){look=e.pointerId;lx=e.clientX;ly=e.clientY}
}
function move(e){
 if(e.pointerId===joy){
  const x=e.clientX-ox,y=e.clientY-oy,len=Math.hypot(x,y),k=Math.max(37,len)
  dx=x/k;dz=y/k;push=len>72
  stick.firstChild.style.transform='translate('+dx*33+'px,'+dz*33+'px)'
 }else if(e.pointerId===look){
  fishingReturn=0
  cam.rotation.y-=(e.clientX-lx)*.005*s.settings.sensitivity
  if(!scope)tilt=clamp(tilt-(e.clientY-ly)*.004*s.settings.sensitivity,s.riding?-.35:s.coast.aboard?-.65:-1.535,s.riding?.16:s.coast.aboard?.19:1.34)
  lx=e.clientX;ly=e.clientY
 }
}
onpointermove=move
onpointerup=onpointercancel=e=>{
 if(e.pointerId===joy)resetStick()
 if(e.pointerId===look)look=null
}
onblur=()=>{keys={};resetStick();look=null}
document.onvisibilitychange=()=>{if(document.hidden){quiet();clearInput();persist()}else if(started&&s.health&&s.settings.audio)listen()}
function free(x,z,ride=false,ignore=-1,ignoreBuilt=false){
 if(roadBlock&&!roadBlock.warning&&Math.abs(x-roadBlock.x)<6&&Math.abs(z-roadBlock.z)<6){
  const clearance=routeDistance(roadBlock,x,z)
  if(clearance<(roadBlock.kind==='tree'?.69:1.04)+(ride?.65:0)&&clearance<=routeDistance(roadBlock,p.x,p.z))return false
 }
 if(s.hunt.box&&Math.abs(x-2.52)<.766&&Math.abs(z-.76)<.45)return false
 if(roomBlocked(s.works,x,z,ride)||roomCollision(s,x,z,ride))return false
 if(!ignoreBuilt&&Math.abs(x)<25&&Math.abs(z)<25&&s.works.parts.some(b=>blockedBy(b,x,z,ride)))return false
 if(s.yard.some((o,i)=>i!==ignore&&(x-o.x)**2+(z-o.z)**2<(designs[o.key].r+(ride?.51:.16))**2))return false
 const a=Math.abs(x)
 if(border(x,z)>=limit||occupied(x,z,s)||landBlocked(x,z))return false
 if(ride&&a<5&&z>-9&&z<2.6)return false
 if(ride&&piles.some(g=>g.visible&&(x-g.position.x)**2+(z-g.position.z)**2<1.38))return false
 if(edge(x,z)>53&&blockedTree(x,z,ride?.77:.39))return false
 for(const q of Object.values(outer)){
  const u=Math.abs(q.x-x),v=z-q.z,w=q.type==='rail'?6:3.85
  if(q.type==='relay'||q.type==='base'){
   if(Math.hypot(x-q.x+5,v+.8)<.94||Math.abs(x-q.x-5.8)<1.07&&Math.abs(v+4)<1.09)return false
  }
  if(q.type==='shop'&&(Math.abs(x-q.x-5.6)<.79&&Math.abs(v-.5)<.63||Math.abs(x-q.x+5)<.64&&v> -2.6&&v<2.04))return false
  if(q.type==='hut'&&Math.abs(u-2.56)<.83&&v>-.64&&v<1.87)return false
  if(q.type==='rail'&&u>2.37&&u<5.61&&Math.abs(v-1.49)<.52)return false
  if(u<w+.26&&v>-2.73&&v<2.16&&(ride||v<-2.04||u>w-.28&&Math.abs(v-1.9)<.37||u>w-.28&&v<-.45||u<1.46&&Math.abs(v)<.88||u>2&&u<3.36&&v> -2&&v<-.42))return false
 }
 if(ride&&Math.abs(x-3.38+(z-2.7)*.123)<.7&&z>2&&z<12.6)return false
 for(const v of [sites.post,sites.camp]){
  const u=Math.abs(x-v.x),b=z-v.z
  if(u<2.6&&b>-2.41&&b<2.25&&(b<-1.78||u>2.05||u<1.17&&Math.abs(b)<.84))return false
 }
 if(Math.abs(x-23)<2.6&&z>24.78&&z<26.91)return false
 if(x>2.98&&x<4&&z<-.53&&z>-2.9)return false
 const entrance=s.works.wing.floor&&!ride&&x< -3.48&&Math.abs(z+2.25)<.62
 if(!entrance&&a<4.4&&z<.42&&z>-8.42&&(a>3.55||z<-7.5||z>-.42&&(a>.53||door<.76)||a<1.6&&z<-5.95||a>2&&z<-2.9&&z>-6.8))return false
 if(a>1.31&&a<4.15&&Math.abs(z-1.5)<.31)return false
 if(z>2.45&&z<12.38&&Math.abs(x-3.38+(z-2.7)*.123)<.3)return false
 if(boulders.some(([u,v,r])=>(x-u)**2+(z-v)**2<r*r))return false
 return edge(x,z)>57||!trunks.some(([u,v])=>(x-u)**2+(z-v)**2<(ride?.5:.19))
}
function walk(dt){
 if(s.coast.ride||s.coast.aboard||s.coast.deck)return seaTravel(dt)
 if(scope){
  const diff=errorAngle(scope.id,cam.rotation.y),ok=Math.abs(diff)<=.061
  $('lockSight').disabled=!ok
  show('heading',ok?'Beacon centred':(diff>0?'→ ':'← ')+Math.round(Math.abs(diff)*180/Math.PI)+'° · Swipe')
  cam.rotation.x=tilt;cam.rotation.z=0
  return {}
 }
 if(plunge>0){
  plunge=Math.max(0,plunge-dt)
  cam.rotation.z=.12*Math.sin(plunge*9)
  p.y=ground(p.x,p.z)+1.64-1.42*(plunge/1.65)**2
  $('waterline').hidden=!plunge
  return {}
 }
 if(s.riding)return steerSled(dt)
 if(cast){
  const u=s.settings.steady?1:T.MathUtils.smoothstep(elapsed-cast.start,0,.47)
  cam.rotation.y=cast.fromYaw+cast.angle*u
  tilt=T.MathUtils.lerp(cast.fromTilt,-.645,u)
 }else if(fishingReturn){
  fishingReturn=Math.max(0,fishingReturn-dt)
  tilt=-.1-.545*T.MathUtils.smoothstep(fishingReturn,0,.44)
 }
 const v=new T.Vector3(dx+(keys.KeyD?1:0)-(keys.KeyA?1:0),0,dz+(keys.KeyS?1:0)-(keys.KeyW?1:0))
 const sprint=(push||keys.ShiftLeft||keys.ShiftRight)&&!tired&&s.rest>5&&v.lengthSq()>.1
 energy=clamp(energy+dt*(sprint?-17:9),0,100)
 if(!energy)tired=true
 if(energy>25)tired=false
 const deep=edge(p.x,p.z)>52&&!lane(p.x,p.z)
 // Match Nell on an ordinary walk. Sprint still lets the player scout ahead.
 const escort=s.patrol.watch?.phase==='escort'&&dist(s.patrol.watch.x,s.patrol.watch.z)<9
 const stalking=!!s.hunt.target&&!sprint&&dist(species[s.hunt.target].x,species[s.hunt.target].z)<29
 v.multiplyScalar(cast?0:1)
 v.clampLength(0,1).applyAxisAngle(new T.Vector3(0,1,0),cam.rotation.y).multiplyScalar(dt*(sprint?4.7:escort?1.64:stalking?1.46:2.55)*(1-.24*weight(s.bag)/capacity(s))*(deep?.7+(s.gear.shoes?.003*s.condition.shoes:0):1)*(s.rest<10?.67:1)*injuryPace(s.trek))
 if(s.works.shovel&&Math.hypot(p.x,p.z)<25&&!onBoards(p.x,p.z)){
  const depth=depthAt(s.works.snow,p.x,p.z)
  v.multiplyScalar(depth>0?1/(1+depth*1.6):1-depth*.51)
 }
 const x=p.x,z=p.z
 if(free(p.x+v.x,p.z))p.x+=v.x
 if(free(p.x,p.z+v.z))p.z+=v.z
 const close=dist(0,0)<2.06
 if(close!==opening){opening=close;creak();if(close&&!gestures.active&&!blueprint)gestures.start('open')}
 door=clamp(door+dt*(opening?2.75:-1.55),0,1)
 doorAngle(door*door*(3-2*door))
 const deck=!!plot()||Math.abs(p.x)<4.2&&p.z<1.94&&p.z>-8.1||inWing(s,p.x,p.z)
 if(deep)wear(s,'shoes',dist(x,z)*(sprint?.073:.045))
 const distance=dist(x,z),step=sprint?.975:stalking?.51:.705
 const delta=distance/step
 const forward=distance?((x-p.x)*Math.sin(cam.rotation.y)+(z-p.z)*Math.cos(cam.rotation.y))/distance:1
 const right=distance?((x-p.x)*Math.cos(cam.rotation.y)-(z-p.z)*Math.sin(cam.rotation.y))/distance:0
 if(Math.floor(stride+delta)>Math.floor(stride)){
  foot(deck||!!pierAt(p.x,p.z))
  if(!deck&&!onBoards(p.x,p.z)&&!pierAt(p.x,p.z)){
   const a=cam.rotation.y,side=Math.floor(stride+delta)%2?-1:1
   const lx=footOffset(side,.5*step,right,+stalking),lz=.075+.088*stalking+.5*step*forward-(sprint?.275:.166)
   mark(s,'boot',p.x-lx*Math.cos(a)-lz*Math.sin(a),p.z+lx*Math.sin(a)-lz*Math.cos(a),Math.PI+a)
  }
 }
 stride+=delta
 bob=s.settings.steady?0:T.MathUtils.damp(bob,delta>0?.033:0,9,dt)
 p.y=T.MathUtils.damp(p.y,1.64-(stalking&&!s.settings.steady?.28:0)+(deck?.19:ground(p.x,p.z)+(onBoards(p.x,p.z)?.18:0))+bob*Math.sin(stride*6.28),16,dt)
 cam.rotation.x=tilt+(s.settings.steady?0:.0024*Math.sin(elapsed*1.67))+bob*.086*Math.sin(stride*6.28)
 cam.rotation.z=bob*.17*Math.cos(stride*3.14)
 return {moving:delta>0,run:!!sprint&&delta>0,stalking,forward,right,step,deep}
}
function show(id,value){
 const node=$(id)
 if(node.textContent!==value)node.textContent=value
}
function deathSave(){
 const chapter=load('chapter')
 return s.story.chapter&&!s.story.quiet&&chapter?.health?chapter:load('manual')
}
function hud(danger,temp,wind){
 storyHud()
 show('clock',clock(s.min))
 show('temp',Math.round(inside()?(localHeat(airHere(),s)??s.room):temp-Math.max(0,p.y-1.64)*.38)+'°C')
 guide()
 show('status',s.coast.aboard?Math.round(Math.abs(s.coast.boat.speed)*1.944)+' kn':s.riding?Math.round(Math.abs(speed)*3.6)+' km/h · '+Math.ceil(s.sled.fuel)+'%':s.health<90?Math.ceil(s.health)+'% health':'')
 $('cold').style.opacity=clamp(1-s.warmth/42,0,1)
 $('hurt').style.opacity=danger<1.6?.7:clamp((50-s.health)*.01,0,.5)
 target=closest()
 act.hidden=!target&&!!s.health
 $('dock').hidden=$('vitals').hidden=!s.health||!!cast||!!blueprint||!!plunge
 $('switchTarget').hidden=alternatives.length<2||!s.health
 if(alternatives.length>1)show('optionCount',(alternatives.indexOf(target)+1)+'/'+alternatives.length)
 for(const k of vitalKeys){
  const meter=$('meter'+k)
  if(meter){
   meter.style.width=Math.ceil(s[k])+'%'
   meter.classList.toggle('low',s[k]<25)
  }
 }
 $('vitals').classList.toggle('injury',!!(s.trek.frost||s.trek.sprain||s.trek.exposure>45))
 const label=s.health?(target?.label||''):finished(s)?'Accept rescue':(deathSave()?'Load checkpoint':'Start again')
 if(act.lastChild.textContent!==label)act.lastChild.textContent=label
 let warning=''
 if(blueprint)warning=blueprint.error||(blueprint.dig?'Snow · '+s.works.load+' / 6 loads':blueprint.custom?pieces[blueprint.key][0]+' · '+s.works.boards+' boards':designs[blueprint.key].name+' · clear site')
 else if(cast)warning=cast.caught?'Trout on the line':elapsed<cast.bite?'Watch the float':'Reel now'
 else if(s.iceStress>0)warning='Ice cracking · move off the dark patch'
 else if(s.coast.ride)warning=elapsed<until?message:''
 else if(border(p.x,p.z)>196)warning='Edge of Pine Pass'
 else if(danger<7+2.5*scent(s))warning=scent(s)?'Wolf following your scent':'Wolf nearby'
 else if(!saving)warning='Browser storage unavailable'
 else if(elapsed<until)warning=message
 else if(s.warmth<20)warning=inside()&&s.fuel?'Warming up':'Freezing'
 else if(s.trek.exposure>45)warning='Frostbite risk · seek shelter'
 else if(s.trek.frost&&s.warmth<45)warning='Frostbite · check Vitals'
 else if(s.water<15)warning='Thirsty'
 else if(s.food<15)warning='Hungry'
 else if(s.rest<14)warning='Exhausted'
 else if(s.patrol.watch?.phase==='escort'&&dist(s.patrol.watch.x,s.patrol.watch.z)>8)warning='Slow down · Nell is '+Math.round(dist(s.patrol.watch.x,s.patrol.watch.z))+' m behind'
 else if(roadBlock&&dist(roadBlock.x,roadBlock.z)<22)warning=roadBlock.warning?'Storm warning · move off the road':roadBlock.name+' blocked · '+(s.riding?'park or detour':'approach to clear')
 else if(tired)warning='Out of breath'
 else if(!inside()&&wind>.9&&!s.coast.aboard&&windbreak(s.works,p.x,p.z)<.17)warning='Blizzard · find cover'
 else if(plot()&&!airHere()?.sealed)warning='Open to weather · check roof, walls and doors'
 else if(inCabin()&&s.fuel>0&&s.fuel<18)warning='The fire is dying'
 else if(inCabin()&&!s.fuel&&!target)warning='The hearth is cold'
 else if(s.works.shovel&&!inside()&&windbreak(s.works,p.x,p.z)>.17&&weather(s.min).wind>.2)warning='Sheltered by your snowbank'
 else if(onFoot()&&!inside())warning=tracksHint||(scent(s)?'Raw meat · scent '+scent(s)+' / 3':'')
 show('info',s.health?warning:'')
 show('end',s.health?'':finished(s)?'Someone found you':'Lost on day '+day(s.min))
 if(!s.health){gestures.clear();$('blink').style.opacity=0;cast=null;endScope();endPlacement();quiet();if(started)persist();started=false}
}
function lakeRisk(dt){
 const before=s.iceStress
 if(!iceStep(s,dt,p.x,p.z,push||keys.ShiftLeft)){
  if(s.iceStress&&!before)crack()
  return
 }
 if(s.riding){
  wear(s,'sled',16);s.riding=false;speed=steer=0;motor(-1)
  s.sled.x=-18.7;s.sled.z=-7.6
 }
 clearInput();plunge=1.65;$('waterline').hidden=false
 p.set(-19,.2,-6.5);tilt=-.15;crack(true)
 say('Soaked & sprained · check Vitals',5);persist()
}
function tick(dt){
 elapsed+=dt
 if(cast){
  if(elapsed>cast.bite&&!cast.dipped){cast.dipped=true;actionSound('snow')}
  if(cast.caught&&elapsed-cast.caught>1)endCast(true)
  else if(!cast.caught&&elapsed>cast.bite+cast.window)endCast(false)
 }
 settleSnow(s)
 roadBlock=routeAlert(s)
 const movement=walk(dt)
 if(started&&!plunge)lakeRisk(dt)
 boots.update(s,movement,dt,elapsed,stride,started&&s.health&&!scope&&!plunge&&onFoot())
 const danger=patrol(p,dt,s.min*1.25,started&&!!s.health,scent(s))
 if(started){
  if(!s.riding&&danger<1.6)s.health=Math.max(0,s.health-dt*12)
  const wasWatching=watching(s),spoiled=s.hunt.spoiled
  if(wasWatching){
   s.pos[0]=p.x;s.pos[2]=p.z
   escortStep(s,p,dt,free)
  }
  const trailFire=(s.patrol.watch?.phase==='camp'&&watchFire(s))||s.fires.find(f=>dist(f.x,f.z)<2.9)
  const roof=Object.values(outer).some(({x,z})=>Math.abs(p.x-x)<3.8&&Math.abs(p.z-z)<2.45)
  const local=buildingWeather()
  advance(s,dt*.8,{...local,door,near:dist(0,-6.8)<3,camp:trailFire,roof:roof||local.roof,shelterFactor:s.works.shovel?windbreak(s.works,p.x,p.z):0,altitude:p.y-1.64,...movement})
  if(s.hunt.spoiled>spoiled)say('Raw meat spoiled · check Hunting',4)
  if(wasWatching&&!watching(s)){
   say(watchResult(),5);chime();persist()
  }
  if(elapsed-lastSave>12){syncWorld(s);persist()}
 }
 const conditions=weather(s.min)
 const {night,wind,temp,phase}=conditions
 wildlifeView.update(s,p,elapsed,started?dt:0,wind,s.riding?2.45:movement.run?1.4:movement.moving?(movement.stalking?.06:.49):0,free,cam.rotation.y,inside())
 huntFrame(dt,movement)
 snowView(s,p,roadBlock)
 if(elapsed>=nextSign){
  const sign=nearestSign(s,p.x,p.z)
  tracksHint=sign?signText(s,sign):'';nextSign=elapsed+.36
 }
 highlands(s,p,elapsed,conditions)
 sitePreview()
 grounds(s,blueprint?.custom?null:blueprint,p,elapsed,dt,conditions)
 builderView.update(s,blueprint?.custom?blueprint:null,p,elapsed,dt)
 traveller(s,p,elapsed,dt,wind)
 visit(s,p,elapsed)
 seaside(s,p,elapsed,dt,conditions,steer)
 if(started&&s.settings.audio)coastAudio(s,p,elapsed,dt)
 if(mica(s,p,elapsed,dt,free,elapsed<petUntil,cam.rotation.y)){
  s.waypoint='cache'+s.dog.found.at(-1)
  dogSound();say('Mica uncovered a supply box');persist()
 }
 growPines(p,s.settings.quality)
 daylight(p,night,wind,s.min/60%24,phase,elapsed)
 exhale(dt,temp,movement.run,wind,!inside()&&!scope&&(!s.coast.aboard||s.coast.helm)&&!plunge)
 effects(p,elapsed,dt,wind,s.fuel/5,night,phase)
 animateLandmarks(p,s,elapsed,wind)
 animate(p,s,elapsed,dt,steer,speed)
 rod(cast,elapsed,s.hunt.mitts);planter(s)
 if(started&&s.settings.audio)sound(elapsed,dt,wind,inside(),Math.min(s.fuel/18,1)*clamp(4/dist(0,-6.8),0,1),danger)
 posePlayer(dt,movement)
 hud(danger,temp,wind)
}
function posePlayer(dt,movement={},panel=0){
 const hidden=s.coast.aboard||scope||plunge||blueprint?.dig||cast||!s.health||!$('welcome').hidden
 if(hidden||s.riding)gestures.clear()
 const gesture=gestures.step(dt)
 const closing=gesture?.name==='rest'?Math.sin(gesture.u*Math.PI)**2:0
 $('blink').style.opacity=closing
 hands({gesture,dt,moving:movement.moving,running:movement.run,riding:s.riding,steer,stride,time:elapsed,
  hidden,mitts:s.hunt.mitts,panel,steady:s.settings.steady})
}
onpagehide=()=>persist()
let last=performance.now(),paint=true
function frame(now){
 if(film.active){
  if(!document.hidden&&innerWidth>=innerHeight)film.frame(clamp((now-last)/1000,0,.15))
 }else if(page&&gestures.active&&!document.hidden&&innerWidth>=innerHeight&&s.health){
  // Only the presentation clock runs. Keep time, actors and hunger paused.
  const fraction=($('book').offsetWidth||0)/innerWidth
  if(fraction<.93){
   posePlayer(clamp((now-last)/1000,0,.1),{},fraction)
   drawWorld()
  }
 }else if(!page&&!document.hidden&&innerWidth>=innerHeight&&(s.health||paint)){
  tick(Math.min(.1,(now-last)/1000))
  drawWorld();$('loading').hidden=true;paint=false
 }
 last=now;requestAnimationFrame(frame)
}
function welcomeScreen(){
 boots.hide();supplies.clear()
 gestures.clear();$('blink').style.opacity=0;clearInput()
 const saved=!!s.story.chapter||s.min!==1080||s.story.quiet
 $('welcome').hidden=false
 $('beginStory').textContent=saved?'Continue':'Begin story'
 $('roam').textContent=saved?'Story journal':'Free roam'
 $('launchHint').textContent=saved?'Day '+day(s.min)+'   /   '+(acts[s.story.chapter]?.[0]||'Free roam'):'Landscape · Headphones recommended'
}
function enter(){
 $('welcome').hidden=true
 begin()
}
$('welcome').onpointerdown=$('film').onpointerdown=$('chapter').onpointerdown=e=>e.stopPropagation()
$('beginStory').onclick=()=>{
 enter()
 if(!s.story.chapter&&!s.story.quiet&&s.min===1080)playChapter(0)
}
$('roam').onclick=()=>{
 enter()
 if(s.story.chapter||s.min!==1080||s.story.quiet)return book('story')
 s.story.quiet=true;persist()
 say('Free roam · Open Story in your pack whenever you like',4)
}
$('appSetup').onclick=()=>{enter();installGame();book('install')}
$('bringSave').onclick=()=>{enter();book('files')}
$('chapter').onclick=()=>{begin();snapshot();if(goal(s).ready&&onFoot())playChapter(s.story.chapter);else book('story')}
const onFoot=()=>!s.riding&&!s.coast.ride&&!s.coast.aboard&&!s.coast.deck
function playChapter(n,repeat=false){
 if(!onFoot()||!s.health||cast||scope||blueprint||film.active)return
 snapshot()
 if(!Number.isInteger(n)||n<0||!acts[n]||(repeat?n>=s.story.chapter:n!==s.story.chapter||!goal(s).ready))return
 begin();clearInput();gestures.clear();$('blink').style.opacity=0;page='';$('panel').hidden=true
 boots.hide();supplies.clear();motor(-1);persist()
 film.play(s,n,repeat)
}
function finishChapter(n,answer,repeat){
 clearInput()
 if(picturedEnding){builderView.previewEnding(s,s.story.ending);picturedEnding=''}
 if(!repeat&&complete(s,n,answer)){
  s.story.quiet=false
  if(!finished(s)&&!s.waypoint&&n!==0)s.waypoint='story'
  if(finished(s))s.waypoint=''
  builderView.sync(s)
  persist();save(s,'chapter')
 }
 tick(0)
 if(repeat||n>0)book('story',repeat?'Tape ended':finished(s)?'The Light We Leave · Story complete. Free roam is open.':'Chapter saved · '+acts[n][0])
 else say('Take logs · Walk to the cabin and light the hearth',5)
}
let picturedEnding=''
function sceneFrame(eye,t,dt,shot,ending,id){
 if(ending!==picturedEnding){builderView.previewEnding(s,ending||s.story.ending);picturedEnding=ending}
 wildlifeView.hide()
 visit(s,eye,t,shot)
 const moment=shot==='kettle'||shot==='hearth'||shot==='tape'||shot==='wing'?1380:shot==='tower'?1135:shot==='coast'?1075:id===8?1540:1080
 const w=weather(moment),night=w.night,wind=.06
 growPines(eye,s.settings.quality)
 daylight(eye,night,wind,moment/60%24,w.phase,t)
 effects(eye,t,dt,wind,id===0?0:42,night,w.phase)
 seaside(s,eye,t,dt,{...w,wind},0)
 animateLandmarks(eye,s,t,wind)
 grounds(s,null,eye,t,dt,{...w,wind})
 builderView.update(s,null,eye,t,dt)
 filmDog(t,dt,['dog','tag'].includes(shot))
 if(s.settings.audio)sound(t,dt,wind,['hearth','tape','wing'].includes(shot),shot==='hearth'&&id>0?1:0,100)
}
function storyHud(){
 const button=$('chapter')
 button.hidden=!!(s.story.quiet||finished(s)||!s.health||scope||blueprint||cast||plunge||!onFoot()||s.patrol.deadline)
 if(button.hidden)return
 const g=goal(s),i=s.story.chapter
 button.classList.toggle('ready',g.ready)
 const title=g.ready?'Play · '+acts[i][0]:String(i+1).padStart(2,'0')+'  ·  '+g.title
 if(button.textContent!==title)button.textContent=title
}
function startPiece(key){
 if(!onFoot()||!s.health||cast||key!=='snow'&&!Object.hasOwn(pieces,key))return
 const dig=key==='snow'
 if(dig&&!s.works.shovel)return
 blueprint={custom:true,dig,key,turn:0,originalTilt:tilt,drop:false}
 tilt=dig?-.63:-.29
 $('construction').hidden=false
 book('')
}
function turnPlan(){
 if(blueprint.dig)blueprint.drop=!blueprint.drop
 else if(blueprint.custom)blueprint.turn=(blueprint.turn+1)%4
 else blueprint.turn+=Math.PI/4
 sitePreview()
}
function placePreview(b){
 const d=b.dig?1.84:3.1,x=p.x-d*Math.sin(cam.rotation.y),z=p.z-d*Math.cos(cam.rotation.y)
 const old=s.pos
 s.pos=[p.x,p.y,p.z,cam.rotation.y,tilt]
 if(b.dig){
  b.x=Math.round(x);b.z=Math.round(z)
  b.error=snowError(s,b.x,b.z,b.drop)
 }else{
  b.plan=snap(b.key,x,z,b.turn)
  b.x=b.plan.x;b.z=b.plan.z
  b.error=siteError(s,b.plan)
 }
 s.pos=old
 if(inside())b.error='Step outside first'
 if(!b.error){
  const y=ground(b.x,b.z)
  const check=(u,v)=>free(u,v,false,-1,true)&&Math.abs(ground(u,v)-y)<.47&&!piles.some(o=>Math.hypot(o.position.x-u,o.position.z-v)<1.02)
  const r=b.dig||b.key==='lamp'?0:.89
  for(const a of [-r,-r/2,0,r/2,r]){
   if(!check(b.x+(b.turn%2?0:a),b.z+(b.turn%2?a:0)))b.error='Choose open, level snow'
  }
 }
 $('rotateBuild').textContent=b.dig?(b.drop?'To scoop':'To dump'):'Rotate'
 $('setBuild').textContent=b.dig?(b.drop?'Dump':'Scoop'):'Build'
 $('setBuild').disabled=!!b.error
}
function confirmPiece(b){
 snapshot()
 const y=ground(b.x,b.z)+.1
 if(b.dig){
  if(!shovel(s,b.x,b.z,b.drop))return
  terrainEdits(s.works)
  if(s.settings.audio)shovelSound()
 }else{
  if(!construct(s,b.plan))return
  if(s.settings.audio)wood()
 }
 builderView.strike({x:b.x,z:b.z,y,dig:b.dig},b.drop)
 advance(s,b.dig?1:4,{inside:false})
 action(b.dig?null:'hammer');tick(0)
}
function gateAction(index){
 const b=s.works.parts[index]
 if(!b||b.key!=='gate'||dist(b.x,b.z)>4)return 'Stand near the gate'
 if(b.open&&[p,s.sled,s.dog].some(v=>distanceTo(b,v.x,v.z)<.43))return 'Clear the gateway first'
 b.open=!b.open
 if(s.settings.audio)creak()
 return b.open?'Gate open':'Gate closed'
}
function buildingAction(op,key){
 const w=s.works
 if(!onFoot())return
 if(op==='shape')return startPiece(key)
 let msg='',time=0
 if(op==='guest'){
  msg=guest(s)?'Delivery in cabin storage':'Check the room tomorrow'
 }else if(op==='gate')msg=gateAction(Number(key))
 else if(op==='reclaim'){
  const b=w.parts[Number(key)]
  if(!b||dist(b.x,b.z)>=6)return book(page,'Move closer')
  reclaim(s,Number(key));msg='Boards reclaimed'
 }else{
  if(dist(0,0)>24)return book(page,'Return home first')
  if(op==='saw'&&mill(s)){msg='Four boards cut';time=6}
  if(op==='deadwood'&&s.rest>12){s.bench.log=(s.bench.log||0)+2;time=35;s.rest-=5;msg='Two logs stacked in the cupboard'}
  if(op==='makeShovel'&&!w.shovel&&w.boards>=2){w.boards-=2;w.shovel=true;msg='Shovel crafted';time=10}
  if(op==='wing'){
   const [id,style]=key.split('-')
   if(!extend(s,id,style))return book(page,wingBlock(s,id,style))
   builderView.sync(s)
   time=10;msg=roomParts[id][0]+' fitted'
  }
 }
 if(time){
  advance(s,time,op==='deadwood'?{inside:false}:buildingWeather())
  if(s.settings.audio)wood()
 }
 action();book(s.health?page:'',msg)
}
restore();tick(0)
if(s.health)welcomeScreen()
$('loading').style.zIndex='3'
requestAnimationFrame(frame)
