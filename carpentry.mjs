import {newPlan,validPlan,overlap} from './rooms.mjs'
// The west wall opens onto a 4 m room. Outside pieces snap to 2 m grid edges.
export const newWorks=()=>({plan:newPlan(),boards:0,wing:{},parts:[],snow:{},load:0,shovel:false})
export const pieces={
 fence:['Rail fence',1],gate:['Swing gate',2],wall:['Log wall',2],window:['Window wall',3],
 arch:['Door frame',2],bench:['Garden seat',2],lamp:['Path light',2],walk:['Boardwalk',1]
}
export const roomParts={floor:['Raised floor',4],north:['North wall',2],west:['West wall',2],south:['South wall',2],roof:['Snow roof',4],cot:['Spare bunk',2],desk:['Writing desk',2]}
export const sideNames=['north','west','south']
export const enclosed=w=>!!(w.floor&&w.north&&w.west&&w.south&&w.roof)
export const inWing=(s,x,z)=>!!s.works.wing.floor&&x<=-4&&x>-8&&z<0&&z>-4
export const reserved=(x,z,r=0)=>x>=-8.3-r&&x<=-3.85+r&&z>=-4.3-r&&z<=.25+r
export function mill(s){
 const stock=s.bag.log?s.bag:s.bench
 if(!stock.log)return false
 stock.log--;s.works.boards+=4;return true
}
export function wingBlock(s,id,style='solid'){
 const w=s.works.wing
 if(!Object.hasOwn(roomParts,id)||w[id]===style||w[id]===true)return 'Already fitted'
 if(id!=='floor'&&!w.floor)return 'Lay the floor first'
 if(id==='floor'){
  if(s.yard.some(b=>reserved(b.x,b.z,1.3))||s.placed.some(b=>reserved(b.x,b.z,.4))||s.fires.some(b=>reserved(b.x,b.z,1))||reserved(s.sled.x,s.sled.z,1.5))return 'Clear the west side of the cabin first'
  if(reserved(s.pos[0],s.pos[2])&&s.pos[0]<-4)return 'Step off the building site'
 }
 if(sideNames.includes(id)&&!['solid','glass'].includes(style))return 'Choose a wall finish'
 if(id==='roof'&&!sideNames.every(v=>w[v]))return 'Fit three walls first'
 if(['cot','desk'].includes(id)&&!enclosed(w))return 'Finish the room first'
 if(id!=='floor'&&inWing(s,s.pos[0],s.pos[2]))return 'Step into the old cabin or outside first'
 if(id!=='floor'&&(s.placed.some(v=>inWing(s,v.x,v.z))||s.fires.some(v=>reserved(v.x,v.z))))return 'Move loose items and camps first'
 if(!w[id]&&s.works.boards<roomParts[id][1])return 'Saw more boards first'
 return ''
}
export function extend(s,id,style='solid'){
 if(wingBlock(s,id,style))return false
 const w=s.works.wing
 if(!w[id])s.works.boards-=roomParts[id][1]
 w[id]=sideNames.includes(id)?style:true
 return true
}
export function roomCollision(s,x,z,ride){
 const w=s.works.wing
 if(!w.floor)return false
 if(ride&&reserved(x,z,.6))return true
 if(x>-8.27&&x<-3.8){
  if(w.north&&!(s.works.plan?.tiles.D4&&w.roof&&Math.abs(x+5)<.59)&&Math.abs(z+4)<.29||w.south&&Math.abs(z)<.29)return true
  if(w.west&&Math.abs(x+8)<.29&&z> -4.25&&z<.25)return true
  if(w.cot&&x< -6.42&&z< -1.32&&z> -4)return true
  if(w.desk&&x< -4.65&&x> -7.01&&z> -1.12&&z<0)return true
 }
 return false
}
export function snap(key,x,z,quarter=0){
 const axis=quarter%2,cell=['bench','lamp','walk'].includes(key)
 const i=cell||!axis?1:0,j=cell||axis?1:0
 return {key,x:2*Math.round((x-i)/2)+i,z:2*Math.round((z-j)/2)+j,turn:quarter%4,open:false}
}
export function distanceTo(b,x,z){
 const dx=Math.abs(b.x-x),dz=Math.abs(b.z-z)
 const along=b.turn%2?dz:dx,across=b.turn%2?dx:dz
 if(b.key==='lamp')return Math.hypot(dx,dz)
 if(b.key==='bench')return Math.hypot(Math.max(0,along-.69),Math.max(0,across-.21))
 if(b.key==='walk')return Math.hypot(Math.max(0,dx-.88),Math.max(0,dz-.88))
 return Math.hypot(Math.max(0,along-1),across)
}
export function blockedBy(b,x,z,ride=false){
 if(b.key==='walk')return false
 if(b.key==='arch'||b.open){
  const u=b.turn%2?Math.abs(z-b.z):Math.abs(x-b.x)
  if(u<(ride?.41:.66))return false
 }
 return distanceTo(b,x,z)<(ride?.61:.3)
}
export function siteError(s,b){
 if(!Object.hasOwn(pieces,b.key))return 'Choose a plan'
 if(overlap(s.works,b.x,b.z,1.08))return 'Leave space for the north rooms'
 if(s.works.parts.length>=160)return 'Dismantle a piece first'
 if(s.works.boards<pieces[b.key][1])return 'Saw more boards first'
 if(Math.hypot(b.x,b.z)>22||Math.hypot(b.x+25,b.z+10)<10)return 'Build on land within 22 m of home'
 if(reserved(b.x,b.z,1)||Math.abs(b.x)<5.35&&b.z>-9.35&&b.z<3.12)return 'Leave room for the cabin'
 if(Math.abs(b.x)<1.9&&b.z<6&&b.z>0)return 'Keep the steps clear'
 if(s.works.parts.some(v=>v.x===b.x&&v.z===b.z))return 'Already occupied'
 if(distanceTo(b,s.pos[0],s.pos[2])<.64)return 'Step back'
 if(distanceTo(b,s.sled.x,s.sled.z)<1.7||s.yard.some(v=>distanceTo(b,v.x,v.z)<1.28)||
    s.fires.some(v=>distanceTo(b,v.x,v.z)<1.12)||s.placed.some(v=>distanceTo(b,v.x,v.z)<.43))return 'Clear this space first'
 if(Math.hypot(b.x+14,b.z-7)<2)return 'Leave the cache clear'
 return ''
}
export function construct(s,b){
 if(siteError(s,b))return false
 s.works.boards-=pieces[b.key][1]
 s.works.parts.push({...b})
 return true
}
export function reclaim(s,i){
 const b=s.works.parts[i]
 if(!b)return false
 s.works.boards+=pieces[b.key][1]
 s.works.parts.splice(i,1)
 return true
}
export function snowError(s,x,z,drop){
 const w=s.works,k=x+'_'+z,h=w.snow[k]||0
 if(!w.shovel)return 'Craft the shovel first'
 if(!Number.isInteger(x)||!Number.isInteger(z)||Math.hypot(x,z)>24||Math.hypot(x+25,z+10)<9)return 'Work on snow within 24 m of home'
 if(overlap(w,x,z,.5))return 'Clear the north rooms first'
 if(reserved(x,z,1)||Math.abs(x)<5.1&&z<3&&z> -9)return 'Keep the cabin clear'
 if(w.parts.some(b=>distanceTo(b,x,z)<.89)||s.yard.some(v=>Math.hypot(v.x-x,v.z-z)<1.65)||s.fires.some(v=>Math.hypot(v.x-x,v.z-z)<1.5)||Math.hypot(s.sled.x-x,s.sled.z-z)<1.8)return 'Find open snow'
 if(!h&&Object.keys(w.snow).length>=512)return 'Fill an old hollow first'
 return drop?!w.load?'Scoop some snow first':h>=5?'Bank is high enough':'':w.load>=6?'Empty the shovel first':h<=-2?'Packed down to earth':''
}
export function shovel(s,x,z,drop){
 if(snowError(s,x,z,drop))return false
 const w=s.works,k=x+'_'+z,d=drop?1:-1
 w.load-=d
 w.snow[k]=(w.snow[k]||0)+d
 if(!w.snow[k])delete w.snow[k]
 return true
}
// Compact support prevents ridges where neighbouring edits meet.
export function depthAt(snow,x,z){
 const i=Math.floor(x),j=Math.floor(z),u=x-i,v=z-j
 const sample=(a,b)=>snow[a+'_'+b]||0
 return .17*((sample(i,j)*(1-u)+sample(i+1,j)*u)*(1-v)+(sample(i,j+1)*(1-u)+sample(i+1,j+1)*u)*v)
}
export function validateWorks(w){
 const nat=n=>Number.isSafeInteger(n)&&n>=0
 if(!w||typeof w!=='object'||Array.isArray(w)||!nat(w.boards)||!nat(w.load)||w.load>6||typeof w.shovel!=='boolean'||!Array.isArray(w.parts)||w.parts.length>160)return false
 if(!w.wing||!w.snow||[w.wing,w.snow].some(v=>typeof v!=='object'||Array.isArray(v)))return false
 if(!Object.entries(w.wing).every(([k,v])=>Object.hasOwn(roomParts,k)&&(sideNames.includes(k)?['solid','glass'].includes(v):v===true)))return false
 if(Object.keys(w.wing).length&&!w.wing.floor||w.wing.roof&&!enclosed(w.wing)||(w.wing.desk||w.wing.cot)&&!w.wing.roof)return false
 if(!validPlan(w.plan,!!w.wing.roof))return false
 const cells=new Set()
 for(const b of w.parts){
  if(!b||!Object.hasOwn(pieces,b.key)||!nat(b.turn)||b.turn>3||typeof b.open!=='boolean'||b.open&&b.key!=='gate')return false
  const p=snap(b.key,b.x,b.z,b.turn),id=b.x+'_'+b.z
  if(p.x!==b.x||p.z!==b.z||Math.hypot(b.x,b.z)>22||cells.has(id))return false
  cells.add(id)
 }
 return Object.keys(w.snow).length<=512&&Object.entries(w.snow).every(([k,v])=>/^-?\d{1,2}_-?\d{1,2}$/.test(k)&&Math.hypot(...k.split('_').map(Number))<=24&&Number.isInteger(v)&&v>=-2&&v<=5)
}

// Snow particles drift east. An upwind bank protects a person standing close
// to the leeward side, with a gradual falloff when walking away.
export function windbreak(w,x,z){
 if(Math.abs(x)>28||Math.abs(z)>26)return 0
 let shelter=0
 for(let i=1;i<=3;i++){
  const h=depthAt(w.snow,x-i,z)
  shelter=Math.max(shelter,(h-.22)*(1.12-.17*i))
 }
 return Math.min(.61,shelter)
}
