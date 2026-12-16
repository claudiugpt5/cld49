import {tabs,sectionOf,category,icon} from './interface.mjs'
import {layers,insulation} from './expedition.mjs'
import {quarry,atHome,scent,decayRate,rawMass,hideMass} from './hunt.mjs'
import {floorplan} from './plan.js'
import {roomAt,climate,localHeat} from './rooms.mjs'
import {species,routeAlert} from './winter.mjs'
import {acts,finished,goal,pages} from './story.mjs'
import {pieces,roomParts,sideNames,wingBlock} from './carpentry.mjs'
import {installLabel,installInfo} from './install.js'
import {lostCargo,coastPins,ports,islands,beach} from './coast.mjs'
import {stations,season,phaseIndex,equipped,gearNames,nightBlock,canRecord,untilDusk,supplyBox} from './north.mjs'
import {fieldMeals} from './survival.mjs'
import {dispatch,onCall,nearbyFire,watching,watchBlock,stormWindow,searchTarget,provision,watchFire,nearTraveler} from './rescue.mjs'
import {grid,designs,need,roomFor,has,caches} from './homestead.mjs'
import {items,capacity,canBuild,weight,day,clock,weather,meals,duration,load} from './survival.mjs'
import {outer,ranges,links,nodes,relays,builds,delivery} from './valley.mjs'
import {sites,destinations} from './sites.js'
const $=id=>document.getElementById(id)
const btn=(action,text,enabled=true)=>`<button data-do="${action}" ${enabled?'':'disabled'}>${text}</button>`
const row=(label,note,actions='')=>`<div class="row"><div><b>${label}</b>${note?'<em>'+note+'</em>':''}</div>${actions}</div>`
const head=(title,text='')=>'<h2>'+title+'</h2>'+(text?'<p>'+text+'</p>':'')
const sub=t=>'<h3>'+t+'</h3>'
const kg=s=>weight(s.bag).toFixed(1)+' / '+capacity(s)+' kg'
const tile=(page,name,desc,glyph)=>btn('page:'+page,icon(glyph)+'<span>'+name+'<em>'+desc+'</em></span>')
const gridMenu=(...cells)=>'<div class="tileGrid">'+cells.join('')+'</div>'
function condition(s){
 const t=s.trek
 let h=''
 if(t.frost)h+=row('Frostbite · slower travel',Math.ceil(t.frost)+' min of warmth left · stay by a fire or in a heated room.')
 else if(t.exposure>0)h+=row('Frostbite risk · '+Math.ceil(t.exposure)+'%','Find shelter. At 100% your movement slows.')
 if(t.sprain)h+=row('Sprain · slower travel',Math.ceil(t.sprain)+' min of rest left · walking slows recovery.')
 if(t.frost||t.sprain){
  h+=sub('Shorten recovery instead of restoring health')
  h+=row('Poultice × '+(s.bag.wrap||0),'Shorten each injury by 45 min.',btn('treat:wrap','Apply',s.bag.wrap>0))
  h+=row('First aid × '+(s.bag.aid||0),'Shorten each injury by 90 min.',btn('treat:aid','Apply',s.bag.aid>0))
 }
 return h
}
function clothing(s,inside){
 let h=head('Clothing','+'+insulation(s).toFixed(1)+'°C insulation · '+Math.round(s.wet)+'% wet')
 for(const [k,v] of Object.entries(layers)){
  const item=s.trek[k]
  h+=row(v.name,item?(item.on?'Worn':'Packed')+' · '+Math.ceil(item.wear)+'% condition · +'+(v.heat*item.wear/100).toFixed(1)+'°C':v.cost+' · +'+v.heat+'°C · 20 min',
   item?btn('layer:'+k,item.on?'Remove':'Wear')+btn('sew:'+k,'Mend',inside&&item.wear<99&&s.bag.cloth>0):btn('sew:'+k,'Sew',inside&&(k==='hood'?s.hunt.cured:s.bag.cloth)>0))
 }
 h+='<p>Sew indoors. Mend a worn layer with one canvas in 10 minutes. Take layers off to spare them in rough weather.</p>'
 h+=row('Wool lining',s.lining?'Worn · +8°C':'Find one at the ranger post.',s.bag.wool?btn('use:wool',s.lining?'Remove':'Wear'):track(s,'post'))
 h+=row('Fur mitts',s.hunt.mitts?'Worn · +4°C':'Sew with two cured hides.',btn('page:provisions','Stores'))
 return h+row('Outer gear','Patch the storm coat and snowshoes.',btn('page:equipment','Gear'))
}
const useLabel={jerky:'Eat',roast:'Eat',broth:'Eat',chowder:'Eat',ration:'Eat',smoked:'Eat',jam:'Eat',wrap:'Treat',berry:'Eat',tea:'Drink',meal:'Eat',water:'Drink',beans:'Eat',aid:'Treat',wool:'Wear'}
const summary=s=>season(s.min).name+'　·　Day '+day(s.min)+'  ·  '+clock(s.min)
function inventory(s,box,filter='All'){
 let html=''
 for(const [id,n] of Object.entries(s[box||'bag'])){
  if(!n||filter!=='All'&&category(id)!==filter)continue
  const [name,mass,detail]=items[id],worn=id==='wool'&&s.lining,verb=worn?'Remove':useLabel[id]
  const actions=id==='game'?btn('page:provisions','Stores'):box?btn('take:'+id,'Take'): (verb?btn('use:'+id,verb):'')+(worn||s.coast.aboard?'':btn('drop:'+id,'Place'))
  html+=row(name+' × '+n,(mass*n).toFixed(2)+' kg · '+(worn?'Worn':detail),actions)
 }
 if(!html)html='<p>Empty</p>'
 return html
}
function track(s,id){return btn('track:'+id,s.waypoint===id?'Unpin':'Guide')}
function map(s){
 const [x,,z,a]=s.pos,pins=destinations(s)
 const scale=.62,X=v=>200+v*scale,Y=v=>235+v*scale
 const paths=[]
 for(let i=0;i<36;i++){
  const d=i*11
  paths.push(`<path d="M${d-130} -35q85 10 54 83t70 81q64 5 41 166" stroke="#847958" opacity=".17"/>`)
 }
 for(const [u,v] of [[48,129],[251,116],[105,66],[218,199],[290,54],[174,25],[287,246],[100,208],[340,141]]){
  for(let i=0;i<17;i++){
   const px=u+Math.sin(i*12)*23,py=v+Math.cos(i*4.4)*14
   paths.push(`<path d="M${px} ${py}l-3 7h6z" fill="#4a6149" opacity=".38"/>`)
  }
 }
 for(const [a,b] of links)paths.push(`<path d="M${X(nodes[a].x)} ${Y(nodes[a].z)}L${X(nodes[b].x)} ${Y(nodes[b].z)}" stroke="${stations[a]||stations[b]?'#993e22':'#77593e'}" stroke-width="1.55" stroke-dasharray="4 2"/>`)
 for(const [id,p] of Object.entries(pins)){
  if(coastPins[id]&&id!=='lift'||id.startsWith('box'))continue
  const u=X(p.x),v=Y(p.z),left=p.x<-8,selected=s.waypoint===id
  if(/^(deer|dog|yard|cache)/.test(id)&&!selected)continue
  const label={glass:'Glass',array:'Skywatch',spire:'Split Peak',post:'Ranger',camp:'Camp',lake:'Lake',garage:'Garage',station:'Summit',rail:'Yard',hut:'Lookout',south:'South',sled:'',north:'Crown',west:'Fog Pt.'}[id]??p.name
  paths.push(`<g transform="translate(${u} ${v})">
  ${selected?'<circle r="10" stroke="#a42e1e" stroke-width="2"/>':''}
  <circle r="${p.type==='relay'?4:3}" fill="${id==='sled'||selected?'#bf3218':s.visits[id]?'#267155':'#4a4332'}"/>
  <text x="${left?-6:6}" y="3" text-anchor="${left?'end':'start'}">${label}</text></g>`)
 }
 return `<svg class="map" viewBox="0 0 400 380">${paths.join('')}
 <text x="359" y="24">N</text><path d="M363 29l-5 18 5-5 5 5Z" fill="#475149"/>
 <path transform="translate(${X(x)} ${Y(z)}) rotate(${-a*180/Math.PI})" d="M0 -9 L-6 7 0 4 6 7Z" stroke="#fff4dd" stroke-width="1.5" fill="#ad3028"/>
 </svg>`
}
function gardenPage(s){
 const c=s.crop
 let h=head('Window planter','Growth takes 18 warm hours above 3°C. Water lasts 14 growing hours. Harvests go into cabin storage.')
 if(!c){
  for(const id of ['berry','herbs'])h+=row(items[id][0],'Use one cutting and one boiled water.',btn('sow:'+id,'Plant',s.bag[id]&&s.bag.water))
 }else{
  h+=row(items[c.id][0],Math.floor(c.growth/10.8)+'% grown · '+(s.room<3?'Too cold':c.water?'Growing':'Needs water'))
  h+=row('Water remaining',duration(c.water),btn('irrigate','Water',s.bag.water&&c.water<810&&c.growth<1080))
  h+=row('Harvest','Six portions',btn('harvest','Pick',c.growth>=1080))
 }
 return h
}
function album(s){
 let h=head('Wildlife survey','The five herds migrate with the seasons. Guide follows their current range. Approach quietly, face a deer within 39 m and tap Photograph. A closer shot replaces the old one.')
 ranges.forEach((v,i)=>{
  const photo=s.album[i]
  h+=row(v.name,photo?'Day '+photo.day+' · '+photo.distance+' m':'No sighting recorded',track(s,'deer'+i))
  if(photo&&/^data:image\/jpeg;base64,[A-Za-z0-9+/=]+$/.test(photo.url))h+='<img class="print" src="'+photo.url+'" alt="'+v.name+'">'
 })
 return h
}

function projects(s){
 const where=Math.hypot(s.pos[0],s.pos[2])<23&&!s.riding
 let h=head('Cabin grounds','Choose a plan, then walk and look to position it. Supplies come from your pack first, then cabin storage.')
 h+=row('Timber & snow','West room, fences, gates, paths and shovel.',btn('page:carpentry','Carpentry'))
 if(!where)h+=row('Return to the cabin','Build within 19 m of the front door.',track(s,'home'))
 h+=row('Power',has(s,'turbine')?'Control the lights, heater and melter.':'Build a turbine to connect the cabin.',btn('page:power','Panel'))
 for(const [id,d] of Object.entries(designs)){
  const stock=Object.entries(d.cost).map(([k,n])=>items[k][0]+' '+((s.bag[k]||0)+(s.bench[k]||0))+'/'+n).join(' · ')
  if(roomFor(s,id))h+=row(d.name,d.desc+' '+stock+' · '+d.time+' min',btn('plan:'+id,'Place',where&&need(s,id)))
 }
 h+=sub('Built · '+s.yard.length)
 s.yard.forEach((v,i)=>h+=row(designs[v.key].name,Math.round(Math.hypot(v.x-s.pos[0],v.z-s.pos[2]))+' m away',track(s,'yard'+i)))
 return h
}
function powerPage(s){
 const w=weather(s.min),g=grid(s,w.wind,w.night)
 let h=head('Cabin power',g.online?'Wind '+g.watts+' W · Using '+g.draw+' W · '+Math.round(s.power.charge)+' / '+g.capacity+' Wh':'No turbine installed. Find scrap and wire in the freight car.')
 if(!g.online)return h+btn('page:projects','View plans')
 h+='<div class="charge"><i><span style="width:'+s.power.charge/g.capacity*100+'%"></span></i></div>'
 if(g.demand>g.draw)h+='<p>Low battery. Lights get priority, then heat, then water.</p>'
 for(const [k,name,note] of [['lights','Dusk lights','Automatic after sunset'],['heat','Electric heater','345 W · Raises the cabin temperature'],['water','Snow melter','135 W · '+Math.floor(s.waterTank)+' of 6 bottles']]){
  if(k!=='water'||has(s,'tank'))h+=row(name,note,btn('switch:'+k,s.power[k]?'On':'Off'))
 }
 return h+btn('page:projects','View plans')
}
function installation(s,i,confirm){
 const b=s.yard[i],d=designs[b.key]
 if(confirm)return head('Take down the '+d.name.toLowerCase()+'?','Materials return to the cabin cupboard. Unused power or partial production may be lost.')+btn('remove:'+i,'Take down')+' '+btn('page:yard'+i,'Cancel')
 let h=head(d.name,d.desc)
 if(b.key==='tank')h+=row('Boiled water',Math.floor(s.waterTank)+' bottles ready',btn('bottle','Collect',s.waterTank>=1))
 if(b.key==='rack')h+=row('Split branches','30 minutes outdoors · two loads in cabin storage',btn('split','Split',s.woodDay!==day(s.min)))
 if(b.key==='smoker'){
  const ready=s.smokeUntil&&s.smokeUntil<=s.min
  if(s.hunt.smoking)h+=row('Dried game',ready?'Three portions ready':'Ready in '+duration(s.smokeUntil-s.min),ready?btn('smoked','Collect'):'')
  else h+=row('Smoked trout',ready?'Two portions ready':s.smokeUntil?'Ready in '+duration(s.smokeUntil-s.min):'One raw fish and one log · 3 hours',ready?btn('smoked','Collect'):btn('smoke','Smoke',!s.smokeUntil&&s.bag.log&&s.bag.fish))
  if(!s.smokeUntil)h+=row('Dried game','Two raw portions and one log · 3 hours · makes three',btn('smokeGame','Smoke',s.bag.log&&s.bag.game>=2))
 }
 if(['turbine','tank','beacon','battery'].includes(b.key))h+=row('Cabin circuit','',btn('page:power','Power'))
 if(b.key==='kennel')h+=btn('page:dog','Mica')
 h+=sub('Construction')
 h+=row('Reposition','Keep all materials.',btn('relocate:'+i,'Move'))
 h+=row('Dismantle','Empty the building first.',btn('page:remove'+i,'Take down',!(b.key==='tank'&&s.waterTank>=1||b.key==='smoker'&&s.smokeUntil)))
 return h
}
const outcomes={escort:'Nell reached Elk Lookout.',camp:'The crew picked Nell up at the fire.',cold:'Nell got too cold. Rangers took over.',expired:'Time ran out. Rangers took over.'}
function watchCard(s){
 const m=s.patrol,w=m.watch,active=watching(s),forecast=stormWindow(s.min)
 const start=forecast.start,end=forecast.end
 const availability=forecast.open?'On air':s.min<start-180?'Opens '+clock(start-180):'Next front '+clock(stormWindow(s.min+1440).start-180)
 const status=active?duration(m.deadline-s.min)+' left':s.dog.found.length<2?'Locked':m.next>s.min?'Off duty':availability
 const stage=active?(w.phase==='trail'?w.clue:2):w?.phase==='safe'?3:0
 return '<section class="watch"><div class="freq"><span>WESTERN PASS　/　07</span><strong>'+status+'</strong></div>'+
  '<h2>Storm Watch</h2><svg aria-label="Fog Point trail to Elk Lookout" viewBox="0 0 360 65">'+
  '<path class="contour" d="M0 26 Q75 -12 130 23 T240 22 T360 5 M0 33 Q75 -4 130 30 T240 29 T360 12 M0 41 Q75 4 130 38 T240 37 T360 20 M0 49 Q75 12 130 46 T240 45 T360 28"/>'+
  '<path d="M13 44 L82 36 123 44 179 28 213 31 258 15 291 23 347 13" stroke-dasharray="4 4"/>'+
  [[13,44],[82,36],[179,28],[347,13]].map(([x,y],i)=>'<circle cx="'+x+'" cy="'+y+'" r="4" fill="'+(i<=stage?'#ffbf72':'#244052')+'"/>').join('')+
  '<text x="6" y="62">Fog Point</text><text x="353" y="45" text-anchor="end">Elk Lookout</text></svg>'+
  (active?'<p>'+ (w.phase==='trail'?['Find the first strip of cloth beyond Fog Point.','Follow the prints to a second scrap of fabric.','A whistle beyond the bend. Look for an orange parka.'][w.clue]:'Nell’s warmth '+Math.ceil(w.warmth)+'% · '+(s.min<w.end?'Storm eases in '+duration(w.end-s.min):'Wind easing'))+'</p>':
  '<p>“Passed Fog Point. I twisted my knee. I can still see the trail stakes…”</p>')+'</section>'
}
function watchPage(s){
 const m=s.patrol,w=m.watch,block=watchBlock(s),{start,end}=stormWindow(s.min)
 let h=watchCard(s)
 if(!watching(s)){
  if(m.lastWatch)h+=row('Last report',outcomes[m.lastWatch])
  if(m.next>s.min)return h+row('Next call in '+duration(m.next-s.min),w?'Supplies delivered to the cupboard.':'Check the radio before the next storm.')
  if(s.dog.found.length<2)return h+row('Train with Mica','Find '+(2-s.dog.found.length)+' more buried caches.',btn('page:dog','Mica'))
  h+=row('Fog Point → Elk Lookout',block||'Follow Mica. Inspect two scraps of cloth, then find Nell.',btn('watch','Accept',!block))
  h+=row('Storm · '+clock(start)+' – '+clock(end),'Calls open 3 h before the storm and close 1 h before it ends. Rescue Nell by '+clock(end+90)+'.')
  return h+row('Travel on foot','Escort Nell to the bunk or pack food and logs for a field fire. Both routes earn fuel, wire and scrap.',track(s,'west'))
 }
 if(w.phase==='trail'){
  const q=searchTarget(s),close=Math.hypot(s.pos[0]-q.x,s.pos[2]-q.z)<=3.5
  if(close&&!s.riding)h+=row(w.clue===2?'Nell':'Trail sign','Within reach',btn('inspect',w.clue===2?'Help':'Inspect'))
  return h+row('Follow Mica',w.cover>=.95?'Tracks buried. Mica can still follow the scent.':'Look for orange cloth and boot prints.',btn('retrace','Track',s.dog.energy>=20&&!s.riding))+
   row('Fog Point','Search northeast along the stakes.',track(s,'west'))
 }
 const distance=Math.round(Math.hypot(w.x-s.pos[0],w.z-s.pos[2]))
 if(!nearTraveler(s))return h+row('Nell · '+distance+' m',w.phase==='escort'?'Stay within 12 m on foot. Turn back if she stops.':'Approach on foot to help.',track(s,'nell'))
 const food=provision(s),f=watchFire(s),heat=f&&f.until>s.min,fit=Math.min(s.food,s.water,s.warmth)>10
 h+=row('Escort to Elk Lookout','Walk together to the porch. Sprinting can leave Nell behind. Next call in 6 h.',w.phase==='escort'?track(s,'hut'):btn('lead','Escort'))
 h+=sub('Shelter here')
 if(!f)h+=row('Field fire',s.fires.length>=5?'Pack up a camp first.':s.bag.log?'1 log · 3 h of warmth':'Bring a log or move closer to a fire.',btn('campfire','Build',s.bag.log&&s.fires.length<5))
 else h+=row(heat?duration(f.until-s.min)+' of heat':'Cold ashes','1 log adds 3 h · '+(s.bag.log||0)+' packed',btn('refuel','Feed',s.bag.log&&f.until-s.min<360))
 const cost=w.fed?'Food shared':food?'Share 1 × '+items[food][0].toLowerCase():'Bring beans, a ration, smoked trout, stew or chowder'
 h+=row(cost,!fit?'Restore your food, water and warmth first.':'Wait up to 1 h at a time until the storm clears. Minimum 20 min. Next call in 12 h.',btn('tend','Wait',fit&&heat&&(w.fed||food)))
 return h
}
function callPage(s){
 if(watching(s))return watchPage(s)
 const m=s.patrol,q=dispatch(s),d=s.dog
 let h=head('Search and rescue',m.completed+' hikers helped · Calls open after two caches.')
 if(!onCall(s))h+=row('Storm Watch',s.patrol.lastWatch?outcomes[s.patrol.lastWatch]:'A distress call on the western pass.',btn('page:watch','Listen'))
 if(d.found.length<2)return h+row('Train with Mica','Find '+(2-d.found.length)+' more buried caches.',btn('page:dog','Mica'))
 if(m.next>s.min)return h+row(m.pickup?'Pickup confirmed':'Patrol off duty',m.pickup?'The crew is on the way. A fuel can, scrap and wire are in your cupboard.':'Next call in '+duration(m.next-s.min))
 const active=onCall(s),close=active&&Math.hypot(s.pos[0]-q.x,s.pos[2]-q.z)<=3.2
 h+=sub(q.name+' · '+q.region)+'<p>“'+q.note+'”</p>'
 h+=row(items[q.item][0],items[q.item][2],s.bag[q.item]?'Packed':'Needed')
 h+=row('Warm shelter','Light a field fire within 6 m of '+q.name+'. Leave at least 20 minutes of fuel.',active&&nearbyFire(s)?'Ready':s.bag.log?'Log packed':'Bring a log')
 if(close){
  h+=row('Wait together for the crew','Share '+items[q.item][0].toLowerCase()+' · 20 minutes',btn('assist','Help',!!nearbyFire(s)&&!!s.bag[q.item]))
  if(!nearbyFire(s))h+=row('Field fire','Light a fire beside the hiker with one log.',btn('campfire','Build',s.bag.log&&s.fires.length<5))
 }else{
  h+=row(active?'Follow Mica':'Answer the call','Start on foot outside with Mica at 20% energy or more.',btn(active?'retrace':'dispatch',active?'Track':'Accept',d.energy>=20&&!s.riding))
 }
 h+='<p>'+(active?'Time left · '+duration(m.deadline-s.min):'Six hours from acceptance. If time runs out the ranger crew takes over.')+' Reward · a fuel can, scrap and wire at home.</p>'
 return h
}
function callLink(s){
 const title=onCall(s)?dispatch(s).name+' · '+duration(s.patrol.deadline-s.min)+' left':s.dog.found.length<2?'Find two caches with Mica to take calls.':s.patrol.next>s.min?'Next call in '+duration(s.patrol.next-s.min):'Incoming call · '+dispatch(s).region
 return row('Search and rescue',title,btn('page:dispatch','Radio'))
}
function dogPage(s){
 const d=s.dog,close=Math.hypot(d.x-s.pos[0],d.z-s.pos[2])<3.1
 if(d.mode==='lost'){
  let h=head('A missing sled dog','Mica slipped her lead during the storm. Look for an orange collar by the eastern shore of Mirror Lake.')
  if(close)h+=row('Approach gently','Use first aid or a portion of smoked trout.',btn('rescue','Help Mica',s.bag.aid||s.bag.smoked))
  else h+=row('Mirror Lake','Bring first aid from the ranger post or smoked trout.',track(s,'dog'))
  return h+row('Ranger post','First aid in the locker.',track(s,'post'))
 }
 let h=head('Mica','Trust '+d.bond+' / 5 · Energy '+Math.ceil(d.energy)+'% · '+({home:'Resting at home',stay:'Waiting',follow:'Following',search:'Tracking'})[d.mode])
 h+=row('Trail partner','Whistle for her, ask her to wait or send her home.',btn('order:follow','Call')+btn('order:stay','Stay')+btn('order:home','Home'))
 if(!close)h+=row('Locate Mica','Get closer to pet her or share food.',track(s,'dog'))
 else{
  h+=row('Give her a scratch',d.bond===5?'She trusts you completely.':s.min<d.petAfter?'Happy · more trust in '+duration(d.petAfter-s.min):'Build trust.',btn('pet','Pet'))
  h+=row('Share smoked trout','Restores her energy.',btn('treat','Feed',s.bag.smoked&&s.min>=d.mealAfter))
 }
 h+=callLink(s)
 h+=sub('Buried caches · '+d.found.length+' / '+caches.length)
 const searching=d.mode==='search'
 if(searching)h+=row(d.trail===-2?dispatch(s).name:caches[d.trail].name,'Follow Mica on foot. She waits if you fall behind.',track(s,'dog'))
 else if(d.found.length<caches.length)h+=row('Pick up a scent','On foot outdoors · Trust 2 and 20% energy required. Each dig costs '+(22-2*d.bond)+'% energy. More trust lowers the cost.',btn('search','Search',!s.riding&&d.bond>=2&&d.energy>=20))
 else h+='<p>Mica has uncovered every cache in Pine Pass.</p>'
 for(const i of d.found)h+=row(caches[i].name,'Buried supply box',track(s,'cache'+i))
 return h
}

function equipmentPage(s){
 let h=head('Equipment','Patch kits in pack · '+(s.bag.patch||0)+'. Repair one item in 12 minutes. Craft kits at the cabin from scrap and canvas.')
 for(const [id,name] of Object.entries(gearNames)){
  const fitted=equipped(s,id),value=s.condition[id]
  const detail={tent:'Shelter for six-hour survey nights.',shoes:'Faster travel in deep snow.',coat:'Reduces wetting in storms.',sled:'Worn parts reduce speed and use more fuel.'}[id]
  h+=row(name,fitted?Math.ceil(value)+'% · '+detail:id==='sled'?'Repair the sled near home.':'Craft at the cabin workshop.',fitted?btn('mend:'+id,'Repair',s.bag.patch&&value<99):'')
 }
 if(s.traverse.trips)h+=row('Alpine lining','Fitted · permanent +4°C warmth')
 return h+btn('page:traverse','The Long Traverse')
}
function traversePage(s){
 const t=s.traverse,n=Object.keys(t.logs).length,phase=season(s.min)
 let h=coastLink(s)+head('The Long Traverse','Three nights in the high country · '+n+' / 3 readings')
 if(n===3){
  h+=row('Survey complete','Alpine lining fitted. Fuel, wire, canvas and scrap are in the cabin. Return next season for another survey.',btn('renew','Restart',phaseIndex(s.min)>t.finished))
 }else{
  h+=row('Expedition tent',s.gear.tent?Math.ceil(s.condition.tent)+'% · Take a patch kit for repairs.':'Craft at the cabin workbench with two canvas and one wire.',s.gear.tent?btn('page:equipment','Gear'):track(s,'home'))
  h+='<p>Follow the trail north of Crown Ridge. At each tripod, sight the amber light and start a six-hour recording between 20:00 and 02:00. Take two logs per night. Each station restocks daily.</p>'
 }
 for(const [id,v] of Object.entries(stations)){
  h+=row(v.name,t.logs[id]?'Recorded on day '+day(t.logs[id]):t.aligned===id?'Aligned · ready to camp.':v.note,track(s,id))
 }
 h+=sub(phase.name+' · '+duration((phaseIndex(s.min)+1)*4320-s.min)+' left')
 h+='<p>'+phase.note+' Each season lasts three days.</p>'
 return h+row('Wildlife migration','Track the herds as they change range.',btn('page:album','Album'))
}
function stationPage(s,id){
 const q=stations[id],t=s.traverse,aligned=t.aligned===id,block=nightBlock(s,id)
 let h=head(q.name,q.note)
 if(t.logs[id])h+=row('Reading secured','Recorded on day '+day(t.logs[id])+' · '+Object.keys(t.logs).length+' / 3',btn('page:traverse','Route'))
 else if(!aligned)h+=row('Sight the beacon','Swipe to turn the scope. Centre the light and tap Align.',btn('sight','Sight'))
 else{
  h+=row('Recorder aligned',block||(s.food<26||s.water<31?'Eat and drink first to avoid waking early.':'Two logs · sleep for six hours.'),btn('record','Sleep',!block))
  if(!canRecord(s.min))h+=row('Fieldwork until 20:00',duration(untilDusk(s.min))+' · uses one each of log, trail ration and water. Requires a usable tent.',btn('fieldday','Work',s.gear.tent&&s.condition.tent&&s.bag.log&&s.bag.ration&&s.bag.water))
 }
 h+=row('Condition',Math.ceil(s.food)+'% food · '+Math.ceil(s.water)+'% water · '+Math.ceil(s.warmth)+'% warmth',btn('page:bag','Pack'))
 if(s.bag.ration||s.bag.water)h+='<div class="tools">'+btn('use:ration','Eat ration',s.bag.ration>0)+btn('use:water','Drink water',s.bag.water>0)+'</div>'
 h+=sub('Trail locker · '+kg(s))
 for(const [key,n] of Object.entries(supplyBox(s,id)))h+=row(items[key][0]+' × '+n,(s.bag[key]||0)+' in pack',btn('restock:'+key,'Take',n))
 return h+btn('page:traverse','View route')
}
function nautical(s){
 const X=x=>125+x-300,Y=z=>185+z*.74
 let out='<svg class="map" viewBox="0 0 400 320" aria-label="Lantern Coast nautical chart"><rect width="400" height="320" fill="#abc5bf"/>'
 for(let i=0;i<400;i+=32)out+='<path d="M'+i+' 0v320M0 '+i+'h400" stroke="#688886" opacity=".25"/>'
 let shore='M0 0'
 for(let j=0;j<=320;j+=4)shore+='L'+X(beach((j-185)/.74))+' '+j
 out+='<path d="'+shore+' H0Z" fill="#d9cba8" stroke="#758579"/><text x="373" y="20">N</text><path d="M378 26l-5 18 5-5 5 5Z" fill="#475149"/>'
 out+='<path d="M0 188H123" stroke="#785643" stroke-dasharray="5 3"/><text x="14" y="181">Pine Pass</text>'
 const [x,,z,a]=s.pos,goal=destinations(s)[s.waypoint]
 if(x>=275&&goal&&goal.x>275)out+='<path d="M'+X(x)+' '+Y(z)+'L'+X(goal.x)+' '+Y(goal.z)+'" stroke="#9e462b" stroke-width="2" stroke-dasharray="4 4"/>'
 for(const [id,q] of Object.entries(coastPins)){
  if(id==='lift')continue
  const u=X(q.x),v=Y(q.z),left=id!=='quay'
  if(islands.includes(id))out+='<ellipse cx="'+(u+20)+'" cy="'+v+'" rx="14" ry="12" fill="#e1d7b8" stroke="#758579"/>'
  out+='<g transform="translate('+u+' '+v+')"><circle r="4" fill="'+(s.waypoint===id?'#bc3315':s.coast.found.includes(id)?'#287357':'#534735')+'"/><text x="'+(left?-8:8)+'" y="4" text-anchor="'+(left?'end':'start')+'">'+q.name+'</text></g>'
 }
 const signal=lostCargo(s)
 if(signal)out+='<circle cx="'+X(signal.x)+'" cy="'+Y(signal.z)+'" r="5" fill="#db6437" stroke="#fff1d2"/>'
 if(x>275)out+='<path transform="translate('+X(x)+' '+Y(z)+') rotate('+(-a*180/Math.PI)+')" d="M0 -9 L-6 7 0 4 6 7Z" stroke="#fff4dd" stroke-width="1.5" fill="#ad3028"/>'
 return out+'</svg>'
}
const countPrisms=c=>islands.slice(0,3).filter(id=>c.found.includes(id)).length
function coastLink(s){
 const c=s.coast
 return row('The Lantern Coast',c.lit?'Beacon restored · '+c.orders+' deliveries':countPrisms(c)+' / 3 prisms · '+(s.pos[0]<275?'Take the lift east of the cabin.':'Recover the lantern optics.'),btn('page:coast','Chart'))
}
function reports(s){
 const c=s.coast
 if(!c.lit)return ''
 if(!c.mast)return row('Drifting cargo','Repair the North Sound mast to receive salvage reports.',track(s,'buoy'))
 if(c.cargo)return row('Cargo aboard','Heavy load · unload at Lantern Quay.',track(s,'quay'))
 const q=lostCargo(s)
 return row('Supply recovery · '+c.deliveries+' delivered',q?'Follow the signal. Release the throttle within 9 m and haul aboard.':'Next report in '+duration(c.nextReport-s.min),q?track(s,'cargo'):'')
}
function forecast(s){
 const w=weather(s.min)
 return row('North Sound radio',Math.round(w.temp)+' °C · '+(w.wind>.1?'Gale in progress':'Wind '+Math.round(w.wind*100)+'%')+' · '+Math.round((s.coast.cargo?7:s.coast.lit?13:10)*(1-.32*w.wind)*1.944)+' kn max')
}
function coastMenu(s,page){
 const c=s.coast,hint=btn('page:coast','Chart'),n=countPrisms(c)
 if(page==='coast'||page==='skiff'){
  let h=head('Lantern Coast',c.aboard?'Push forward to sail. Steer sideways, pull back to reverse. Dock within 12 m of a pier.':'Take the Pine lift east of the cabin, then follow the lamps down to the skiff.')
  if(c.aboard)h+=row('Skiff',c.lit?'Upgraded motor':'Standard motor',btn('helm',c.helm?'Chase view':'Helm view'))
  else if(s.pos[0]<275)h+=row('Pine lift','East of the cabin',track(s,'lift'))
  h+=reports(s)
  if(c.mast)h+=forecast(s)
  h+=nautical(s)
  h+=sub(c.lit?'Beacon lit':n===3?'Return to the lighthouse':n+' / 3 prisms recovered')
  const ids=c.aboard?[...islands,'quay']:['quay','tower','haven','bluff',...islands]
  for(const id of ids){
   const q=coastPins[id],meters=Math.round(Math.hypot(s.pos[0]-q.x,s.pos[2]-q.z))
   let note=c.found.includes(id)?q.clue||'Weather service online':q.part||q.note
   if(c.traps[id])note+=c.traps[id]>s.min?' · Pot in '+duration(c.traps[id]-s.min):' · Catch ready'
   h+=row(q.name+' · '+meters+' m',note,track(s,id))
  }
  if(c.aboard)h+=sub('Supplies')+inventory(s)
  return h
 }
 if(page==='lift'||page==='bluff')return head(coastPins[page].name,'A 24 second crossing. Swipe to look around as you ride.')+row(page==='lift'?'Lantern Coast':'Pine Pass','Cable car',btn('lift','Ride'))+coastLink(s)
 if(page==='haven')return head('Keeper’s cottage','The keeper takes fresh crab each day. Supplies go straight to your cabin workbench.')+
  row('Soup and tea','One meal a day',btn('dinner','Eat',c.rations!==day(s.min)))+
  row('Bunk','Rest by the stove',btn('stay:120','2 h')+btn('stay:360','6 h'))+
  row('Daily order',(s.bag.crab||0)+' / 3 crab · fuel, canvas, wire and first aid',btn('trade',c.lastTrade===day(s.min)-1?'Sent':'Trade',s.bag.crab>=3&&c.lastTrade!==day(s.min)-1))+coastLink(s)
 if(page.startsWith('box')){
  const id=page.slice(3),q=ports[id],found=c.found.includes(id)
  return head(q.name,q.note)+row(q.part||'Weather mast',found?q.clue||'Radio online':'12 min',found?track(s,id):btn('find:'+id,q.part?'Recover':'Repair'))+coastLink(s)
 }
 if(page==='tower'){
  let h=head('Lighthouse',c.lit?'The light sweeps the sound. The keeper fitted a faster skiff motor.':'Bring back all three prisms. Turn each ring to match its inscription.')+row('Observation gallery','Overlook the sound',btn('gallery','Climb'))
  for(const [i,id] of islands.slice(0,3).entries()){
   const q=ports[id],have=c.found.includes(id)
   h+=row(q.part,have?q.clue:q.name,have?btn('rotate:'+i,['North','East','South','West'][c.rings[i]],!c.lit&&n===3):track(s,id))
  }
  return h+row('Lantern',n+' / 3 prisms',c.lit?hint:btn('ignite','Light beacon',n===3))
 }
 const q=ports[page],ready=c.traps[page],wait=ready>s.min
 let h=head(q.name,q.note)
 h+=row('Skiff','Choose a heading in the chart.',hint+btn('embark','Sail',c.berth===page))
 if(page!=='quay'){
  if(!c.found.includes(page))h+=row(q.part||'Weather mast','Follow the pier inland to the orange case.',track(s,'box'+page))
  h+=row('Crab pot',wait?'Check in '+duration(ready-s.min):ready?'Catch ready · 0.64 kg':'Soak for 2 h',btn('pot',ready?'Haul':'Set pot',!wait))
 }else if(c.cargo)h+=row('Recovered cargo','Send a ration, patch kit and scrap home.',btn('deliver','Unload'))
 else if(c.lit)h+=reports(s)
 else h+=row('Whaleback','First stop for the amber prism',track(s,'ribs'))
 return h
}

function ledger(s,page,inside){
 const h=s.hunt,home=atHome(s),available=!s.riding&&!s.coast.ride&&!s.coast.aboard&&!s.coast.deck&&s.pos[0]<275
 const temp=weather(s.min).temp,rate=decayRate(temp)
 const freshness=(life,k)=>duration(life/k)+' left at this temperature'
 const raw=h.pack.length,free=capacity(s)-weight(s.bag)
 const meat=raw?freshness(h.pack[0],decayRate(inside?s.room:temp))+' · scent '+scent(s)+' / 3':'Collect game at the orange flag.'
 if(page==='choice'){
  const q=quarry[h.target]
  if(!q)return head('The trail is quiet')+btn('page:hunting','Hunting')
  return head(q.name,'A quiet moment. You can finish the hunt or let the animal go.')+
   row('Hunt for food',q.minutes+' min outdoors · '+q.meat+' meat and '+q.hides+' hide'+(q.hides>1?'s':'')+' to collect. The habitat recovers in '+duration(q.returnAfter)+'.',btn('finishHunt','Hunt'))+
   row('Leave it in peace','Keep a sighting in your field journal.',btn('studyOnly','Study'))+
   '<p>Both choices record the animal. Hunting leaves a bundle where it stood. Collect it before it spoils.</p>'
 }
 if(page.startsWith('bundle')){
  const id=page.slice(6),b=h.bundles[id]
  if(!b)return head('The bundle is gone')+btn('page:hunting','Hunting')
  return head(quarry[id].name+' · field bundle',freshness(b.life,rate)+' · '+kg(s)+' · '+Math.ceil(s.warmth)+'% warmth')+
   row('Raw game × '+b.meat,'0.72 kg · 6 min outside per portion',btn('harvest:meat','Take meat',b.meat>0&&free>=rawMass-.0001))+
   row('Fresh hide × '+b.hides,'0.48 kg · 12 min outside per hide',btn('harvest:hides','Take hide',b.hides>0&&free>=hideMass-.0001))+
   '<p>Leave what you can’t carry and follow the flag back. The wolf can smell raw game. Cooking removes the scent.</p>'+btn('page:hunting','Hunting')
 }
 if(page==='provisions'){
  let out=head('Winter stores','Raw game spoils faster in warmth. The oldest portion is always used first.')
  if(!home)out+=row('Cabin supplies','Return within 11 m of the cabin on foot.',track(s,'home'))
  out+=row('Pack · '+raw+' raw',meat,btn('chill:in','Chill one',home&&raw>0&&h.box&&h.cache.length<12))
  out+=h.box?row('Porch icebox · '+h.cache.length+' / 12',h.cache.length?freshness(h.cache[0],decayRate(temp,true)):'Empty · cold weather slows spoilage.',btn('chill:out','Take one',home&&h.cache.length>0&&free>=rawMass-.0001)):
   row('Porch icebox','4 boards · 20 min · holds 12 portions. Saw logs in Carpentry.',btn('prepare:box','Build',home&&s.works.boards>=4))
  if(!h.box&&home)out+=btn('page:carpentry','Saw boards')
  out+=sub('Hide rack · '+h.cured+' cured')+row('Hang a hide',(s.bag.hide||0)+' in pack · '+h.drying.length+' / 4 hanging · 5 min',btn('prepare:dry','Hang',home&&s.bag.hide&&h.drying.length<4))
  out+='<p>Six hours at 5°C or warmer. Cabin now '+Math.round(s.room)+'°C. '+(h.drying.length?(s.room>=5?'Drying':'Paused')+' · '+duration(h.drying[0])+' of warmth left for the next hide.':'')+'</p>'
  for(const [k,name,detail] of [['mitts','Fur mitts','Adds 4°C of insulation'],['carrier','Lined satchel','Halves the scent of raw game']]){
   out+=row(name,detail+(h[k]?' · equipped':' · 2 cured hides · 35 min'),h[k]?'✓':btn('prepare:'+k,'Sew',home&&h.cured>=2))
  }
  return out+btn('page:hunting','Hunting')+' '+btn('page:carpentry','Carpentry')
 }
 const art='<svg class="tundra" viewBox="0 0 420 102" aria-hidden="true"><circle cx="312" cy="50" r="44" fill="#f3c892"/><path fill="#63878c" d="M0 85 61 48 94 69 143 24 182 54 216 29 258 72 298 48 314 58 357 19 420 68V102H0Z"/><path fill="#ccdcd8" d="m105 58 38-34 39 30-28-12-10 5-9-6ZM186 52l30-23 27 28-21-14-6 7-5-7Z"/><path fill="#294a50" d="M0 76Q100 43 245 81T420 54V102H0Z"/><path fill="#c7d7d1" d="M0 82Q66 96 186 78T420 89V102H0Z"/><g fill="#16292c"><path d="M242 74 245 58 238 53 239 44 251 39 286 44 302 24 312 19 330 26 325 31 311 31 298 55 289 59 293 78 288 78 279 58 259 54 249 60 246 74ZM256 55 260 73 256 73 250 57ZM281 55 277 75 274 75 274 54Z"/><path fill="none" stroke="#16292c" stroke-width="2.7" d="M311 22Q292 16 285 5M302 18 299 7M309 21 312 6M311 14 319 6M293 13l-12-2"/><path d="M58 90q-1-18 17-17l6-9-2-14 6 7 2 7 7-13-1 14 5 7-8 4 2 11Z"/></g></svg>'
 let out='<div class="gameArt">'+art+'<small>FIELD NOTES　/　'+h.hauls+' HUNTS</small></div>'+head('Hunting','Follow the bearing on foot. Walk quietly, stop and keep the animal in view. Fresh tracks shorten the wait. Tap Hunt when the bar fills.')
 if(!available)out+='<p>Return to Pine Pass on foot to start a hunt.</p>'
 for(const [id,q] of Object.entries(quarry)){
  const b=h.bundles[id],away=h.away[id]-s.min
  if(b)out+=row(q.name+' · orange flag',b.meat+' meat · '+b.hides+' hides · '+freshness(b.life,rate),track(s,'haul'+id))
  else out+=row(q.name,away>0?'Returning in '+duration(away):species[id].home+' · '+q.range+' m · '+q.meat+' meat',h.target===id?btn('pursue:stop','Stop'):btn('pursue:'+id,'Track',available&&away<=0))
 }
 out+=row('Winter stores · '+raw+' raw',meat,btn('page:provisions','Manage'))
 out+='<p>Roast game or make broth at the hearth or a trail fire. Make dried game at the hearth or in the smokehouse. Raw meat draws the wolf from farther away.</p>'
 out+=row('Lean Winter · '+(h.lean?'on':'off'),'Optional · doubles base hunger and increases thirst by 25%.',btn('lean',h.lean?'Disable':'Enable'))
 return out+row('Field journal','Sightings, tracks and road closures.',btn('page:signs','Open'))
}
function fieldLink(s){
 const alert=routeAlert(s)
 return row('Field journal',Object.keys(s.winter.sightings).length+' / 5 species · '+(alert?alert.name+(alert.warning?' warning':' blocked'):'Tracks and road reports'),btn('page:signs','Open'))
}
function fieldNotes(s){
 const w=s.winter,r=routeAlert(s)
 const art='<svg class="foxprint" viewBox="0 0 174 88" aria-hidden="true"><circle cx="92" cy="39" r="36" fill="#e1c595"/><path fill="#8fa7a7" d="M4 75 29 40 44 55 74 10 92 36 105 27 144 69 168 75Z"/><path fill="#e6e9df" d="M54 40 74 10 92 36 78 28 72 33 68 27ZM105 27 128 52 111 42 108 46 99 32Z"/><path fill="#213b43" d="m25 73 13-38 12 38H40v6h-5v-6Zm86 0 16-52 15 52h-12v5h-6v-5Zm27 0 9-30 10 30h-8v5h-4v-5Z"/><path fill="#182931" d="M0 80Q75 66 174 74v14H0Z"/><path fill="#b75528" d="m101 51-6-4-1-12-5 9-7-2 2 10-11 13-2 10 16 2-1-14 8-7Z"/><path fill="#f3eddf" d="m101 51-11-1-6 8 2 12 6-12Z"/><path fill="#d7763b" d="M78 64Q62 72 42 70q12 11 33 8l13-4Z"/><path fill="#f4eee5" d="m42 70 17-1-4 3 5 5Z"/><circle cx="92" cy="48" r="1.3"/><circle cx="100" cy="51" r="1.5"/></svg>'
 let h='<div class="fieldCover">'+art+'<small>Pine Pass &nbsp; / &nbsp; 0'+Object.keys(w.sightings).length+' of 05</small>'+head('Field journal')+'</div>'
 h+=row('Cabin snow · '+Math.round(w.powder*100)+' cm','Mirror Lake ice · '+(w.ice>.72?'firm':w.ice>.38?'softening':'fragile')+' · Avoid dark patches.')
 if(r)h+=row(r.name+' · '+(r.warning?'storm warning':r.kind==='tree'?'tree down':'snow slide'),
  r.warning?'Leave the road. Check back after the storm.':(r.kind==='tree'?'Clear on foot for 3 logs · 18 min.':'Use a shovel for 2 rations · 28 min.')+' Reopens by day '+day(r.until)+' at '+clock(r.until)+'.',track(s,'roadblock'))
 else h+=row('All roads open',w.jobs+' obstructions cleared · Check here during storms.')
 h+=sub('Wildlife survey')+'<p>Guide takes you to the habitat. Follow prints on foot, then center the animal in your view within 36 m and tap Study. Sprinting can scare it away.</p>'
 h+='<p class="surveyPay">'+(w.reward?'Complete · 12 boards and 3 rations delivered. Try for a closer sighting.':'Record all five to earn 12 boards and 3 rations.')+'</p>'
 for(const [id,a] of Object.entries(species)){
  const entry=w.sightings[id]
  const notes=s.hunt.away[id]>s.min?'Habitat recovering · '+duration(s.hunt.away[id]-s.min):entry?'Day '+day(entry.min)+' · '+clock(entry.min)+' · '+entry.range.toFixed(1)+' m · '+entry.weather+'<br>'+a.habit:a.sign
  h+=row((entry?'✓ ':'')+a.name+' · '+a.home,notes,s.hunt.away[id]>s.min?'':track(s,'wild'+id))
 }
 if(w.reward)h+='<blockquote class="june">In the back pocket, a folded page in Mum’s hand.<br><br>“Robin, you wrote down every animal we saw that winter. I kept a list too. First time you tied your boots. First time you led us home. First time you waited at the top of the hill for me.”</blockquote>'
 return h+row('Deer photographs',Object.keys(s.album).length+' / 5 herds',btn('page:album','Album'))
}
function plans(s){
 const on=relays.filter(k=>s.relays[k]).length
 const report=watching(s)?'Nell · '+duration(s.patrol.deadline-s.min)+' left':
  'Fog Point → Elk Lookout · '+(s.dog.found.length<2?'Find two caches with Mica':'Check the radio')
 let h=onCall(s)&&!watching(s)?'':row('Storm Watch',report,btn('page:watch','Radio'))
 h+=head('The Long Traverse',season(s.min).note)
 h+=row('Northern survey',Object.keys(s.traverse.logs).length+' / 3 nights recorded · '+s.traverse.trips+' routes complete',btn('page:traverse','Route'))
 h+=head('Home fires','Build on the cabin grounds and find the missing sled dog.')
 h+=row('Mica',s.dog.mode==='lost'?'Last seen at Mirror Lake.':s.dog.found.length+' of 6 caches found.',btn('page:dog','Visit'))
 h+=callLink(s)
 h+=row('Homestead',s.yard.length+' structures · '+(has(s,'turbine')?'Power online':'Build a turbine to power the cabin'),btn('page:projects','Plans'))
 h+=head('Across the pass','Three relays went silent during the storm. Reconnect them and reach Summit Base.')
 h+=row('01　Salvage supplies','Bring three scrap and three wire home from the freight car.',track(s,'rail'))
 h+=row('02　Build relay kits',on+' installed · '+(s.bag.kit||0)+' in your pack. Use the cabin workbench.',track(s,'home'))
 h+=sub('03　Restore the signal · '+on+' / 3')
 for(const id of relays)h+=row(outer[id].name,s.relays[id]?outer[id].message:'Tune the dial to the strongest signal. Install one kit.',track(s,id))
 h+=row('04　Summit Base',s.linked?'Connected · the valley can hear you.':'Send the first broadcast once all relays are online.',track(s,'station'))
 if(s.linked){
  const {id,item,n}=delivery(s)
  h+=sub('Valley supply runs · '+s.contracts+' complete')
  h+=row(outer[id].name,items[item][0]+' × '+n+' · '+(day(s.min)===s.deliveryDay?'next delivery tomorrow':'exchange for fuel, food and medicine'),track(s,id))
 }
 h+=sub('Other projects')
 h+=row('Wildlife survey',Object.keys(s.album).length+' / 5 herds photographed',btn('page:album','Album'))
 h+=row('Window planter',s.gear.planter?'Tend the planter under the left window.':'Build at the cabin to grow food.',track(s,'home'))
 h+=row('Snowmobile',s.sled.ready?'Running · '+Math.ceil(s.sled.fuel)+'% fuel':'Collect the belt and tools from Birch Garage. Repair the parked sled.',track(s,s.sled.ready?'sled':'garage'))
 h+=row('Field camps','Build a fire from a log in your pack. Craft a bedroll to sleep beside it.')
 h+=row('Trail journal',Object.keys(s.visits).length+' / '+(Object.keys(outer).length+3)+' sites visited · '+s.fires.length+' camps')
 return h
}
function workshop(s){
 let h=head('Workshop','Use materials in your pack. Completed equipment stays fitted.')
 for(const [k,[name,cost,time,desc]] of Object.entries(builds)){
  const needs=Object.entries(cost).map(([item,n])=>items[item][0]+' '+(s.bag[item]||0)+'/'+n).join(' · ')
  h+=row(name,desc+' '+(s.gear[k]?'Fitted':needs+' · '+time+' min'),s.gear[k]?'✓':btn('build:'+k,'Make',canBuild(s,k)))
 }
 return h+btn('page:bench','Workbench')
}
function radio(s,id){
 const p=outer[id]
 if(p.type==='base')return row('Valley broadcast',s.linked?'Live · see the journal for deliveries.':'Three active relays required.',s.linked?'':btn('link','Send',relays.every(k=>s.relays[k])))
 if(p.type!=='relay')return ''
 if(s.relays[id])return row('On air',p.message)
 return sub('Receiver')+'<p>Move the dial until the signal peaks. '+(s.bag.kit?'You have a relay kit.':'Bring a kit from the cabin workshop.')+'</p>'+
 '<div class="tuner"><input aria-label="Radio dial" id="dial" type="range" min="0" max="100" step="1" value="0"><output id="signal">0%</output>'+btn('tune','Connect',false)+'</div>'
}
function stock(s,id){
 let h=sub('Storage')
 if((['bench','camp','post'].includes(id)||outer[id])&&Object.values(s[id]).some(n=>n>0))h+=row('Pack supplies',kg(s),btn('takefit','Take what fits'))
 h+=inventory(s,id)+sub('Your backpack')
 for(const [key,n] of Object.entries(s.bag))if(n)h+=row(items[key][0]+' × '+n,'',key==='game'?btn('page:provisions','Stores'):btn('store:'+key,'Store',key!=='wool'||!s.lining))
 return h
}
function depot(s,id){
 const p=outer[id]
 let h=head(p.name,p.note)+radio(s,id)
 const order=delivery(s)
 if(s.linked&&order.id===id)h+=row('Supply run',items[order.item][0]+' × '+order.n,btn('deliver','Deliver',s.deliveryDay!==day(s.min)&&s.bag[order.item]>=order.n))
 if(id==='hut')h+=row('Stove and bunk','Use a log for two hours of warm sleep.',btn('bunk','Rest',s.bag.log>0))
 const left=s.scavenged[id]-s.min
 h+=row('Salvage',left>0?'Return in '+duration(left):'Recover supplies into storage · 25 min',btn('salvage','Search',!(left>0)))
 return h+stock(s,id)
}
export function render(s,page,inside,note='',reset=false,editor={id:'D4',tab:'shell',turn:0},filter='All'){
 $('panel').hidden=false
 $('date').textContent=(s.pos[0]>275?'Lantern Coast':'Pine Pass')+'　/　'+summary(s)
 $('tabs').innerHTML=Object.entries(tabs).map(([k,v])=>btn('page:'+k,icon(k)+v).replace('<button','<button class="'+(sectionOf(page)===k?'sel':'')+'"')).join('')
 const {onset,hours,temp}=weather(s.min)
 const fire=s.fuel?duration(s.fuel)+' of heat':'Cold'
 const bag=s.bag
 let h=''
 const plot=roomAt(s.works,s.pos[0],s.pos[2]),air=climate(s.works,plot?.id)
 if(['hunting','provisions','choice'].includes(page)||page.startsWith('bundle'))h=ledger(s,page,inside)
 else if(page==='floorplan')h=floorplan(s,editor)
 else if(page==='trunk')h=head('Cabin storage',kg(s)+' · Cupboard and trunks share supplies.')+stock(s,'bench')
 else if(page==='heater'){
  const left=s.works.plan.tiles[plot.id].until-s.min
  h=head('Iron stove',left>0?duration(left)+' of heat':'Cold iron')+
   row('Firewood','One log burns for three hours.',btn('stoke','Add log',s.bag.log>0&&left<=360))+
   '<p>'+(air.sealed?'Indoor temperature · '+Math.round(localHeat(air,s))+'°C':'Close exterior doors and check the walls and roof. Heat escapes until this room is enclosed.')+' Open interior doors to heat connected rooms.</p>'
 }
 else if(page==='signs')h=fieldNotes(s)
 else if(page==='story')h=storyBook(s)
 else if(page==='guestbook')h=guestPage(s)
 else if(['carpentry','yardPlan','wingPlan'].includes(page))h=worksPage(s,page)
 else if(page==='yardTools')h=yardTools(s)
 else if(page==='skiff'||page==='coast'||coastPins[page]||page.startsWith('box')||page==='map'&&s.pos[0]>275)h=coastMenu(s,page==='map'?'coast':page)
 else if(page==='bag'){
  h='<div class="packHead"><h2>Backpack</h2><strong>'+kg(s)+'</strong></div>'
  h+='<div class="filters">'+['All','Food','Gear','Materials'].map(k=>btn('filter:'+k,k).replace('<button','<button aria-pressed="'+(k===filter)+'"')).join('')+'</div>'
  h+=inventory(s,null,filter)
  h+=gridMenu(tile('body','Vitals','Health & weather','health'),tile('layers','Clothing','Layers & repairs','bag'))
 }else if(page==='field'){
  h=head('In the field')
  if(s.riding)h+=row('Snowmobile','Park to work outside.',btn('park','Park'))
  else if(!inside&&!s.coast.aboard&&!s.coast.deck&&!s.coast.ride){
   h+='<div class="fieldQuick">'+btn('campfire',icon('fire')+'Fire · 1 log',bag.log>0&&s.fires.length<5)+btn('snow',icon('snow')+'Gather snow')+'</div>'
  }
  h+=gridMenu(tile('hunting','Hunting',s.hunt.target?'Tracking '+s.hunt.target:'Hare & elk','hunt'),tile('provisions','Winter stores','Meat & hides','snow'),
   tile('body','Vitals','Cold & recovery','health'),tile('layers','Clothing','+'+insulation(s).toFixed(1)+'°C insulation','bag'),tile('equipment','Equipment','Check wear','tools'),tile('dog','Mica','Trail companion','field'))
  if(s.pos[0]<275)h+=row('Ice fishing','Cast by the flag at Mirror Lake.',track(s,'lake'))
  h+=fieldLink(s)
 }else if(page==='buildMenu'){
  h=head('Build',s.works.boards+' boards · '+((bag.log||0)+(s.bench.log||0))+' logs at hand')
  h+=gridMenu(tile('carpentry','Carpentry','Saw logs & shovel','tools'),tile('floorplan','Floor plan','North rooms','map'),
   tile('wingPlan','West room','Extend the cabin','buildMenu'),tile('yardPlan','Yard','Fences & gates','field'),
   tile('projects','Structures','Cabin grounds','buildMenu'),tile('power','Power','Grid & batteries','fire'))
  h+=row('Workshop','Use the workbench inside the cabin to craft gear.',track(s,'home'))
 }else if(page==='logbook'){
  h=head('Journal')
  if(onCall(s))h+=callLink(s)
  h+=gridMenu(tile('story','Story',finished(s)?'Replay chapters':'Chapter '+(s.story.chapter+1),'logbook'),tile('plans','Objectives','Progress & routes','map'),
   tile('signs','Field notes','Wildlife & roads','hunt'),tile('album','Photographs',Object.keys(s.album).length+' / 5 herds','field'),
   tile('watch','Storm Watch','Radio & rescue','snow'),tile('traverse','Northern survey','The Long Traverse','field'))
  h+=coastLink(s)
 }else if(page==='layers'){
  h=clothing(s,inside)
 }else if(page==='equipment')h=equipmentPage(s)
 else if(page==='traverse')h=traversePage(s)
 else if(stations[page])h=stationPage(s,page)
 else if(page==='plans')h=plans(s)
 else if(page==='projects')h=projects(s)
 else if(page==='power')h=powerPage(s)
 else if(page==='watch')h=watchPage(s)
 else if(page==='dispatch'||page==='hiker')h=callPage(s)
 else if(page==='dog')h=dogPage(s)
 else if(page.startsWith('yard'))h=installation(s,Number(page.slice(4)),false)
 else if(page.startsWith('remove'))h=installation(s,Number(page.slice(6)),true)
 else if(page.startsWith('cache')){
  const i=Number(page.slice(5))
  h=head(caches[i].name,'Mica uncovered this supply box.')+inventory({...s,crate:s.buried[i]},'crate')
 }
 else if(page==='garden')h=gardenPage(s)
 else if(page==='album')h=album(s)
 else if(page==='workshop')h=workshop(s)
 else if(outer[page])h=depot(s,page)
 else if(page==='sled'){
  h=head('Snowmobile',s.sled.ready?'Fuel '+Math.ceil(s.sled.fuel)+'% · Push forward to accelerate and sideways to steer. Pull back to reverse.':'Find the drive belt and tool roll at Birch Garage.')
  if(!s.sled.ready)h+=row('Drive repair','Uses the belt. Keep your tools. 30 min.',btn('fix','Repair',bag.tools&&bag.belt))+row('Birch Garage','West of the cabin.',track(s,'garage'))
  else{
   h+=row('Drive condition',Math.ceil(s.condition.sled)+'% · Repair with a patch kit.',btn('page:equipment','Gear'))
   h+=row('Ignition','Start with fuel in the tank.',btn('ride','Ride',s.sled.fuel>0))
   h+=row('Refuel','Each can adds up to 50%.',btn('gas','Fill',bag.gas&&s.sled.fuel<100))
  }
 }else if(page.startsWith('fire')&&page!=='fire'){
  const f=s.fires[Number(page.slice(4))],left=f.until-s.min
  h=head('Trail camp',left>0?duration(left)+' of heat':'Cold ashes')
  h+=row('Firewood','3 hours per log',btn('stoke','Feed',bag.log&&left<360))
  h+=row('Dry off','Rest for 30 minutes.',btn('rest','Warm up',left>=30))
  h+=row('Bedroll',s.gear.bedroll?'Sleep for two hours.':'Make a bedroll at the cabin.',btn('nap','Sleep',s.gear.bedroll&&left>=120))
  h+=sub('Cook over the fire')
  for(const [key,needs] of Object.entries(fieldMeals)){
   const list=Object.keys(needs)
   h+=row(items[key][0],list.map(k=>items[k][0]).join(' + ')+' · 15 min',btn('fieldcook:'+key,'Make',left>=15&&list.every(k=>bag[k])))
  }
  h+=row('Clear camp','Remove the fire ring and lose the fuel.',btn('clear','Pack up'))
 }else if(page==='body'){
  h=head('Condition',Math.round(s.room)+'°C in the cabin · '+Math.round(temp)+'°C outside')
  h+='<div class="values">'+['health','warmth','food','water','rest','wet'].map(k=>`<div>${k==='wet'?'Wetness':k[0].toUpperCase()+k.slice(1)}<b>${Math.round(s[k])}%</b><i><span style="width:${s[k]}%"></span></i></div>`).join('')+'</div>'
  h+=condition(s)
  h+=gridMenu(tile('layers','Clothing','+'+insulation(s).toFixed(1)+'°C insulation','bag'),tile('equipment','Equipment','Wear & repairs','tools'))
  h+=row('Winter coat',s.lining?'Wool lining equipped · +8°C insulation':'Find a wool lining at the ranger post.',bag.wool?btn('use:wool',s.lining?'Remove':'Wear'):'')
  h+=row('Hearth',fire)+row('Cabin',s.sealed?'Windows insulated':'Drafty windows · repair at the workbench')
  h+=row(season(s.min).name,season(s.min).note,btn('page:traverse','Route'))
  if(s.coast.mast)h+=forecast(s)
  h+=row('Storm forecast',clock(onset*60)+' – '+clock((onset+hours)*60)+' · peak gusts cut visibility and increase wind chill. Use a snowbank for shelter.')
  h+='<p>Dry your coat by a burning fire. Sleep in a warm bed with food and water to recover health.</p>'
 }else if(page==='map'){
  h=head('Pine Pass','Use Guide to follow a bearing. Orange stakes mark the trails.')+coastLink(s)+map(s)
  const pins=destinations(s)
  for(const [id,v] of Object.entries(pins))if(!id.startsWith('deer')&&(!coastPins[id]||id==='lift')&&!id.startsWith('box'))h+=row(v.name+' · '+Math.round(Math.hypot(s.pos[0]-v.x,s.pos[2]-v.z))+' m',v.note,track(s,id))

 }else if(page==='settings'){
  const manual=load('manual'),opt=s.settings
  h=head('Options','Progress saves on this browser. A manual save keeps a separate checkpoint.')
  h+=row('Manual save',manual?summary(manual):'Empty',btn('save','Save')+btn('load','Load',!!manual))
  h+=row('Portable save','Download a journey or import a file to the manual slot.',btn('page:files','Files'))
  h+=row('Install Whiteout','<span id="installStatus">'+installInfo()+'</span>',btn('install','<span id="installLabel">'+installLabel()+'</span>'))
  h+=sub('Controls & display')
  h+=row('HUD background',opt.contrast?'High contrast':'Translucent',btn('contrast','Change'))
  h+=row('Steady camera','Disable head bob and hold story shots still.',btn('steady',opt.steady?'On':'Off'))
  h+=row('Graphics',['Battery saver','Balanced','High'][opt.quality],btn('quality','Change'))
  h+='<label class="row">Look sensitivity<input id="sensitivity" type="range" min=".4" max="2" step=".1" value="'+opt.sensitivity+'"></label>'
  h+=row('Sound','',btn('sound',opt.audio?'On':'Off'))+row('New journey','Replaces autosave only.',btn('new','Start over'))
  h+='<p>Drag left to walk, farther to sprint. Swipe right to look. Use the arrows beside an action to switch nearby targets. Tap the vitals bars for recovery.</p><p>WASD move · Shift sprint · E interact · Q switch · B pack · V vitals · F field · C build · M map · J journal · Esc back or options.</p>'
  h+=sub('Animation credits')
  h+='<p><a href="https://github.com/KhronosGroup/glTF-Sample-Assets/tree/main/Models/Fox" target="_blank" rel="noopener">Fox</a> · Survey, Walk and Run by tomkranis © 2014. glTF conversion by @AsoboStudio and @scurest © 2017. Curves resampled and adapted to Whiteout’s animals under <a href="https://creativecommons.org/licenses/by/4.0/" target="_blank" rel="noopener">CC BY 4.0</a>. Original model by PixelMannen (CC0).</p>'
 }else if(page==='install'){
  h=head('Take Whiteout offline','<span id="installStatus">'+installInfo()+'</span>')+
   row('Android or desktop','Open this page in Chrome or Edge. Choose Install app from the browser menu.',btn('install','<span id="installLabel">'+installLabel()+'</span>'))+
   row('iPhone and iPad','In Safari, tap Share, then Add to Home Screen. Enable Open as Web App if offered.')+
   row('Before you leave','Open the installed app online once. Check that the offline copy is ready in Options, then test in airplane mode.')+
   row('Moving a journey','Use Files to export before switching browsers or addresses. Import the file and load the manual checkpoint.',btn('page:files','Files'))
  h+=btn('title','Title screen')
  if(location.protocol!=='file:')h+='<p><a style="color:#ffdaa1" download href="./Whiteout-1.4.html">Download the single-file edition</a></p>'
 }else if(page==='files'){
  const manual=load('manual')
  h=head('Portable saves','Keep the downloaded JSON file when switching browsers or preview links. Your album travels with it.')
  h+=row('Current journey',summary(s),btn('export:current','Export'))
  h+=row('Manual checkpoint',manual?summary(manual):'Empty',btn('export:manual','Export',!!manual))
  const backup=load('shelter')
  h+=row('Recovery copy',backup?summary(backup):'Updated every two game hours while alive.',btn('page:recover','Restore',!!backup)+btn('export:shelter','Export',!!backup))
  h+=row('Import a save','Review the file before replacing your manual checkpoint.',btn('import','Choose file'))
 }else if(page==='review'){
  h=head('Import manual checkpoint?')+'<p id="fileSummary"></p>'+row('Replace manual save','Your current journey stays active. Use Options → Load to switch.',btn('applyFile','Import')+btn('page:files','Cancel'))
 }else if(['new','load','recover'].includes(page)){
  h=head(page==='new'?'Start a new journey?':page==='recover'?'Restore recovery copy?':'Load the checkpoint?','This will replace your current autosave.')+btn('confirm:'+page,'Continue')+' '+btn('page:settings','Cancel')
 }else if(page==='fire'){
  h=head('Stone hearth',fire+' · Cabin '+Math.round(s.room)+'°C · '+(bag.log||0)+' logs in pack')
  h+=row('Firewood',s.gear.stove?'Upgraded · 4 hours per log':'One log burns for 3 hours.',btn('feed',s.fuel?'Add log':'Light fire',bag.log>0&&s.fuel<=(s.gear.stove?480:540)))
  if(s.pot){
   const pot=s.pot
   h+=row(items[pot.id][0],pot.left?Math.ceil(pot.left)+' min left':'Ready in the pot',pot.left?btn('wait','Tend pot',s.fuel>0):btn('serve','Collect'))
  }else{
   h+=sub('Cooking pot')
   for(const [id,[name,needs,min]] of Object.entries(meals)){
    h+=row(name,Object.keys(needs).map(k=>items[k][0]).join(' + ')+' · '+min+' min',btn('cook:'+id,'Start',s.fuel>=min&&Object.keys(needs).every(k=>bag[k])))
   }
  }
  h+=row('Warm up','Stay by the fire for 20 minutes.',btn('warm','Wait',s.fuel>=20))
  h+='<p>Gather snow from Field outside. Keep ingredients in your pack.</p>'
 }else if(page==='bed'){
  h=head('Rest until morning',(air?'North rooms · '+Math.round(localHeat(air,s)):fire+' · Cabin '+Math.round(s.room))+'°C · Rest '+Math.round(s.rest)+'%')
  h+='<p>The fire burns down while you sleep. Cold, hunger or thirst will wake you early.</p>'
  for(const hours of [1,4,8,12])h+=row(hours+' h', 'Wake at '+clock(s.min+hours*60),btn('sleep:'+hours,'Sleep'))
 }else if(page==='lake'){
  h=head('Mirror Lake','Avoid dark, fractured patches. The flag marks firm ice. Tap when the float dips. Rough wind shortens the bite window.')
  h+=row('Ice fishing',!bag.line?'Find a fishing kit at the ranger post.':s.nextFish>s.min?'Try again in '+duration(s.nextFish-s.min):'15 min · bring the trout home for stew.',btn('fish','Cast',bag.line&&s.nextFish<=s.min))
  h+=row('Berry bait','1 berry · 10 min · longer bite window and faster return.',btn('fish:bait','Bait & cast',bag.line&&bag.berry>0&&s.nextFish<=s.min))
 }else{
  h=head(page==='bench'?'Cabin workbench':sites[page].name,kg(s)+' in your pack')
  if(page==='bench'){
   h+=gridMenu(tile('trunk','Cupboard','Take & store','bag'),tile('workshop','Craft','Equipment & kits','tools'),
    tile('buildMenu','Build','Rooms & grounds','buildMenu'),tile('provisions','Winter stores','Meat & hides','snow'))
   if(s.gear.planter)h+=row('Window planter','Check the soil and harvest crops.',btn('page:garden','Tend'))
   h+=row('Window insulation',s.sealed?'Fitted · Slower heat loss':'Carry a tool roll and 2 canvas · 1 hour',s.sealed?'':btn('repair','Fit',bag.tools&&bag.cloth>=2))
  }else h+=stock(s,page)

 }
 const offset=page==='floorplan'&&!reset?document.querySelector('.inspector')?.scrollTop:0
 $('sheet').innerHTML=h
 if(offset)document.querySelector('.inspector').scrollTop=offset
 if(reset)$('sheet').scrollTop=0
 $('notice').textContent=note
}

function storyBook(s){
 const a=s.story,i=a.chapter,g=goal(s)
 const canPlay=!s.coast.ride&&!s.coast.aboard&&!s.coast.deck&&!s.riding
 let h='<div class="watch"><div class="freq">PINE PASS &nbsp; / &nbsp; '+i+' OF '+acts.length+'<span>FIELD TAPES</span></div>'+head('The Light We Leave')+
  '<p>'+(finished(s)?'The valley knows you’re home. Keep your door open.':i?'“Let go of the button to hear the answer.”':'Mum left the key under the step. The road closes tonight.')+'</p></div>'
 if(!finished(s)){
  h+=row('Chapter '+(i+1)+' · '+acts[i][0],g.ready?'Tape ready · '+(canPlay?'Survival pauses while you listen.':'Get back on foot to listen.'):g.title,g.ready?btn('scene','Play',canPlay):btn('storyGuide','Guide'))
  if(!g.ready)h+='<p>'+g.hint+'</p>'
  if(!g.ready&&g.menu)h+=row('Field notes','Open the relevant tools and routes.',btn('page:'+g.menu,'Open'))
  if(i===2)h+=row('Mum’s first aid','A spare kit and two logs are in the cabin cupboard.',track(s,'home'))
  if(i===4)h+=row('Cache delivery','Three scrap and three wire are in the cabin cupboard. Move them to your pack for the workbench.',track(s,'home'))
  if(i===5)h+=row('After the transmission',a.reply==='share'?'Two rations were sent to your cupboard.':'Four boards arrived at the house.',btn('page:watch','Storm Watch'))
  if(i===6)h+=row('A thank-you parcel','Three water and three beans at home.',track(s,'home'))
  h+=row('Story prompts',a.quiet?'Hidden during free roam. Your progress is safe.':'Shown below your clock.',btn('storyMode',a.quiet?'Show':'Hide'))
 }else{
  h+=row(a.ending==='haven'?'The open door':'Night radio','Free roam · The valley will bring you home if you collapse. Your buildings and equipment stay with you.',btn('page:carpentry','Build'))
  h+=row('West room',a.ending==='haven'?'Read a guest’s note and collect a meal each day.':'Check a transmission and collect wire each day.',btn('page:guestbook','Read'))
  h+=row('The next expedition','Survey the high country, answer another call or finish collecting the field album.',btn('page:plans','Journal'))
 }
 if(i){
  h+=sub('Listen again')
  for(let n=i-1;n>=0;n--)h+=row(acts[n][0],n===4?(a.reply==='share'?'You put June on the air.':'You answered in your own voice.'):acts[n][1],btn('replay:'+n,'Replay',canPlay))
 }
 return h
}
function westPlan(s){
 const w=s.works.wing
 let drawing='<svg class="blueprint" viewBox="0 0 360 141" role="img" aria-label="West extension connected to the cabin by an internal doorway"><path d="M170 14H315V127H170V85M170 46V14"/><text x="209" y="72">Cabin</text>'
 for(const [id,path] of [['west','M40 14V127'],['north','M40 14H170'],['south','M40 127H170']])drawing+='<path d="'+path+'" class="'+(w[id]?'done':'pending')+'"/>'
 drawing+='<text x="65" y="56">West room</text><text x="70" y="78">4 × 4 m</text><text x="56" y="103">'+(w.roof?'Roof fitted':w.floor?'Floor laid':'Foundation')+'</text></svg>'
 return drawing
}
function worksPage(s,page){
 const {works:w}=s,near=Math.hypot(s.pos[0],s.pos[2])<24&&!s.riding&&!s.coast.ride&&!s.coast.aboard
 const logs=(s.bag.log||0)+(s.bench.log||0)
 let h=head(page==='wingPlan'?'West room':page==='yardPlan'?'Yard':'Carpentry',w.boards+' boards · '+logs+' logs in pack and cupboard · '+Math.ceil(s.warmth)+'% warmth')
 if(s.warmth<23||s.health<35)h+='<p class="letter">Building takes time. Warm up before you work.</p>'
 if(!near)h+=row('Return to Pine Pass','Work on foot near home.',track(s,'home'))
 if(page==='carpentry'){
 h+=row('North rooms','Design new rooms, doors, roofs and furniture.',btn('page:floorplan','Floor plan'))
 h+=row('Saw timber','1 log makes 4 boards · 6 min',btn('saw','Saw',near&&!!logs))
 h+=row('Fallen wood','Gather branches around the grounds · 2 logs in storage · 35 min',btn('deadwood','Gather',near&&s.rest>12))
 h+=row('Snow shovel',w.shovel?'Walk and aim. Scoop up to six loads. Dump 4–5 on one spot. Stand east of the bank to cut the wind.':'2 boards · 10 min',btn(w.shovel?'shape:snow':'makeShovel',w.shovel?'Equip':'Craft',near&&(w.shovel||w.boards>=2)))
 h+=row('Yard pieces',w.parts.length+' of 160 placed · take down for a full refund.',btn('page:yardTools','Manage'))
 return h+gridMenu(tile('wingPlan','West room','Floors & walls','buildMenu'),tile('yardPlan','Yard','Place pieces','field'))
 }
 if(page==='wingPlan'){
 h+=sub('West room · '+(w.wing.roof?'Heated':'In progress'))+westPlan(s)
 h+='<p>Build from the original cabin or the yard. The floor opens a doorway beside the bed. The roof connects the room to your heating.</p>'
 for(const [id,[name,cost]] of Object.entries(roomParts)){
  const built=w.wing[id],panel=sideNames.includes(id)
  if(id==='cot'&&s.story.ending==='haven'||id==='desk'&&s.story.ending==='studio'){h+=row(name,'Furnished by the valley');continue}
  const msg=wingBlock(s,id,built==='solid'?'glass':'solid')
  const active=near&&!msg
  h+=row(name,built?(panel?(built==='solid'?'Pine':'Window')+' · Free refit':'Fitted'):cost+' boards · '+(msg||'10 min'),
   panel?btn('wing:'+id+'-solid','Pine',active&&built!=='solid')+btn('wing:'+id+'-glass','Glass',active&&built!=='glass'):built?'✓':btn('wing:'+id,'Fit',active))
 }
 return h
 }
 h+=row('Placed pieces',w.parts.length+' of 160 placed',btn('page:yardTools','Manage'))
 h+='<p>Walk outside and aim. Sections snap together on a two-metre grid. Rotate to turn corners. Stay in build mode to add another section.</p>'
 for(const [id,[name,cost]] of Object.entries(pieces))h+=row(name,cost+' board'+(cost>1?'s':'')+' · 4 min',btn('shape:'+id,'Place',near&&w.boards>=cost))
 return h+row('Power and utilities','Turbine, dog shelter and original plans.',btn('page:projects','Plans'))
}
function yardTools(s){
 const [x,,z]=s.pos
 let h=head('Around the yard','Closest pieces first. Reclaiming a piece returns all its boards.')+btn('page:carpentry','Carpentry')
 const order=s.works.parts.map((b,i)=>({i,b,d:Math.hypot(b.x-x,b.z-z)})).sort((a,b)=>a.d-b.d)
 for(const {i,b,d} of order)h+=row(pieces[b.key][0],Math.round(d)+' m · '+(b.x<0?'W':'E')+Math.abs(b.x)+' '+(b.z<0?'N':'S')+Math.abs(b.z),
   (b.key==='gate'?btn('gate:'+i,b.open?'Close':'Open',d<4):'')+btn('reclaim:'+i,'Reclaim',d<6))
 if(!order.length)h+='<p>No pieces yet. Saw a log, then choose a plan in Carpentry.</p>'
 return h
}
function guestPage(s){
 const a=s.story
 const today=Math.floor(s.min/1440)>a.guestDay,close=Math.hypot(s.pos[0]+6,s.pos[2]+2)<=2.1
 let h=head(a.ending==='haven'?'Guest book':'Radio log',a.visits+' messages received')
 h+=row('West room',!close?'Enter through the opening beside the bed.':today?'There’s a new message. Your gift will go to the cupboard.':'Check again tomorrow.',!close?track(s,'home'):btn('guest','Read',today))
 for(let i=0;i<Math.min(pages.length,a.visits);i++)h+='<p class="letter">'+pages[(a.visits-i-1)%pages.length]+'</p>'
 return h+btn('page:story','Story')
}
