// Low-level geometry kit for the prop pass (snowmobile, fishing rig, campfire, planter).
// Bakes many small coloured primitives into a single vertex-coloured BufferGeometry so a
// whole prop renders in a handful of draw calls. Presentation only; no gameplay state.
import * as T from './node_modules/three/build/three.module.js'

export const lit=new T.MeshLambertMaterial({vertexColors:true})
export const unlit=new T.MeshBasicMaterial({vertexColors:true})

const {sin,cos,PI,abs,sign,pow,sqrt,min,max,round}=Math
const _va=new T.Vector3(),_qc=new T.Color()
const _e=new T.Euler(),_q=new T.Quaternion(),_p=new T.Vector3(),_s=new T.Vector3(),_m=new T.Matrix4(),_nm=new T.Matrix3()
const _ra=new T.Vector3(),_rb=new T.Vector3(),_rd=new T.Vector3(),_rq=new T.Quaternion(),_rp=new T.Vector3(),_rs=new T.Vector3()
const _ca=new T.Vector3(),_cb=new T.Vector3(),_cd=new T.Vector3(),_cq=new T.Quaternion(),_cp=new T.Vector3(),_cs=new T.Vector3()
const _aa=new T.Vector3(),_ab=new T.Vector3(),_ad=new T.Vector3(),_aq=new T.Quaternion(),_ap=new T.Vector3(),_as=new T.Vector3()
const UP=new T.Vector3(0,1,0),AX=new T.Vector3(0,0,1)

// Shared unit primitives (never mutated).
export const G={
 box:new T.BoxGeometry(1,1,1),
 cyl:new T.CylinderGeometry(.5,.5,1,12),
 ball:new T.IcosahedronGeometry(.5,1),
 orb:new T.IcosahedronGeometry(.5,0),
}
const cache=new Map()
export function torusGeo(r,tube,rad=6,tub=12){
 const k='t'+r+'_'+tube+'_'+rad+'_'+tub
 let g=cache.get(k)
 if(!g){g=new T.TorusGeometry(r,tube,rad,tub);cache.set(k,g)}
 return g
}

// Blend two 0xRRGGBB colours.
export function mixHex(a,b,t){
 t=t<0?0:t>1?1:t
 const ar=a>>16&255,ag=a>>8&255,ab=a&255,br=b>>16&255,bg=b>>8&255,bb=b&255
 return (round(ar+(br-ar)*t)<<16)|(round(ag+(bg-ag)*t)<<8)|round(ab+(bb-ab)*t)
}
export function shadeHex(c,k){
 const r=min(255,round((c>>16&255)*k)),g=min(255,round((c>>8&255)*k)),b=min(255,round((c&255)*k))
 return (r<<16)|(g<<8)|b
}

export class Batch{
 constructor(){this.pos=[];this.nor=[];this.col=[];this.idx=[];this.n=0}
 add(geo,matrix,color){
  const P=geo.attributes.position,N=geo.attributes.normal,C=geo.attributes.color,I=geo.index
  const flat=color!==undefined&&color!==null
  if(flat)_qc.set(color)
  _nm.getNormalMatrix(matrix)
  const base=this.n,pos=this.pos,nor=this.nor,col=this.col
  for(let i=0;i<P.count;i++){
   _va.set(P.getX(i),P.getY(i),P.getZ(i)).applyMatrix4(matrix)
   pos.push(_va.x,_va.y,_va.z)
   if(N){_va.set(N.getX(i),N.getY(i),N.getZ(i)).applyMatrix3(_nm).normalize();nor.push(_va.x,_va.y,_va.z)}
   else nor.push(0,1,0)
   if(flat)col.push(_qc.r,_qc.g,_qc.b)
   else if(C)col.push(C.getX(i),C.getY(i),C.getZ(i))
   else col.push(1,1,1)
  }
  const idx=this.idx
  if(I)for(let i=0;i<I.count;i++)idx.push(base+I.getX(i))
  else for(let i=0;i<P.count;i++)idx.push(base+i)
  this.n+=P.count
  return this
 }
 // geometry centred at x,y,z, scaled w,h,d, Euler rotation (order selectable)
 putO(geo,x,y,z,color,w=1,h=1,d=1,rx=0,ry=0,rz=0,order='XYZ'){
  _e.set(rx,ry,rz,order);_q.setFromEuler(_e);_p.set(x,y,z);_s.set(w,h,d);_m.compose(_p,_q,_s)
  return this.add(geo,_m,color)
 }
 put(geo,x,y,z,color,w=1,h=1,d=1,rx=0,ry=0,rz=0){return this.putO(geo,x,y,z,color,w,h,d,rx,ry,rz,'XYZ')}
 box(x,y,z,w,h,d,c,rx=0,ry=0,rz=0){return this.put(G.box,x,y,z,c,w,h,d,rx,ry,rz)}
 ball(x,y,z,w,h,d,c,rx=0,ry=0,rz=0){return this.put(G.ball,x,y,z,c,w,h,d,rx,ry,rz)}
 orb(x,y,z,w,h,d,c,rx=0,ry=0,rz=0){return this.put(G.orb,x,y,z,c,w,h,d,rx,ry,rz)}
 // cylinder between two [x,y,z] points
 rod(a,b,r,c,geo=G.cyl){
  _ra.fromArray(a);_rb.fromArray(b);_rd.subVectors(_rb,_ra);const len=_rd.length()
  _rq.setFromUnitVectors(UP,_rd.normalize())
  _rp.addVectors(_ra,_rb).multiplyScalar(.5);_rs.set(r*2,len,r*2);_m.compose(_rp,_rq,_rs)
  return this.add(geo,_m,c)
 }
 // place a geometry whose local +Z axis runs from a to b
 align(geo,a,b,color,scale=1){
  _aa.fromArray(a);_ab.fromArray(b);_ad.subVectors(_ab,_aa);const len=_ad.length()
  _aq.setFromUnitVectors(AX,_ad.normalize())
  _ap.addVectors(_aa,_ab).multiplyScalar(.5);_as.setScalar(scale);_m.compose(_ap,_aq,_as)
  return this.add(geo,_m,color)
 }
 // stacked rings around the axis a→b (coil spring)
 coil(a,b,n,R,tube,c,t0=.2,t1=.8){
  _ca.fromArray(a);_cb.fromArray(b);_cd.subVectors(_cb,_ca);const len=_cd.length();_cd.normalize()
  _cq.setFromUnitVectors(AX,_cd)
  const g=torusGeo(R,tube,5,12)
  for(let i=0;i<n;i++){
   const f=t0+(t1-t0)*(n===1?.5:i/(n-1))
   _cp.copy(_ca).addScaledVector(_cd,len*f);_cs.set(1,1,1);_m.compose(_cp,_cq,_cs)
   this.add(g,_m,c)
  }
  return this
 }
 build(mat=lit){
  const g=new T.BufferGeometry()
  g.setAttribute('position',new T.Float32BufferAttribute(this.pos,3))
  g.setAttribute('normal',new T.Float32BufferAttribute(this.nor,3))
  g.setAttribute('color',new T.Float32BufferAttribute(this.col,3))
  g.setIndex(this.n>65535?new T.Uint32BufferAttribute(this.idx,1):new T.Uint16BufferAttribute(this.idx,1))
  g.computeBoundingBox();g.computeBoundingSphere()
  const mesh=new T.Mesh(g,mat)
  this.pos=this.nor=this.col=this.idx=null
  return mesh
 }
}

// Smooth lofted tube along z from superellipse cross-sections.
// secs: [{z, w, h, y=0, x=0, p=.68}] — w/h are half extents. color: hex or (x,y,z,ang,sec)=>hex.
export function loft(secs,color,opts={}){
 const seg=opts.seg||14
 const pos=[],col=[],idx=[],paint=typeof color==='function'?color:null
 if(!paint)_qc.set(color??0xffffff)
 function ring(s){
  const p=s.p??.68,w=s.w??.1,h=s.h??.1,start=pos.length/3,tw=s.tw||0,ct=cos(tw),st=sin(tw)
  for(let i=0;i<seg;i++){
   const a=i/seg*2*PI,ca=cos(a),sa=sin(a)
   const lx=sign(ca)*pow(abs(ca),p)*w,ly=sign(sa)*pow(abs(sa),p)*h
   const x=(s.x||0)+lx*ct-ly*st,y=(s.y||0)+lx*st+ly*ct,z=s.z
   pos.push(x,y,z)
   if(paint)_qc.set(paint(x,y,z,a,s))
   col.push(_qc.r,_qc.g,_qc.b)
  }
  return start
 }
 const starts=secs.map(ring)
 for(let k=0;k<secs.length-1;k++){
  const A=starts[k],B=starts[k+1]
  for(let i=0;i<seg;i++){
   const j=(i+1)%seg
   idx.push(A+i,A+j,B+i,A+j,B+j,B+i)
  }
 }
 function cap(s,front){
  const base=ring(s)
  const c=base+seg
  pos.push(s.x||0,s.y||0,s.z)
  if(paint)_qc.set(paint(s.x||0,s.y||0,s.z,0,s))
  col.push(_qc.r,_qc.g,_qc.b)
  for(let i=0;i<seg;i++){
   const j=(i+1)%seg
   if(front)idx.push(c,base+j,base+i)
   else idx.push(c,base+i,base+j)
  }
 }
 if(opts.caps!==false){cap(secs[0],true);cap(secs[secs.length-1],false)}
 const g=new T.BufferGeometry()
 g.setAttribute('position',new T.Float32BufferAttribute(pos,3))
 g.setAttribute('color',new T.Float32BufferAttribute(col,3))
 g.setIndex(idx);g.computeVertexNormals();g.computeBoundingSphere()
 return g
}

function ccw(points){
 let a=0
 for(let i=0;i<points.length;i++){
  const p=points[i],q=points[(i+1)%points.length]
  a+=p[0]*q[1]-q[0]*p[1]
 }
 return a<0?points.slice().reverse():points
}

// Flat polygon slab (convex or star-shaped from vertex 0) in XY, extruded ±depth/2 along Z.
export function slab(points,depth){
 const pts=ccw(points),d=depth/2,n=pts.length,v=[]
 const tri=(a,b,c)=>{v.push(a[0],a[1],a[2],b[0],b[1],b[2],c[0],c[1],c[2])}
 for(let i=1;i<n-1;i++)tri([pts[0][0],pts[0][1],d],[pts[i][0],pts[i][1],d],[pts[i+1][0],pts[i+1][1],d])
 for(let i=1;i<n-1;i++)tri([pts[0][0],pts[0][1],-d],[pts[i+1][0],pts[i+1][1],-d],[pts[i][0],pts[i][1],-d])
 for(let i=0;i<n;i++){
  const a=pts[i],b=pts[(i+1)%n]
  tri([a[0],a[1],d],[a[0],a[1],-d],[b[0],b[1],-d])
  tri([a[0],a[1],d],[b[0],b[1],-d],[b[0],b[1],d])
 }
 const g=new T.BufferGeometry()
 g.setAttribute('position',new T.Float32BufferAttribute(v,3))
 g.computeVertexNormals();g.computeBoundingSphere()
 return g
}

// Fan-shaped slab around a hub (fin blades), boundary listed in any consistent order.
export function fanSlab(hub,boundary,depth){
 const pts=ccw(boundary),d=depth/2,n=pts.length,v=[]
 const tri=(a,b,c)=>{v.push(a[0],a[1],a[2],b[0],b[1],b[2],c[0],c[1],c[2])}
 const H=[hub[0],hub[1]]
 for(let i=0;i<n;i++){
  const a=pts[i],b=pts[(i+1)%n]
  tri([H[0],H[1],d],[a[0],a[1],d],[b[0],b[1],d])
  tri([H[0],H[1],-d],[b[0],b[1],-d],[a[0],a[1],-d])
  tri([a[0],a[1],d],[a[0],a[1],-d],[b[0],b[1],-d])
  tri([a[0],a[1],d],[b[0],b[1],-d],[b[0],b[1],d])
 }
 const g=new T.BufferGeometry()
 g.setAttribute('position',new T.Float32BufferAttribute(v,3))
 g.computeVertexNormals();g.computeBoundingSphere()
 return g
}

// Surface of revolution around Y from [r,y] profile; colour by hex or (x,y,z)=>hex.
export function lathe(profile,color,seg=14){
 const g=new T.LatheGeometry(profile.map(([r,y])=>new T.Vector2(max(r,0),y)),seg)
 const P=g.attributes.position,C=new Float32Array(P.count*3),paint=typeof color==='function'?color:null
 if(!paint)_qc.set(color)
 for(let i=0;i<P.count;i++){
  if(paint)_qc.set(paint(P.getX(i),P.getY(i),P.getZ(i)))
  C[i*3]=_qc.r;C[i*3+1]=_qc.g;C[i*3+2]=_qc.b
 }
 g.setAttribute('color',new T.BufferAttribute(C,3))
 if(g.attributes.uv)g.deleteAttribute('uv')
 return g
}

// General grid sheet from (u,v)→[x,y,z], u,v in [0,1].
export function sheet(nu,nv,fn){
 const pos=[],idx=[]
 for(let v=0;v<=nv;v++)for(let u=0;u<=nu;u++){
  const p=fn(u/nu,v/nv);pos.push(p[0],p[1],p[2])
 }
 for(let v=0;v<nv;v++)for(let u=0;u<nu;u++){
  const a=v*(nu+1)+u,b=a+1,c=a+nu+1,d=c+1
  idx.push(a,b,c,b,d,c)
 }
 const g=new T.BufferGeometry()
 g.setAttribute('position',new T.Float32BufferAttribute(pos,3))
 g.setIndex(idx);g.computeVertexNormals();g.computeBoundingSphere()
 return g
}
