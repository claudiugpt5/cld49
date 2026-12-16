import {coastalHeight} from './coast.mjs'
import {stations as north,border} from './north.mjs'
import {outer,pathDist} from './valley.mjs'
const {abs,max,min,sin,cos,hypot}=Math
const stations=Object.values({...outer,...north})
export const edge=(x,z)=>max(abs(x),abs(z))
export function nearest(x,z){
 let d=Infinity
 for(const p of stations)d=min(d,(x-p.x)**2+(z-p.z)**2)
 return Math.sqrt(d)
}
function level(x,z){
 return 2.2*sin(x*.046)+1.4*cos(z*.062)+.92*cos((x+z)*.079)+max(0,-z-47)*.122+max(0,abs(x)-106)*.049
}
export function ridge(x,z){
 const boundary=edge(x,z)
 let height=level(x,z)
 for(const p of stations){
  const r=(x-p.x)**2+(z-p.z)**2
  if(r<1296){
   const t=min(1,max(0,(Math.sqrt(r)-11)/25)),f=t*t*(3-2*t)
   height=level(p.x,p.z)*(1-f)+height*f
   break
  }
 }
 return coastalHeight(x,z,min(1,max(0,(boundary-54)/18))*height+max(0,border(x,z)-195)*(.32+.16*sin(.26*x+.14*z)+.11*sin(.3*z-.5*x)))
}
export function lane(x,z){
 return edge(x,z)>31&&pathDist(x,z)<2.45
}
export function approach(x,z){
 return pathDist(x,z)<2.9&&edge(x,z)>9
}
