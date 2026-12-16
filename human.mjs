import * as T from './node_modules/three/build/three.module.js'
import {tailor} from './skin.mjs'
const {sin,cos,PI,max,min,abs,sqrt,atan2}=Math
const clamp=T.MathUtils.clamp
const flat=()=>0
const DOWN=new T.Vector3(0,-1,0)
const sstep=(a,b,x)=>{x=clamp((x-a)/(b-a),0,1);return x*x*(3-2*x)}
const mix=(a,b,t)=>a+(b-a)*t

// Shared kit colours (vertex colours only — one material, one draw call).
const kit={
 leather:0x754533,leatherHi:0x8a583f,leatherLo:0x5c3527,patch:0x4b2e26,
 brass:0xc58a44,brassHi:0xe0ad63,brassLo:0x9a6730,ivory:0xf5dfab,ivoryLo:0xd9c08c,
 boot:0x754533,bootHi:0x987046,bootLo:0x382a26,rubbert:0x1c1b1d,sole:0x201e20,tread:0x141416,
 lace:0xd4ac76,tongue:0x3d2a23,dark:0x172431,belt:0x2a211d,beltHi:0x3a2f29,
}

function palette(role){
 if(role==='player')return {
  coat:0x345957,coatHi:0x3d6663,coatLo:0x294948,seam:0x203f41,lining:0x183234,stripe:0xd8e2d6,yoke:0x2e504f,
  pant:0x384957,pantHi:0x46596a,pantLo:0x2a3946,knee:0x4f5f6a,gaiterStrap:0x59645f,
  pack:0x2e4150,packHi:0x3a5264,packLo:0x243442,packFlap:0x263845,packStrap:0x172431,strap:0x172431,
  ...kit
 }
 const h=role==='hiker'
 return {
  coat:h?0xd35726:0x197373,coatHi:h?0xe16934:0x218686,coatLo:h?0xb6461c:0x12595c,
  seam:h?0x9d391c:0x12464d,lining:h?0x7e2c14:0x0c3238,stripe:0xf0e2c4,yoke:h?0xc24d20:0x166669,
  pant:h?0x354854:0x2a394f,pantHi:h?0x42576a:0x374a64,pantLo:h?0x283946:0x1f2c3f,knee:h?0x55626a:0x4d5c6b,
  gaiterStrap:h?0x59645f:0x4c5a6b,
  fur:h?0xe8c292:0xe9c79a,furDark:h?0xcfa373:0xcfa577,furLight:h?0xf6ddb6:0xf8e0ba,
  skin:h?0xe3b980:0xe6bd86,skinLo:h?0xd6a672:0xd8a973,cheek:h?0xd8937a:0xdd9679,
  hair:h?0x33221a:0x5a3524,
  scarf:h?0x40323a:0x952f24,scarfHi:h?0x584650:0xb13d2d,scarfStripe:h?0xa8624a:0xe6c48c,scarfLo:h?0x2c2128:0x6e2019,
  goggleFrame:0x161e23,goggleRim:0x2c3a42,lens:h?0x2a6b86:0xb56f2e,lensHi:h?0x9bd8ea:0xffd689,lensLo:h?0x184459:0x7b4318,
  glove:h?0x7a4b31:0x7d4f33,gloveHi:0x8f5c3c,gloveLo:0x543224,glovePatch:h?0x99633f:0x8a5a3a,
  knit:h?0x3b4a54:0x6b2a24,knitStripe:0xd9c7a4,
  pack:h?0x2f4459:0x6b4632,packHi:h?0x3c566f:0x84583d,packLo:h?0x223346:0x553726,packFlap:h?0x243646:0x4e3124,
  packPocket:h?0x3a526a:0x7a5038,packStrap:h?0x1a2938:0x2a1c16,
  roll:h?0x8d6c4a:0xcbb78e,rollHi:h?0xa98461:0xe0cfa8,rollStrap:h?0x2a2019:0x3a2418,
  axe:0x4a5258,
  ...kit
 }
}

export function human(role){
 const player=role==='player',hiker=role==='hiker'
 const C=palette(role)
 const root=new T.Group();root.name=role
 const {joint,loft,box,oval,trim,finish}=tailor()
 const eul=(x,y,z)=>new T.Quaternion().setFromEuler(new T.Euler(x,y,z,'YXZ'))
 const pelvis=joint(null,'Pelvis',0,.905,0)
 const spine=joint(pelvis,'Spine',0,.128,0),chest=joint(spine,'Chest',0,.218,0)
 const neck=joint(chest,'Neck',0,.232,0),head=joint(neck,'Head',0,.118,0)
 const legs=[],arms=[]
 for(const side of [-1,1]){
  const label=side<0?'R':'L'
  const hip=joint(pelvis,label+' thigh',side*.102,0,0)
  const knee=joint(hip,label+' shin',0,-.442,0),foot=joint(knee,label+' ankle',0,-.427,0)
  const toe=joint(foot,label+' toe',0,-.045,.106)
  // Soft-shell trousers: shaped thigh, articulated knee panel, tapered calf.
  loft(hip,[
   [-.70,.066,.071,C.pantLo,0,0,knee,1],[-.668,.079,.083,C.pant,-.006,0,knee,1],
   [-.625,.086,.09,C.pant,-.01,0,knee,1],[-.58,.084,.087,C.pant,-.008,0,knee,1],
   [-.535,.085,.089,C.seam,-.002,0,knee,1],[-.515,.089,.092,C.pant,.002,0,knee,.9],
   [-.482,.091,.097,C.pant,.007,0,knee,.7],[-.452,.091,.1,C.knee,.01,0,knee,.5],
   [-.424,.089,.095,C.pant,.006,0,knee,.26],[-.396,.09,.094,C.pant,0,0,knee,.08],
   [-.36,.097,.098,C.pant],[-.325,.094,.096,C.pant],[-.295,.104,.116,C.pant],
   [-.175,.114,.124,C.pant],[-.07,.116,.134,C.pant,0,0,pelvis,.16],[.06,.12,.136,C.pantLo,0,0,pelvis,.68],
  ],16)
  // Cargo pocket, flap and snap on the outer thigh.
  box(hip,side*.096,-.215,.014,.046,.165,.152,C.pantLo)
  box(hip,side*.102,-.2,.016,.056,.14,.146,C.pant)
  box(hip,side*.112,-.143,.018,.036,.062,.158,C.pantLo)
  box(hip,side*.117,-.156,.086,.014,.03,.03,C.brassLo)
  box(hip,side*.119,-.156,.094,.008,.018,.012,C.brass)
  // Boots: layered sole, rand, shaped upper, tongue, criss-cross laces and hooks.
  loft(foot,[
   [-.105,.07,.154,C.tread,.062],[-.099,.083,.168,C.sole,.063],
   [-.086,.088,.174,C.sole,.065],[-.074,.089,.175,C.bootLo,.066],
   [-.064,.09,.174,C.boot,.066],[-.054,.089,.172,C.bootLo,.066],
   [-.036,.086,.166,C.boot,.064],[-.012,.083,.159,C.boot,.06],
   [.012,.08,.152,C.bootHi,.055],[.032,.077,.132,C.boot,.038],
   [.052,.076,.11,C.boot,.018],[.088,.078,.094,C.boot,.002],
   [.132,.08,.09,C.bootLo,0],[.172,.083,.092,C.boot,0],
   [.19,.086,.096,C.bootHi,0],[.202,.085,.095,C.bootLo,0],
  ],16)
  oval(toe,0,.034,.043,.156,.084,.138,C.boot)
  oval(toe,0,-.006,.062,.162,.042,.126,C.rubbert)
  oval(foot,0,.06,-.072,.118,.11,.03,C.bootLo)
  // Tongue slopes back toward the shin.
  box(foot,0,.084,.101,.06,.135,.022,C.tongue,eul(-.5,0,0))
  const laceZ=y=>.152-.56*(y-.02)
  for(let j=0;j<4;j++){
   const y0=.04+j*.028,y1=y0+.028
   trim(foot,[-.045,y0,laceZ(y0)+.011],[.045,y1,laceZ(y1)+.011],.007,C.lace,.008)
   trim(foot,[.045,y0,laceZ(y0)+.011],[-.045,y1,laceZ(y1)+.011],.007,C.lace,.008)
   for(const d of [-1,1])box(foot,d*.047,y0,laceZ(y0)+.004,.014,.017,.018,C.brass)
  }
  for(const d of [-1,1])box(foot,d*.049,.15,.085,.016,.02,.02,C.brassHi)
  trim(foot,[0,.168,-.086],[0,.223,-.102],.022,C.knit,.014)
  box(foot,0,.114,.082,.064,.03,.014,C.knitStripe)
  // Gaiter over the lower shin with a buckled strap.
  loft(knee,[
   [-.272,.082,.09,C.pantLo],[-.256,.093,.1,C.pantLo],[-.232,.096,.102,C.pant],
   [-.18,.103,.109,C.pant],[-.162,.1,.106,C.pantHi],[-.154,.102,.108,C.gaiterStrap],
   [-.14,.104,.11,C.gaiterStrap],[-.128,.102,.108,C.pantHi],[-.1,.1,.104,C.pant],[-.072,.093,.096,C.pantLo],
  ],14)
  box(knee,side*.092,-.141,.03,.03,.03,.036,C.brass)
  box(knee,side*.098,-.141,.036,.012,.016,.02,C.brassLo)
  legs.push({side,hip,knee,foot,toe})
 }
 // Lower parka hem, belt and side pouches stay visible when the player looks down.
 const hem=[
  [-.098,.243,.183,C.seam,.004],[-.084,.254,.191,C.coatLo,.004],
  [-.066,.258,.194,C.coat,.004],[-.052,.259,.195,C.seam,.003],
  [-.036,.259,.194,C.coat,.002],
  [.043,.242,.172,C.coat,0,0,spine,.16],[.094,.228,.16,C.seam,0,0,spine,.47],
  [.136,.224,.152,C.coat,0,0,spine,.9],
 ]
 // First-person coat front: a domed shoulder/chest cap so looking down reads as a parka.
 if(player){
  hem.push([.172,.212,.138,C.coat,0,0,spine,.98],[.208,.182,.116,C.seam,0,0,spine,1],
   [.232,.14,.09,C.coat,0,0,spine,1],[.246,.08,.055,C.coatLo,0,0,spine,1])
 }
 loft(pelvis,hem,20)
 if(player){
  // First-person chest: zip placket, snaps and slanted pocket welts seen when
  // looking straight down (spine-local, riding the domed coat front).
  trim(spine,[0,.004,.158],[0,.05,.148],.032,C.coatLo,.012)
  trim(spine,[0,.05,.148],[0,.086,.124],.032,C.coatLo,.012)
  trim(spine,[0,.086,.124],[0,.118,.082],.032,C.coatLo,.012)
  box(spine,0,.03,.163,.022,.02,.01,C.brass)
  box(spine,0,.076,.136,.022,.02,.01,C.brass)
  for(const side of [-1,1]){
   trim(spine,[side*.118,.012,.136],[side*.092,.07,.118],.024,C.coatLo,.01)
   trim(spine,[side*.118,.024,.138],[side*.092,.082,.12],.008,C.seam,.012)
  }
  box(spine,-.088,.052,.14,.066,.036,.012,C.seam,eul(0,0,-.42))
  box(spine,-.102,.056,.149,.036,.007,.006,C.ivory,eul(0,0,-.42))
  box(spine,-.082,.049,.151,.036,.007,.006,C.ivory,eul(0,0,-.42))
 }
 loft(pelvis,[[.034,.25,.181,C.beltHi],[.04,.256,.186,C.belt],[.074,.252,.183,C.belt],[.08,.246,.178,C.beltHi]],20)
 box(pelvis,0,.057,.192,.085,.052,.022,C.brassLo)
 box(pelvis,0,.057,.205,.06,.032,.012,C.dark)
 box(pelvis,0,.057,.212,.012,.034,.008,C.brassHi)
 for(const side of [-1,1]){
  box(pelvis,side*.075,.057,.19,.016,.058,.014,C.beltHi)
  loft(pelvis,[
   [-.03,.034,.028,C.leatherLo,.145,side*.158],[-.018,.05,.038,C.leather,.152,side*.156],
   [.022,.054,.042,C.leather,.155,side*.154],[.058,.052,.04,C.leatherHi,.156,side*.153],
   [.07,.05,.036,C.leatherLo,.156,side*.152],
  ],12)
  box(pelvis,side*.153,.046,.187,.098,.05,.018,C.leatherHi)
  box(pelvis,side*.153,.028,.199,.022,.022,.012,C.brass)
  // Hem drawcord toggles.
  trim(pelvis,[side*.062,-.07,.19],[side*.064,-.108,.196],.012,C.ivoryLo)
  box(pelvis,side*.064,-.116,.198,.024,.032,.022,C.brassLo)
 }
 if(!player){
  // Shaped down parka: quilted baffles, shoulder yoke, front placket and snaps.
  const torso=[
   [0,.214,.151,C.seam],[.012,.221,.157,C.coat],[.04,.227,.162,C.coatHi],[.066,.22,.155,C.seam],
   [.08,.227,.162,C.coat],[.112,.23,.164,C.coatHi],[.138,.223,.157,C.seam],[.152,.23,.165,C.coat],
   [.186,.234,.167,C.coatHi],[.212,.226,.159,C.seam],[.226,.233,.167,C.coat],[.26,.237,.169,C.coatHi],
   [.286,.229,.161,C.seam],[.298,.237,.166,C.yoke],[.326,.233,.157,C.yoke],[.344,.208,.141,C.seam],
   [.358,.17,.12,C.coat],
  ]
  loft(spine,torso.map(([y,rx,rz,c])=>{
   const w=Math.round(clamp((y-.11)/.25,0,1)*100)/100
   return [y,rx,rz,c,0,0,chest,w]
  }),22)
  trim(spine,[0,.01,.157],[0,.2,.173],.03,C.coatLo,.014)
  trim(chest,[0,-.012,.175],[0,.118,.157],.03,C.coatLo,.014)
  for(const [x,y,z] of [[0,.05,.171],[0,.11,.176],[0,.17,.181],[0,-.015,.181],[0,.04,.186]])box(spine,0,y,z,.022,.02,.012,C.brass)
  // Expeditioner patch on the right chest.
  box(chest,-.095,.07,.157,.092,.05,.02,C.seam,eul(0,-.22,0))
  for(const [x,y,z,w] of [[-.124,.079,.172,.01],[-.106,.074,.176,.01],[-.088,.069,.178,.01]])
   box(chest,x,y,z,w,.034,.008,C.ivory,eul(0,-.22,0))
  // Scarf tail tucked under the pack strap.
  loft(chest,[
   [-.06,.032,.014,C.scarfStripe,.168,.092],[-.025,.042,.018,C.scarf,.17,.09],
   [.015,.044,.019,C.scarfHi,.171,.088],[.055,.042,.019,C.scarfStripe,.172,.086],
   [.095,.044,.02,C.scarf,.174,.084],[.128,.038,.018,C.scarfHi,.174,.082],
  ],10)
  // Rucksack: rounded body, outer pocket, side pockets, compression straps, bedroll.
  loft(chest,[
   [-.255,.125,.07,C.packLo,-.2],[-.235,.165,.1,C.pack,-.205],[-.18,.188,.117,C.pack,-.208],
   [-.095,.196,.124,C.pack,-.212],[-.01,.198,.126,C.packHi,-.216],[.065,.194,.123,C.pack,-.22],
   [.13,.188,.118,C.pack,-.22],[.165,.176,.11,C.packHi,-.218],[.186,.148,.09,C.packLo,-.212],
  ],16)
  oval(chest,0,-.085,-.333,.29,.24,.085,C.packPocket)
  oval(chest,0,.022,-.337,.3,.09,.075,C.packFlap)
  box(chest,0,-.06,-.38,.03,.2,.014,C.packStrap)
  box(chest,0,-.035,-.392,.05,.035,.018,C.brass)
  box(chest,0,-.035,-.402,.028,.018,.008,C.dark)
  for(const side of [-1,1]){
   oval(chest,side*.186,-.09,-.225,.09,.2,.14,C.packPocket)
   box(chest,side*.196,.008,-.222,.02,.028,.17,C.packStrap)
   box(chest,side*.21,.008,-.222,.016,.04,.036,C.brass)
  }
  // Bedroll across the top with two keeper straps.
  oval(chest,0,.205,-.2,.46,.13,.135,C.roll)
  oval(chest,0,.213,-.2,.43,.066,.1,C.rollHi)
  for(const x of [-.105,.105])oval(chest,x,.205,-.2,.032,.143,.148,C.rollStrap)
  if(hiker){
   // Ice axe strapped down the side of the pack.
   trim(chest,[.224,-.22,-.3],[.224,.11,-.305],.02,C.axe,.02)
   trim(chest,[.224,.112,-.305],[.15,.122,-.305],.026,C.brassLo,.016)
   trim(chest,[.224,.112,-.305],[.24,.165,-.305],.018,C.brassHi,.012)
   box(chest,.224,.02,-.298,.032,.03,.036,C.packStrap)
  }
  // Padded shoulder straps, adjusters and sternum strap.
  for(const side of [-1,1]){
   trim(chest,[side*.13,.155,-.09],[side*.154,.122,.06],.054,C.packStrap,.032)
   trim(chest,[side*.156,.125,.058],[side*.163,.05,.122],.056,C.packStrap,.034)
   box(chest,side*.164,-.05,.132,.052,.17,.03,C.packStrap)
   box(chest,side*.164,-.04,.152,.06,.036,.02,C.brass)
   box(chest,side*.164,-.04,.163,.036,.018,.008,C.dark)
  }
  trim(chest,[-.155,.066,.132],[-.022,.066,.178],.022,C.packStrap,.012)
  trim(chest,[.155,.066,.132],[.022,.066,.178],.022,C.packStrap,.012)
  box(chest,0,.066,.184,.042,.032,.018,C.brass)
  box(chest,0,.066,.194,.022,.018,.008,C.dark)
  // Padded scarf cowl that carries up to the chin.
  loft(neck,[
   [-.092,.184,.162,C.scarfLo,.004],[-.07,.204,.176,C.scarf,.006],
   [-.04,.202,.174,C.scarfHi,.01],[-.012,.19,.165,C.scarfStripe,.012],
   [.016,.178,.155,C.scarf,.014],[.042,.162,.142,C.scarfHi,.016],[.062,.14,.126,C.scarfLo,.018],
  ],18)
  for(const side of [-1,1]){
   const which=side<0?'R':'L',collar=joint(chest,which+' clavicle',side*.125,.158,0)
   const arm=joint(collar,which+' arm',side*.139,-.011,0)
   const elbow=joint(arm,which+' elbow',0,-.304,0),hand=joint(elbow,which+' wrist',0,-.272,0)
   // Quilted sleeve with reflective band and a knit cuff under the mitten gauntlet.
   loft(arm,[
    [-.598,.07,.072,C.coatLo,0,0,elbow,1],[-.588,.08,.084,C.knitStripe,0,0,elbow,1],
    [-.576,.078,.082,C.knit,0,0,elbow,1],[-.56,.084,.09,C.coatLo,0,0,elbow,1],
    [-.54,.09,.096,C.coat,0,0,elbow,1],[-.5,.098,.102,C.coatHi,0,0,elbow,1],
    [-.462,.1,.104,C.coat,0,0,elbow,1],[-.426,.096,.1,C.seam,0,0,elbow,1],
    [-.398,.101,.106,C.coat,0,0,elbow,.97],[-.368,.105,.11,C.coatHi,0,0,elbow,.9],
    [-.342,.102,.107,C.coat,0,0,elbow,.66],[-.316,.099,.103,C.seam,0,0,elbow,.38],
    [-.292,.105,.11,C.coat,0,0,elbow,.1],[-.262,.11,.116,C.coatHi],[-.226,.108,.114,C.coat],
    [-.198,.112,.118,C.stripe],[-.176,.114,.12,C.stripe],[-.158,.11,.116,C.seam],
    [-.13,.114,.122,C.coat],[-.075,.118,.126,C.coatHi],[-.035,.112,.122,C.coat],
    [.012,.1,.112,C.coat],[.05,.084,.098,C.coat,0,0,collar,.22],[.082,.06,.072,C.seam,0,0,collar,.5],
   ],14)
   // Sleeve pocket on the upper arm.
   trim(arm,[side*.106,-.13,.052],[side*.108,-.07,.062],.042,C.coatLo,.02)
   box(arm,side*.114,-.1,.06,.012,.02,.03,C.brass)
   // Fur-trimmed insulated glove: padded palm, four fingers, opposing thumb.
   loft(hand,[
    [-.132,.05,.035,C.glove,.004],[-.118,.062,.042,C.gloveHi,.004],
    [-.088,.066,.044,C.glove,.003],[-.048,.062,.042,C.glove,.002],
    [-.022,.055,.038,C.glovePatch,.002],[.002,.058,.042,C.knit,0],
    [.02,.062,.046,C.knitStripe,0],[.04,.068,.052,C.furDark,-.002],
    [.054,.08,.062,C.fur,-.002],[.068,.084,.066,C.furLight,-.002],
    [.084,.08,.062,C.fur,-.002],[.098,.07,.054,C.knit,0],
   ],12)
   box(hand,side*.066,-.07,.0,.012,.07,.05,C.glovePatch)
   const fingers=[]
   for(let i=0;i<4;i++){
    const finger=joint(hand,which+' finger '+i,0,-.1,.051-.033*i)
    const len=[1,.95,.9,.78][i]
    loft(finger,[
     [-.068*len,.012,.013,C.glovePatch],[-.058*len,.02,.021,C.gloveHi],
     [-.028*len,.022,.023,C.glove],[-.004,.021,.022,C.glove],[.012,.018,.02,C.glovePatch],
    ],8)
    fingers.push(finger)
   }
   const thumb=joint(hand,which+' thumb',-side*.04,-.033,.05)
   loft(thumb,[
    [-.062,.014,.016,C.glovePatch,0,.008],[-.05,.02,.022,C.gloveHi,0,.006],
    [-.025,.023,.024,C.glove,0,.002],[0,.022,.023,C.glovePatch,0,0],[.014,.018,.019,C.glove,0,0],
   ],10)
   arms.push({side,collar,arm,elbow,hand,fingers,thumb})
  }
  // Head: deep hood, face, ski goggles with strap, layered fur ruff and drawcords.
  oval(head,0,.018,-.052,.432,.452,.422,C.coat)
  oval(head,0,.004,-.118,.386,.404,.32,C.coatLo)
  oval(head,0,.008,.032,.365,.395,.305,C.skin)
  oval(head,0,.142,.158,.26,.06,.07,C.hair)
  oval(head,0,-.03,.178,.054,.06,.062,C.skinLo)
  for(const side of [-1,1])oval(head,side*.088,-.052,.15,.09,.062,.052,C.cheek)
  oval(head,0,.05,.163,.334,.152,.102,C.goggleFrame)
  for(const side of [-1,1]){
   oval(head,side*.076,.052,.197,.13,.106,.06,C.lens)
   trim(head,[side*.1,.078,.229],[side*.05,.032,.231],.018,C.lensHi,.006)
   trim(head,[side*.122,.082,.223],[side*.108,.058,.227],.012,C.lensHi,.005)
   trim(head,[side*.172,.036,.105],[side*.204,.05,-.01],.04,C.goggleFrame,.018)
   trim(head,[side*.204,.05,-.01],[side*.2,.058,-.075],.04,C.goggleFrame,.018)
   box(head,side*.208,.052,-.012,.016,.03,.028,C.brassLo)
  }
  box(head,0,.052,.222,.04,.03,.024,C.goggleFrame)
  trim(head,[-.132,.112,.192],[.132,.112,.192],.018,C.goggleRim,.022)
  for(let i=0;i<19;i++){
   const a=i/18*PI*1.34-.17*PI
   oval(head,.182*cos(a),.012+.198*sin(a),.128+.018*max(0,sin(a)),
    .074+.006*sin(i*2.3),.064+.012*sin(i*7),.08,
    i%4===0?C.furDark:(i%2?C.fur:C.furLight))
  }
  for(const side of [-1,1]){
   trim(head,[side*.128,-.112,.158],[side*.118,-.212,.186],.012,C.leatherLo)
   box(head,side*.117,-.224,.191,.024,.034,.024,C.brass)
  }
 }
 const mesh=finish(role+' winter clothing')
 root.add(mesh);mesh.castShadow=!player;mesh.receiveShadow=true
 const rig={player,root,mesh,pelvis,spine,chest,head,neck,legs,arms}
 attachPose(rig)
 return rig
}

// A stance foot travels backwards at walking speed in the local frame.
// The return arc brings the knee up without dragging the toe through snow.
export function stepPath(phase,side,step,amount,run=0){
 const f=(phase+(side<0?1:0))%2
 const lift=f<1?0:sin(PI*(f-1))**2
 const travel=f<1?.5-f:-.5+(f-1)**2*(3-2*(f-1))
 return {travel:step*travel*amount,lift:lift*amount*(.117+.083*run),
  roll:lift*amount*(.12+.31*cos(PI*(f-1)))}
}
// Lateral placement of a boot. During a sidestep the stance boot drifts
// against the direction of travel (planted on the snow) and the feet spread
// slightly for balance.
export function footOffset(side,travel,right,crouch=0,sit=0){
 const spread=.139+.027*sit+.024*crouch+.058*abs(right)
 return side*spread-clamp(travel*right*.164,-.08,.08)
}
function attachPose(rig){
 const {player,root,mesh,pelvis,spine,chest,neck,head,legs,arms}=rig
 const target=new T.Vector3(),axis=new T.Vector3(),bend=new T.Vector3(),upper=new T.Vector3(),lower=new T.Vector3()
 const offset=new T.Vector3(),q=new T.Quaternion(),qp=new T.Quaternion(),qpInv=new T.Quaternion(),legQ=new T.Quaternion(),footQ=new T.Quaternion(),angles=new T.Euler()
 const a=.442,b=.427
 let previousGear=false
 const {color,position,skinIndex}=mesh.geometry.attributes
 const folds=[]
 for(let i=0;i<position.count;i++){
  if(legs.some(l=>skinIndex.getX(i)===l.knee.slot)&&position.getY(i)<.37){
   folds.push([i,color.getX(i),color.getY(i),color.getZ(i)])
  }
 }
 rig.pose=({time=0,phase=0,amount=0,step=.664,run=0,forward=1,right=0,sit=0,crouch=0,limp=0,
   floor=flat,gaiters=false,look=0,wave=0,cold=0,carry=false,lean=0}={})=>{
  if(previousGear!==gaiters){
   for(const [i,r,g,bl] of folds)color.setXYZ(i,gaiters?r*2.7+.09:r,gaiters?g*1.52+.033:g,gaiters?bl*.74:bl)
   previousGear=gaiters;color.needsUpdate=true
  }
  sit=clamp(sit,0,1);crouch=clamp(crouch,0,1);cold=clamp(cold,0,1);wave=clamp(wave,0,1)
  limp=clamp(limp,0,1);run=clamp(run,0,1);right=clamp(right,-1,1)
  const mov=clamp(amount,0,1),up=1-sit
  const fz=abs(forward),strafe=1-fz
  const stride=phase*PI
  const s1=sin(stride),c1=cos(stride),s2=sin(stride*2),c2=cos(stride*2)
  const idle=(1-mov)*up
  const breath=sin(time*2.1),breath2=sin(time*2.1-.9)
  const shiver=sin(time*25.5),shiver2=sin(time*23.1+1.2),shiver3=sin(time*27.7+.5)
  // Slow idle weight shift, faster shiver.
  const shift=(sin(time*.47)+.55*sin(time*.29+1.3))*.5*idle
  const limpSore=max(0,-s1)
  const limpDip=limp*amount*limpSore
  const limpGuard=limp*up*(1-mov)
  // ---- Root-body motion: bob, sway, yaw, roll and pitch.
  const bobAmp=(.022+.013*run)*(1-.3*crouch)
  const baseY=(player?.822:.899)-bobAmp*amount*c2-.476*sit-.24*crouch
   -.036*limpDip+.004*breath*idle-.012*cold*idle*max(0,breath2)+.004*breath*up*.4
  const pelvisYaw=-(.085+.045*run)*(1-.35*crouch)*amount*fz*c1*(forward<0?-1:1)
  const pelvisRoll=(.036+.012*run)*amount*s1*fz-.05*limpDip-.02*right*amount+.026*shift
  const pelvisPitch=.03*amount*fz+.05*run*amount+.038*crouch-.05*sit+.05*cold*up+.06*limpGuard+.012*limpDip
  pelvis.position.set(
   .032*s1*amount*fz*(1-.25*run)+.016*shift-.022*right*amount-.018*limpDip+.014*limpGuard,
   baseY,
   (player?-.32+.062*amount:0)-.098*crouch-.017*amount+.012*run*amount+.007*breath2*idle+.012*sit)
  pelvis.rotation.set(pelvisPitch,pelvisYaw,pelvisRoll,'YXZ')
  qp.copy(pelvis.quaternion);qpInv.copy(qp).invert()
  // ---- Spine, chest, neck and stabilized head.
  const walkLean=(.05+.07*run)*amount*fz
  const torsoHunch=.09*sit+.09*cold*sit+.035*cold*up+.025*run*amount+.03*crouch
  const spineX=.035+walkLean+.3*crouch+.2*sit+.11*cold*up+lean+.012*breath*idle
   +.02*limpDip+.018*limpGuard+.012*breath*up*.5
  const chestX=torsoHunch-.018*breath*(1-.5*cold)+.008*cold*shiver2
  const spineY=-pelvisYaw*.5+.04*shift+.045*idle*sin(time*.33+2.2)
  const spineZ=-pelvisRoll*.55+.02*shift+.085*right*amount+.03*cold*shiver*.6
  const chestY=-pelvisYaw*.6-.02*shift+.012*cold*shiver+ .01*idle*sin(time*.41+1.1)
  const chestZ=-pelvisRoll*.3+.014*cold*shiver-.02*shift
  spine.rotation.set(spineX,spineY,spineZ)
  chest.rotation.set(chestX,chestY,chestZ)
  const torsoPitch=spineX+chestX
  const neckX=-.055-torsoPitch*.58-.22*lean+.055*sit+.05*cold*up+.03*breath2*idle
  const yawSum=pelvisYaw+spineY+chestY
  const neckY=-yawSum*.45
  const rollSum=pelvisRoll+spineZ+chestZ
  const neckZ=-rollSum*.4+.02*cold*shiver2
  const headDown=.035+.022*cos(time*2.4)*idle+.07*cold*up+.11*cold*sit+.07*sit-.02*run*amount+.018*amount*c2
  const idleLookY=(.09*sin(time*.31)+.055*sin(time*.53+1.7))*idle
  head.rotation.set(
   headDown-torsoPitch-neckX,
   look+idleLookY+.05*idle*sin(time*.23+2.6)-yawSum-neckY+.012*cold*shiver3,
   -(rollSum+neckZ)*.85+.03*idle*sin(time*.27+.7)-.055*wave+.035*right*amount,
   'YXZ')
  neck.rotation.set(neckX,neckY,neckZ)
  // ---- Legs: two-bone IK with heel-to-toe roll and floor contact.
  const limit=a+b-.0001
  for(const leg of legs){
   const {side,hip,knee,foot,toe}=leg
   const sore=side<0?limp:0
   const ph=phase+(side<0?1:0)
   const f=ph-2*Math.floor(ph/2)
   let travel,lift,pitch,u=0
   const rollK=(1-.5*sore)*(1-.3*crouch)
   if(f<1){
    travel=.5-f
    lift=0
    const heel=.25*(1+.22*run)*rollK,push=.54*(1+.2*run)*rollK
    pitch=f<.2?-heel*(1-sstep(0,.2,f)):f<.6?0:push*((f-.6)/.4)**1.5
   }else{
    u=f-1
    lift=sin(PI*u)**2*(.117+.083*run)*(1-.42*sore)
    travel=-.5+u*u*(3-2*u)
    const heel=.25*(1+.22*run)*rollK,push=.54*(1+.2*run)*rollK
    pitch=push*(1-u)*(1-u)-heel*u*u*u
   }
   travel*=step*mov
   pitch*=mov*forward*(1-.5*strafe)
   // Ankle rise that keeps the rolling boot's heel or ball on the snow.
   const zc=pitch>0?.095:-.07
   const ankle=lift+(zc*sin(pitch)-.105*(1-cos(pitch)))
   const zBase=player?.053-mov*(.166+.109*run):.037
   let z=zBase+travel*forward+.419*sit+.088*crouch+(side<0?-.04:.025)*sit
   let x=footOffset(side,travel,right,crouch,sit)+side*.04*sit
   const wy=clamp(floor(root.position.x+x*cos(root.rotation.y)+z*sin(root.rotation.y),
    root.position.z+z*cos(root.rotation.y)-x*sin(root.rotation.y))-root.position.y,-.115,.154)
   // Work in the pelvis frame so pelvis tilt/twist keeps the IK exact.
   target.set(x,wy+.105+ankle,z).sub(pelvis.position)
   offset.set(side*.102,0,0).applyQuaternion(qp)
   target.sub(offset).applyQuaternion(qpInv)
   // A steep downhill or the end of a sprint stride can exceed reach.
   // Keep the sole down and shorten just that step in the horizontal plane.
   const span=Math.hypot(target.x,target.z)
   const k=min(1,sqrt(max(0,limit*limit-target.y*target.y))/max(.0001,span))
   target.x*=k;target.z*=k
   const length=clamp(target.length(),.052,limit)
   axis.copy(target).normalize()
   bend.set(side*(.15+.32*sit+.16*crouch),0,1)
   bend.addScaledVector(axis,-bend.dot(axis)).normalize()
   const along=(length*length+a*a-b*b)/(2*length)
   upper.copy(axis).multiplyScalar(along).addScaledVector(bend,sqrt(max(0,a*a-along*along)))
   lower.copy(axis).multiplyScalar(length).sub(upper)
   hip.quaternion.setFromUnitVectors(DOWN,upper.normalize())
   q.setFromUnitVectors(DOWN,lower.normalize())
   knee.quaternion.copy(hip.quaternion).invert().multiply(q)
   const yaw=side*.098*(1-.5*abs(right))-right*.26+.102*sit
   footQ.setFromEuler(angles.set(pitch,yaw,side*right*strafe*.07,'YXZ'))
   legQ.copy(qp).multiply(hip.quaternion).multiply(knee.quaternion)
   foot.quaternion.copy(legQ.invert()).multiply(footQ)
   const toeFlex=f<1?-clamp(pitch,0,.6)*.85:-.45*clamp(pitch,0,.6)*(1-u*1.6)+.05*sin(PI*u)*mov*forward*fz
   toe.rotation.x=toeFlex
  }
  // ---- Arms: swing, carrying, hugging cold, warming and waving.
  for(const armEntry of arms){
   const {side,collar,arm,elbow,hand,fingers,thumb}=armEntry
   const wv=side>0?wave:0
   const lampArm=carry&&side<0
   const coldW=cold*(side>0?1-.72*wv:1)*(1-.45*mov)
   const ampK=1+limp*(side>0?.15:-.32)
   const fwdArm=max(0,-side*c1)*mov
   let ax=side*(.34+.24*run)*mov*(1-.4*crouch)*ampK*c1-.02+.015*breath2*idle
   let ay=side*(.05-.52*coldW-.12*crouch)
   let az=side*(.155+.012*breath*idle+.05*run*mov+.012*cold*shiver*.2-.07*coldW+.07*crouch)
   let ex=-.22-.06*breath*idle-.26*run*mov-(.16+.3*run)*fwdArm-.12*mov
   let ey=side*.06
   let ez=0
   let hx=.05,hy=-side*.1,hz=0
   // Crouch: arms forward for balance.
   ax-=.22*crouch;ex-=.5*crouch
   // Cold: shoulders up, arms hugged across the chest, trembling.
   ax+=(-.16+.025*shiver3)*coldW
   ex-=(1.04+.08*sin(time*1.9))*coldW
   ez-=side*.36*coldW
   ex+=.04*coldW*shiver
   // Seated base: hands resting on thighs, or warming over the fire.
   if(sit>0){
    const warm=cold*(1-wv)
    const sax=mix(-.44,-.52,warm)
    const say=mix(.04*side,-.2*side,warm)
    const saz=mix(.146,.075,warm)*side
    const sex=mix(-.6,-1.12,warm)
    const sey=mix(.04*side,-.04*side,warm)
    const sez=mix(-.1*side,-.52*side,warm)
    const shx=mix(.05,-.1,warm),shy=mix(-side*.06,-side*.25,warm),shz=mix(0,-side*.15,warm)
    ax=mix(ax,sax,sit)+.018*warm*shiver3
    ay=mix(ay,say,sit)
    az=mix(az,saz,sit)
    ex=mix(ex,sex,sit)+.03*warm*shiver
    ey=mix(ey,sey,sit)
    ez=mix(ez,sez,sit)
    hx=mix(hx,shx,sit);hy=mix(hy,shy,sit);hz=mix(hz,shz,sit)
   }
   // Rising: push off the knees.
   if(lean>0){
    const push=clamp(lean*3.6,0,1)*up
    if(push>0){
     ax=mix(ax,-.56,push);az=mix(az,side*.16,push);ex=mix(ex,-.72,push);ez=mix(ez,-side*.2,push)
    }
   }
   // Wave: friendly, shoulder-led and loose in the wrist.
   const osc=sin(time*6.2),osc2=sin(time*6.2-.75),osc3=sin(time*6.2-1.35)
   if(wv>0){
    ax=mix(ax,-.2+.05*osc2,wv)
    ay=mix(ay,.02,wv)
    az=mix(az,1.46+.08*osc,wv)
    ex=mix(ex,-.14,wv)
    ey=mix(ey,.08,wv)
    ez=mix(ez,1.28+.2*osc2,wv)
    hx=mix(hx,-.1,wv);hy=mix(hy,0,wv);hz=mix(hz,.34*osc3*wv,wv)
   }
   // Lantern arm: steady, elbow bent, weight of the lamp slightly forward.
   if(lampArm){
    const la=-.3+side*.09*mov*c1+.016*mov*c2+.012*cold*shiver
    const le=-.72+.06*mov*c1-.04*breath+.02*cold*shiver2
    ax=mix(ax,la,.94);ay=mix(ay,side*.06,.94);az=mix(az,side*.24,.94)
    ex=mix(ex,le,.94);ey=mix(ey,side*.1,.94);ez=mix(ez,-.12,.94)
    hx=mix(hx,-.08,.94);hy=mix(hy,-side*.05,.94);hz=mix(hz,0,.94)
   }
   // Shoulder girdle: shrugs when cold/seated, retracts with the swing.
   let cy=side*(.075+.04*run)*mov*ampK*c1+.05*idle*sin(time*.37+side)+.012*amount*c2*side
   let cz=side*(.055+.02*breath*idle+.19*coldW+.07*coldW*sit+.11*wv*(1+.12*osc)+.03*idle*sin(time*.29+1.1))
   if(wv>0)cy-=side*.09*wv
   if(lampArm)cy-=side*.1
   collar.rotation.set(0,cy,cz)
   arm.rotation.set(ax,ay,az)
   elbow.rotation.set(ex,ey,ez)
   hand.rotation.set(hx,hy,hz)
   // Fingers: relaxed curl, tight grip on the lamp, open hand for the wave.
   const grip=lampArm?.95:(side>0?mix(.26,.04,wv):.26)
   const curl=max(0,grip+.14*coldW*(1-grip))
   for(let i=0;i<4;i++){
    const fi=fingers[i]
    const spread=i===3?.02:0
    fi.rotation.set(-curl*.22,0,-side*(curl*(i<3?1:.82)+.06)+side*spread-.035*wv*side*(i-1.5))
   }
   thumb.rotation.set(-.2-.3*curl,side*.16,side*(-.18+.62*curl))
  }
 }
}
