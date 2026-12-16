// North lot. All heights meet the original 19 cm cabin floor.
// Each grid boundary lives once so adjoining rooms share walls and costs.
const {abs,max,min,hypot,floor}=Math
export const compass=['North','East','South','West']
export const step=[[0,-1],[1,0],[0,1],[-1,0]]
export const finishes={pine:['Pine',1],glass:['Window',2],door:['Door',2],open:['Open door',2],arch:['Arch',1]}
export const furnishing={
 bed:['Bunk',2,'Sleep'],chest:['Trunk',2,'Cabin storage'],desk:['Desk',2,'Story journal'],
 stove:['Iron stove',3,'Tend stove'],chair:['Armchair',2,'Rest 15 min'],shelf:['Bookshelf',2,'Field journal']
}
export const roofs={snow:['Snow cap',1],copper:['Copper',2]}
export const grid={}
const coord=(x,z)=>x+'_'+z
const byPos={}
for(let j=0;j<5;j++)for(let i=0;i<6;i++){
 const id='ABCDEF'[i]+(j+1),x=2*i-11,z=2*j-11
 const base=x>=-3&&z>=-7?'cabin':z===-3&&x>=-7?'wing':''
 grid[id]={x,z,id,base}
 byPos[coord(x,z)]=grid[id]
}
export const newPlan=()=>({tiles:{},walls:{}})
export function square(x,z){
 if(x< -12||x>=0||z< -12||z>= -2)return
 return byPos[coord(2*floor(x/2)+1,2*floor(z/2)+1)]
}
export function side(q,d){
 const [dx,dz]=step[d],x=q.x+dx,z=q.z+dz
 const near=byPos[coord(x+dx,z+dz)]
 return {x,z,key:coord(x,z),axis:d%2,near,base:near?.base||''}
}
export function roomAt(w,x,z){
 const q=square(x,z)
 return q&&w.plan?.tiles[q.id]?q:null
}
export function overlap(w,x,z,r=0){
 if(!w.plan||x< -12-r||x>r||z< -12-r||z> -2+r)return false
 return Object.keys(w.plan.tiles).some(id=>abs(grid[id].x-x)<1+r&&abs(grid[id].z-z)<1+r)
}
export function fixture(q,t){
 const [dx,dz]=step[t.turn]
 return {x:q.x+.57*dx,z:q.z+.57*dz}
}
const edgePositions=new Map()
function wallCoordinates(key){
 if(!edgePositions.has(key))edgePositions.set(key,key.split('_').map(Number))
 return edgePositions.get(key)
}
export function wallGap(key,x,z){
 const [u,v]=wallCoordinates(key)
 const a=abs(x-u),b=abs(z-v)
 return abs(u%2)?{along:a,across:b}:{along:b,across:a}
}
function furnitureHits(q,t,x,z){
 if(!t.item)return false
 const f=fixture(q,t),a=abs(x-f.x),b=abs(z-f.z)
 return (t.turn%2?b:a)<(t.item==='bed'?.94:.72)&&(t.turn%2?a:b)<(t.item==='bed'?.55:.46)
}
export function roomBlocked(w,x,z,ride=false){
 if(!w.plan||x< -13||x>1||z< -13||z> -1)return false
 if(ride)return overlap(w,x,z,.59)
 const {tiles,walls}=w.plan
 for(const key in walls){
  const {along,across}=wallGap(key,x,z)
  if(across>=.27||along>1.18)continue
  if(along<.57&&['arch','open'].includes(walls[key]))continue
  return true
 }
 const q=roomAt(w,x,z)
 if(q&&furnitureHits(q,tiles[q.id],x,z))return true
 if(tiles.D4&&!w.wing.roof&&abs(x+5)<1.17&&abs(z+4)<.28)return true
 if(tiles.C4&&abs(x+7)<1.17&&abs(z+4)<.28)return true
 if(tiles.B5&&abs(x+8)<.28&&abs(z+3)<1.17)return true
 return false
}
// Flood across internal openings. Closed doors separate air volumes but
// count as exits when checking that a design cannot trap its occupants.
function flood(plan,start,wing,escape=false){
 const seen=new Set([start])
 let outside=false,linked=false,covered=true,until=0
 for(const id of seen){
  const q=grid[id],tile=plan.tiles[id]
  if(!tile.roof)covered=false
  until=max(until,tile.until)
  for(let d=0;d<4;d++){
   const a=side(q,d),style=plan.walls[a.key]
   if(escape){
    const neighbour=plan.tiles[a.near?.id]
    if(tile.item&&tile.turn===d||neighbour?.item&&neighbour.turn===(d+2)%4)continue
   }
   if(a.base){
    if(id==='D4'&&d===2&&wing)linked=true
    continue
   }
   if(style&&style!=='arch'&&style!=='open'&&!(escape&&style==='door'))continue
   if(a.near&&plan.tiles[a.near.id])seen.add(a.near.id)
   else outside=true
  }
 }
 return {seen,covered,sealed:covered&&!outside,linked,until,outside}
}
export function climate(w,id){
 if(!w.plan?.tiles[id])return null
 return flood(w.plan,id,!!w.wing.roof)
}
export function localHeat(air,s){
 if(!air?.sealed)return null
 if(air.until>s.min)return max(16,air.linked?s.room:0)
 return air.linked?s.room:max(-4,2+Math.min(0,s.room*.35))
}
export function access(plan,wing){
 const seen=new Set()
 for(const id in plan.tiles){
  if(seen.has(id))continue
  const area=flood(plan,id,wing,true)
  if(!area.outside&&!area.linked)return 'Leave a door or opening for '+id
  for(const key of area.seen)seen.add(key)
 }
 return ''
}
export function validPlan(plan,wing){
 const dict=v=>!!v&&typeof v==='object'&&!Array.isArray(v)
 if(!dict(plan)||!dict(plan.tiles)||!dict(plan.walls))return false
 const edges=new Set()
 for(const [id,t] of Object.entries(plan.tiles)){
  if(!Object.hasOwn(grid,id)||grid[id].base||!dict(t)||!['',...Object.keys(roofs)].includes(t.roof)||
   !['',...Object.keys(furnishing)].includes(t.item)||![0,1,2,3].includes(t.turn)||
   typeof t.rug!=='boolean'||typeof t.light!=='boolean'||!Number.isFinite(t.until)||t.until<0||
   t.until>0&&t.item!=='stove'||!t.roof&&t.light)return false
  for(let d=0;d<4;d++){
   const a=side(grid[id],d)
   if(!a.base)edges.add(a.key)
  }
  if(conflict(plan,id))return false
 }
 return Object.entries(plan.walls).every(([k,v])=>edges.has(k)&&Object.hasOwn(finishes,v))&&!access(plan,wing)
}
function conflict(plan,id){
 const t=plan.tiles[id]
 if(!t.item)return false
 const a=side(grid[id],t.turn)
 return ['door','open','arch'].includes(plan.walls[a.key])||id==='D4'&&t.turn===2
}
export function invested(plan){
 let cost=0
 for(const v of Object.values(plan.tiles))cost+=1+(roofs[v.roof]?.[1]||0)+(furnishing[v.item]?.[1]||0)+Number(v.light)+Number(v.rug)
 for(const style of Object.values(plan.walls))cost+=finishes[style][1]
 return cost
}
function blockedSite(s,q){
 const near=(v,r)=>abs(q.x-v.x)<1+r&&abs(q.z-v.z)<1+r
 if(s.works.parts.some(b=>near(b,1.08)))return 'Reclaim nearby yard pieces first'
 if(s.yard.some(b=>near(b,1.3))||s.fires.some(b=>near(b,1.6))||near(s.sled,1.45))return 'Move equipment, camps or the sled first'
 if(Object.keys(s.works.snow).some(k=>{const [x,z]=k.split('_').map(Number);return near({x,z},.5)}))return 'Level the shoveled snow first'
 return ''
}
export function quote(s,id,op,value='',turn=0){
 const q=grid[id],w=s.works
 if(!Object.hasOwn(grid,id)||q.base||![0,1,2,3].includes(turn))return {error:'Choose a plot'}
 if(s.riding||s.coast.ride||s.coast.aboard||s.coast.deck||hypot(s.pos[0],s.pos[2])>24)return {error:'Return home on foot'}
 const current=w.plan,old=current.tiles[id]
 const plan={tiles:{...current.tiles},walls:{...current.walls}}
 const {tiles,walls}=plan
 const a=side(q,turn)
 const occupants=[{x:s.pos[0],z:s.pos[2]},s.dog,...s.placed]
 const touches=v=>abs(v.x-q.x)<1.19&&abs(v.z-q.z)<1.19
 const t=tiles[id]=old?{...old}:{roof:'',item:'',turn:0,light:false,rug:false,until:0}
 let minutes=3
 if(op==='floor'||op==='nook'){
  if(old)return {error:'Already built'}
  const error=blockedSite(s,q)
  if(error)return {error}
  if(occupants.some(touches))return {error:'Clear this square first'}
  if(op==='nook'){
   if(id!=='D4'||walls['-5_-6']||walls['-6_-5'])return {error:'D4 needs clear edges'}
   t.roof='snow';t.rug=true;t.light=true
   walls['-5_-6']='door';walls['-6_-5']='glass';minutes=18
  }
 }else if(!old)return {error:'Lay a floor first'}
 else if(op==='wall'){
  if(a.base)return {error:'Original cabin boundary'}
  if(value!==''&&(!Object.hasOwn(finishes,value)||value==='open'))return {error:'Unknown wall'}
  if((walls[a.key]||'')===value||value==='door'&&walls[a.key]==='open')return {error:'Already fitted'}
  if(occupants.some(v=>{const g=wallGap(a.key,v.x,v.z);return g.along<1.23&&g.across<.4}))return {error:'Clear the wall line first'}
  if(value)walls[a.key]=value
  else delete walls[a.key]
 }else if(op==='roof'&&(value===''||Object.hasOwn(roofs,value))){
  if(t.roof===value)return {error:'Already fitted'}
  t.roof=value
  if(!value)t.light=false
 }else if(op==='item'&&(value===''||Object.hasOwn(furnishing,value))){
  if(t.item===value&&(!value||t.turn===turn))return {error:'Already fitted'}
  if(t.until>s.min)return {error:'Let the stove cool first'}
  t.item=value;t.turn=turn;t.until=0
  if(occupants.some(v=>furnitureHits(q,t,v.x,v.z)))return {error:'Clear the furniture position first'}
 }else if(op==='rug'||op==='light'){
  if(op==='light'&&!t.roof)return {error:'Add a roof to hang a lamp'}
  t[op]=!t[op]
 }else if(op==='remove'){
  if(t.until>s.min)return {error:'Let the stove cool first'}
  if(occupants.some(touches))return {error:'Step away and pick up loose items first'}
  delete tiles[id]
  for(let d=0;d<4;d++){
   const edge=side(q,d)
   if(!tiles[edge.near?.id])delete walls[edge.key]
  }
 }else return {error:'Unknown edit'}
 if(Object.keys(tiles).some(k=>conflict(plan,k)))return {error:'Choose a side away from the doorway'}
 const error=access(plan,w.wing.roof)
 if(error)return {error}
 const cost=invested(plan)-invested(current)
 if(cost>w.boards)return {cost,error:'Saw '+(cost-w.boards)+' more board'+(cost-w.boards===1?'':'s')}
 return {plan,cost,minutes}
}
export function renovate(s,...args){
 const change=quote(s,...args)
 if(change.error)return change
 s.works.boards-=change.cost
 s.works.plan=change.plan
 return change
}
export function slideDoor(s,key){
 const walls=s.works.plan.walls
 if(s.riding||s.coast.ride||s.coast.aboard||s.coast.deck||!['door','open'].includes(walls[key]))return false
 const g=wallGap(key,s.pos[0],s.pos[2])
 if(g.along>1.15||g.across>1.8)return false
 if(walls[key]==='open'&&[{x:s.pos[0],z:s.pos[2]},s.dog,...s.placed].some(v=>{
  const a=wallGap(key,v.x,v.z)
  return a.along<1.1&&a.across<.38
 }))return false
 walls[key]=walls[key]==='door'?'open':'door'
 return true
}
export function stoke(s,id){
 const t=s.works.plan.tiles[id]
 if(t?.item!=='stove'||roomAt(s.works,s.pos[0],s.pos[2])?.id!==id||t.until>s.min+360||!s.bag.log)return false
 s.bag.log--;t.until=max(s.min,t.until)+180
 return true
}

export function destination(plan,id){
 const q=grid[id]
 if(!plan.tiles[id]||!Object.hasOwn(grid,id))return
 const target={name:'North rooms · '+id,x:q.x,z:q.z,note:'Floor plan'}
 for(let d=0;d<4;d++){
  const a=side(q,d)
  if(!plan.tiles[a.near?.id]&&['door','open','arch'].includes(plan.walls[a.key])){
   return {...target,x:a.x+step[d][0],z:a.z+step[d][1],name:id+' entrance'}
  }
 }
 return target
}
