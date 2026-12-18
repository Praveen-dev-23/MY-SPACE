import * as T from 'three'

export const arrivalDuration=1950
const {smoothstep,degToRad}=T.MathUtils

// Each marker starts a run of room-space objects. Keep the hierarchy flat
// until contact lighting, picking proxies and interactive pivots have been built.
export function roomArrival(root,shade){
 const parts=[]
 const contact={value:1}
 function startPart(name,start,twist,duration=900,clearance=0){
   parts.push({name,clearance,start,twist:degToRad(twist),duration,index:root.children.length})
 }
 function assemble(){
   const children=root.children.slice()
   parts.forEach((part,i)=>{
     const pivot=new T.Group()
     pivot.name=part.name
     const floorShadows=[],lights=[]
     const bounds=new T.Box3()
     for(const item of children.slice(part.index,parts[i+1]?.index)){
       // Ground shadows stay on the floor and darken as the object lands.
       if(item.material?.map===shade){
         floorShadows.push(item.material)
         continue
       }
       if(!item.isLight&&!item.isSprite)bounds.expandByObject(item)
       item.traverse(node=>{
         if(node.isLight)lights.push({node,power:0})
       })
       pivot.add(item)
     }
     root.add(pivot)
     const center=bounds.getCenter(new T.Vector3())
     const size=bounds.getSize(new T.Vector3())
     // Allow objects mounted against a wall to turn out into the room.
     const reach=Math.abs(Math.sin(part.twist))
     const arc=new T.Vector3(center.x < -1.4 ? .22+size.z*reach*.52 : 0,0,
       center.z < -1.4 ? .22+size.x*reach*.52 : 0)
     Object.assign(part,{pivot,lights,floorShadows,center,arc})
   })
 }
 function begin(){
   // Capture the current switch state, including lamps the visitor turned off.
   for(const {lights} of parts)for(const light of lights)light.power=light.node.intensity
 }
 function pose(elapsed,dir){
   for(const {pivot,center,arc,clearance,lights,floorShadows,start,duration,twist} of parts){
     const t=T.MathUtils.clamp((elapsed-start)/duration,0,1)
     // Lights stay registered even at zero power to avoid recompiling shaders.
     pivot.visible=t>0||lights.length>0
     const lift=1-smoothstep(t,0,1)
     const size=.001+.999*smoothstep(t,0,.59)
     const angle=dir*twist*lift
     // Rotate about the assembly's center without changing the local coordinates
     // used by the lamp cords, drawers, physics, record and fish.
     pivot.rotation.y=angle
     pivot.scale.setScalar(size)
     pivot.position.copy(center).applyQuaternion(pivot.quaternion).multiplyScalar(-size).add(center)
     pivot.position.y+=lift*T.MathUtils.clamp(4.95-center.y,1.1,3.65)
     pivot.position.addScaledVector(arc,lift*size)
     // Desk accessories clear the shelf and frame before sliding into place.
     pivot.position.z+=clearance*(1-smoothstep(t,.57,1))
     const landing=smoothstep(t,.52,1)
     for(const material of floorShadows)material.opacity=landing
     for(const light of lights)light.node.intensity=light.power*landing
   }
   contact.value=smoothstep(elapsed,920,arrivalDuration)
 }
 return {startPart,assemble,begin,pose,contact}
}
