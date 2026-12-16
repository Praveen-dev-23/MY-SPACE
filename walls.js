// The painted panels start above the skirting. Each course ends at the posts,
// so no painted face can compete with a wood face for the same depth.
export function walls(box, lounge, wood, oak){
 const colors=lounge?[0x294747,0x532e21]:[0x879477,0xefd9b1]
 const span=5.60
 for(const side of [0,1]){
   function course(bottom,top,depth,color,panel=-2.98){
     const y=(bottom+top)/2
     if(side)box(panel,y,0,depth,top-bottom,span,color)
     else box(0,y,panel,span,top-bottom,depth,color)
   }
   course(-.04,.28,.34,wood)
   course(.28,.345,.356,oak)
   course(.345,4.11,.24,colors[side],-3.03)
   course(4.11,4.23,.31,oak)
   course(4.23,4.38,.35,wood)
 }
 for(const [x,z] of [[-2.98,-2.98],[-2.98,2.98],[2.98,-2.98]]){
   box(x,2.17,z,.36,4.42,.36,wood)
 }
}
