// Run with the unmodified Fox.glb from the Khronos sample assets (see CREDITS.md).
import * as T from './node_modules/three/build/three.module.js'
import {readFileSync,writeFileSync} from 'node:fs'
const src=readFileSync(process.argv[2])
const length=src.readUInt32LE(12),doc=JSON.parse(src.subarray(20,20+length)),base=28+length
const bone=doc.nodes.map(({translation,rotation})=>{
 const node=new T.Object3D()
 if(translation)node.position.fromArray(translation)
 if(rotation)node.quaternion.fromArray(rotation)
 return node
})
doc.nodes.forEach(({children},i)=>children?.forEach(j=>bone[i].add(bone[j])))
function values(index){
 const a=doc.accessors[index],v=doc.bufferViews[a.bufferView]
 if(a.componentType!==5126||v.byteStride)throw Error('Expect packed float channels')
 return new Float32Array(src.buffer,src.byteOffset+base+(v.byteOffset||0)+(a.byteOffset||0),a.count*({SCALAR:1,VEC3:3,VEC4:4}[a.type]))
}
const pos=i=>new T.Vector3().setFromMatrixPosition(bone[i].matrixWorld)
const output={}
for(const clip of doc.animations){
 const frames=output[clip.name]=[]
 const tracks=clip.channels.map(({target,sampler})=>{
  const {input,output}=clip.samplers[sampler]
  const Track=target.path==='rotation'?T.QuaternionKeyframeTrack:T.VectorKeyframeTrack
  return {node:bone[target.node],prop:target.path==='rotation'?'quaternion':'position',track:new Track('a',values(input),values(output)).createInterpolant()}
 })
 const duration=Math.max(...tracks.map(v=>v.track.parameterPositions.at(-1)))
 for(let i=0;i<Math.round(duration*24);i++){
  for(const {node,prop,track} of tracks)node[prop].fromArray(track.evaluate(i/24))
  bone[0].updateMatrixWorld()
  const pitch=(a,b)=>{const v=pos(b).sub(pos(a));return Math.atan2(-v.z,-v.y)}
  const head=pos(8).sub(pos(7)),tail=pos(17).sub(pos(15))
  // Express rotations relative to each rig's vertical rest pose.
  const row=[(pos(4).y-41)/46,(pos(7).y-52)/46,Math.atan2(head.x,head.z),
    .55-Math.atan2(head.y,head.z),Math.atan2(tail.x,-tail.z),Math.atan2(tail.y,-tail.z)]
  for(const [a,b,c] of [[9,10,11],[22,23,25],[12,13,14],[18,19,21]]){
   const thigh=pitch(a,b)
   row.push(thigh,pitch(b,c)-thigh)
  }
  frames.push(row.map(v=>Math.round(v*1000)))
 }
 console.log(clip.name,frames.length,frames[0],frames.at(-1),frames.map(f=>f[0]).slice(0,30))
}
writeFileSync('gaits.mjs','// Retargeted Fox clips, tomkranis CC BY 4.0. See CREDITS.md.\nexport const gaits='+JSON.stringify(output)+'\n')
