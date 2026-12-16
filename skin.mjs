import * as T from './node_modules/three/build/three.module.js'

// Build a single vertex-coloured skinned surface from cloth sections and trim.
// Coordinates are metres in the designated joint's bind frame.
export function tailor(){
 const positions=[],indices=[],colors=[],joints=[],weights=[],uv=[],bones=[],origin=[]
 const tint=new T.Color(),direction=new T.Vector3(),p=new T.Vector3()
 const primitives=new Map()
 function joint(parent,name,x=0,y=0,z=0){
  const bone=new T.Bone()
  bone.name=name;bone.position.set(x,y,z)
  bone.slot=bones.length
  origin.push(bone.position.clone().add(parent?origin[parent.slot]:new T.Vector3()))
  bones.push(bone);parent?.add(bone)
  return bone
 }
 function vertex(b,x,y,z,c,u,v,other=b,w=0){
  const o=origin[b.slot]
  positions.push(x+o.x,y+o.y,z+o.z)
  tint.setHex(c);colors.push(tint.r,tint.g,tint.b)
  joints.push(b.slot,other.slot,0,0);weights.push(1-w,w,0,0)
  uv.push(u,v)
 }
 function shape(b,type,x,y,z,w,h,d,c,rot){
  if(!primitives.has(type))primitives.set(type,type==='box'?new T.BoxGeometry():new T.SphereGeometry(.5,10,7))
  const geo=primitives.get(type),a=geo.attributes.position,first=positions.length/3
  for(let i=0;i<a.count;i++){
   p.fromBufferAttribute(a,i);p.set(p.x*w,p.y*h,p.z*d)
   if(rot)p.applyQuaternion(rot)
   vertex(b,p.x+x,p.y+y,p.z+z,c,geo.attributes.uv.getX(i),geo.attributes.uv.getY(i))
  }
  for(const k of geo.index.array)indices.push(k+first)
 }
 const box=(b,...a)=>shape(b,'box',...a)
 const oval=(b,...a)=>shape(b,'oval',...a)
 function trim(b,a,end,width,c,depth=width){
  direction.set(end[0]-a[0],end[1]-a[1],end[2]-a[2])
  const length=direction.length()
  const q=new T.Quaternion().setFromUnitVectors(new T.Vector3(0,1,0),direction.normalize())
  box(b,(a[0]+end[0])*.5,(a[1]+end[1])*.5,(a[2]+end[2])*.5,width,length,depth,c,q)
 }
 // Rows are bottom to top. Last values optionally blend a second joint.
 function loft(b,rows,count=16){
  const base=positions.length/3
  rows.forEach(([y,rx,rz,c,z=0,x=0,other=b,weight=0],r)=>{
   for(let j=0;j<count;j++){
    const a=2*Math.PI*j/count
    vertex(b,x+Math.sin(a)*rx,y,z+Math.cos(a)*rz,c,j/count,r/(rows.length-1),other,weight)
    if(r){
     const u=base+(r-1)*count+j,v=base+(r-1)*count+(j+1)%count
     indices.push(u,v,u+count,v,v+count,u+count)
    }
   }
  })
  const last=base+(rows.length-1)*count
  for(let j=1;j<count-1;j++)indices.push(base,base+j+1,base+j,last,last+j,last+j+1)
 }
 function finish(name,material){
  const g=new T.BufferGeometry()
  g.setAttribute('position',new T.Float32BufferAttribute(positions,3))
  g.setAttribute('color',new T.Float32BufferAttribute(colors,3))
  g.setAttribute('uv',new T.Float32BufferAttribute(uv,2))
  g.setAttribute('skinIndex',new T.Uint16BufferAttribute(joints,4))
  g.setAttribute('skinWeight',new T.Float32BufferAttribute(weights,4))
  g.setIndex(indices);g.computeVertexNormals()
  const mesh=new T.SkinnedMesh(g,material||new T.MeshStandardMaterial({vertexColors:true,roughness:.83}))
  mesh.name=name;mesh.add(bones[0])
  mesh.bind(new T.Skeleton(bones))
  mesh.frustumCulled=false
  for(const obj of primitives.values())obj.dispose()
  return mesh
 }
 return {joint,loft,box,oval,trim,finish}
}
