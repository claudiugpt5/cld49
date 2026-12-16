import {enclosed} from './carpentry.mjs'
import {relays} from './valley.mjs'
export const newStory=()=>({chapter:0,reply:'',ending:'',quiet:false,visits:0,guestDay:0})
export const acts=[
 ['The spare key','Come home to Pine Pass'],
 ['Three knocks','Light the cabin hearth'],
 ['The missing bell','Find Mica by Mirror Lake'],
 ['Side B','Follow Mica to two caches'],
 ['An open channel','Repair a valley relay'],
 ['One more name','Bring a traveler to safety'],
 ['The roll call','Broadcast from Summit Base'],
 ['The last crossing','Relight the coastal beacon'],
 ['Room for one more','Finish the west room and come home']
]
export const finished=s=>s.story.chapter===acts.length
export function goal(s){
 const i=s.story.chapter,d=s.dog,c=s.coast,w=s.works
 const task=(ready,pin,hint,menu)=>({ready:!!ready,pin,hint,menu,title:acts[i]?.[1]||'Life in Pine Pass'})
 const pass=s.pos[0]<275,home=pass?'home':s.coast.aboard?'quay':s.coast.berth!=='quay'?s.coast.berth:'bluff'
 switch(i){
 case 0:return task(true,'home','The house key is still under the step.','')
 case 1:return task(s.fuel>0,home,'Take a log from a stack. Walk through the front door to the fireplace and add a log.','')
 case 2:return task(d.mode!=='lost',!pass?'bluff':s.bag.aid||s.bag.smoked?'dog':s.bench.aid?'home':'post','Take first aid from the cabin cupboard or the ranger post east of home. Find the orange collar by the lake. Open Mica in your pack if you are close.','dog')
 case 3:return task(d.found.length>=2,pass?'dog':'bluff','Pet Mica for trust 2. Outdoors, choose Search and follow her to a buried box. Repeat for a second box.','dog')
 case 4:case 6:{
  const missing=relays.filter(k=>!s.relays[k])
  const ready=i===4?missing.length<3:s.linked
  const pin=!pass?'bluff':!missing.length?'station':s.bag.kit?missing[0]:(s.bag.scrap||s.bench.scrap)&&(s.bag.wire||s.bench.wire)?'home':'rail'
  return task(ready,pin,missing.length?'Take wire and scrap at Freight Yard. Make relay kits at the cabin workbench. Tune each dial until the signal peaks. '+(3-missing.length)+' of 3 online.':'Reach Summit Base and send the broadcast.','plans')
 }
 case 5:return task(s.patrol.completed>0,!pass?'bluff':s.patrol.deadline?'dog':'home','Use the rescue radio outdoors. Complete a regular call or help Nell in Storm Watch. Take a log and the requested supplies.','dispatch')
 case 7:{
  const island=['ribs','net','bell'].find(id=>!c.found.includes(id))
  const pin=pass?'lift':!island&&c.berth==='quay'&&!c.aboard?'tower':!c.aboard&&island===c.berth?'box'+island:!c.aboard?c.berth:island||'quay'
  return task(c.lit,pin,'Take Pine lift to Lantern Quay. Sail to Whaleback, Salt House and Bell Rock. Collect the three prisms and align their inscriptions at the lighthouse.','coast')
 }
 case 8:return task(enclosed(w.wing)&&Math.hypot(s.pos[0],s.pos[2]+2)<9,home,'Return by Bluff lift. At home, saw boards from logs. Fit the west floor, three walls and roof. Come back to the cabin for the final tape.','carpentry')
 default:return task(false,home,'Your story continues. Build, sail, survey the peaks and answer calls. Visit the new room for notes from travelers.','carpentry')
 }
}
export const choices={
 4:[['share','Broadcast Mum’s tape'],['keep','Answer in my own voice']],
 8:[['haven','Open a refuge'],['studio','Open a radio room']]
}
export function complete(s,id,answer=''){
 if(id!==s.story.chapter||!goal(s).ready||!s.health)return false
 if(choices[id]&&!choices[id].some(([key])=>key===answer))return false
 if(id===4)s.story.reply=answer
 if(id===8){s.story.ending=answer;s.story.guestDay=Math.floor(s.min/1440)}
 s.story.chapter++
 // These gifts are delivered once, even when the tape is replayed later.
 if(id===1){s.bench.aid=(s.bench.aid||0)+1;s.bench.log=(s.bench.log||0)+2}
 if(id===3){s.bench.scrap=(s.bench.scrap||0)+3;s.bench.wire=(s.bench.wire||0)+3}
 if(id===4&&answer==='share')s.bench.ration=(s.bench.ration||0)+2
 if(id===4&&answer==='keep')s.works.boards+=4
 if(id===5){s.bench.beans=(s.bench.beans||0)+3;s.bench.water=(s.bench.water||0)+3}
 if(id===7)s.works.boards+=6
 if(s.waypoint==='story')s.waypoint=''
 return true
}
export function validStory(a){
 const int=n=>Number.isSafeInteger(n)&&n>=0
 return !!a&&int(a.chapter)&&a.chapter<=acts.length&&int(a.visits)&&int(a.guestDay)&&typeof a.quiet==='boolean'&&
  (a.chapter>4?['keep','share'].includes(a.reply):a.reply==='')&&(a.chapter>8?['haven','studio'].includes(a.ending):a.ending==='')
}
export const pages=[
 'I slept eleven hours. It was still snowing when I woke up. Somebody had dried my socks. — Fen',
 'We could hear your three notes all the way out on Bell Rock. My little girl whistles them now. — Ada',
 'I found June’s pencil behind the shelf. It still has all her bite marks. I left it there. — Sol',
 'Mica followed us down to the fork. Then she turned around, quite certain you were home. — Nell',
 'Mum and I got here before dark this time. I put another chair at the table. — Pip'
]
export function guest(s){
 const day=Math.floor(s.min/1440)
 if(!finished(s)||day<=s.story.guestDay||!enclosed(s.works.wing)||Math.hypot(s.pos[0]+6,s.pos[2]+2)>2.1)return false
 const item=s.story.ending==='haven'?'meal':'wire'
 s.story.guestDay=day;s.story.visits++
 s.bench[item]=(s.bench[item]||0)+1
 return true
}
// Each line is a moving, in-engine shot. A recorded voice is subtitled in amber.
export function script(i,s){
 const shared=s.story.reply==='share'
 const rescued=s.patrol.lastWatch==='escort'?'You slowed down for me. I noticed.':s.patrol.lastWatch==='camp'?'You kept talking until the helicopter came.':'I thought you’d stop looking after the first hour.'
 return [
  [
   ['pass','Robin','The last time Mum called, I let it ring. I was on a bus. I could have got off.'],
   ['porch','Robin','She died in October. Today I came to empty her house before the road closes.'],
   ['tape','Robin','On the workbench, a cassette in her handwriting. “Robin. Light the stove first.”'],
   ['hearth','Robin','There’s a little drawing of a kettle. As if I’d forgotten how.']
  ],[
   ['kettle','June · Tape 01','Three knocks for the lid, two for the spoon. Remember how you made the kettle sing?'],
   ['tape','June · Tape 01','You left your red scarf here. Mica stole it again. I’ve put the spare first aid in the cupboard.'],
   ['dog','Robin','Her bowl is full. Her lead is snapped. Somewhere down by the lake a bell rings twice.']
  ],[
   ['dog','Robin','Easy, girl. That’s my scarf. You can keep it.'],
   ['tag','Robin','Under the buckle is a brass tag. Two tiny crosses scratched into a map of the pass.'],
   ['trail','June · Field lesson','Let her choose the path. If she looks back, she’s just checking you’re still there.']
  ],[
   ['cache','Robin','Two boxes. In one, repair kits in pieces. In the other, a tape with my name on both sides.'],
   ['tape','Robin · Aged seven','Pine Pass calling anybody. Does anybody know where my mum is?'],
   ['pass','June · Side B','Right here, love. See that needle move? Hold the button while you talk. Let go to hear the answer.'],
   ['relay','Robin','I used to hold it down for minutes. All that time she was answering.']
  ],[
   ['relay','Unknown station','Pine Pass? June? We heard the carrier come up. We’ve been calling you since October.'],
   ['tape','Robin','For a second, I want to be seven again. I could put her on the air one last time.'],
   ['pass','Unknown station','There’s somebody missing on the trail. Please, if anyone can hear this…']
  ],[
   ['rescue','Traveler · Radio',rescued],
   ['porch','Traveler · Radio',shared?'I knew that voice. Your mum read us the names every winter. I sent food for the next search.':'You sound like her when you’re frightened. Your mum used to read us the names every winter.'],
   ['tape','Robin','I remember the list by the stove. She crossed out each name when they got home.'],
   ['ridge','Traveler · Radio','The last sheet’s at Summit Base. Get all three relays working and we can read it together.']
  ],[
   ['ridge','Summit Base','Birch Garage, two home. Freight Yard, four. Elk Lookout, all accounted for.'],
   ['tape','Robin','The last line is blank. Just a little drawing of a kettle.'],
   ['coast','Sol · Lighthouse keeper','She left one final reel here. The light went out and the supply boat took the lenses to pieces.'],
   ['tower','Sol · Lighthouse keeper','Bring back all three colors. I’ll put the reel on when the light reaches the bay.']
  ],[
   ['tower','June · Last reel','Robin, they say my hands will get worse. I’m recording this now while I can still work the buttons.'],
   ['coast','June · Last reel','That last line is for you. Every year you asked why I left it empty.'],
   ['pass','June · Last reel','I liked hearing you say it yourself. Even when you only came for a night.'],
   ['porch','Sol · Radio','I sent six boards up on the lift. She wanted a room out west, where you could see people coming.']
  ],[
   ['wing','Robin','There’s a knock against the wall. A branch. For half a second I’m seven again.'],
   ['tape','Robin','I put down the last box I packed in October. I press the button.'],
   ['porch','Robin · Live','Pine Pass, this is Robin. You can cross my name off now. I’m home.'],
   ['kettle','Robin','Three knocks for the lid. Two for the spoon. I let go.'],
   ['pass','The valley',shared?'We hear you, Robin. We heard you both.':'We hear you, Robin. Loud and clear.'],
   ['wing','Robin','I leave the key under the step. There’s room now.']
  ]
 ][i]
}
export function coda(s,answer){
 return answer==='haven'?
 [['wing','Robin','There’s a clean blanket on the spare bed. Write your name when you come in.'],['arrival','Mica’s bell','Two little rings. Then three knocks at the door.']]:
 [['wing','Robin','There’s a tape in the machine. Leave a message for someone who’s still on the road.'],['coast','A child · Channel 37','Pine Pass calling anybody. Can you hear my kettle?']]
}
