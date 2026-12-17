// A short swipe turns a handheld object over. The tank stops at either end.
export function turnDistance(width){
 return Math.min(width*.57,300)
}
export function dragAngles(dx,dy,distance){
 return {
   yaw:Math.max(-180,Math.min(180,dx*180/distance)),
   pitch:Math.max(-65,Math.min(65,-dy*.4))
 }
}
export function hoverAngles(x,y,limit=7){
 const degrees=limit/Math.max(1,Math.hypot(x,y))
 return {yaw:x*degrees,pitch:-y*degrees}
}
