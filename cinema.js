import * as T from './node_modules/three/build/three.module.js'
import {scene,ground} from './world.js'
import {group,piece,ball,cylinder} from './animation.js'
import {script,acts,choices,coda} from './story.mjs'
import {caches} from './homestead.mjs'
import {outer,relays} from './valley.mjs'
import {tapeCue,knock} from './sound.js'

const el=id=>document.getElementById(id)
const {cos,sin,PI}=Math
function machine(){
 const box=group(scene,2.994,1.082,-5.066)
 box.rotation.y=-.83
 piece(box,0,.142,0,.622,.292,.249,0x354148)
 piece(box,0,.169,.13,.573,.203,.018,0xc3a777)
 piece(box,0,.167,.144,.347,.156,.016,0x2a292b)
 const spools=[]
 for(const x of [-.085,.085]){
  const reel=group(box,x,.17,.155);spools.push(reel)
  piece(reel,0,0,0,.113,.011,.113,0xe2d6af,cylinder).rotation.x=PI/2
  for(let j=0;j<3;j++){
   const a=j*2*PI/3
   piece(reel,.03*sin(a),.03*cos(a),.008,.031,.031,.011,0x242528,ball)
  }
 }
 for(let i=0;i<6;i++)piece(box,-.2+i*.08,.299,0,.073,.031,.135,i?0xd4c19b:0xc63426)
 for(let i=0;i<7;i++)piece(box,-.258+.011*i,.163,.143,.005,.123,.014,0x453533)
 const led=piece(box,.235,.199,.153,.045,.045,.031,0xe04825,ball)
 return (t,on)=>{
  for(const wheel of spools)wheel.rotation.z=-t*1.26
  led.material.emissive.set(on?0xff4711:0x210000)
 }
}
function shot(key,s,u){
 const a=u-.5
 // World coordinates, focus, vertical field of view.
 switch(key){
 case 'kettle':return [[1.63+.29*u,1.43+.08*u,-3.04],[2.67,1.23,-3.68],31]
 case 'arrival':return [[-2.1+.77*u,1.49,5.84],[.28,1.16,1.33],46]
 case 'rescue':return [[-3.78+1.6*u,1.36,5.87],[.31,1.25,1.48],39]
 case 'hearth':return [[-.72+a*.68,1.29+.17*u,-2.62-u*.77],[0,1.35,-6.84],39]
 case 'tape':return [[2.24+.18*u,1.68-.14*u,-4.76+.18*a],[2.98,1.242,-5.04],36]
 case 'wing':return [[-4.46-.61*u,1.62,-2.26+.26*a],[-7,1.43,-1.92],63]
 case 'porch':return [[-2.85+1.85*u,1.32+.54*u,8.35-u*.89],[0,1.94,.04],49]
 case 'trail':return [[-158+1.4*u,ground(-158,-1)+1.4,-1],[-145,ground(-145,-15)+1,-15],45]
 case 'coast':return [[351+6*u,2+1.3*u,17-2*u],[421,-2,40],41]
 case 'tower':return [[340+4*a,17+7*u,-4],[317,ground(317,-25)+12,-25],48]
 case 'dog':case 'tag':{
  const {x,z}=s.dog,y=ground(x,z),r=key==='tag'?1.39:3.37
  return [[x+r*sin(a*.6),y+1.03+.23*u,z+r*cos(a*.6)],[x,y+.75,z+.19],key==='tag'?37:41]
 }
 case 'cache':{
  const {x,z}=caches[s.dog.found[0]??0],y=ground(x,z)
  return [[x-.74+u*.48,y+1.29,z+2.01-.55*u],[x,y+.29,z],43]
 }
 case 'ridge':case 'relay':{
  const {x,z}=key==='ridge'?outer.station:outer[relays.find(v=>s.relays[v])||'west']
  return [[x-3+3*u,ground(x,z)+3+2*u,z+13],[x,ground(x,z)+2.4,z],49]
 }
 default:return [[-5.3+1.62*u,2.04+1.59*u,16.3-3.1*u],[-1.88,2.3,.22],48]
 }
}
export function cinema(player,lens,world,onFinish){
 const view=new T.PerspectiveCamera(48,1,.045,190),target=new T.Vector3(),tape=machine()
 const screen=el('film'),answers=el('answers')
 let state,id,lines,index,answer,age,time=0,replay,waiting=false,paused=false,endPart=false
 let response=false,beats=0,waitingForTune=false
 const prefersReduced=window.matchMedia('(prefers-reduced-motion: reduce)').matches
 function finish(){
  if(!state)return
  const sceneId=id,choice=answer,repeat=replay
  state=null;player.visible=true;screen.hidden=true;tape(0,false)
  document.body.classList.remove('screening')
  onFinish(sceneId,choice,repeat)
 }
 function show(){
  age=0;paused=false;waiting=false;waitingForTune=false
  el('pauseFilm').textContent='Pause'
  answers.replaceChildren()
  el('filmButtons').hidden=false
  el('filmTitle').textContent=endPart?'Epilogue   /   '+(answer==='haven'?'The open door':'Night radio'):String(id+1).padStart(2,'0')+'   /   '+acts[id][0]
  el('speaker').textContent=lines[index][1];el('subtitle').textContent=lines[index][2]
  if(state.settings.audio){
   tapeCue(id,index,endPart)
   if(id===1&&index===0)for(let k=0;k<5;k++)knock(k>=3,.8+k*.31)
   if(lines[index][0]==='arrival')for(let k=0;k<3;k++)knock(false,1.1+k*.26)
  }
 }
 function choose(key){
  answer=key
  if(id===8){
   lines=coda(state,key);index=0;endPart=true
   show()
  }else finish()
 }
 function conclude(){
  if(choices[id]&&!endPart){
   if(replay)return choose(id===4?state.story.reply:state.story.ending)
   waiting=true
   el('speaker').textContent='Kit'
   el('subtitle').textContent=id===4?'What do I put on the air?':'What will the new room become?'
   el('filmButtons').hidden=true
   for(const [key,text] of choices[id]){
    const b=document.createElement('button')
    b.textContent=text;b.onclick=()=>choose(key)
    answers.appendChild(b)
   }
  }else finish()
 }
 function playTune(){
  waiting=true;waitingForTune=true;beats=0
  el('speaker').textContent='The kitchen song'
  el('filmButtons').hidden=true
  function tap(){
   if(state.settings.audio)knock(beats>=3)
   beats++
   if(beats===5){response=true;index++;show();return}
   drawTune()
  }
  function drawTune(){
   answers.replaceChildren()
   el('subtitle').textContent=beats<3?'Tap the kettle lid three times.':'Now the spoon. Twice.'
   for(const [text,fn] of [[(beats<3?'Lid   '+beats+' / 3':'Spoon   '+(beats-3)+' / 2'),tap],['Listen instead',()=>{
    if(state.settings.audio)for(let k=beats;k<5;k++)knock(k>=3,(k-beats)*.27)
    response=true;index++;show()
   }]]){
    const button=document.createElement('button')
    button.textContent=text;button.onclick=fn;answers.appendChild(button)
   }
  }
  drawTune()
 }
 function next(){
  if(waitingForTune){answers.firstChild.click();return}
  if(!state||waiting)return
  if(id===8&&!endPart&&index===3&&!response&&!replay)return playTune()
  if(index+1===lines.length)return conclude()
  index++;show()
 }
 function play(s,n,repeat=false){
  response=false;state=s;id=n;replay=repeat;index=0;answer='';endPart=false
  lines=script(id,s)
  screen.hidden=false;player.visible=false
  document.body.classList.add('screening')
  show()
 }
 el('nextFilm').onclick=next
 el('skipFilm').onclick=()=>replay?finish():conclude()
 el('pauseFilm').onclick=()=>{
  paused=!paused
  el('pauseFilm').textContent=paused?'Resume':'Pause'
 }
 function frame(dt){
  const reduced=prefersReduced||state.settings.steady
  if(!paused)time+=dt
  if(!paused&&!waiting)age+=dt
  const duration=Math.max(4.1,1.75+lines[index][2].length/15)
  if(age>=duration&&!waiting){next();if(!state)return}
  const u=Math.min(1,age/duration),key=lines[index][0]
  const [xyz,focus,fov]=shot(key,state,reduced?.5:u*u*(3-2*u))
  view.aspect=player.aspect;view.fov=fov;view.position.fromArray(xyz)
  view.lookAt(target.fromArray(focus));view.updateProjectionMatrix()
  el('filmFade').style.opacity=reduced||waiting?0:Math.max(0,1-age*3.1)
  el('filmMeter').style.transform='scaleX('+((index+u)/lines.length)+')'
  tape(time,true)
  world(view.position,time,paused?0:dt,key,endPart?answer:'',id)
  lens.render(view)
 }
 return {get active(){return !!state},play,frame,next}
}
