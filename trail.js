import * as T from './node_modules/three/build/three.module.js'
import {scene,ground} from './world.js'
import {group,piece,ball} from './animation.js'
import {trail} from './rescue.mjs'

// A single instanced draw for heel and toe impressions, rebuilt only on a new route.
export function makeTrail(){
 const root=group(scene),stamp=new T.Object3D()
 const ink=new T.MeshBasicMaterial({color:0x172b41,transparent:true,depthWrite:false})
 const prints=new T.InstancedMesh(ball,ink,240)
 root.add(prints)
 const flags=[0,1].map(()=>{
  const base=group(root),fabric=group(base,0,.92,0)
  piece(base,0,.5,0,.042,1,.04,0x563923)
  piece(base,0,.99,0,.058,.06,.055,0xe9f1f3)
  for(const [x,width,c] of [[.105,.21,0xf5661c],[.245,.07,0xffeda4],[.32,.08,0xf5661c]]){
   const strip=piece(fabric,x,0,0,width,.155,.018,c)
   strip.material.emissive.set(c).multiplyScalar(.39)
  }
  return {base,fabric}
 })
 let last
 return (w,p,t,wind)=>{
  root.visible=w?.phase==='trail'&&Math.hypot(p.x+142,p.z+24)<74
  if(!root.visible)return
  if(last!==w){
   last=w
   const points=trail(w)
   let n=0
   for(let j=0;j<2;j++){
    const a=points[j],b=points[j+1],dx=b.x-a.x,dz=b.z-a.z
    flags[j].base.position.set(a.x,ground(a.x,a.z),a.z)
    const length=Math.hypot(dx,dz),yaw=Math.atan2(dx,dz)
    for(let i=1;i*.57<length;i++){
     const side=i%2?.105:-.105
     for(const toe of [false,true]){
      const along=(i*.57+(toe?.09:-.07))/length
      const x=a.x+dx*along+side*dz/length,z=a.z+dz*along-side*dx/length
      stamp.position.set(x,ground(x,z)+.034,z)
      stamp.scale.set(toe?.145:.11,.042,toe?.214:.122)
      stamp.rotation.set(Math.atan((ground(x,z-.1)-ground(x,z+.1))*5),yaw+side,
       Math.atan((ground(x+.1,z)-ground(x-.1,z))*5),'ZXY')
      stamp.updateMatrix();prints.setMatrixAt(n++,stamp.matrix)
     }
    }
   }
   prints.count=n;prints.instanceMatrix.needsUpdate=true;prints.computeBoundingSphere()
  }
  prints.visible=w.cover<.98
  ink.opacity=.72*(1-w.cover)
  flags.forEach(({base,fabric},i)=>{
   base.visible=i>=w.clue&&Math.hypot(base.position.x-p.x,base.position.z-p.z)<38
   fabric.rotation.z=-.66+.48*wind+.12*Math.sin(6*t+i)
   fabric.rotation.y=.28*Math.sin(t*8+i)+.5
  })
 }
}
