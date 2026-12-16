import {handleGrip} from './gloves.mjs'
import {ease} from './motion.mjs'
import {grid,fixture} from './rooms.mjs'
import * as T from './node_modules/three/build/three.module.js'
import {scene,ground,bark,openWing,terrainEdits} from './world.js'
import {weathered,textile} from './materials.js'
import {group,piece,rod,ball,cylinder} from './animation.js'
const {sin,cos,PI}=Math
const pine=0x9c613c,cedar=0x7d4227,iron=0x34444b,white=0xe6f3ff,amber=0xffc167
const block=new T.BoxGeometry()
const timber=weathered(new T.MeshLambertMaterial({map:bark}))
const pane=new T.MeshPhongMaterial({transparent:true,opacity:.23,depthWrite:false,shininess:84,specular:0x9bd8f3})
const plain=new T.MeshLambertMaterial(),lit=new T.MeshBasicMaterial()
const ok=new T.MeshBasicMaterial({transparent:true,opacity:.52,depthWrite:false})
const pose=new T.Object3D(),color=new T.Color()
// Bake stationary boards into a handful of batches. Gate leaves use independent pivots.
function batch(root,draw,ghost=false){
 const rows=new Map()
 function add(x,y,z,w,h,d,c,mat=timber,rot=0,yaw=0){
  if(ghost)mat=ok
  if(!rows.has(mat))rows.set(mat,[])
  pose.position.set(x,y,z);pose.scale.set(w,h,d);pose.rotation.set(0,yaw,rot,'YXZ')
  pose.updateMatrix()
  rows.get(mat).push([pose.matrix.clone(),ghost?0xffffff:c])
 }
 draw(add)
 for(const [mat,list] of rows){
  const mesh=new T.InstancedMesh(block,mat,list.length)
  list.forEach(([m,c],i)=>{mesh.setMatrixAt(i,m);mesh.setColorAt(i,color.set(c))})
  mesh.castShadow=!ghost&&mat!==lit&&mat!==pane;mesh.receiveShadow=!ghost
  root.add(mesh)
 }
}
function empty(root){
 root.traverse(o=>{if(o.isInstancedMesh)o.dispose()})
 root.clear()
}
function panel(add,span,style,clear=false){
 const frame=style==='arch',glass=style==='glass'||style==='window'
 for(let i=0;i<11;i++){
  const y=.12+i*.231,hue=i%3?pine:0xad7352
  if(frame&&i<10||glass&&i>=4&&i<9){
   const w=span*.5-(frame?.76:span*.31)
   for(const sign of [-1,1])add(sign*(span-w)*.5,y,0,w,.226,.155,hue)
  }else add(0,y,0,span,.226,.155,hue)
 }
 if(glass){
  add(0,1.51,0,span*.625,1.12,.05,clear?0x89b4c6:0xffcb81,clear?pane:lit)
  for(const x of [-.31,0,.31])add(x*span,1.51,0,.066,1.21,.163,cedar)
  for(const y of [.94,1.52,2.07])add(0,y,0,span*.66,.073,.198,cedar)
 }
 for(const sign of [-1,1])add(sign*(span/2-.06),1.25,0,.14,2.69,.2,cedar)
 add(0,2.6,0,span+.08,.14,.27,cedar)
 add(0,2.7,0,span+.09,.08,.28,white,plain)
}
function yardPiece(root,b,ghost){
 batch(root,add=>{
  switch(b.key){
  case 'gate':case 'fence':
   for(const sign of [-1,1]){
    add(sign*.94,.58,0,.134,1.56,.158,cedar)
    add(sign*.94,1.39,0,.174,.075,.194,white,plain)
   }
   if(b.key==='gate')break
   for(const y of [.55,1.09])add(0,y,0,1.9,.155,.11,pine)
   add(0,1.2,0,1.97,.081,.14,white,plain)
   add(0,.82,0,1.84,.086,.07,pine,timber,.309)
   break
  case 'lamp':
   add(0,.87,0,.13,1.96,.14,cedar)
   add(0,1.98,0,.23,.33,.23,amber,lit)
   for(const y of [1.8,2.16])add(0,y,0,.34,.06,.34,iron,plain)
   add(0,2.22,0,.34,.067,.34,white,plain)
   break
  case 'walk':
   for(let i=0;i<9;i++)add(0,.1,(i-4)*.22,1.92,.17,.209,i%2?pine:cedar)
   break
  case 'bench':
   for(const x of [-.63,.63]){
    add(x,.33,0,.16,.91,.26,cedar)
    add(x,.66,-.23,.12,.93,.12,cedar)
   }
   for(const z of [-.15,0,.15])add(0,.57,z,1.67,.1,.142,pine)
   add(0,.99,-.235,1.68,.22,.07,pine)
   break
  default:panel(add,2,b.key)
  }
 },ghost)
 if(b.key!=='gate')return
 const hinge=group(root,-.859,0,0)
 batch(hinge,add=>{
  for(let i=0;i<8;i++)add(.105+i*.211,.71,0,.183,.98,.08,pine)
  for(const y of [.35,1.06])add(.845,y,.06,1.68,.083,.045,iron,plain)
  add(.845,.69,.07,1.8,.087,.05,cedar,timber,.389)
  add(1.55,.88,.11,.21,.076,.057,amber,plain)
 },ghost)
 return hinge
}
function west(root,w,ending,portal){
 if(!w.floor)return
 batch(root,add=>{
  for(let j=0;j<20;j++)add(-6,.079,-3.9+j*.2,4.11,.22,.195,j%3?pine:cedar)
  for(const z of [-3.96,-.04])add(-6,-.19,z,4.09,.49,.18,cedar)
  add(-8,-.19,-2,.16,.49,4,cedar)
  for(const z of [-3.17,-1.33])add(-4,1.4,z,.47,2.62,.148,cedar)
  add(-4,2.55,-2.25,.47,.14,1.97,pine)
  if(w.roof)for(let j=0;j<19;j++){
   const z=-4.25+.25*j
   add(-6,2.974,z,4.64,.25,.248,cedar,timber,.087)
   add(-6,3.167,z,4.66,.155,.257,white,plain,.087)
  }
  if(w.cot||ending==='haven'){
   add(-7.18,.44,-2.71,1.12,.51,2.22,cedar)
   add(-7.18,.75,-2.71,1.1,.19,2.16,0x356167,plain)
   add(-7.18,.9,-3.47,.94,.13,.43,0xf6e6c6,plain)
   for(const z of [-2,-1.91])add(-7.18,.852,z,1.11,.03,.046,amber,plain)
  }
  if(w.desk||ending==='studio'){
   add(-5.77,.99,-.59,1.89,.12,.72,pine)
   for(const x of [-6.5,-5.04])for(const z of [-.84,-.35])add(x,.61,z,.1,.86,.1,cedar)
   add(-6.19,1.25,-.56,.64,.41,.29,iron,plain)
   add(-6.19,1.3,-.402,.46,.085,.023,amber,lit)
   add(-5.38,1.075,-.59,.48,.034,.39,0xe5cc9d,plain,0,.1)
  }
  if(w.roof){
   add(-6,2.64,-2,.03,.48,.03,iron,plain)
   add(-6,2.42,-2,.29,.26,.29,amber,lit)
   add(-6,2.58,-2,.55,.09,.55,iron,plain)
   add(-5.64,.2,-2.26,1.33,.012,1.74,0x942e1d,plain)
   for(const z of [-2.95,-1.57])add(-5.64,.209,z,1.28,.01,.04,0xfac687,plain)
  }
 })
 for(const [id,x,z,a] of [['west',-8,-2,PI/2],['north',-6,-4,0],['south',-6,0,0]]){
  if(!w[id])continue
  if(portal&&id==='north'){
   for(const [x,style] of [[-7,w[id]],[-5,'arch']]){
    const panelRoot=group(root,x,.19,-4)
    batch(panelRoot,a=>panel(a,2,style))
   }
   continue
  }
  const side=group(root,x,.19,z)
  side.rotation.y=a
  batch(side,add=>panel(add,4,w[id]))
 }
}
// Quarter turns are measured clockwise in the plan. Transform all stationary
// boards into the same few instanced draws, including the furniture.
function buildRooms(root,w){
 const {tiles,walls}=w.plan,doors=[],stoves=[]
 const slate=0x284654,copper=0xb36240,linen=0xf2dfa6
 batch(root,add=>{
  function at(x,y,z,turn=0){
   const angle=-turn*PI/2,c=cos(angle),s=sin(angle)
   return (u,v,r,W,H,D,hue,mat=timber,roll=0,yaw=0)=>
    add(x+c*u+s*r,y+v,z+c*r-s*u,W,H,D,hue,mat,roll,yaw+angle)
  }
  for(const [id,t] of Object.entries(tiles)){
   const q=grid[id],a=at(q.x,.19,q.z)
   for(let j=0;j<10;j++)a(0,-.091,j*.2-.9,2,.18,.196,[pine,0xac7248,0x966041][j%3])
   for(const sign of [-1,1]){
    a(sign*.926,-.22,0,.139,.45,2,cedar)
    a(0,-.22,sign*.925,1.87,.45,.137,cedar)
    if(t.roof)for(const z of [-.9,.9])a(sign*.9,1.26,z,.116,2.52,.116,cedar)
   }
   if(t.roof){
    a(0,2.68,0,2,.15,2,cedar)
    a(0,2.802,0,2,.103,2,t.roof==='copper'?copper:white,plain)
    for(let i=0;i<8;i++){
     a(0,2.59,-.875+i*.25,1.99,.048,.242,i%2?pine:0x9c603e)
     if(t.roof==='copper')a(-.875+i*.25,2.871,0,.033,.06,2,0x783c21,plain)
    }
    for(const z of [-.87,.87])a(0,2.492,z,2,.144,.139,cedar)
   }
   if(t.light){
    a(0,2.423,0,.027,.338,.027,iron,plain)
    a(0,2.249,0,.21,.23,.21,0xffd697,lit)
    for(const y of [2.13,2.38])a(0,y,0,.322,.036,.322,iron,plain)
   }
   if(t.rug){
    a(0,.01,0,1.48,.018,1.48,0x8d3c31,plain)
    for(const sign of [-1,1]){
     for(let j=0;j<13;j++)a((j-6)*.11,.015,sign*.77,.034,.01,.081,linen,plain)
     for(const z of [.54,.62])a(0,.021,z*sign,1.46,.008,.027,linen,plain)
    }
    a(0,.023,0,.58,.008,.58,linen,plain,0,PI/4)
    a(0,.029,0,.426,.006,.426,slate,plain,0,PI/4)
   }
   if(!t.item)continue
   const f=fixture(q,t),b=at(f.x,.19,f.z,t.turn)
   if(t.item==='bed'){
    b(0,.218,0,1.77,.38,.772,cedar)
    b(0,.47,0,1.72,.17,.742,0x395e66,plain)
    b(-.61,.598,0,.384,.11,.603,0xffe6bf,plain)
    for(let i=0;i<3;i++)b(.47+i*.079,.561,0,.043,.013,.73,linen,plain)
    for(const x of [-.847,.847])b(x,.38,-.015,.057,.69,.78,pine)
   }else if(t.item==='desk'){
    for(const x of [-.56,.56])for(const z of [-.21,.21])b(x,.417,z,.087,.8,.087,cedar)
    b(0,.821,0,1.34,.073,.614,pine)
    b(-.17,.865,.037,.48,.012,.327,linen,plain,0,-.15)
    for(let j=0;j<4;j++)b(-.175,.873,-.043+j*.037,.32,.003,.008,slate,plain,0,-.15)
    b(.4,.981,-.07,.23,.22,.209,iron,plain)
    b(.4,.994,.04,.173,.084,.013,amber,lit)
   }else if(t.item==='chest'){
    for(let j=0;j<4;j++)b(0,.117+.117*j,0,1.18,.112,.582,pine)
    b(0,.597,0,1.245,.113,.62,cedar)
    for(const x of [-.39,.39])b(x,.36,0,.06,.612,.633,iron,plain)
    b(0,.511,.331,.13,.166,.043,amber,plain)
   }else if(t.item==='chair'){
    b(0,.286,0,.87,.465,.692,cedar)
    b(0,.623,-.246,.94,1.04,.18,0x345557,plain)
    for(const x of [-.438,.438])b(x,.484,0,.139,.45,.7,pine)
    b(0,.526,.072,.77,.15,.519,0xb85c41,plain)
    b(-.107,.822,-.084,.421,.388,.133,linen,plain,-.14)
   }else if(t.item==='shelf'){
    for(const x of [-.586,.586])b(x,.946,0,.069,1.86,.404,cedar)
    for(let j=0;j<5;j++){
     b(0,.147+j*.426,0,1.22,.056,.39,pine)
     if(j===4)break
     for(let i=0;i<8;i++){
      const h=.231+.099*(.5+.5*cos(i*27+j*7))
      const x=-.473+.13*i
      b(x,.177+j*.426+h/2,.016,.115,h,.263,[0x73402b,0x415764,0xc49258,0x30493d][(i+j)%4],plain)
      b(x,.229+j*.426,.15,.109,.016,.01,linen,plain)
     }
    }
   }else if(t.item==='stove'){
    b(0,.057,0,.976,.068,.745,iron,plain)
    b(0,.498,0,.7,.76,.53,0x202c32,plain)
    b(0,.93,0,.821,.11,.628,iron,plain)
    b(0,.512,.275,.56,.451,.054,0x895739,plain)
    b(0,.505,.313,.44,.341,.036,0x191e20,plain)
    b(0,2.166,-.089,.172,2.49,.172,iron,plain)
    b(0,3.407,-.089,.31,.066,.31,iron,plain)
    stoves.push({f,t})
   }
  }
  for(const [key,style] of Object.entries(walls)){
   const [x,z]=key.split('_').map(Number),turn=x%2?0:1
   const isDoor=style==='door'||style==='open'
   panel(at(x,.19,z,turn),2,isDoor?'arch':style,true)
  }
  // Existing north and west walls close these boundaries once the wing is built.
  if(tiles.D4&&!w.wing.north)panel(at(-5,.19,-4),2,'pine')
  if(tiles.C4&&!w.wing.north)panel(at(-7,.19,-4),2,'pine')
  if(tiles.B5&&!w.wing.west)panel(at(-8,.19,-3,1),2,'pine')
 })
 for(const [key,style] of Object.entries(walls)){
  if(style!=='door'&&style!=='open')continue
  const [x,z]=key.split('_').map(Number),frame=group(root,x,.19,z)
  frame.rotation.y=x%2?0:-PI/2
  for(const sign of [-1,1]){
   const leaf=group(frame,sign*.75,0,0)
   batch(leaf,b=>{
    for(let i=0;i<5;i++)b(-sign*(i+.5)*.15,1.148,0,.146,2.292,.099,i%2?0x477576:0x375d60)
    for(const y of [.24,1.989])b(-sign*.38,y,0,.743,.122,.125,cedar)
    b(-sign*.651,1.05,0,.057,.213,.194,amber,plain)
   })
   leaf.position.x=sign*(style==='open'?1.43:.75)
   doors.push({leaf,key,sign})
  }
 }
 for(const v of stoves){
  v.flame=group(root,v.f.x,.69,v.f.z)
  v.flame.rotation.y=-v.t.turn*PI/2
  batch(v.flame,b=>{
   for(let j=0;j<5;j++)b((j-2)*.079,0,.34,.061,.16+.1*sin(j*4),.012,j%2?0xff731c:amber,lit)
  })
 }
 return {doors,stoves}
}
export function builder(cam){
 const extension=group(scene),warm=new T.PointLight(0xffaf62,0,4.7)
 scene.add(warm)
 let kit,plan
 const yard=group(scene),wing=group(scene),ghost=group(scene)
 const lantern=new T.PointLight(0xffbf79,0,6)
 lantern.position.set(-6,2.27,-2);scene.add(lantern)
 const tool=group(cam),blade=group(tool,0,0,-.8)
 rod(tool,[0,0,.12],[0,0,-.83],.04,0xbc8351)
 piece(tool,0,0,-.22,.056,.055,.18,iron)
 piece(blade,0,0,0,.293,.043,.345,0x587989)
 for(const x of [-.144,.144])piece(blade,x,.022,0,.016,.083,.335,iron)
 piece(blade,0,.002,-.17,.303,.05,.024,0xc0caca)
 const scoop=piece(blade,0,.05,0,.287,.097,.31,white,ball)
 const rear=handleGrip(tool,1,0,0,-.077,cam),front=handleGrip(tool,-1,0,0,-.376,cam)
 const ring=new T.Mesh(new T.RingGeometry(.48,.52,36),ok)
 ring.rotation.x=-PI/2;scene.add(ring)
 const chips=new T.InstancedMesh(ball,plain,22)
 chips.frustumCulled=false;chips.castShadow=false;scene.add(chips)
 let last,signature,kind,hinges=[],pulse=0,origin,throwSnow=false
 function strike(q,dump=false){origin={...q};throwSnow=dump;pulse=.64}
 function sync(s){
  const w=s.works
  openWing(w.wing)
  terrainEdits(w)
  empty(wing);west(wing,w.wing,s.story.ending,w.wing.roof&&w.plan.tiles.D4)
  empty(extension);kit=buildRooms(extension,w);plan=w.plan
  empty(yard);hinges=[]
  // Merge identical static sections across the yard to keep draw calls low.
  const bins=new Map()
  for(const b of w.parts){
   const root=group(yard,b.x,ground(b.x,b.z),b.z)
   root.rotation.y=b.turn*PI/2
   const hinge=yardPiece(root,b,false)
   if(hinge){
    hinge.rotation.y=b.open?-1.5:0
    hinges.push({hinge,b})
   }
   root.updateMatrix()
   for(const part of [...root.children]){
    if(!part.isInstancedMesh)continue
    if(!bins.has(part.material))bins.set(part.material,[])
    const list=bins.get(part.material)
    for(let i=0;i<part.count;i++){
     part.getMatrixAt(i,pose.matrix);part.getColorAt(i,color)
     list.push([pose.matrix.clone().premultiply(root.matrix),color.clone()])
    }
    root.remove(part);part.dispose()
   }
   if(!hinge)yard.remove(root)
  }
  for(const [mat,list] of bins){
   const mesh=new T.InstancedMesh(block,mat,list.length)
   list.forEach(([m,c],i)=>{mesh.setMatrixAt(i,m);mesh.setColorAt(i,c)})
   mesh.castShadow=mat!==lit;mesh.receiveShadow=true
   yard.add(mesh)
  }
  last=w;signature=w.parts.length
 }
 function update(s,b,p,t,dt){
  const w=s.works
  if(w!==last||w.parts.length!==signature||plan!==w.plan)sync(s)
  extension.visible=Math.hypot(p.x+6,p.z+7)<77
  let nearest=36
  warm.intensity=0
  for(const {leaf,key,sign} of kit.doors)leaf.position.x=T.MathUtils.damp(leaf.position.x,sign*(plan.walls[key]==='open'?1.43:.75),10,dt)
  for(const {flame,f,t:tile} of kit.stoves){
   flame.visible=tile.until>s.min
   if(!flame.visible)continue
   flame.scale.y=.94+.13*sin(t*16)+.09*sin(t*7)
   const d=(p.x-f.x)**2+(p.z-f.z)**2
   if(d<nearest){
    nearest=d;warm.position.set(f.x,1.26,f.z);warm.intensity=6+flame.scale.y*2
   }
  }
  if(extension.visible)for(const id in plan.tiles){
   if(!plan.tiles[id].light)continue
   const q=grid[id],d=(p.x-q.x)**2+(p.z-q.z)**2
   if(d<nearest){nearest=d;warm.position.set(q.x,2.24,q.z);warm.intensity=7}
  }
  yard.visible=wing.visible=Math.hypot(p.x,p.z)<76
  lantern.intensity=w.wing.roof&&wing.visible?8:0
  for(const {hinge,b} of hinges)hinge.rotation.y=T.MathUtils.damp(hinge.rotation.y,b.open?-1.5:0,9,dt)
  if(kind!==b?.key){
   empty(ghost);kind=b?.key
   if(b&&!b.dig)yardPiece(ghost,b,true)
  }
  ghost.visible=!!b&&!b.dig
  ring.visible=tool.visible=!!b?.dig
  if(b){
   const y=ground(b.x,b.z)
   ok.color.set(b.error?0xff6345:0x84ffdb)
   ghost.position.set(b.x,y,b.z);ghost.rotation.y=b.turn*PI/2
   ring.position.set(b.x,y+.12,b.z)
  }
  pulse=Math.max(0,pulse-dt)
  const stage=1-pulse/.64
  const push=ease(.09,.43,stage)-ease(.43,.88,stage)
  const lift=ease(.37,.69,stage)-ease(.69,1,stage)
  const toss=throwSnow?lift:0
  tool.position.set(.204-.09*push+.033*toss,-.255-.086*push+.128*lift,-.23-.214*push+.04*lift)
  tool.rotation.set(-.05-.31*push+.184*lift,.19+.105*push+.149*toss,-.08-.22*lift-.84*toss)
  if(tool.visible){
   rear(s.hunt.mitts,.84+.14*lift);front(s.hunt.mitts,.8+.18*push)
  }
  scoop.visible=pulse>0?(throwSnow?stage<.61:stage>.43):!!w.load
  chips.visible=pulse>0
  if(chips.visible){
   const u=Math.max(0,(stage-.41)/.59)
   for(let i=0;i<chips.count;i++){
    const a=2.4*i,r=u*(.28+(i%6)*.1)
    pose.position.set(origin.x+cos(a)*r,origin.y+sin(u*PI)*(.3+(i%8)*.081),origin.z+sin(a)*r)
    pose.scale.setScalar((.044+.025*(i%4))*(1-u))
    pose.updateMatrix();chips.setMatrixAt(i,pose.matrix)
    chips.setColorAt(i,color.set(origin.dig?(throwSnow?0xf9fcff:0xb5cfea):0xffc279))
   }
   chips.instanceMatrix.needsUpdate=chips.instanceColor.needsUpdate=true
  }
 }
 function previewEnding(s,ending){
  empty(wing)
  west(wing,s.works.wing,ending,s.works.wing.roof&&s.works.plan.tiles.D4)
 }
 return {sync,update,strike,previewEnding}
}
