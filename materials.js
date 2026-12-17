import * as T from 'three'

export const timber={walnut:0x503127,oak:0x88583c,rosewood:0x59372d}
export const floorboards=[0xa17653,0x855e45,0xb28a65,0x946c51,0x79503b,0x9c785c]
export const leather={seat:0x70402f,back:0x623327,wine:0x713633,cushion:0x83413b}

// A repeatable grain field keeps the two rooms consistent across reloads.
export function makeMaterials(texture){
 let seed=511
 const rand=()=>((seed=Math.imul(1664525,seed)+1013904223>>>0)/4294967296)
 const noise=Float32Array.from({length:65536},()=>rand()-.5)
 function field(x,y){
   const i=Math.floor(x),j=Math.floor(y),u=x-i,v=y-j
   const a=(j&255)*256,b=((j+1)&255)*256
   const l=i&255,r=(i+1)&255
   return (noise[a+l]*(1-u)+noise[a+r]*u)*(1-v)+(noise[b+l]*(1-u)+noise[b+r]*u)*v
 }
 function surface(sample){
   const map=texture(c=>{
     const size=c.canvas.width,pixels=c.createImageData(size,size)
     for(let y=0;y<size;y++)for(let x=0;x<size;x++){
       const i=(y*size+x)*4,shade=sample(x*512/size,y*512/size)
       pixels.data[i]=pixels.data[i+1]=pixels.data[i+2]=shade
       pixels.data[i+3]=255
     }
     c.putImageData(pixels,0,0)
   })
   map.wrapS=map.wrapT=T.RepeatWrapping
   return map
 }
 const grain=surface((x,y)=>{
   const k=Math.hypot((x-318)*.4,y-203)
   const bend=9*Math.sin(x*.013+y*.02)+14*field(x/180,y/86)
   const v=y+bend+17*Math.exp(-k*k/480)
   const ring=Math.sin(.29*v+field(x/130,v/15)*3)
   return 209+34*field(x/170,v/48)+54*field(x/74,v/3)+36*field(x/31,v)+14*ring-29*Math.pow(Math.max(0,ring),8)-56*Math.exp(-k*k/74)+10*rand()
 })
 const cloth=surface((x,y)=>223+62*field(x/4,y/4)+32*field(x/21,y/21)+
   18*Math.sin(x*1.57)*Math.cos(y*1.57)+42*(rand()-.5))
 const plaster=surface((x,y)=>241+13*field(x/56,y/56)+21*field(x/4,y/4)+22*(rand()-.5))
 const pleats=surface((x,y)=>207+40*Math.cos(x*Math.PI/8)+12*rand())
 const woods=new Set([...Object.values(timber),...floorboards])
 const hide=surface((x,y)=>227+22*field(x/5,y/5)+21*field(x/64,y/64)+19*(rand()-.5))
 const plastered=new Set([0xe8ddcc,0x828c7e,0x344c4b,0x9aab9a,0xc9af94])
 const metal=new Set([0xb87a32,0xc88636,0xe6b662,0xc4c4bf,0xb6aaa1,0xd9a558,0xc98542])
 function finish(m,map,scale,relief){
   const mat=m.material
   mat.map=map
   mat.color.multiplyScalar(scale)
   mat.bumpMap=map
   mat.bumpScale=relief
   return m
 }
 function decorate(m,color){
   if(plastered.has(color))finish(m,plaster,1.12,.012)
   if(color===0x54675c)finish(m,cloth,1.18,.006)
   if(Object.values(leather).includes(color)){
     finish(m,hide,1.22,.009)
     m.material.roughness=.36
   }
   if(metal.has(color)){
     m.material.metalness=.68
     m.material.roughness=.25
     m.material.color.multiplyScalar(1.17)
   }
   if(!woods.has(color))return
   finish(m,grain,1.27,.007)
   m.material.roughness=floorboards.includes(color) ? .32 : .42
   m.material.userData.floor=floorboards.includes(color)
   // Run the grain along the longest axis of each board.
   const {position:p,normal:n,uv}=m.geometry.attributes
   m.geometry.computeBoundingBox()
   const size=m.geometry.boundingBox.getSize(new T.Vector3())
   const axis=size.y>Math.max(size.x,size.z)?1:size.z>size.x?2:0
   const offset=rand()*.65
   for(let i=0;i<p.count;i++){
     const face=Math.abs(n.getY(i))>.65?1:Math.abs(n.getX(i))>.65?0:2
     const u=axis===face?(face===0?2:0):axis
     const v=3-u-face
     uv.setXY(i,p.getComponent(i,u)/4.5+offset,p.getComponent(i,v)/1.7+offset)
   }
 }
 return {decorate,cloth,pleats,finish}
}
