// Draw the wool patterns in canvas coordinates, then weave in the shared
// cloth grain. Each rosette has a dark outline and a contrasting center.
const rust='#a34a37',wine='#782c2a',cream='#e3c393',indigo='#293539',gold='#c18a52'
function flower(c,x,y,r,petal,center){
 c.save()
 c.translate(x,y)
 c.scale(r,r)
 c.fillStyle=petal
 for(let n=0;n<8;n++){
   c.rotate(Math.PI/4)
   c.beginPath()
   c.ellipse(.56,0,.44,.21,0,0,Math.PI*2)
   c.fill()
 }
 c.fillStyle=center
 c.fillRect(-.29,-.29,.58,.58)
 c.restore()
}

export function carpet(c){
 for(const [inset,color] of [[0,indigo],[3,cream],[6,wine],[13,gold],[15,indigo],[39,gold],[41,wine],[48,cream],[51,indigo],[54,wine]]){
   c.fillStyle=color
   c.fillRect(inset,inset,512-inset*2,512-inset*2)
 }
 for(let i=0;i<4;i++){
   c.save()
   c.translate(256,256)
   c.rotate(i*Math.PI/2)
   c.translate(-256,-256)
   c.lineWidth=1.4
   c.strokeStyle=gold
   c.beginPath()
   for(let x=28;x<=484;x++)c.lineTo(x,27+6*Math.sin((x-28)*Math.PI/19))
   c.stroke()
   for(let x=28;x<484;x+=19)flower(c,x,27,8,(x-28)%38?rust:cream,gold)
   for(let x=10;x<502;x+=8){
     c.fillStyle=cream
     c.fillRect(x,8,3,3)
     if(x>43&&x<468)c.fillRect(x,43,3,3)
   }
   c.restore()
 }
 c.strokeStyle=rust
 c.lineWidth=1.6
 for(let j=0;j<17;j++)for(let i=0;i<17;i++){
   const x=64+i*24,y=64+j*24
   if(i<16&&j<16){
     c.strokeRect(x,y,24,24)
     flower(c,x+12,y+12,4,gold,wine)
   }
   flower(c,x,y,8,(i+j)%2?gold:cream,indigo)
 }
 c.save()
 c.translate(256,256)
 for(const [radius,color] of [[123,cream],[118,indigo],[105,gold],[102,rust],[88,wine],[83,indigo]]){
   c.fillStyle=color
   c.beginPath()
   for(let i=0;i<32;i++){
     const angle=i*Math.PI/16,r=radius*(i%2?.78:1)
     c.lineTo(r*Math.sin(angle),r*Math.cos(angle))
   }
   c.closePath()
   c.fill()
 }
 for(let i=0;i<16;i++){
   c.rotate(Math.PI/8)
   flower(c,0,63,10,i%2?rust:cream,gold)
 }
 flower(c,0,0,49,gold,wine)
 flower(c,0,0,33,rust,cream)
 c.restore()
}

export function roundCarpet(c){
 for(const [r,color] of [[256,indigo],[250,gold],[247,indigo],[219,cream],[217,wine],[209,gold],[207,'#345352']]){
   c.fillStyle=color
   c.beginPath()
   c.arc(256,256,r,0,Math.PI*2)
   c.fill()
 }
 c.save()
 c.translate(256,256)
 for(let i=0;i<80;i++){
   c.rotate(Math.PI/40)
   flower(c,0,233,8,i%2?cream:rust,gold)
   if(i%2)flower(c,0,190,6,gold,indigo)
 }
 c.restore()
}
