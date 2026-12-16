import {transferPose} from './supplies.mjs'
import * as T from './node_modules/three/build/three.module.js'
import {group,piece,rod,ball,cylinder,block} from './animation.js'
import {textile} from './materials.js'
import {ease} from './motion.mjs'
const {sin,cos,PI,max,min,abs,sqrt}=Math
const TAU=2*PI,iron=0x46525b
const soft=(g,...args)=>piece(g,...args,ball)
const can=(g,...args)=>piece(g,...args,cylinder)
// Extra low-poly shapes shared by the hand-held props (built once).
const bowlShape=new T.CylinderGeometry(.5,.37,1,20)
const bowlRim=new T.TorusGeometry(.088,.0055,8,26)
const bowlBand=new T.CylinderGeometry(.5,.425,1,20)
const streamShape=new T.CylinderGeometry(.5,.28,1,8)
const bandageShape=new T.CylinderGeometry(.5,.5,1,18)
const clamp=(x,a,b)=>x<a?a:x>b?b:x
// Smooth 0→1→0 pulse centred at c with half-width w.
const bump=(u,c,w)=>{const x=(u-c)/w;return x>-1&&x<1?(1-x*x)*(1-x*x):0}
const env=(u,a,b,c,d)=>ease(a,b,u)*(1-ease(c,d,u))
const lerp=(a,b,t)=>a+(b-a)*t
const BOWL_ITEMS=new Set(['broth','meal','chowder','beans','jam'])
const SOFT_ITEMS=new Set(['berry','herbs'])
const FISH_ITEMS=new Set(['fish','smoked'])
const CARRY_SMALL=new Set(['water','tea','gas','beans','jam','meal','broth','chowder'])
const CARRY_BOX=new Set(['aid','wrap','other'])

// Reuse the same gloves for gameplay and paused activities. All dimensions
// below are in metres, relative to the camera. Each grip targets the palm.
export function actions(root,hands,mug,steam){
 function prop(id){const g=group(root);g.visible=false;g.name=id;return g}

 // ---- Split log: bark plates, end grain rings, split face -----------------
 const log=prop('log')
 can(log,0,0,0,.118,.48,.128,0x6b3b25).rotation.z=PI/2
 for(let i=0;i<10;i++){
  const a=i*TAU/10+.15
  piece(log,0,.061*sin(a),.065*cos(a),.448,.032,.014,[0x4a2418,0x5e3520,0x76452a][i%3]).rotation.x=-a
 }
 piece(log,0,.055,0,.44,.016,.04,0xd2a06a)                 // pale split face along the top
 for(const x of [-.2405,.2405]){
  can(log,x,0,0,.112,.008,.112,0xdbaa6c).rotation.z=PI/2
  can(log,x*1.012,0,0,.088,.004,.088,0xc48a4c).rotation.z=PI/2
  can(log,x*1.018,0,0,.064,.004,.064,0xd39a5a).rotation.z=PI/2
  can(log,x*1.024,0,0,.038,.004,.038,0xb47a40).rotation.z=PI/2
  can(log,x*1.030,0,0,.014,.003,.014,0xd9a66a).rotation.z=PI/2
  piece(log,x*1.034,.022,0,.003,.003,.062,0x6a3d22).rotation.x=.5
 }
 soft(log,-.07,.052,.03,.035,.026,.04,0x5a3320)            // knot
 // ---- Food packet: wrapped parcel, twine and a paper label ----------------
 const packet=prop('packet')
 piece(packet,0,0,0,.15,.098,.108,0x527a73).material.map=textile
 for(const x of [-.071,.071])piece(packet,x,0,0,.014,.104,.114,0x41625c)
 for(const z of [-.051,.051])piece(packet,0,.045,z,.112,.008,.012,0x6b928a)
 piece(packet,.004,0,0,.007,.104,.114,0xc9a066)            // vertical twine band
 piece(packet,0,0,-.004,.154,.104,.007,0xc9a066)           // twine around
 soft(packet,.004,.053,-.004,.024,.016,.022,0xc9a066)      // knot
 piece(packet,-.01,.056,.012,.007,.005,.036,0xb98f56).rotation.y=.5
 piece(packet,-.01,.056,-.02,.007,.005,.036,0xb98f56).rotation.y=-.5
 piece(packet,-.034,.004,.055,.052,.04,.004,0xe9dcbd).rotation.z=.05
 piece(packet,-.034,.004,.058,.032,.006,.002,0x8a6a48).rotation.z=.05
 piece(packet,-.034,-.006,.058,.022,.006,.002,0x8a6a48)
 // ---- Snow clump: packed mound with cool shadow and glints -----------------
 const snow=prop('snow')
 for(let i=0;i<5;i++){const a=i*TAU/5;soft(snow,.048*cos(a),-.016+.004*sin(2*i),.044*sin(a),.078,.062,.07,0xd2e5f0)}
 for(let i=0;i<4;i++){const a=i*TAU/4+.5;soft(snow,.03*cos(a),.018+.006*sin(i*3),.028*sin(a),.066,.054,.064,0xe9f4fb)}
 soft(snow,-.006,.042,.004,.056,.046,.054,0xf6fbff)
 soft(snow,.024,.05,-.014,.03,.02,.028,0xffffff)
 soft(snow,-.03,.046,.018,.014,.01,.014,0xffffff)
 soft(snow,.008,.06,.02,.01,.008,.01,0xf2f9ff)
 // ---- Pine sprig: twig, needle fans and winter berries ----------------------
 const sprig=prop('sprig')
 rod(sprig,[0,-.07,0],[.004,.03,0],.011,0x6b4a2e)
 rod(sprig,[.004,.03,0],[-.006,.085,.004],.008,0x6b4a2e)
 for(let i=0;i<9;i++){
  const y=-.01+i*.011,side=i%2?1:-1,x=.03*side
  soft(sprig,x*1.05,y+.016,.012*sin(i*3),.017,.068,.012,[0x4e6c40,0x648553,0x3f5c38][i%3]).rotation.z=-side*.62
  if(i%2===0)soft(sprig,x*.45,y+.03,-.014,.014,.05,.011,0x577a49).rotation.z=side*.32
 }
 soft(sprig,-.004,.1,.002,.018,.05,.014,0x5d8050).rotation.z=.06
 for(const [bx,by,bz] of [[.026,.018,.022],[.036,.03,.012],[.02,.04,.026],[-.024,.044,.022],[-.012,.06,.014]])
  soft(sprig,bx,by,bz,.032,.032,.032,0xae3120)
 soft(sprig,.04,.036,.02,.008,.008,.008,0xe0674c)
 soft(sprig,-.028,.052,.02,.007,.007,.007,0xe0674c)
 // ---- Bread: golden bannock with scored crust ------------------------------
 const bread=prop('bread')
 soft(bread,0,0,0,.14,.076,.114,0xb2682f)
 soft(bread,0,-.016,0,.128,.046,.104,0x93501f)
 soft(bread,0,.014,0,.118,.052,.092,0xcf7f3a)
 for(const x of [-.036,0,.036])soft(bread,x,.035,.005,.018,.012,.076,0xf5c983).rotation.y=.55
 soft(bread,.048,.022,.036,.024,.014,.024,0xe2a45c)
 soft(bread,-.05,.02,-.032,.02,.012,.022,0x965626)
 // ---- Enamel bowl with stew ------------------------------------------------
 const bowl=prop('bowl')
 can(bowl,0,-.051,0,.102,.014,.102,0x2a4553)
 piece(bowl,0,-.006,0,.176,.1,.176,0xe7e1d1,bowlShape)
 piece(bowl,0,.02,0,.178,.032,.178,0x2e5668,bowlBand)
 piece(bowl,0,.049,0,1,1,1,0x273f4d,bowlRim).rotation.x=PI/2
 const stew=can(bowl,0,.046,0,.162,.008,.162,0xa8532a)
 const bowlChunks=[]
 const chunk=(kind,x,z,w,h,d,c,ry=0)=>{const m=soft(bowl,x,.052+(kind==='berry'?.004:0),z,w,h,d,c);m.rotation.y=ry;m.userData.kind=kind;bowlChunks.push(m)}
 for(const [x,z,ry] of [[-.03,.02,.3],[.022,.032,1.1],[.036,-.022,2.0],[-.018,-.034,.8]])chunk('veg',x,z,.024,.012,.018,0xe08a3a,ry)
 for(const [x,z,ry] of [[.004,.004,.2],[-.042,-.014,1.4],[.026,-.04,2.4]])chunk('veg',x,z,.026,.013,.022,0xe7cf98,ry)
 for(const [x,z,ry] of [[-.008,.042,.9],[.044,.012,1.7],[-.036,.03,.4],[.008,-.02,2.2],[-.026,.006,1.0]])chunk('green',x,z,.02,.008,.024,0x4c7a45,ry)
 for(const [x,z,ry] of [[.014,.016,.6],[-.022,-.004,1.9],[.038,-.006,.2],[-.004,.028,1.3],[.002,-.034,.9],[-.04,.016,2.6]])chunk('bean',x,z,.022,.011,.015,0x8a3a24,ry)
 for(const [x,z] of [[.018,.022],[-.024,-.018],[.03,-.012],[-.008,.036],[-.034,.006]])chunk('berry',x,z,.018,.018,.018,0x8e2233)
 for(const [x,z,ry] of [[-.006,.012,.3],[.016,-.02,1.9]])chunk('cream',x,z,.052,.006,.016,0xf3e2bc,ry)
 // ---- Wooden spoon (bowl at -y, handle up to +y) ---------------------------
 const spoon=prop('spoon')
 can(spoon,0,-.004,0,.018,.252,.016,0xb57c46)
 can(spoon,0,.122,0,.028,.028,.02,0xa36b3a)
 soft(spoon,0,-.136,0,.056,.02,.076,0x9a5c30)
 soft(spoon,0,-.13,0,.044,.016,.062,0xc98e56)
 // ---- Mallet: grip origin, head at +y .19, faces on local z -----------------
 const mallet=prop('mallet')
 can(mallet,0,.06,0,.03,.29,.03,0xa6683a)
 can(mallet,0,-.088,0,.038,.014,.038,0x84502c)
 can(mallet,0,-.012,0,.035,.086,.035,0x5c3a25)
 for(const y of [-.05,-.012,.026])can(mallet,0,y,0,.037,.007,.037,0x7d5636)
 can(mallet,0,.19,0,.094,.166,.094,iron).rotation.x=PI/2
 for(const z of [-.085,.085]){
  can(mallet,0,.19,z,.102,.018,.102,0x98a3a6).rotation.x=PI/2
  can(mallet,0,.19,z*.92,.09,.006,.09,0x39434b).rotation.x=PI/2
 }
 piece(mallet,0,.243,0,.016,.024,.03,0xcaa06a)
 piece(mallet,0,.238,.045,.02,.01,.03,0x2f373d)
 // ---- Work board (origin at top centre), with nail + kerf ------------------
 const board=prop('board')
 piece(board,0,-.0225,0,.52,.045,.158,0xb2713a)
 piece(board,0,-.003,-.066,.5,.008,.024,0xcb8c50)
 piece(board,0,-.003,.066,.5,.008,.024,0xcb8c50)
 for(let i=0;i<6;i++)piece(board,.02*sin(i*1.7),.0005,(i-2.5)*.022,.4+.05*sin(i),.0015,.0026,0x8f5128)
 soft(board,.12,.001,.034,.024,.002,.016,0x8a4d27)
 piece(board,.19,-.046,0,.02,.01,.16,0x9d6133)
 piece(board,-.2,-.046,0,.02,.01,.16,0x9d6133)
 const nail=group(board,-.02,0,.004)
 can(nail,0,0,0,.011,.072,.011,0x8d979a)
 can(nail,0,.037,0,.021,.006,.021,0xa7b0b0)
 const kerf=piece(board,.105,.002,.0,.005,.002,.15,0x4a2a18)
 kerf.visible=false
 // ---- Handsaw: origin at blade root, blade along -z, teeth along -y, handle +z
 const saw=prop('saw')
 piece(saw,0,-.008,-.2,.005,.064,.4,0x9ba7b1)
 piece(saw,0,.028,-.2,.008,.012,.4,0xb9c3c9)
 piece(saw,0,-.026,-.2,.006,.008,.38,0x7e8b96)
 for(let i=0;i<19;i++)piece(saw,0,-.05,-.03-i*.0205,.005,.02,.017,0x7f8c98).rotation.x=PI/4
 for(const z of [-.014,-.05])can(saw,0,.002,z,.013,.06,.013,0xb38c52).rotation.z=PI/2
 piece(saw,0,.006,.086,.03,.118,.034,0x8a4a26)
 piece(saw,0,.057,.052,.03,.03,.1,0x8a4a26)
 piece(saw,0,-.048,.05,.03,.028,.092,0x8a4a26)
 piece(saw,.017,.004,.09,.004,.066,.02,0xa8673a)
 piece(saw,-.017,.004,.09,.004,.066,.02,0x7a3f20)
 // ---- Bandage roll: axis along +y, spiral ends -----------------------------
 const band=prop('band')
 can(band,0,0,0,.072,.066,.072,0xefe0c2)
 can(band,0,.034,0,.052,.003,.052,0xe1cda6)
 can(band,0,.036,0,.03,.003,.03,0xd2ba90)
 can(band,0,.037,0,.012,.004,.012,0xb89c74)
 can(band,0,-.034,0,.052,.003,.052,0xdcc7a0)
 can(band,0,-.036,0,.03,.003,.03,0xcdb48a)
 soft(band,-.028,0,.026,.05,.06,.018,0xe8d6b4)
 // ---- Folded canvas with hem and stitches ----------------------------------
 const cloth=prop('cloth')
 piece(cloth,0,0,0,.212,.034,.14,0xb9a47c).material.map=textile
 piece(cloth,-.02,-.008,.008,.172,.022,.118,0xa48f68).material.map=textile
 piece(cloth,0,.019,-.046,.214,.008,.042,0xcdb992).material.map=textile
 piece(cloth,0,.0185,.052,.202,.003,.004,0x7d6a4a)
 piece(cloth,.085,-.004,.01,.02,.04,.118,0x9a8560)
 const stitches=[]
 for(let i=0;i<5;i++){
  const s=piece(cloth,-.066+i*.03,.0205,.002,.022,.003,.005,0xf3e3bd)
  s.rotation.y=.12;s.visible=false;stitches.push(s)
 }
 // ---- Needle & thread ------------------------------------------------------
 const needle=prop('needle')
 can(needle,0,.005,0,.0042,.11,.0042,0xc8d1d6)
 piece(needle,0,-.052,0,.0024,.012,.0024,0xdfe6ea)
 piece(needle,0,.06,0,.007,.014,.003,0xb6c1c8)
 piece(needle,0,.06,0,.0024,.006,.004,0x4a555b)
 const thread=new T.Mesh(block,new T.MeshLambertMaterial({color:0xf3e3bd}));root.add(thread);thread.visible=false
 // ---- Field radio: speaker grille, tuning window, dial, antenna ------------
 const radio=prop('radio')
 piece(radio,0,0,0,.1,.152,.056,0x2e4347)
 piece(radio,0,-.008,-.031,.08,.118,.016,0x223336)
 piece(radio,0,.042,.029,.086,.064,.006,0x3b5559)
 for(let i=0;i<4;i++)piece(radio,0,.058-.013*i,.033,.064,.005,.004,0x122021)
 for(const x of [-.036,.036])for(const y of [.066,.018])soft(radio,x,y,.033,.007,.007,.004,0x90a09f)
 piece(radio,0,.008,.029,.064,.022,.005,0xd9cfad)
 for(let i=0;i<5;i++)piece(radio,-.026+i*.013,.0005,.0325,.002,.007,.002,0x5e5a48)
 const radioNeedle=piece(radio,0,.008,.033,.004,.017,.003,0xb03424)
 can(radio,.03,-.036,.03,.034,.02,.034,0x8c9799).rotation.x=PI/2
 can(radio,.03,-.036,.042,.022,.006,.022,0x6d797b).rotation.x=PI/2
 const dial=group(radio,.03,-.036,.045)
 piece(dial,0,.007,0,.005,.022,.004,0x152325)
 can(radio,-.03,-.036,.03,.024,.018,.024,0x586d70).rotation.x=PI/2
 const led=soft(radio,.038,.068,.029,.012,.012,.007,0x4b7c58)
 const antenna=group(radio,-.036,.074,0)
 can(antenna,0,.014,0,.018,.03,.018,0x223236)
 can(antenna,0,.062,0,.011,.07,.011,0x77858a)
 can(antenna,0,.118,0,.007,.052,.007,0x93a0a3)
 soft(antenna,0,.148,0,.014,.014,.014,0x1f2d30)
 piece(radio,.051,-.005,0,.006,.088,.04,0x1e3033)
 piece(radio,-.051,-.005,0,.006,.088,.04,0x1e3033)
 // ---- Camera: leatherette body, silver top plate, lens, viewfinder ---------
 const cam=prop('camera')
 piece(cam,0,0,0,.132,.07,.046,0x3b4547).material.map=textile
 piece(cam,0,.042,0,.134,.022,.048,0xb6bfc0)
 piece(cam,0,-.044,0,.134,.014,.048,0x98a2a4)
 piece(cam,0,0,-.024,.124,.048,.006,0x262e30)
 piece(cam,0,-.004,.024,.099,.042,.004,0x30393b)
 piece(cam,.058,-.004,.024,.004,.058,.004,0x1c2426)
 can(cam,-.008,0,-.032,.066,.016,.066,0x8d9799).rotation.x=PI/2
 can(cam,-.008,0,-.052,.052,.03,.052,0x1a2123).rotation.x=PI/2
 can(cam,-.008,0,-.068,.056,.008,.056,0xaab4b6).rotation.x=PI/2
 can(cam,-.008,0,-.073,.04,.004,.04,0x2f5573).rotation.x=PI/2
 soft(cam,-.014,.008,-.076,.012,.008,.003,0x9fcbe8)
 piece(cam,.036,.017,.026,.03,.022,.006,0xaab4b6)
 piece(cam,.036,.017,.029,.022,.014,.003,0x1c3444)
 piece(cam,-.04,.017,.026,.02,.017,.006,0xaab4b6)
 piece(cam,-.04,.017,.029,.012,.01,.003,0x213b4b)
 const shutter=can(cam,.05,.057,0,.018,.014,.018,0xd8dfdf)
 can(cam,-.048,.058,0,.024,.014,.024,0x8e999a)
 piece(cam,-.048,.068,0,.02,.006,.008,0x5d6869)
 piece(cam,0,.055,0,.028,.007,.02,0x5a6466)
 for(const s of [-1,1])can(cam,s*.071,.02,0,.014,.014,.008,0x8e999a).rotation.z=PI/2
 const flash=new T.Sprite(new T.SpriteMaterial({map:haloTexture(),color:0xfff4d6,opacity:0,depthWrite:false,blending:T.AdditiveBlending}))
 flash.material.fog=false;flash.position.set(0,.1,.02);flash.scale.set(.2,.2,1);cam.add(flash);flash.visible=false
 // ---- Fish (fresh trout and smoked) ----------------------------------------
 const fresh=makeFish(false),smokedFish=makeFish(true)
 function makeFish(smoked){
  const g=prop(smoked?'smoked':'fish')
  const back=smoked?0x8c4a2a:0x5b7068,belly=smoked?0xd39b5c:0xc7cdbf,fin=smoked?0x6e3a20:0x5a5244
  soft(g,0,0,0,.29,.078,.056,back)
  soft(g,0,-.012,0,.27,.052,.048,belly)
  soft(g,.108,.004,0,.086,.07,.052,smoked?0x9a5630:0x6b7f76)
  soft(g,-.135,.002,0,.075,.016,.05,fin).rotation.z=.62
  soft(g,-.135,.002,0,.075,.016,.05,fin).rotation.z=-.62
  soft(g,-.012,.045,0,.07,.03,.014,fin).rotation.x=.1
  soft(g,.03,-.024,.022,.05,.016,.01,fin).rotation.z=-.35
  soft(g,.03,-.024,-.022,.05,.016,.01,fin).rotation.z=.35
  soft(g,.1,.016,.024,.022,.022,.012,0xe8e2cf)
  soft(g,.104,.016,.031,.011,.011,.006,0x161a1a)
  soft(g,.105,.018,.034,.004,.004,.003,0xffffff)
  soft(g,.086,.006,.026,.03,.006,.018,smoked?0x5d3018:0x465852).rotation.y=.45
  for(let i=0;i<6;i++)soft(g,-.08+i*.028,.026-.004*(i%2),.02*sin(i*2.3),.012,.01,.012,smoked?0x5f3119:0x3e514b)
  return g
 }
 // ---- Fuel canister for pouring gas ----------------------------------------
 const canister=prop('canister')
 piece(canister,0,-.01,0,.13,.186,.078,0xc2542e)
 piece(canister,0,.092,0,.11,.028,.062,0xb04a28)
 piece(canister,0,-.106,0,.135,.016,.082,0x8f3a22)
 piece(canister,.014,.122,0,.086,.014,.026,0x8f3a22)
 piece(canister,.058,.112,0,.014,.034,.014,0x8f3a22)
 piece(canister,0,.004,.04,.086,.086,.004,0xa84626).rotation.z=PI/4
 piece(canister,0,.004,.04,.086,.086,.004,0xa84626).rotation.z=-PI/4
 can(canister,.062,.122,0,.022,.06,.022,0x9aa4a6).rotation.z=-.5
 can(canister,.084,.146,0,.026,.016,.026,0x38464b).rotation.z=-.5
 // ---- Dynamic helpers: bandage wrap, bandage tail, pour stream -------------
 const bandage=new T.Mesh(bandageShape,new T.MeshLambertMaterial({color:0xefe0c2}));root.add(bandage);bandage.visible=false
 const tail=new T.Mesh(block,new T.MeshLambertMaterial({color:0xeddcba}));root.add(tail);tail.visible=false
 const streamG=group(root);streamG.visible=false
 const streamMesh=piece(streamG,0,-.5,0,.013,1,.013,0xb7dceb,streamShape)
 streamMesh.material.transparent=true;streamMesh.material.depthWrite=false;streamMesh.material.opacity=.62
 soft(streamG,0,0,0,.02,.014,.02,0xdff1f8)

 // ---- Math helpers (no per-frame allocations) -------------------------------
 const shown=[]
 const _v1=new T.Vector3(),_v2=new T.Vector3(),_v3=new T.Vector3(),_v4=new T.Vector3()
 const _q1=new T.Quaternion(),_q2=new T.Quaternion(),_m1=new T.Matrix4()
 const UP=new T.Vector3(0,1,0)
 function at(g,x,y,z,rx=0,ry=0,rz=0){
  g.visible=true;g.position.set(x,y,z);g.rotation.set(rx,ry,rz);g.scale.set(1,1,1);shown.push(g)
 }
 function poseQ(g,x,y,z,q){
  g.visible=true;g.scale.set(1,1,1);g.position.set(x,y,z);g.quaternion.copy(q);shown.push(g)
 }
 // Point local +y along (hx,hy,hz), local +z as close as possible to F.
 function yAxis(g,x,y,z,hx,hy,hz,fx,fy,fz){
  _v1.set(hx,hy,hz).normalize()
  _v2.set(fx,fy,fz);_v2.addScaledVector(_v1,-_v2.dot(_v1))
  if(_v2.lengthSq()<1e-8)_v2.set(0,0,1).addScaledVector(_v1,-_v1.z)
  _v2.normalize();_v3.crossVectors(_v1,_v2);_m1.makeBasis(_v3,_v1,_v2)
  g.visible=true;g.scale.set(1,1,1);g.position.set(x,y,z);g.quaternion.setFromRotationMatrix(_m1);shown.push(g)
 }
 // Point local -z along (dx,dy,dz), local +y as close as possible to U.
 function zAxis(g,x,y,z,dx,dy,dz,ux,uy,uz){
  _v1.set(-dx,-dy,-dz).normalize()
  _v2.set(ux,uy,uz);_v2.addScaledVector(_v1,-_v2.dot(_v1))
  if(_v2.lengthSq()<1e-8)_v2.set(0,1,0).addScaledVector(_v1,-_v1.y)
  _v2.normalize();_v3.crossVectors(_v2,_v1);_m1.makeBasis(_v3,_v2,_v1)
  g.visible=true;g.scale.set(1,1,1);g.position.set(x,y,z);g.quaternion.setFromRotationMatrix(_m1);shown.push(g)
 }
 // Unit box mesh stretched between two points (width across local x, thickness local z).
 function stretch(g,ax,ay,az,bx,by,bz,w,t){
  _v1.set(bx-ax,by-ay,bz-az);const len=_v1.length()||.001;_v1.multiplyScalar(1/len)
  _v2.set(0,0,1);_v2.addScaledVector(_v1,-_v2.dot(_v1))
  if(_v2.lengthSq()<1e-8)_v2.set(1,0,0).addScaledVector(_v1,-_v1.x)
  _v2.normalize();_v3.crossVectors(_v1,_v2);_m1.makeBasis(_v3,_v1,_v2)
  g.visible=true;g.position.set((ax+bx)*.5,(ay+by)*.5,(az+bz)*.5);g.quaternion.setFromRotationMatrix(_m1);g.scale.set(w,len,t);shown.push(g)
 }
 function loc(prop,lx,ly,lz,out){return out.set(lx,ly,lz).applyQuaternion(prop.quaternion).add(prop.position)}
 // Hand frame: local -z = finger direction F, local -y = palm normal P,
 // local +x = across the palm (thumb sits at -side*x).
 function basisQ(q,fx,fy,fz,px,py,pz){
  _v1.set(-fx,-fy,-fz).normalize()
  _v2.set(-px,-py,-pz);_v2.addScaledVector(_v1,-_v2.dot(_v1))
  if(_v2.lengthSq()<1e-8)_v2.set(0,1,0).addScaledVector(_v1,-_v1.y)
  _v2.normalize();_v3.crossVectors(_v2,_v1);_m1.makeBasis(_v3,_v2,_v1)
  q.setFromRotationMatrix(_m1);return q
 }
 function setHand(side,x,y,z,q,curl,weight,pinch){
  const h=hands[side>0?1:0]
  h.hand.visible=h.sleeve.visible=weight>.001
  if(!h.hand.visible)return
  h.hand.quaternion.copy(q)
  _v4.set(0,0,.143).applyQuaternion(q)
  h.hand.position.set(x,y,z).add(_v4)
  // Connect the cuff to an elbow below the viewport, independently of wrist flex.
  _v4.set(side*.335,-.63,-.29).sub(h.hand.position)
  const len=_v4.length()
  h.sleeve.position.copy(h.hand.position).addScaledVector(_v4,.5)
  h.sleeve.scale.y=len+.045
  h.sleeve.quaternion.setFromUnitVectors(UP,_v4.normalize())
  h.close(curl,pinch)
 }
 // Knuckle target at (x,y,z) with finger direction F and palm normal P.
 function aim(side,x,y,z,fx,fy,fz,px,py,pz,curl,weight,pinch=false){
  basisQ(_q1,fx,fy,fz,px,py,pz)
  setHand(side,x,y,z,_q1,curl,weight,pinch)
 }
 // Hand wrapped around a prop: (lx,ly,lz) is the grip socket on the prop,
 // +H is the direction the thumb points along the grip, P0 is the desired palm
 // normal (camera space); F = (-side*H) x P.
 function wrapHand(side,x,y,z,hx,hy,hz,px,py,pz,curl,weight,pinch=false){
  _v1.set(hx,hy,hz).normalize()
  _v2.set(px,py,pz);_v2.addScaledVector(_v1,-_v2.dot(_v1))
  if(_v2.lengthSq()<1e-8)_v2.set(0,0,1).addScaledVector(_v1,-_v1.z)
  _v2.normalize()
  _v3.crossVectors(_v1,_v2).multiplyScalar(-side)
  aim(side,x,y,z,_v3.x,_v3.y,_v3.z,_v2.x,_v2.y,_v2.z,curl,weight,pinch)
 }
 function grip(side,prop,lx,ly,lz,hx,hy,hz,px,py,pz,curl,weight,pinch=false){
  loc(prop,lx,ly,lz,_v4)
  wrapHand(side,_v4.x,_v4.y,_v4.z,hx,hy,hz,px,py,pz,curl,weight,pinch)
 }
 // Hand wrapped around a prop whose thumb axis is the prop's local +y.
 function handOn(side,prop,lx,ly,lz,hx,hy,hz,px,py,pz,curl,weight,pinch=false){
  loc(prop,lx,ly,lz,_v4)
  _v1.set(hx,hy,hz).applyQuaternion(prop.quaternion)
  _v2.set(px,py,pz).applyQuaternion(prop.quaternion)
  _v3.crossVectors(_v1,_v2).multiplyScalar(-side)
  aim(side,_v4.x,_v4.y,_v4.z,_v3.x,_v3.y,_v3.z,_v2.x,_v2.y,_v2.z,curl,weight,pinch)
 }
 // Hand whose pinch pocket holds a small prop at world point (x,y,z).
 function pocket(side,x,y,z,fx,fy,fz,px,py,pz,curl,weight,pinch=false){
  basisQ(_q1,fx,fy,fz,px,py,pz)
  _v4.set(0,-.034,-.018).applyQuaternion(_q1)
  setHand(side,x-_v4.x,y-_v4.y,z-_v4.z,_q1,curl,weight,pinch)
 }
 // Per-item stew colours and chunk groups for the enamel bowl.
 const STEW={broth:[0xb56a2a,['veg','cream']],meal:[0xa8532a,['veg','green','bean','cream']],chowder:[0xe0c58f,['veg','cream']],beans:[0x9a3f26,['bean','cream']],jam:[0x7d1f2e,['berry']]}
 function serveBowl(kind){
  const [color,kinds]=STEW[kind]||STEW.meal
  stew.material.color.setHex(color)
  for(const m of bowlChunks)m.visible=kinds.includes(m.userData.kind)
 }
 for(const h of hands){
  h.sleeve=can(root,0,0,0,.128,.4,.128,0x355653)
  h.sleeve.material.map=textile
  h.hand.name=h.side>0?'right glove':'left glove'
 }
 const center=new T.Vector3(0,0,0)

 return function pose(gesture,dt,walk,run,phase,time,lag,mitts){
  for(const g of shown)g.visible=false
  shown.length=0
  for(const h of hands){h.hand.visible=h.sleeve.visible=false;h.lining.visible=!!mitts}
  mug.visible=false
  const {name,item,u=0}=gesture||{}
  const wave=sin(TAU*u)
  // Hands rise into frame and withdraw at the ends of every action.
  const up=env(u,0,.17,.83,1),lower=.42*(1-up)

  // ---- Inventory transfer: the world prop flies to/from the cupped hands ---
  if(gesture?.source){
   const out=name==='place'
   const {grip,lower:lo,reach}=transferPose(out,u)
   center.set(.024*wave,-.088-.155*reach-lo-.006*sin(PI*clamp((u-.48)/.22,0,1))*(out?0:1),-.438-.345*reach)
   const id=typeof gesture.source==='string'?gesture.source:gesture.source.id
   const half=id==='log'?.195:FISH_ITEMS.has(id)?.125:SOFT_ITEMS.has(id)?.06:CARRY_BOX.has(id)?.1:id==='snow'?.115:CARRY_SMALL.has(id)?.083:.11
   const wide=half+.06*(1-grip)
   const tilt=(1-grip)
   for(const side of [-1,1]){
    const lift=side>0?.012:0
    aim(side,center.x+side*wide,center.y-.022-lift,center.z+.018,
      -side*(.16+.12*tilt),.36+.08*tilt,-.9,
      side*(.5+.12*tilt),.8-.26*tilt,.26, .12+.82*grip, 1)
   }
   return center
  }

  // ---- Relaxed walking hands (standing idle keeps them hidden) --------------
  if(!name||walk>.005&&up<.04){
   for(const side of [-1,1]){
    const swing=side*sin(phase*PI),sway=sin(time*2.7)*.004
    const y=-.205+walk*(.018+.036*swing)+run*(.052+.02*swing)+sway-(name?up*4.5:0)
    aim(side,side*(.262-.035*run)+lag+swing*.012,y,-.45-.04*run-.03*swing*run,
      -side*(.24+.08*run),.05+.3*run,-.97,
      -side*.18,-.78+.3*run,-.6, .36+.3*run+.06*swing, walk)
   }
  }else if(name==='sip'){
   // Both hands cradle the mug and lift it to the mouth; the tilt peaks on the sip beat.
   const tea=item==='tea'
   const lift=env(u,.1,.42,.58,.88)
   const tilt=ease(.3,.5,u)*(1-ease(.58,.78,u))
   const antic=ease(0,.12,u)*(1-ease(.12,.28,u))
   const x=.052*(1-lift)+.012+.004*wave*lift
   const y=-.118+.052*lift-.01*antic-lower
   const z=-.472+.105*lift
   const rx=tilt*.58+.05*lift,ry=.05*wave*lift,rz=-.05*tilt
   at(mug,x,y,z,rx,ry,rz)
   mug.children[1].material.color.setHex(tea?0x6a3719:0x6fa2b3)
   steam.forEach((v,i)=>{
    const f=(u*2.3+i*.25)%1
    v.visible=tea
    v.position.set(.016*sin(i*3+8*f)*(1+.5*f),.06+.135*f,.012*cos(i*2+7*f))
    v.scale.set(.06+.075*f,.1+.11*f,1);v.material.opacity=sin(PI*f)*.16
   })
   grip(-1,mug,-.064,-.024,.024, 0,.95,-.08*tilt, .68,.06,.73, .74+.18*lift, up)
   grip(1,mug,.064,-.022,.024, 0,.95,-.08*tilt, -.68,.06,.73, .78+.16*lift, up)
  }else if(name==='pour'){
   // Tip the mug (or fuel canister) forward; a stream falls from the lip.
   const fuel=item==='gas'
   const lift=env(u,.1,.42,.66,.9)
   const tip=ease(.26,.46,u)*(1-ease(.64,.84,u))
   const wob=sin((u-.46)*26)*.035*ease(.44,.5,u)*(1-ease(.58,.7,u))
   if(!fuel){
    const x=.075-.02*lift,y=-.118+.105*lift-lower,z=-.47-.02*lift
    const rx=-.9*tip+wob,ry=.24*tip,rz=-.06*tip
    at(mug,x,y,z,rx,ry,rz)
    mug.children[1].material.color.setHex(item==='tea'?0x6a3719:0x6fa2b3)
    for(const v of steam)v.visible=false
    grip(-1,mug,-.064,-.024,.024, 0,.92,-.3*tip, .68,.06,.73, .76+.16*tip, up)
    grip(1,mug,.064,-.02+.008*tip,.024, 0,.92,-.3*tip, -.68,.06,.73, .82+.12*tip, up)
    if(tip>.03){
     loc(mug,0,.05,-.058,_v4)
     const len=.17+.04*tip
     at(streamG,_v4.x,_v4.y,_v4.z-.006)
     streamMesh.material.color.setHex(0xb7dceb)
     streamMesh.scale.set(.015,len,.015);streamMesh.position.y=-len*.5
     streamMesh.material.opacity=.66*min(1,tip*2.2)
    }
   }else{
    const x=.085-.015*lift,y=-.07+.03*lift-lower,z=-.465
    const rx=-.78*tip+wob,ry=0,rz=-.1*tip
    at(canister,x,y,z,rx,ry,rz)
    grip(-1,canister,-.062,-.076,.036, 0,.9,-.3*tip, .48,.06,.88, .8+.1*tip, up)
    grip(1,canister,.052,-.074,.038, 0,.9,-.3*tip, -.48,.06,.88, .84+.08*tip, up)
    if(tip>.03){
     loc(canister,.084,.154,0,_v4)
     const len=.15+.04*tip
     at(streamG,_v4.x,_v4.y,_v4.z-.004)
     streamMesh.material.color.setHex(0xd9a95e)
     streamMesh.scale.set(.01,len,.01);streamMesh.position.y=-len*.5
     streamMesh.material.opacity=.42*min(1,tip*2.2)
    }
   }
  }else if(name==='stir'){
   // Left hand steadying the bowl, right hand stirring in circles that land on each beat.
   const kind=BOWL_ITEMS.has(item)?item:'meal'
   const bx=-.088,by=-.148+sin(TAU*2*u)*.003-lower,bz=-.49
   at(bowl,bx,by,bz,.24+sin(TAU*u)*.02,-.12,.05)
   serveBowl(kind)
   aim(-1,bx-.09,by+.03,bz+.02, .78,.3,-.55, .4,.72,.57, .5+.05*sin(TAU*2*u), up)
   const a=TAU*(2.857*(u-.33))
   loc(bowl,.046*cos(a),.05+.006*max(0,sin(a+.6)),.036*sin(a),_v4)
   const hx=_v4.x+.115+.012*cos(a),hy=_v4.y+.075,hz=_v4.z+.055
   _v1.set(hx-_v4.x,hy-_v4.y,hz-_v4.z).normalize()
   const sx=_v4.x+_v1.x*.136,sy=_v4.y+_v1.y*.136,sz=_v4.z+_v1.z*.136
   yAxis(spoon,sx,sy,sz,_v1.x,_v1.y,_v1.z,0,-.25,1)
   wrapHand(1,sx+_v1.x*.07,sy+_v1.y*.07,sz+_v1.z*.07,_v1.x,_v1.y,_v1.z,-.55,-.3,.78,.78+.1*sin(a),up)
  }else if(name==='eat'||name==='share'){
   const share=name==='share'
   const bowlItem=BOWL_ITEMS.has(item)
   if(bowlItem){
    // Cradled bowl tips toward the spoon; the spoon scoops, rises to the mouth on the beat and returns.
    const kind=item
    const t=env(u,.12,.42,.6,.92)
    const dip=ease(.02,.14,u)*(1-ease(.16,.34,u))
    const bx=-.118,by=-.158-lower+.004*sin(TAU*2*u),bz=-.485
    at(bowl,bx,by,bz,.24-.06*t+.05*dip,-.16,-.2+.1*t+.06*dip)
    serveBowl(kind)
    aim(-1,bx-.088,by+.032,bz+.02, .76,.3,-.58, .4,.72,.57, .48+.08*t, up)
    loc(bowl,-.016,.052,.036,_v4)
    const ax=_v4.x,ay=_v4.y,az=_v4.z
    const mx=share?.07:.028,my=share?-.08:-.05,mz=share?-.45:-.385
    const hx=lerp(ax,mx,t)+.03*sin(PI*t),hy=lerp(ay,my,t)+.028*sin(PI*t),hz=lerp(az,mz,t)
    // handle runs from the spoon head out to the right hand
    const hdx=lerp(.84,.95,t),hdy=lerp(.42,-.08,t),hdz=lerp(.3,-.14,t)
    const hn=1/sqrt(hdx*hdx+hdy*hdy+hdz*hdz)
    const Hx=hdx*hn,Hy=hdy*hn,Hz=hdz*hn
    const sx=hx+Hx*.136,sy=hy+Hy*.136,sz=hz+Hz*.136
    yAxis(spoon,sx,sy,sz,Hx,Hy,Hz,0,-.2,1)
    wrapHand(1,sx+Hx*.07,sy+Hy*.07,sz+Hz*.07,Hx,Hy,Hz,-.5,-.25,.8,.8+.08*t,up)
   }else{
    // Finger food: right hand pinches the bite and raises it to the mouth on the beat.
    const food=item==='smoked'?smokedFish:item==='fish'?fresh:SOFT_ITEMS.has(item)?sprig:bread
    const t=env(u,.14,.44,.6,.92)
    const bite=ease(.56,.72,u)                       // food shrinks once eaten
    const done=share?0:bite
    const x0=.1, y0=-.135-lower, z0=-.45
    const fx=share?lerp(x0,.105,t):lerp(x0,.035,t)
    const fy=share?lerp(y0,-.092,t):lerp(y0,-.062,t)
    const fz=share?lerp(z0,-.47,t):lerp(z0,-.38,t)
    at(food,fx,fy,fz,-.08+.42*t*(share?.4:1),.18-.14*t,.1-.32*t)
    if(done>0)food.scale.setScalar(1-.2*done)
    // left hand hovers open below as a crumb-catcher
    aim(-1,-.085+.015*t,-.155+.04*t-lower,-.47+.02*t, .6,.36,-.72, .15,.78,.6, .34+.12*t, up)
    const holdX=food===fresh||food===smokedFish?fx+.09:food===sprig?fx-.004:fx+.034
    const holdY=food===fresh||food===smokedFish?fy+.012:food===sprig?fy-.012:fy+.008
    pocket(1,holdX,holdY+.016,fz+.034, -.78+.1*t,.3-.1*t,-.55+.12*t, -.25-.1*t,.55-.3*t,.8, .82+.08*(1-t), up, true)
   }
  }else if(name==='hammer'||name==='saw'){
   const cut=name==='saw'
   const bx=-.01,by=-.188,bz=-.55
   const shake=sin(TAU*40*u)*.0015*(bump(u,.318,.03)+bump(u,.735,.03))
   at(board,bx,by+shake,bz,.06,-.08,0)
   // left hand braces the plank from the far-left edge
   aim(-1,bx-.19,by+.03+shake,bz+.045, .3,-.1,-.95, .12,-.93,-.34, .28, up)
   if(!cut){
    let lift
    if(u<.16)lift=ease(.02,.16,u)
    else if(u<.318){const p=(.318-u)/(.318-.16);lift=p*p}
    else if(u<.5)lift=ease(.36,.5,u)
    else if(u<.735){const p=(.735-u)/(.735-.5);lift=p*p}
    else lift=.09*sin(PI*clamp((u-.735)/.06,0,1))
    // nail sinks half on each hit
    nail.position.y=.026-.032*ease(.29,.318,u)-.03*ease(.7,.735,u)
    nail.visible=true;kerf.visible=false
    // impact head target is the nail, raised head hovers up-right
    loc(board,-.02,.03,nail.position.y+shake+.012,_v4)
    const ix=_v4.x,iy=_v4.y,iz=_v4.z
    const gx=lerp(.115,.145,lift),gy=lerp(-.07,-.085,lift)-lower,gz=lerp(-.43,-.405,lift)
    let dx=ix-gx,dy=iy-gy,dz=iz-gz
    const dl=1/sqrt(dx*dx+dy*dy+dz*dz);dx/=dl;dy/=dl;dz/=dl
    const ux=lerp(0,-.16,lift),uy=lerp(0,.93,lift),uz=lerp(0,.34,lift)
    const ul=1/sqrt(ux*ux+uy*uy+uz*uz);dx=lerp(dx,ux/ul,lift);dy=lerp(dy,uy/ul,lift);dz=lerp(dz,uz/ul,lift)
    const hn=1/sqrt(dx*dx+dy*dy+dz*dz);dx*=hn;dy*=hn;dz*=hn
    yAxis(mallet,gx,gy,gz,dx,dy,dz,1,0,0)
    grip(1,mallet,0,.018,0, dx,dy,dz, -.3,.7,.65, .94, up)
   }else{
    // Crosscut saw: three power strokes timed to the saw beats.
    const push=bump(u,.31,.1)+bump(u,.51,.1)+bump(u,.73,.1)
    const lift=.016*max(0,1-push*2.2)
    kerf.visible=true;nail.visible=false
    loc(board,.095,.004,0,_v4)
    const kx=_v4.x,ky=_v4.y,kz=_v4.z
    let dx=-.7,dy=-.17,dz=-.69
    const dl=1/sqrt(dx*dx+dy*dy+dz*dz);dx/=dl;dy/=dl;dz/=dl
    let ux=-.22,uy=.96,uz=-.14
    const ul=1/sqrt(ux*ux+uy*uy+uz*uz);ux/=ul;uy/=ul;uz/=ul
    // blade-root origin so that local mid-tooth (0,-.05,-.18) touches the kerf
    const slide=.1*(push-.22)
    const tx=kx+dx*slide+ux*lift,ty=ky+dy*slide+uy*lift,tz=kz+dz*slide+uz*lift
    _v1.set(-dx,-dy,-dz);_v2.set(ux,uy,uz);_v3.crossVectors(_v2,_v1);_m1.makeBasis(_v3,_v2,_v1)
    _q2.setFromRotationMatrix(_m1)
    _v4.set(0,-.05,-.18).applyQuaternion(_q2)
    poseQ(saw,tx-_v4.x,ty-_v4.y,tz-_v4.z,_q2)
    grip(1,saw,0,.006,.086, ux,uy,uz, -.3,.62,.72, .92, up)
   }
  }else if(name==='wrap'){
   // Left hand held out palm-up; right hand loops the bandage roll around it, pulling tight on the beats.
   const a=TAU*((u-.38)/.25)
   const lx=.008,ly=-.135-lower+.004*sin(TAU*2*u),lz=-.49
   aim(-1,lx,ly,lz, .92,.18,-.34, .04,.86,.5, .6, up)
   const lh=hands[0]
   // wrap centre mid-glove and forearm axis (hand-local +z)
   loc(lh.hand,0,-.03,-.07,_v4)
   const wx=_v4.x,wy=_v4.y,wz=_v4.z
   _v1.set(0,0,1).applyQuaternion(lh.hand.quaternion)
   const ax=_v1.x,ay=_v1.y,az=_v1.z
   const wrapProg=ease(.14,.84,u)
   const taut=.008*(bump(u,.38,.06)+bump(u,.63,.06))
   bandage.visible=true;shown.push(bandage)
   bandage.position.set(wx+ax*.004,wy+ay*.004,wz+az*.004)
   _q1.setFromAxisAngle(_v2.set(1,0,0),PI/2);bandage.quaternion.copy(lh.hand.quaternion).multiply(_q1)
   bandage.scale.set(.148+.012*wrapProg+taut,.03+.052*wrapProg,.14)
   // right hand carries the roll in a tight loop beside the wrap, pulling tight twice
   const ca=cos(a),sa=sin(a)
   const rx=wx+.088+.022*ca,ry=wy+.042*sa,rz=wz+.045+.028*ca
   yAxis(band,rx,ry,rz,ax,ay,az,.1,.2,1)
   _q1.setFromAxisAngle(UP,-TAU*2.2*ease(.1,.86,u));band.quaternion.multiply(_q1)
   pocket(1,rx,ry,rz, -.8+.06*sa,.26-.04*ca,-.54, -.22,.58,.78, .8, up, true)
   // loose tail from the roll to the wrap on the hand
   stretch(tail,lerp(rx,wx,.4),lerp(ry,wy,.4),lerp(rz,wz,.4),wx-ax*.02,wy-ay*.02,wz-az*.02,.048,.004)
  }else if(name==='sew'){
   // Canvas held in the left hand; right hand needle stabs through the seam on each beat.
   const cx=-.05,cy=-.12-lower+sin(TAU*2*u)*.002,cz=-.52
   at(cloth,cx,cy,cz,.38+.03*sin(TAU*u),.16,-.05)
   const prog=ease(.08,.29,u)+ease(.34,.51,u)+ease(.56,.71,u)
   for(let i=0;i<stitches.length;i++)stitches[i].visible=i<=prog
   aim(-1,cx-.108,cy+.022,cz+.012, .62,.3,-.72, .15,-.84,.4, .55, up, true)
   const dip=clamp(bump(u,.31,.07)+bump(u,.54,.07)+bump(u,.73,.07),0,1)
   loc(cloth,-.066+.03*prog,.022+.06*(1-dip),.002,_v4)
   const tipx=_v4.x,tipy=_v4.y,tipz=_v4.z
   let hx=.16,hy=.88,hz=.44
   const hn=1/sqrt(hx*hx+hy*hy+hz*hz);hx*=hn;hy*=hn;hz*=hn
   yAxis(needle,tipx+hx*.05,tipy+hy*.05,tipz+hz*.05,hx,hy,hz,0,-.2,1)
   pocket(1,tipx+hx*.085,tipy+hy*.085,tipz+hz*.085, -.74+.06*dip,.34-.1*dip,-.58, -.42,-.7,.56, .86, up, true)
   // thread from the needle eye back to the last stitch
   loc(cloth,-.066+.03*max(0,prog-1),.024,.004,_v3)
   stretch(thread,tipx+hx*.1,tipy+hy*.1,tipz+hz*.1,_v3.x,_v3.y,_v3.z,.0045,.0045)
  }else if(name==='warm'){
   // Palms rub together in brisk alternating strokes in front of the fire.
   const f=TAU*3.5*(u-.12),a=sin(f)
   const hold=ease(.03,.2,u)*(1-ease(.84,.98,u))
   const lx=-.045+.026*a*hold,ly=-.14+.006*cos(f)-lower,lz=-.49-.03*a*hold
   const rxx=.045+.026*a*hold,ry=ly+.03-.004*cos(f),rz=-.475+.03*a*hold
   aim(-1,lx,ly,lz, .7+.1*cos(f),.36,-.62, .12,.82,.56, .28+.1*abs(a), up)
   aim(1,rxx,ry,rz, -.7+.1*cos(f),.36,-.62, -.12,-.86,-.5, .3+.1*abs(a), up)
  }else if(name==='tune'){
   // Left hand holds the radio; right thumb and finger twist the tuning dial; the LED lights on the click.
   const t=ease(.04,.2,u)*(1-ease(.84,.98,u))
   const rxx=-.05+.01*wave,ryy=-.05-.03*t+.004*sin(TAU*3*u)-lower,rzz=-.46+.02*t
   at(radio,rxx,ryy,rzz,.04,.32+.04*sin(TAU*u),.05)
   const on=u>.56
   led.material.color.setHex(on?0x9df0a6:0x40614a)
   led.material.emissive.setHex(on?0x2d8a3e:0x000000)
   radioNeedle.position.x=lerp(-.024,.024,ease(.1,.8,u))
   dial.rotation.z=-TAU*1.15*ease(.14,.8,u)
   antenna.rotation.z=.05*sin(TAU*1.5*u+.4)
   handOn(-1,radio,-.054,-.064,.002,0,1,0,.84,.08,.52,.8,up)
   loc(radio,.03+.014*sin(dial.rotation.z),-.036,.046,_v4)
   pocket(1,_v4.x+.03,_v4.y-.014,_v4.z+.006, -.82,.34,-.46, -.15,-.75,.64, .76, up, true)
  }else if(name==='camera'){
   // Both hands raise the camera to the eye; the shutter finger presses on the camera beat.
   const raise=env(u,.16,.44,.58,.9)
   const press=bump(u,.5,.04)
   const x=-.004*(1-raise)+.006*wave*(1-raise)
   const y=-.14+.086*raise-.005*press-lower
   const z=-.46+.105*raise
   at(cam,x,y,z,-.05*raise+.025*press,.03*wave*(1-raise),.03*wave*(1-raise))
   shutter.position.y=.057-.008*press
   flash.visible=press>.02
   if(flash.visible){flash.material.opacity=.55*press;flash.scale.set(.15+.16*(1-press),.15+.16*(1-press),1)}
   loc(cam,-.063,-.01,.004,_v3)
   pocket(-1,_v3.x,_v3.y,_v3.z, .62,.42,-.66, .5,.55,.67, .56, up)
   loc(cam,.063,-.011+.01*press,.004,_v3)
   pocket(1,_v3.x,_v3.y,_v3.z, -.62,.42,-.66, -.5,.55,.67, .54, up, true)
  }else if(name==='turn'){
   // Right hand reaches out with the index finger and flicks the switch.
   const reach=env(u,.06,.28,.5,.84)
   const flick=bump(u,.46,.1)
   const x=.165-.105*reach+lag*.6,y=-.17+.075*reach+.012*flick-lower,z=-.43-.105*reach-.02*flick
   aim(1,x,y,z, -.4+.08*flick,.58-.34*flick,-.72+.14*flick, -.3-.3*flick,-.66-.14*flick,-.68+.22*flick, .9, up, true)
  }else if(name==='open'){
   // Open palm pushes a door forward and eases back.
   const push=env(u,.08,.4,.58,.95)
   const firm=bump(u,.5,.12)
   const x=.16-.095*push,y=-.15+.095*push-.012*firm-lower,z=-.4-.095*push-.025*firm
   aim(1,x,y,z, -.06+.05*push,.93-.1*firm,-.34+.12*firm, .1,-.3-.12*firm,-.94, .16+.26*firm, up)
  }else if(name==='pet'){
   // Gentle hand strokes down on the beats, lifting between pats.
   const lifted=ease(.03,.15,u)*(1-ease(.2,.34,u))+ease(.38,.5,u)*(1-ease(.52,.66,u))
   const x=.065+.016*lifted,y=-.16+.062*lifted-lower,z=-.505+.03*lifted
   aim(1,x,y,z, -.24,.16,-.96, 0,-1,-.06, .28+.18*lifted+.04*sin(TAU*6*u)*lifted, up)
  }else if(name!=='rest'){
   // Gather / carry / place / feed / snow: reach, grasp, lift, carry, lower, release.
   const out=name==='feed'||name==='place'
   const snowy=name==='snow'||item==='snow'
   const wooden=name==='feed'||item==='log'||item==='deadwood'
   const obj=wooden?log:snowy?snow:SOFT_ITEMS.has(item)?sprig:FISH_ITEMS.has(item)?fresh:packet
   const feed=name==='feed'
   let reach,grip
   if(out){
    if(feed){
     reach=ease(.16,.46,u)+.16*bump(u,.59,.085)
     grip=1-ease(.64,.8,u)
    }else{
     reach=ease(.22,.64,u)
     grip=1-ease(.54,.72,u)
    }
   }else if(snowy){
    reach=1-ease(.34,.62,u)
    grip=.08+.8*ease(.26,.48,u)
   }else{
    reach=1-ease(.3,.62,u)
    grip=ease(.24,.44,u)
   }
   reach=min(reach,1.12)
   const settle=out?0:.01*sin(PI*clamp((u-.58)/.18,0,1))
   const bob=.005*sin(TAU*2*u)*(1-reach)
   const ix=.03+.028*wave*(1-grip)+.01*wave*reach,iy=-.115-.1*reach+settle+bob-lower,iz=-.44-.165*reach
   const half=wooden?.195:snowy?.125:FISH_ITEMS.has(item)?.125:SOFT_ITEMS.has(item)?.062:packet?.122:.11
   let wide=snowy?.1+.045*(1-grip):half+.06*(1-grip)
   const holding=out?u<(feed?.86:.82):snowy?u>.24&&u<.94:u>.2
   if(holding){
    if(wooden){
     at(log,ix,iy,iz,0,lerp(.1*wave,.05,.5),lerp(-.12,.16,reach)-.05*smooth(u))
    }else if(snowy){
     const grow=.22+.78*ease(.24,.52,u)
     at(snow,ix,iy+.022*reach,iz,0,.08*wave,.04*wave)
     snow.scale.setScalar(grow)
     wide=.1+.045*(1-grip)
    }else if(obj===sprig){
     at(sprig,ix,iy-.02,iz,.12+.04*wave,.3*wave,-.3+.06*wave)
    }else if(obj===fresh){
     at(item==='smoked'?smokedFish:fresh,ix,iy+.004,iz,.06+.08*reach,.16*wave,.08*wave)
    }else{
     at(packet,ix,iy,iz,.34-.2*reach,.1*wave,.05*wave)
    }
   }
   if(feed){
    for(const side of [-1,1]){
     aim(side,ix+side*wide,iy-.026,iz+.016, -side*(.16+.16*(1-grip)),.38,-.91, side*(.5+.1*(1-grip)),.8,.28, .14+.8*grip, up)
    }
   }else{
    const cy2=snowy&&holding?iy+.022*reach-.03:iy
    for(const side of [-1,1]){
     aim(side,ix+side*wide,cy2-.024,iz+.018, -side*(.17+.12*(1-grip)),.36+.06*(1-grip),-.9, side*(.5+.12*(1-grip)),.8-.28*(1-grip),.26, .12+.82*grip, up)
    }
   }
  }
 }
}
function smooth(u){return u*u*(3-2*u)}
function haloTexture(){
 const c=document.createElement('canvas');c.width=c.height=64
 const g=c.getContext('2d'),r=g.createRadialGradient(32,32,0,32,32,32)
 r.addColorStop(0,'rgba(255,255,255,1)');r.addColorStop(.35,'rgba(255,255,255,.45)');r.addColorStop(1,'rgba(255,255,255,0)')
 g.fillStyle=r;g.fillRect(0,0,64,64)
 return new T.CanvasTexture(c)
}
