import {grid,side,compass,finishes,roofs,furnishing,roomAt,quote,climate,localHeat} from './rooms.mjs'
const icon={
 bed:'M14 8H86V39H14ZM33 8V39M69 8V39M73 8V39M19 14H28V33H19Z',
 chest:'M20 9H80V35H20ZM29 9V35M70 9V35M20 23H80M47 22H53V27H47Z',
 desk:'M17 8H83V33H17ZM31 15H54V27H31ZM66 14H74V21H66Z',
 chair:'M28 12Q50 2 72 12V39H28ZM36 19H64V39H36Z',
 shelf:'M20 7H80V27H20ZM26 7V27M31 7V27M36 7V27M41 7V27M46 7V27M56 7V27M63 7 72 27',
 stove:'M29 8H71V37H29ZM37 37V42M63 37V42M58 22A8 8 0 1 1 42 22A8 8 0 1 1 58 22'
}
function tile(s,q,selected){
 const {plan,wing}=s.works,t=plan.tiles[q.id]
 if(q.base)return '<span class="existing '+q.base+'">'+({E3:'Old',F3:'cabin',C5:'West',D5:'room'}[q.id]||'')+'</span>'
 let lines=''
 if(t?.rug)lines+='<path d="M22 22H78V78H22Z" fill="#993f38" stroke="#f6c587"/><path d="M50 30 70 50 50 70 30 50Z" stroke="#f6c587"/>'
 if(t?.item)lines+='<path transform="rotate('+t.turn*90+' 50 50)" d="'+icon[t.item]+'" fill="#28454a" stroke="#ffedc9" stroke-width="2.4"/>'
 if(t?.light)lines+='<circle cx="78" cy="76" r="6" fill="#ffe89b" stroke="#ffe29a"/>'
 for(let i=0;i<4;i++){
  const a=side(q,i)
  const wall=t&&a.base?q.id==='D4'&&i===2&&wing.roof?'arch':'pine':plan.walls[a.key]
  if(!wall)continue
  const gap=['arch','open','door'].includes(wall)
  lines+='<g transform="rotate('+i*90+' 50 50)" stroke-linecap="square" stroke-width="6"><path stroke="#f1debb" d="'+(gap?'M2 4H20M80 4H98':'M2 4H98')+'"/>'
  if(wall==='glass')lines+='<path d="M23 4H77" stroke="#55cfed"/>'
  if(wall==='door'||wall==='open')lines+='<path d="'+(wall==='open'?'M22 5V24M78 5V24':'M23 5H77')+'" stroke="#fa995f"/>'
  lines+='</g>'
 }
 const person=roomAt(s.works,s.pos[0],s.pos[2])===q
 if(person)lines+='<circle cx="19" cy="76" r="8" fill="#fcb073" stroke="#fff"/>'
 const desc=q.id+' '+(t?[roofs[t.roof]?.[0]||'deck',furnishing[t.item]?.[0]||''].join(' '):'empty')
 return '<button data-do="plot:'+q.id+'" aria-label="'+desc+'" aria-pressed="'+(q.id===selected)+'" class="lot '+(t?t.roof||'deck':'')+'"><svg viewBox="0 0 100 100" preserveAspectRatio="none" aria-hidden="true">'+lines+'</svg><span>'+q.id+'</span></button>'
}
function button(cmd,text,active=false,enabled=true){
 return '<button data-do="'+cmd+'" '+(active?'class="chosen" ':'')+(enabled?'':'disabled')+'>'+text+'</button>'
}
export function floorplan(s,editor){
 const {id,tab,turn}=editor,w=s.works,t=w.plan.tiles[id],q=grid[id],a=side(q,turn),air=climate(w,id)
 const stock=(s.bag.log||0)+(s.bench.log||0),near=Math.hypot(s.pos[0],s.pos[2])<24&&!s.riding&&!s.coast.ride&&!s.coast.aboard
 const count=Object.keys(w.plan.tiles).length
 let h='<section id="floorPlan"><div class="drawing"><div class="planHead"><h2>North rooms</h2><small>↑ North &nbsp; / &nbsp; '+count*4+' m²</small></div>'
 h+='<div class="lotGrid">'+Object.values(grid).map(cell=>tile(s,cell,id)).join('')+'</div>'
 h+='<div class="planKey"><span>2 m grid</span><span>Window</span><span>Door</span><span>Roof</span></div></div>'
 h+='<div class="inspector"><div class="planHead"><b>'+w.boards+' boards · '+stock+' logs</b>'+button('saw','Saw +4',false,near&&stock>0)+'</div>'
 h+='<div class="vitalStrip">'+Math.ceil(s.warmth)+'% warmth &nbsp; · &nbsp; '+Math.ceil(s.food)+'% food &nbsp; · &nbsp; '+Math.ceil(s.water)+'% water</div>'
 h+='<div class="planLabel"><strong>'+id+'</strong> '+(!t?'Open ground':!t.roof?'Deck · no roof':air.sealed?'Enclosed · '+Math.round(localHeat(air,s))+'°C'+(air.linked?' · connected':''):'Exposed · check walls, roof and doors')+'</div>'
 const edit=(key,label,active=false)=>{
  const [op,value]=key.split('-')
  const result=quote(s,id,op,value,turn)
  const n=result.cost
  const note=active?'Fitted':n===undefined?'':n===0?'Free':n<0?'+'+(-n):'−'+n
  return button('edit:'+key,label+'<span>'+note+'</span>',active,near&&!active)
 }
 if(!near)h+='<p>Return on foot within 24 m of home to build.</p>'
 if(!t){
  if(id==='D4'&&!w.plan.walls['-5_-6']&&!w.plan.walls['-6_-5']){
   h+='<div class="starter">'+edit('nook','Build starter room')+'<p>18 min · Floor, window, door, snow roof, light and rug. Enter from the north or through the finished west room.</p></div>'
  }
  h+='<div class="choices">'+edit('floor','Lay floor')+'</div>'
  h+='<p>Tap any plot to start a deck or add to a room. Edits take 3 min. The number beside each choice shows boards spent or returned.</p>'
  h+=button('page:carpentry','Carpentry')+' '+button('deadwood','Gather 2 logs',false,near&&s.rest>12)
  h+='<p>Gathering takes 35 minutes outside. Check your warmth before leaving.</p>'
 }else{
  h+='<div class="mode">'+[['shell','Build'],['decor','Furnish'],['manage','Manage']].map(([k,name])=>button('section:'+k,name,tab===k)).join('')+'</div>'
  if(tab==='shell'||tab==='decor'){
   h+='<div class="directions">'+compass.map((c,i)=>button('direction:'+i,c,turn===i)).join('')+'</div>'
   if(tab==='shell'){
    const wall=w.plan.walls[a.key]
    if(a.base)h+='<p>'+(id==='D4'&&turn===2?'The finished west room connects here.':'Existing cabin boundary')+'</p>'
    else h+='<div class="choices">'+['pine','glass','door','arch'].map(k=>edit('wall-'+k,finishes[k][0],wall===k||k==='door'&&wall==='open')).join('')+(wall?edit('wall','Remove wall'):'')+'</div>'
    h+='<h3>Roof</h3><div class="choices">'+Object.keys(roofs).map(k=>edit('roof-'+k,roofs[k][0],t.roof===k)).join('')+(t.roof?edit('roof','Lift roof'):'')+'</div>'
    h+='<p>Pick a side, then a wall. Leave shared edges open for larger rooms. Close doors on foot to hold heat.</p>'
   }else{
    h+='<div class="choices">'+Object.keys(furnishing).map(k=>edit('item-'+k,furnishing[k][0],t.item===k&&turn===t.turn)).join('')+'</div>'
    h+='<p>One piece per tile. Pick a side and tap a piece to fit or move it. Refits credit the old boards.</p><div class="choices">'+edit('rug',t.rug?'Lift rug':'Woven rug')+edit('light',t.light?'Unhook lamp':'Pendant')+(t.item?edit('item','Clear piece'):'')+'</div>'
   }
  }else{
   h+='<p>'+(t.roof?roofs[t.roof][0]+' roof':'Open sky')+' · '+(t.item?furnishing[t.item][0]+' facing in from the '+compass[t.turn].toLowerCase():'No furniture')+'</p>'
   h+='<p>Reclaim the floor and its fittings. Shared walls stay with adjacent rooms. Step off this tile first.</p>'
   h+='<div class="choices">'+edit('remove','Reclaim '+id)+'</div>'
   h+='<p>Need more timber? Gather branches for 35 min outside, then saw the logs. Watch the cold.</p>'
   h+=button('deadwood','Gather 2 logs',false,near&&s.rest>12)+' '+button('page:carpentry','Carpentry')
  }
 }
 if(t)h+='<div class="roomGuide">'+button('track:room'+id,s.waypoint==='room'+id?'Clear guide':'Guide to '+id)+'</div>'
 return h+'</div></section>'
}
