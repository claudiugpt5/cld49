// Filtered noise beds and short envelopes keep the soundscape continuous without audio downloads.
let ctx,noise,wind,gust,flame
function layer(hz,q=1){
 const source=ctx.createBufferSource(),filter=ctx.createBiquadFilter(),gain=ctx.createGain()
 source.buffer=noise;source.loop=true
 filter.type='bandpass';filter.frequency.value=hz;filter.Q.value=q
 gain.gain.value=0
 source.connect(filter).connect(gain).connect(ctx.destination)
 source.start(0,Math.random()*2)
 return {filter,gain,source}
}
export function listen(){
 if(!window.AudioContext)return
 if(!ctx){
  ctx=new AudioContext()
  noise=ctx.createBuffer(1,ctx.sampleRate*4,ctx.sampleRate)
  const data=noise.getChannelData(0)
  for(let i=0;i<data.length;i++)data[i]=Math.random()*2-1
  wind=layer(163,.66);gust=layer(570,7);flame=layer(318,.7)
 }
 if(ctx.state==='suspended')ctx.resume()
}
function burst(hz,vol,len,q=1){
 if(!ctx)return
 const {source,gain,filter}=layer(hz,q),t=ctx.currentTime
 gain.gain.linearRampToValueAtTime(vol,t+Math.min(.04,len*.13))
 gain.gain.exponentialRampToValueAtTime(.0001,t+len)
 filter.frequency.exponentialRampToValueAtTime(hz*.56,t+len)
 source.stop(t+len)
}
export function foot(inside){
 if(inside)burst(147,.64,.27,2)
 else{
  burst(312,.42,.33)
  burst(1850+Math.random()*360,.11,.38,1.3)
 }
}
export function creak(){burst(450,.26,.54,24);burst(120,.55,.3)}
export function wood(){burst(290,.63,.21,4);burst(735,.19,.28,2)}
export function sound(t,dt,storm,shelter,heat,wolf){
 if(!ctx)return
 const b=.8+.23*Math.sin(t*.85)+.15*Math.sin(t*1.6)
 const level=(shelter?.13:1)*(.35+storm*.62)
 const now=ctx.currentTime
 wind.gain.gain.setTargetAtTime(level*b,now,.45)
 gust.filter.frequency.setTargetAtTime(380+95*b+storm*120,now,.4)
 gust.gain.gain.setTargetAtTime(level*.31*b,now,.43)
 flame.gain.gain.setTargetAtTime(.23*heat,now,.26)
 if(heat&&Math.random()<dt*6)burst(950+Math.random()*3100,heat*(.04+Math.random()*.15),.025+Math.random()*.15)
 if(wolf<8&&Math.random()<dt*.68)burst(210,.95,.77,5)
}
export function quiet(){ctx?.suspend()}
export function actionSound(op,id){
 if(op==='cook'||op==='serve'||id==='water'||id==='tea'){
  burst(680,.13,.43,3);burst(1280,.1,.49,5)
 }else if(op==='snow')foot(false)
 else{burst(225,.23,.26,3);burst(830,.11,.21)}
}
let engine,rev,engineVolume
export function motor(rate){
 if(!ctx)return
 if(!engine){
  engine=ctx.createOscillator();engine.type='triangle'
  engineVolume=ctx.createGain();engineVolume.gain.value=0
  engine.connect(engineVolume).connect(ctx.destination);engine.start()
  rev=layer(200,2)
 }
 const now=ctx.currentTime
 engine.frequency.setTargetAtTime(58+rate*82,now,.13)
 engineVolume.gain.setTargetAtTime(rate<0?0:.055+rate*.049,now,.09)
 rev.filter.frequency.setTargetAtTime(135+Math.max(0,rate)*310,now,.15)
 rev.gain.gain.setTargetAtTime(rate<0?0:.19+rate*.31,now,.1)
}
export function ping(hz=730){
 if(!ctx)return
 const t=ctx.currentTime,o=ctx.createOscillator(),v=ctx.createGain()
 o.frequency.value=hz;o.connect(v).connect(ctx.destination)
 v.gain.setValueAtTime(.043,t);v.gain.exponentialRampToValueAtTime(.0001,t+.32)
 o.start();o.stop(t+.32)
}
export function dogSound(){
 if(!ctx)return
 const t=ctx.currentTime
 for(let j=0;j<2;j++){
  const o=ctx.createOscillator(),v=ctx.createGain(),start=t+j*.19
  o.type='triangle';o.frequency.setValueAtTime(330-j*30,start)
  o.frequency.exponentialRampToValueAtTime(590,start+.05)
  o.frequency.exponentialRampToValueAtTime(187,start+.15)
  v.gain.setValueAtTime(.0001,start);v.gain.linearRampToValueAtTime(.076,start+.024)
  v.gain.exponentialRampToValueAtTime(.0001,start+.18)
  o.connect(v).connect(ctx.destination);o.start(start);o.stop(start+.2)
 }
 burst(400,.14,.12)
}

export function crack(fall=false){
 burst(1290,.46,.165,7);burst(310,.83,.44,9);burst(84,.86,.64,2)
 if(fall){burst(3210,.4,.72);burst(610,.77,1.22)}
}
let seaNoise,drive,lastClack=0
export function chime(){
 ping(654);setTimeout(()=>ping(981),145)
}
export function coastAudio(s,p,t,dt){
 if(!ctx)return
 if(!seaNoise){seaNoise=layer(1130,.56);drive=layer(104,4)}
 const now=ctx.currentTime,c=s.coast
 const wash=Math.min(1,Math.max(0,(p.x-284)/52))
 seaNoise.gain.gain.setTargetAtTime(wash*(.093+.041*Math.sin(t*1.77)+.022*Math.cos(t*2.7)),now,.38)
 const rev=c.aboard?Math.abs(c.boat.speed):0
 drive.filter.frequency.setTargetAtTime(c.ride?163:73+rev*9,now,.11)
 drive.gain.gain.setTargetAtTime(c.ride?.24:c.aboard?.12+rev*.027:0,now,.15)
 if(c.ride&&t-lastClack>.85){lastClack=t;burst(340,.17,.1,3)}
 if(rev>3&&Math.random()<dt*2.3)burst(1410,rev*.023,.45)
}

export function whistle(){
 if(!ctx)return
 for(const delay of [0,.5]){
  const t=ctx.currentTime+delay,voice=ctx.createOscillator(),gain=ctx.createGain()
  voice.frequency.setValueAtTime(1310,t)
  voice.frequency.linearRampToValueAtTime(1560,t+.09)
  voice.frequency.linearRampToValueAtTime(1420,t+.36)
  gain.gain.setValueAtTime(.0001,t)
  gain.gain.linearRampToValueAtTime(.052,t+.08)
  gain.gain.exponentialRampToValueAtTime(.0001,t+.4)
  voice.connect(gain).connect(ctx.destination);voice.start(t);voice.stop(t+.42)
 }
}

// A three-note kitchen tune. The final chord resolves only after the reply.
export function tapeCue(index,beat,resolve=false){
 if(!ctx)return
 const now=ctx.currentTime,root=[146.83,110,130.81,98][(index+beat)%4]
 const notes=[root,root*1.5,293.66,369.99,resolve?440:329.63]
 for(let j=0;j<notes.length;j++){
  const start=now+[0,.02,.22,.59,1.15][j],hz=notes[j]
  for(const cents of [-3,3]){
   const o=ctx.createOscillator(),v=ctx.createGain()
   o.frequency.value=hz;o.detune.value=cents
   v.gain.setValueAtTime(.0001,start)
   v.gain.exponentialRampToValueAtTime(j<2?.026:.014,start+(j<2?.47:.017))
   v.gain.exponentialRampToValueAtTime(.0001,start+3.46)
   o.connect(v).connect(ctx.destination);o.start(start);o.stop(start+3.5)
  }
 }
 if(!beat)burst(720,.085,.24)
}
export function shovelSound(){
 burst(251,.38,.28);burst(1350,.23,.49)
}
export function knock(spoon,delay=0){
 if(!ctx)return
 const hz=spoon?659.25:293.66
 for(const ratio of [1,2.14,3.8]){
  const o=ctx.createOscillator(),v=ctx.createGain(),t=ctx.currentTime+delay
  o.frequency.value=hz*ratio
  v.gain.setValueAtTime(.0001,t)
  v.gain.exponentialRampToValueAtTime(.08/ratio,t+.005)
  v.gain.exponentialRampToValueAtTime(.0001,t+(spoon?.77:.32)/ratio)
  o.connect(v).connect(ctx.destination);o.start(t);o.stop(t+.8)
 }
}

// Pan distant calls by the camera's right vector, with high frequencies
// softened by distance. Each voice ends on its own audio clock.
export function animalCall(id,distance,pan,wind){
 if(!ctx||ctx.state!=='running')return
 const owl=id==='owl'
 const level=(owl?.063:.032)*Math.max(0,1-distance/41)*(1-.82*wind)
 if(level<.002)return
 const calls=owl?[[0,349,395,327,.43],[.69,296,331,281,.65]]:[[0,524,911,390,.17],[.253,476,836,328,.21]]
 const out=ctx.createStereoPanner?.()
 if(out){out.pan.value=Math.max(-1,Math.min(1,pan));out.connect(ctx.destination)}
 for(const [delay,low,peak,end,len] of calls){
  const voice=ctx.createOscillator(),amp=ctx.createGain(),start=ctx.currentTime+delay
  voice.type=owl?'sine':'triangle'
  voice.frequency.setValueAtTime(low,start)
  voice.frequency.exponentialRampToValueAtTime(peak,start+len*.22)
  voice.frequency.exponentialRampToValueAtTime(end,start+len)
  amp.gain.setValueAtTime(.0001,start)
  amp.gain.exponentialRampToValueAtTime(level,start+len*.16)
  amp.gain.exponentialRampToValueAtTime(level*.68,start+len*.56)
  amp.gain.exponentialRampToValueAtTime(.0001,start+len)
  voice.connect(amp).connect(out||ctx.destination)
  voice.start(start);voice.stop(start+len+.01)
 }
}

// Short transients fire when the simulated hand makes contact.
export function contactSound(name){
 if(name==='hammer')wood()
 else if(name==='saw'){burst(1250,.19,.19,2);burst(295,.15,.23,1)}
 else if(name==='stir'){burst(940,.08,.08,6);burst(460,.084,.21,2)}
 else if(name==='camera'){burst(1560,.22,.07,2);burst(511,.19,.103,5)}
 else if(name==='eat'){burst(1110,.091,.143,1);burst(375,.11,.14)}
 else if(name==='sip'){burst(571,.089,.2,2);burst(288,.075,.22,1)}
 else if(name==='feed'){burst(176,.32,.18);burst(687,.11,.23)}
 else if(name==='snow')foot(false)
 else burst(722,.097,.192)
}
