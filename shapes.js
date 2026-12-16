import * as T from './node_modules/three/build/three.module.js'
// Shared low-poly primitives and parent/child helpers used by the procedural models.
const block=new T.BoxGeometry(),ball=new T.IcosahedronGeometry(.5,1),cylinder=new T.CylinderGeometry(.5,.5,1,14)
function group(parent,x=0,y=0,z=0){
 const g=new T.Group();g.position.set(x,y,z);parent.add(g);return g
}
function piece(parent,x,y,z,w,h,d,c,shape=block){
 const m=new T.Mesh(shape,new T.MeshLambertMaterial({color:c}))
 m.position.set(x,y,z);m.scale.set(w,h,d);parent.add(m);return m
}
function rod(parent,a,b,w,c){
 const dir=new T.Vector3(...b).sub(new T.Vector3(...a))
 const obj=piece(parent,...a,w,dir.length(),w,c,cylinder)
 obj.position.addScaledVector(dir,.5)
 obj.quaternion.setFromUnitVectors(new T.Vector3(0,1,0),dir.normalize())
 return obj
}
export {block,ball,cylinder,group,piece,rod}
