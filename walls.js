// The painted panels start above the skirting. Each course ends at the posts,
// so no painted face can compete with a wood face for the same depth.
export function walls(box, lounge, wood, oak){
 const colors=lounge===2?[0x9aab9a,0xc9af94]:lounge?[0x344c4b,0x332420]:[0x828c7e,0xe8ddcc]
 const span=5.60
 for(const side of [0,1]){
   function course(bottom,top,depth,color,panel=-2.98){
     const y=(bottom+top)/2
     if(side)return box(panel,y,0,depth,top-bottom,span,color)
     return box(0,y,panel,span,top-bottom,depth,color)
   }
   course(-.04,.28,.34,wood)
   course(.28,.345,.356,oak)
   const panel=course(.345,4.065,.24,colors[side],-3.03)
   // The cut-out window mask casts this wall's shadow.
   panel.castShadow=Boolean(side)===Boolean(lounge)
   course(4.065,4.11,.295,wood)
   course(4.11,4.145,.322,oak)
   course(4.145,4.23,.31,wood)
   course(4.23,4.38,.35,wood)
 }
 for(const [x,z] of [[-2.98,-2.98],[-2.98,2.98],[2.98,-2.98]]){
   box(x,2.17,z,.36,4.42,.36,wood)
 }
}
