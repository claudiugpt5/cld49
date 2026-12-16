import {validStory} from './story.mjs'
import {validateWorks} from './carpentry.mjs'
import {upgrade,items,fresh} from './survival.mjs'
import {designs} from './homestead.mjs'
import {outer} from './valley.mjs'
import {ports,islands} from './coast.mjs'

const record=v=>v!==null&&typeof v==='object'&&!Array.isArray(v)
const finite=Number.isFinite
const uint=n=>Number.isSafeInteger(n)&&n>=0
const point=q=>record(q)&&finite(q.x)&&finite(q.z)&&Math.abs(q.x)<600&&Math.abs(q.z)<400
function check(value){
 if(!value)throw Error('Invalid Whiteout save')
}
function safeTree(v,depth=0){
 check(depth<12)
 if(typeof v==='number')check(finite(v)&&Math.abs(v)<1e10)
 if(typeof v==='string')check(/^[a-zA-Z0-9_. -]{0,100}$/.test(v)||/^data:image\/jpeg;base64,[a-zA-Z0-9+/=]+$/.test(v))
 if(v&&typeof v==='object'){
  for(const [key,value] of Object.entries(v)){
   check(/^[A-Za-z0-9_-]{1,60}$/.test(key)&&!Object.hasOwn(Object.prototype,key)&&key!=='prototype')
   safeTree(value,depth+1)
  }
 }
}
function shape(actual,base){
 for(const [key,value] of Object.entries(base)){
  const a=actual[key]
  if(value===null)continue
  if(Array.isArray(value))check(Array.isArray(a))
  else if(record(value))check(record(a))
  else check(typeof a===typeof value)
 }
}
export function exportSave(s){
 return JSON.stringify({game:'Whiteout',format:1,exported:new Date().toISOString(),state:s})
}
// Validate imported data separately from the trusted browser checkpoint loader.
export function readSave(text){
 check(text.length<=8*1024*1024)
 const file=JSON.parse(text)
 check(file?.game==='Whiteout'&&file.format===1&&typeof file.exported==='string'&&finite(Date.parse(file.exported)))
 const raw=file.state
 safeTree(raw)
 check(record(raw)&&record(raw.bag)&&record(raw.settings)&&record(raw.bench)&&raw.min>=0)
 for(const key of ['health','warmth','food','water','wet','rest'])check(finite(raw[key])&&raw[key]>=0&&raw[key]<=100)
 const s=upgrade(raw),base=fresh()
 check(s)
 shape(s,base)
 check(validStory(s.story)&&validateWorks(s.works))
 check(!s.story.ending||s.works.wing.roof)
 for(const k of ['story','works','winter'])if(k in raw)check(record(raw[k]))
 for(const key of ['dog','settings','patrol','power','coast','sled','traverse','condition']){
  if(key in raw)check(record(raw[key]))
  shape(s[key],base[key])
 }
 shape(s.coast.boat,base.coast.boat)
 check(s.pos.every(finite)&&point({x:s.pos[0],z:s.pos[2]})&&s.wolf.length===2&&s.wolf.every(finite))
 check(typeof s.settings.steady==='boolean')
 check([0,1,2].includes(s.settings.quality)&&s.settings.sensitivity>=.4&&s.settings.sensitivity<=2)
 const inventory=v=>record(v)&&Object.entries(v).every(([k,n])=>Object.hasOwn(items,k)&&uint(n))
 check(['bag','bench','post','camp',...Object.keys(outer)].every(k=>inventory(s[k])))
 check(s.buried.length===6&&s.buried.every(inventory))
 check(s.fires.length<=5&&s.fires.every(f=>point(f)&&finite(f.until)))
 check(s.placed.length<=64&&s.placed.every(o=>point(o)&&finite(o.y)&&finite(o.a)&&Object.hasOwn(items,o.id)))
 check(s.yard.length<=10&&s.yard.every(o=>point(o)&&finite(o.a)&&Object.hasOwn(designs,o.key)))
 check(s.crop===null||(['berry','herbs'].includes(s.crop.id)&&finite(s.crop.water)&&finite(s.crop.growth)))
 check(s.pot===null||(Object.hasOwn(items,s.pot.id)&&finite(s.pot.left)))
 for(const v of Object.values(s.album))check(record(v)&&finite(v.distance)&&finite(v.day)&&typeof v.url==='string'&&v.url.startsWith('data:image/jpeg;base64,'))
 const {dog:d,coast:c,patrol:m}=s,w=m.watch
 check(point(c.boat)&&Object.hasOwn(ports,c.berth)&&c.rings.length===3&&c.rings.every(n=>uint(n)&&n<4))
 check(c.found.every(k=>islands.includes(k))&&[-1,0,1].includes(c.ride))
 check(['lost','follow','stay','home','search'].includes(d.mode)&&point(d)&&point(s.sled))
 check(d.found.every(n=>uint(n)&&n<6)&&new Set(d.found).size===d.found.length)
 check(d.mode!=='search'||(d.trail===-2&&m.deadline>s.min)||(uint(d.trail)&&d.trail<6))
 check(uint(m.index)&&uint(m.completed)&&uint(m.attempts)&&['','cold','expired','camp','escort'].includes(m.lastWatch))
 if(w!==null){
  check(point(w)&&w.name==='Nell'&&w.region==='Fog Point'&&['trail','found','escort','camp','safe'].includes(w.phase))
  check([0,1,2].includes(w.clue)&&uint(w.route)&&w.route<6&&typeof w.fed==='boolean')
  check(['warmth','cover','end','tended','stride','heading'].every(k=>finite(w[k])))
  check(w.phase==='safe'?m.pickup>s.min&&m.deadline===0:m.deadline>s.min&&m.pickup===0)
 }
 return {state:s,date:new Date(file.exported)}
}
