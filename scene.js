import {roomArrival,arrivalDuration} from './room-arrival.js'
import {carpet,roundCarpet} from './textiles.js'
import {bookColors} from './book-art.js'
import {createCushions,isCushion} from './cushion.js'
import {createGlobeModel,globeSpeed} from './globe.js'
import {keyboard,tuft,plant} from './details.js'
import {contactLight,studio,windowMask,pictureLights} from './room-light.js'
import {makeMaterials,timber,floorboards,leather} from './materials.js'
import {walls} from './walls.js'
import {aquarium} from './aquarium.js'
import {lounge} from './lounge.js'
import {skyAt,paintSky,grantedLocation} from './sky.js'
import {posters, posterUrl, skyLocation} from './portfolio.js'
import * as T from 'three'
import {RoundedBoxGeometry} from 'three/addons/geometries/RoundedBoxGeometry.js'
export function setup(stage,open,displayRoom){
const renderer=new T.WebGLRenderer({alpha:true,antialias:true})
stage.append(renderer.domElement)
renderer.shadowMap.enabled=true
renderer.shadowMap.type=T.PCFShadowMap
const environment=studio(renderer)
renderer.autoClear=false
const camera=new T.OrthographicCamera(-5,5,5,-5,7,39)
const {walnut:wood,oak}=timber
const dark=0x2e211d, green=0x52674b, ivory=0xffedcd, rust=leather.seat
const palette=[green,rust,ivory,0xd59635,0x40585b,0x833c28]
function texture(paint,size=1024){
 const c=document.createElement('canvas');c.width=c.height=size
 const ctx=c.getContext('2d')
 ctx.scale(size/512,size/512)
 paint(ctx)
 const t=new T.CanvasTexture(c);t.colorSpace=T.SRGBColorSpace;t.anisotropy=Math.min(16,renderer.capabilities.getMaxAnisotropy());return t
}
const {decorate,cloth,pleats,finish}=makeMaterials(texture)
const shade=texture(c=>{const g=c.createRadialGradient(256,256,0,256,256,256);g.addColorStop(0,'#1c0d08b8');g.addColorStop(1,'#1c0d0800');c.fillStyle=g;c.fillRect(0,0,512,512)})
// Two penumbra widths around the square plinth, in ground coordinates.
const footprint=texture(c=>{
 c.fillStyle='#130c09'
 for(const blur of [32,7]){
   c.filter='blur('+blur+'px)'
   c.fillRect(54,54,404,404)
 }
},512)
const haze=texture(c=>{
 const g=c.createRadialGradient(256,256,0,256,256,256)
 g.addColorStop(0,'#fff3c6')
 g.addColorStop(.37,'#ffcc7988')
 g.addColorStop(1,'#ffae4700')
 c.fillStyle=g
 c.fillRect(0,0,512,512)
},256)
let coordinates=skyLocation??undefined
let sky=skyAt(new Date(),coordinates)
const poster=texture(c=>{
 c.fillStyle='#efc988';c.fillRect(0,0,512,512)
 c.fillStyle='#c84e26';c.beginPath();c.arc(254,188,133,0,7);c.fill()
 for(let i=0;i<3;i++){
 c.fillStyle=['#f6dfb1','#65806a','#253e34'][i];c.beginPath();c.moveTo(0,512)
 c.lineTo(0,220+i*72);c.bezierCurveTo(210,480+i*20,310,140+i*68,512,211+i*85);c.lineTo(512,512);c.fill()
 }
})
// The first gallery entry is also the framed print. Keep the painted fallback
// while the file loads, or if the collection has no usable cover.
if(posters.length){
 const cover=new Image()
 cover.onload=()=>{
   const w=768,h=990,scale=Math.min(w/cover.naturalWidth,h/cover.naturalHeight)
   const dw=cover.naturalWidth*scale,dh=cover.naturalHeight*scale
   const c=poster.image.getContext('2d')
   c.save()
   c.setTransform(c.canvas.width/w,0,0,c.canvas.height/h,0,0)
   c.fillStyle='#ffedcd'
   c.fillRect(0,0,w,h)
   c.drawImage(cover,(w-dw)/2,(h-dh)/2,dw,dh)
   c.restore()
   poster.needsUpdate=true
   if(width&&height)animate()
 }
 cover.src=posterUrl(posters[0])
}
const editor=texture(c=>{
 c.fillStyle='#202d30';c.fillRect(0,0,512,512)
 c.fillStyle='#425050';c.fillRect(0,0,512,46)
 const colors=['#ff825e','#ffcb73','#8ec997','#bde7ef']
 colors.slice(0,3).forEach((color,i)=>{c.fillStyle=color;c.beginPath();c.arc(22+i*25,23,9,0,7);c.fill()})
 for(let i=0;i<14;i++){
 let x=38+i%4*31
 for(let j=0;j<1+i%5;j++){
 c.fillStyle=colors[(i+j)%4];let w=28+(i*j*17)%53;c.fillRect(x,80+i*29,w,11);x+=w+12
 }
 }
})
const rug=texture(carpet,2048)
const mat=texture(roundCarpet,2048)
// The object is both the interaction key and the selection passed to the reader.
const upperBooks=bookColors.map((color,projectIndex)=>({projectIndex,color}))
const shelfItems=new Set([...upperBooks,'Clock','Lower left books','Lower right books'])
for(const textile of [rug,mat]){
 const c=textile.image.getContext('2d')
 c.globalCompositeOperation='multiply'
 c.globalAlpha=.68
 c.drawImage(cloth.image,0,0,512,512)
}
let room=0,fade,lampLevel=1
const drawers=['bottom','middle','top'].map(place=>({place,position:0,open:false,slide:null}))
const curtainDuration=700
// Ease over the first and last fifth, with steady travel in between.
function curtainProgress(t){
 const ramp=.2
 if(t<ramp)return t*t/(2*ramp*(1-ramp))
 if(t>1-ramp)return 1-(1-t)**2/(2*ramp*(1-ramp))
 return (t-ramp/2)/(1-ramp)
}
let curtainsClosed=false,curtainPosition=0,curtainMotion,setCurtains
const lampOn=[true,true,true]
function createRoom(room){
const scene=new T.Scene()
scene.environment=environment
const ambient=new T.HemisphereLight(0xfff8f0,0xc5a898,1.65)
scene.add(ambient)
const sun=new T.DirectionalLight(0xfff6ec,2.15)
sun.castShadow=true
windowMask(scene,room)
Object.assign(sun.shadow.camera,{left:-6,right:6,top:6,bottom:-6})
sun.shadow.autoUpdate=false
const shadowSize=Math.min(4096,renderer.capabilities.maxTextureSize)
sun.shadow.mapSize.set(shadowSize,shadowSize)
sun.shadow.normalBias=.016
sun.shadow.radius=4*shadowSize/2048
scene.add(sun)
// A broad overhead source keeps contact shadows when the drapes close.
const key=new T.SpotLight(0xffd19d,40,15,.72,.85,2)
key.position.set(1.8,6.8,2.7)
key.castShadow=true
key.shadow.mapSize.set(1536,1536)
key.shadow.radius=6
key.shadow.normalBias=.012
key.shadow.autoUpdate=false
scene.add(key)
let entering=false
function updateShadows(){
 if(entering)return
 sun.shadow.needsUpdate=true
 key.shadow.needsUpdate=true
}
const root=new T.Group(),models=new Map(),hits=[]
scene.add(root)
const arrival=roomArrival(root,shade)
const {startPart}=arrival
let action,fixture,updateClock,earth,tank
// Keep mesh coordinates in room space and move the assembled object about its center.
function interactive(label){
 action=label
 const pivot=new T.Group(),parts=new T.Group()
 root.add(pivot)
 pivot.add(parts)
 models.set(label,{pivot,parts,rest:new T.Vector3(),lift:0,tween:null})
}
function mesh(geo,color,x,y,z){
 const m=new T.Mesh(geo,color.isTexture?new T.MeshBasicMaterial({map:color,transparent:color===shade,depthWrite:color!==shade}):new T.MeshStandardMaterial({color}))
 if(!color.isTexture)decorate(m,color)
 if(color===rug||color===mat){
   m.material=new T.MeshStandardMaterial({map:color,bumpMap:cloth,bumpScale:.018,roughness:1})
 }
 m.position.set(x,y,z);m.castShadow=!color.isTexture;m.receiveShadow=!color.isTexture||color===rug||color===mat
 if(action){
   m.userData.label=action
   hits.push(m)
   models.get(action).parts.add(m)
 }else root.add(m)
 return m
}
function box(x,y,z,w,h,d,c,r=0){return mesh(r?new RoundedBoxGeometry(w,h,d,r>.08?6:3,r):new T.BoxGeometry(w,h,d),c,x,y,z)}
function cyl(x,y,z,r,h,c,b=r){return mesh(new T.CylinderGeometry(r,b,h,r>.3?96:48),c,x,y,z)}
function ball(x,y,z,w,h,d,c){let m=mesh(new T.SphereGeometry(1,64,48),c,x,y,z);m.scale.set(w,h,d);return m}
function flat(x,y,z,w,d,c){let m=mesh(new T.PlaneGeometry(w,d),c,x,y,z);m.rotation.x=-Math.PI/2;return m}
function shadow(x,z,w,d,y=.024){flat(x,y,z,w,d,shade)}
function piping(x,y,z,width,depth,radius,color){
 const points=[]
 for(let corner=0;corner<4;corner++){
   const cx=(corner===0||corner===3?1:-1)*(width/2-radius)
   const cz=(corner<2?1:-1)*(depth/2-radius)
   for(let step=0;step<=8;step++){
     const angle=(corner+step/8)*Math.PI/2
     points.push(new T.Vector3(cx+radius*Math.cos(angle),0,cz+radius*Math.sin(angle)))
   }
 }
 const curve=new T.CatmullRomCurve3(points,true)
 const cord=mesh(new T.TubeGeometry(curve,100,.012,6,true),color,x,y,z)
 cord.castShadow=false
}
function books(x,y,z,n,scale=1,selections){
 const top=Boolean(selections)
 const pitch=top ? .29 : .142
 const width=pitch-(top ? .014 : .007)
 const depth=top ? .48 : .36
 const board=top ? .026 : .016
 const spine=top ? .085 : .052
 for(let i=0;i<n;i++){
   if(top)interactive(selections[i])
   const color=selections?.[i].color??bookColors[i%bookColors.length]
   const h=top?[.74,.81,.69,.79,.73][i]:scale*(.46+.18*Math.abs(Math.sin(i*5)))
   const cx=x+i*pitch
   // A rounded binding wraps around two boards and an inset block of paper.
   box(cx,y+h/2,z-spine/2,width-2*board,h-.037,depth-spine-.025,0xffebc9,.012)
   for(const side of [-1,1]){
     box(cx+side*(width-board)/2,y+h/2,z-spine/4,board,h,depth-spine/2,color,board*.48)
   }
   box(cx,y+h/2,z+(depth-spine)/2,width,h,spine,color,spine*.49)
   if(top)action=null // Keep the frame out of the last book’s hover group.
 }
}
const view=texture(()=>{},1024)
const daylight=new T.Color(),moonlight=new T.Color(0x93bcff)
const beamSlope={value:new T.Vector2()}
const warmSky=new T.Color(0xc1d0e2),coolSky=new T.Color(0xa9c1da)
const glass={value:0}
const sunlight=new T.Color(0xffc88a)
const bounce=new T.PointLight(room?0xff9756:0x82ded0,0,2.8)
if(room)bounce.position.set(-1.84,1.89,-.14)
else bounce.position.set(-.05,1.89,-1.74)
root.add(bounce)
// Keep the veil parallel to the glazing so it never cuts through a mullion.
const glint=new T.Mesh(new T.PlaneGeometry(),new T.MeshBasicMaterial({
 map:haze,transparent:true,blending:T.AdditiveBlending,depthWrite:false
}))
glint.raycast=()=>{}
if(room===2){
 glint.position.set(.45,2.66,-2.62)
 glint.scale.set(2.12,2.15,1)
}else if(room){
 glint.position.set(.75,3.07,-2.67)
 glint.scale.set(2.5,1.87,1)
}else{
 glint.position.set(-2.49,2.66,.16)
 glint.rotation.y=Math.PI/2
 glint.scale.set(3.42,2.96,1)
}
function windowPart(){
 startPart('Window',370,-12,940)
 root.add(glint,windowLight)
}
const windowLight=new T.PointLight(0xffd38c,0,6.5)
function lightThroughGlass(){
 const gap=room?1:1-curtainPosition
 const {day,moonlight:moonPower}=sky
 glass.value=gap*(.025+.16*moonPower+.95*day)
 glint.material.opacity=gap*(.025+.12*moonPower+.31*day)
 windowLight.color.copy(daylight)
 windowLight.intensity=(1.2+moonPower*3.8+day*11)*gap
}
function lamp(x,y,z,h){
 interactive('Lamp')
 const brass=0xc88636,walnut=0x532e20
 const center=y+h,neck=room?center-1.38:y+.14
 function trim(height,radius,thickness){
   const rim=mesh(new T.TorusGeometry(radius,thickness,12,96),brass,x,height,z)
   rim.rotation.x=Math.PI/2
   rim.castShadow=false
 }
 // Turned walnut foot with an inlaid brass edge.
 const radius=room ? .31 : .255
 const profile=[[0,0],[radius-.015,0],[radius,.014],[radius,.048],[radius-.013,.063],[.15,.081],[.094,.1],[.07,.13],[0,.13]]
 mesh(new T.LatheGeometry(profile.map(([r,v])=>new T.Vector2(r,v)),80),walnut,x,y,z)
 trim(y+.043,radius,.006)
 trim(y+.089,.13,.007)
 if(room)cyl(x,(y+.1+neck)/2,z,.027,neck-y-.1,brass,.038)
 cyl(x,neck,z,.061,.065,brass,.076)
 // A pair of swept supports leaves the center clear for the pull.
 const rise=center-.16-neck
 for(const side of [-1,1]){
   const points=[[0,0],[.12,.09],[.205,.29],[.224,.66],[.19,.9],[.12,1]].map(([r,v])=>
     new T.Vector3(side*r*Math.SQRT1_2,v*rise,-side*r*Math.SQRT1_2))
   const arm=mesh(new T.TubeGeometry(new T.CatmullRomCurve3(points),48,.016,12),brass,x,neck,z)
   arm.castShadow=false
 }
 cyl(x,center-.16,z,.145,.035,brass)
 cyl(x,center-.202,z,.066,.06,walnut,.042)
 // Model the linen pleats so their silhouette catches the light.
 const fabric=new T.CylinderGeometry(.232,.386,.45,256,16,true)
 const vertices=fabric.attributes.position
 for(let i=0;i<vertices.count;i++){
   const hem=T.MathUtils.smoothstep(.225-Math.abs(vertices.getY(i)),0,.05)
   const scale=1+.022*hem*Math.cos(fabric.attributes.uv.getX(i)*64*Math.PI)
   vertices.setX(i,vertices.getX(i)*scale)
   vertices.setZ(i,vertices.getZ(i)*scale)
 }
 fabric.computeVertexNormals()
 const cap=mesh(fabric,0xffdea1,x,center,z)
 cap.material.side=T.DoubleSide
 finish(cap,pleats,1.13,.004)
 cap.material.emissiveMap=pleats
 cap.material.emissive.setHex(0xffb760)
 cap.castShadow=false
 trim(center+.225,.233,.009)
 trim(center-.225,.388,.011)
 const diffuser=cyl(x,center+.205,z,.234,.009,0xffdfa7)
 diffuser.material.emissive.setHex(0xffc578)
 diffuser.castShadow=false
 cyl(x,center+.215,z,.04,.045,brass)
 ball(x,center+.248,z,.036,.038,.036,brass)
 const glow=new T.Sprite(new T.SpriteMaterial({
   map:haze,blending:T.AdditiveBlending,depthWrite:false
 }))
 glow.position.set(x,center,z)
 glow.scale.setScalar(1.92)
 glow.raycast=()=>{}
 root.add(glow)
 const light=new T.PointLight(0xffab51,4,4)
 light.position.set(x,center-.27,z)
 models.get(action).parts.add(light)
 const top=center-.22,length=room ? .75 : .36
 const cord=cyl(x,top-length/2,z,.009,length,0x54321c)
 const collar=cyl(x,top-length+.056,z,.02,.052,brass,.037)
 const bead=ball(x,top-length,z,.049,.068,.049,walnut)
 const band=cyl(x,top-length-.024,z,.047,.014,brass)
 for(const part of [cord,collar,bead,band]){
   part.castShadow=false
   part.material.emissive.setHex(0x281608)
 }
 function extend(distance){
   cord.scale.y=1+distance/length
   cord.position.y=top-(length+distance)/2
   bead.position.y=top-length-distance
   collar.position.y=bead.position.y+.056
   band.position.y=bead.position.y-.024
 }
 fixture={light,glow,cap,diffuser,bead,extend,length,travel:room ? .24 : .135}
 action=null
}
function updateSky(){
 const {day,high,sun:solar,moon,moonlight:moonPower}=sky
 paintSky(view.image.getContext('2d'),sky,room)
 view.needsUpdate=true
 scene.environmentIntensity=.14+.2*day
 if(room===2){
   const ctx=view.image.getContext('2d')
   ctx.save()
   ctx.filter='blur(3px)'
   ctx.drawImage(view.image,0,0,512,512)
   ctx.restore()
   scene.environmentIntensity+=.085
 }
 ambient.intensity=.31+.12*day+.06*moonPower
 ambient.color.lerpColors(coolSky,warmSky,day)
 key.intensity=11+53*day+6*moonPower
 key.color.lerpColors(moonlight,sunlight,day).lerp(warmSky,high*.8)
 daylight.copy(moonlight).lerp(new T.Color(0xffad53),day).lerp(new T.Color(0xfff4db),high)
 if(room===2)daylight.lerp(sunlight,day*.43)
 sun.color.copy(daylight)
 sun.intensity=solar.visible*(7.5+high)+moonPower*1.85
 // Project the arc into the miniature so the beam travels through the
 // window and the frame shadows cross the floor as the hours pass.
 const source=solar.visible?solar:moon
 const rise=.21+.85*Math.max(0,source.up)
 const side=.52*source.east
 if(room)sun.position.set(-8*side,8*rise,-8)
 else sun.position.set(-8,8*rise,8*side)
 beamSlope.value.set(rise,room?-side:side)
 if(!entering)sun.shadow.needsUpdate=true
 lightThroughGlass()
}
function setLamp(value){
 fixture.light.intensity=(room?8:4)*value
 fixture.glow.material.opacity=.65*value
 fixture.cap.material.emissiveIntensity=1.1*value
 fixture.diffuser.material.emissiveIntensity=.62*value
}
 if(room===2)windowLight.position.set(.45,2.66,-2.31)
 else if(room)windowLight.position.set(0,2.85,-2.28)
 else windowLight.position.set(-1.84,2.53,.12)
 shadow(0,0,11,10,-.48)
 const contact=flat(0,-.41,0,8,8,footprint)
 contact.raycast=()=>{}
 contact.material.transparent=true
 contact.material.depthWrite=false
 contact.material.opacity=.88
 // A solid plinth under every board. Keep the contact shadows below its underside.
 const base=box(0,-.17,0,6.32,.29,6.32,wood,.026)
 box(0,-.326,0,6.29,.033,6.29,0xb87a32,.009)
 box(0,-.371,0,6.33,.066,6.33,dark,.018)
 base.receiveShadow=false
 // Stagger the end joints and the grain across courses.
 for(let row=0;row<25;row++){
   const start=-3.15+.57+(row*1.37)%1.76
   let left=-3.15
   for(const right of [start,start+2.73,3.15]){
     const tone=floorboards[Math.floor(row*7.3+right*3.14+11)%floorboards.length]
     box((left+right)/2,-.028,-3.024+row*.252,right-left-.005,.056,.248,tone,.005).castShadow=false
     left=right
   }
 }
 walls(box,room,wood,oak)
 if(room===2){
   tank=aquarium({startPart,windowPart,box,cyl,mesh,texture,skyline:view,cloth,shadow,interactive,root,wood})
   action=null
   startPart('Floor lamp',850,-38,1100)
   lamp(2.25,0,-2.07,2.68)
 }else if(room){
 lounge({startPart,windowPart,box,cyl,mesh,piping,texture,skyline:view,cloth,finish,mat,interactive,end:()=>action=null,shadow,lamp,T})
 }else{
 for(let i=0;i<23;i++)box(-2.75+i*.25,2.225,-2.899,.024,3.76,.023,0x788274)
 for(let i=0;i<12;i++)box(-2.89,.705,-2.7+i*.49,.06,.72,.045,wood)
 box(-2.88,1.08,0,.12,.09,5.9,wood)
 windowPart()
 mesh(new T.PlaneGeometry(3.1,2.58),view,-2.895,2.48,.1).rotation.y=Math.PI/2
 for(let z of [-1.45,-.42,.62,1.65])box(-2.81,2.48,z,.14,2.7,.09,wood)
 for(let y of [1.18,2.91,3.78])box(-2.8,y,.1,.17,.1,3.25,wood)
 box(-2.57,1.14,.1,.78,.13,3.56,oak,.025)
 startPart('Curtains',585,12,900)
 // Leave the glass clickable when the curtains are drawn back.
 interactive('Curtains')
 const pane=mesh(new T.PlaneGeometry(3.18,2.6),ivory,-2.70,2.5,.1)
 pane.rotation.y=Math.PI/2
 pane.visible=false
 const panels=[-1,1].map(side=>{
   // Six folds in each panel gather at the ends of the original rod.
   const fabric=new T.PlaneGeometry(1,2.66,96,12)
   const vertices=fabric.attributes.position
   for(let i=0;i<vertices.count;i++){
     const u=vertices.getX(i)+.5
     const fall=.5-vertices.getY(i)/2.66
     const wave=Math.cos(12*Math.PI*u+.35*fall*Math.sin(6*Math.PI*u))
     vertices.setZ(i,(.055+.018*fall)*wave)
     vertices.setY(i,vertices.getY(i)+.014*fall*wave)
   }
   fabric.computeVertexNormals()
   const panel=mesh(fabric,0x54675c,-2.625,2.55,.1)
   panel.rotation.y=Math.PI/2
   panel.material.side=T.DoubleSide
   const rings=Array.from({length:7},()=>mesh(new T.TorusGeometry(.067,.012,8,24),0xc88636,-2.65,3.91,.1))
   return {side,panel,rings}
 })
 action=null
 setCurtains=position=>{
   curtainPosition=position
   const span=T.MathUtils.lerp(.59,1.98,position)
   for(const {side,panel,rings} of panels){
     const edge=.1+side*1.98
     panel.position.z=edge-side*span/2
     panel.scale.x=span
     rings.forEach((ring,i)=>ring.position.z=edge-side*span*(i+.1)/6.2)
   }
   updateShadows()
   lightThroughGlass()
 }
 cyl(-2.65,3.91,.1,.044,4.43,dark).rotation.x=Math.PI/2
 startPart('Windowsill',820,-32)
 plant(mesh,-2.36,1.21,-.88,.91)
 booksStack(-2.30,1.21,1.12)
 startPart('Rug',290,21,770)
 flat(.19,.009,.45,4.5,3.8,rug)
 startPart('Globe cabinet',510,-28,900)
 shadow(-2,2.17,1.8,1.9)
 // The globe rests on a fixed cabinet. Each open-topped tray slides along +X.
 box(-2.18,1.365,2.18,1.08,.07,1.36,wood,.021)
 box(-2.18,.044,2.18,1.08,.088,1.36,wood,.021)
 for(const z of [1.534,2.826])box(-2.18,.709,z,1.08,1.242,.068,wood,.012)
 box(-2.68,.709,2.18,.07,1.242,1.23,dark)
 for(const y of [.5,.92])box(-2.15,y,2.18,1,.024,1.23,wood,.006)
 drawers.forEach((drawer,i)=>{
   const y=.29+i*.42
   interactive(drawer)
   box(-1.63,y,2.18,.07,.385,1.21,oak,.035)
   cyl(-1.59,y,2.18,.081,.018,0xb87a32).rotation.z=Math.PI/2
   cyl(-1.55,y,2.18,.031,.072,dark).rotation.z=Math.PI/2
   ball(-1.506,y,2.18,.04,.06,.06,0xd9a558)
   box(-2.12,y-.146,2.18,.91,.044,1.15,wood,.007)
   for(const z of [1.625,2.735])box(-2.12,y,z,.91,.29,.04,oak,.008)
   box(-2.555,y,2.18,.04,.29,1.08,oak,.008)
 })
 startPart('Globe',975,70,975)
 // Brass globe on a walnut stand
 interactive('Globe')
 const deskGlobe=createGlobeModel()
 earth=deskGlobe.globe
 const stand=deskGlobe.model
 stand.scale.setScalar(.45)
 stand.position.set(-2.19,1.4+1.59*.45,2.17)
 stand.rotation.y=Math.PI/4
 models.get(action).parts.add(stand)
 stand.traverse(part=>{
   if(!part.isMesh)return
   part.castShadow=part.receiveShadow=true
   part.userData.label=action
   hits.push(part)
 })
 action=null
 // Keep the clock and books within their own shelf openings throughout the turn.
 startPart('Bookshelf',555,18,1040)
 // The boards stay fixed. Only the upright books on the upper board lift individually.
 const upper=3.2,lower=2.3
 for(const y of [upper,lower]){
   box(-.74,y-.06,-2.62,3.48,.115,.58,wood,.02)
   box(-.74,y-.126,-2.64,3.43,.036,.52,oak,.012)
   for(const x of [-2.32,.84]){
     box(x,y-.28,-2.85,.08,.34,.07,wood,.012)
     box(x,y-.29,-2.69,.054,.05,.43,0xb87a32,.008).rotation.x=-.72
   }
 }
 books(-1.99,upper,-2.57,upperBooks.length,1,upperBooks)
 for(const x of [-2.44,.96]){
   box(x,3.235,-2.685,.086,2.14,.39,wood,.018)
   box(x,3.235,-2.481,.028,2.11,.014,0xc88636,.006)
 }
 box(-.74,4.34,-2.66,3.53,.105,.52,wood,.024)
 box(-.74,4.266,-2.7,3.45,.038,.42,oak,.012)
 interactive('Clock')
 cyl(.48,upper+.32,-2.56,.32,.16,dark).rotation.x=1.571
 cyl(.48,upper+.32,-2.47,.27,.04,ivory).rotation.x=1.571
 mesh(new T.TorusGeometry(.276,.018,12,72),0xd9a558,.48,upper+.32,-2.457)
 mesh(new T.TorusGeometry(.078,.014,10,40),0xb87a32,.48,upper+.706,-2.55)
 for(const x of [.30,.66])cyl(x,upper+.046,-2.54,.036,.089,0xd9a558,.05)
 const minuteHand=box(.48,upper+.32,-2.431,.018,.19,.009,dark)
 const hourHand=box(.48,upper+.32,-2.441,.027,.135,.009,dark)
 minuteHand.geometry.translate(0,.095,0)
 hourHand.geometry.translate(0,.0675,0)
 minuteHand.castShadow=hourHand.castShadow=false
 updateClock=()=>{
   const now=new Date(),minutes=now.getMinutes()
   minuteHand.rotation.z=-minutes*Math.PI/30
   hourHand.rotation.z=-(now.getHours()+minutes/60)*Math.PI/6
 }
 updateClock()
 for(let i=0;i<12;i++){
   const a=i*Math.PI/6
   box(.48+.217*Math.sin(a),upper+.32+.217*Math.cos(a),-2.444,.019,.05,.009,dark).rotation.z=-a
 }
 cyl(.48,upper+.32,-2.418,.034,.026,0xb87a32).rotation.x=Math.PI/2
 interactive('Lower left books')
 books(-2.22,lower,-2.57,6,.85)
 interactive('Lower right books')
 books(-.25,lower,-2.57,7,.85)
 startPart('Framed print',655,-24,900)
 interactive('Posters')
 box(1.98,2.87,-2.82,1.39,1.73,.12,dark,.02)
 box(1.98,2.87,-2.748,1.24,1.58,.04,ivory)
 const print=mesh(new T.PlaneGeometry(1,1.29),poster,1.98,2.87,-2.72)
 print.material=new T.MeshStandardMaterial({map:poster,roughness:.83})
 print.receiveShadow=true
 action=null

 startPart('Desk',455,-17,960)
 shadow(.2,-1.85,5.9,2.5)
 box(.2,1.2,-1.94,4.54,.16,1.6,oak,.045)
 box(.2,1.085,-1.94,4.42,.072,1.49,wood,.024)
 box(.2,1.12,-1.94,4.46,.014,1.53,0xb87a32,.006)
 for(let x of [-1.76,2.16])for(let z of [-1.38,-2.48])box(x,.56,z,.16,1.12,.16,wood,.02)
 for(let i=0;i<3;i++){box(1.87,.32+i*.31,-1.92,.87,.298,1.21,wood,.025);box(1.87,.32+i*.31,-1.3,.26,.04,.055,0xd9a558,.014)}
 startPart('Notes',915,42,900)
 interactive('Desk notes')
 for(let i=0;i<4;i++)box(1.22,1.29+i*.012,-1.77,.58,.012,.76,ivory).rotation.y=i*.13
 for(let i=0;i<6;i++)box(1.20,1.336,-1.98+i*.071,.34+.09*Math.sin(i),.004,.013,0x807360).rotation.y=.09
 box(1.2,1.36,-1.75,.035,.033,.54,dark).rotation.y=-.28
 action=null
 startPart('Desk lamp',855,-36,900,.58)
 lamp(2,1.28,-2.2,.95)
 startPart('Stationery',800,-30,900,.68)
 cyl(-1.68,1.5,-2.04,.16,.44,green)
 for(let i=-2;i<3;i++)cyl(-1.68+i*.055,1.74,-2.04,.023,.64,palette[i+2]).rotation.z=-i*.15
 startPart('Coffee',895,39,900)
 cyl(-1.13,1.44,-1.57,.14,.32,ivory);cyl(-1.13,1.602,-1.57,.12,.006,dark)
 mesh(new T.TorusGeometry(.09,.024,12,32),ivory,-.99,1.45,-1.57)
 cyl(-1.13,1.295,-1.57,.208,.027,ivory)
 mesh(new T.TorusGeometry(.13,.009,10,48),0xb87a32,-1.13,1.601,-1.57).rotation.x=Math.PI/2
 startPart('Laptop',980,-38,970,.88)
 box(0,1.285,-1.8,1.82,.009,1.17,0x25443e,.004)
 interactive('Notifications')
 box(0,1.32,-1.77,1.44,.08,.89,0xc4c4bf,.036)
 keyboard(mesh,box,texture)
 box(0,1.79,-2.18,1.44,.94,.065,0x202023,.03)
 mesh(new T.PlaneGeometry(1.34,.82),editor,0,1.79,-2.143)
 action=null
 startPart('Chair',725,47,1090)
 shadow(.1,-.22,2.45,2)
 for(let x of [-.44,.54])for(let z of [-.57,.32])box(x,.34,z,.105,.68,.105,wood,.03)
 for(let x of [-.44,.54])for(let z of [-.57,.32])shadow(x,z,.52,.52)
 for(let x of [-.44,.54])for(let z of [-.57,.32])cyl(x,.064,z,.068,.113,0xb87a32)
 piping(.05,.715,-.13,1.34,1.25,.15,0x391f16)
 box(.05,.7,-.13,1.34,.32,1.25,rust,.15)
 const back=box(.05,1.13,.39,1.35,1.1,.32,leather.back,.155)
 back.rotation.x=.14
 tuft(back,[-.36,0,.36],[-.15,.23],.076)
 for(let x of [-.31,.05,.41])for(let y of [.98,1.36])
   ball(x,y,.488+(y-1.13)*.14,.035,.035,.019,0x381c15)
 for(let x of [-.57,.67])box(x,.88,-.12,.17,.46,1.08,rust,.08)

 startPart('Side table',610,-49,900)
 shadow(2.16,1.82,1.9,1.8)
 shadow(2.16,1.82,1.14,1.14)
 const foot=[[0,0],[.36,0],[.36,.046],[.33,.08],[.27,.09],[.24,.13],[.15,.18],[.10,.24],[.10,.41],[.14,.45],[.145,.49],[.12,.51],[.15,.6],[.33,.68]]
 mesh(new T.LatheGeometry(foot.map(([r,h])=>new T.Vector2(r,h)),64),wood,2.16,0,1.82)
 cyl(2.16,.43,1.82,.135,.024,0xd9a558)
 cyl(2.16,.67,1.82,.58,.05,wood)
 cyl(2.16,.73,1.82,.63,.1,oak)
 startPart('Books',940,47,900)
 interactive('About me')
 booksStack(2.15,.78,1.85)
 }
 action=null
 const lights=tank?[]:pictureLights({startPart,root,box,cyl,haze,room,hits})
 contactLight(root,glass,room,beamSlope,arrival.contact)
 setLamp(Number(lampOn[room]))
 updateSky()
 for(const {pivot,parts,rest} of models.values()){
   new T.Box3().setFromObject(parts).getCenter(rest)
   pivot.position.copy(rest)
   parts.position.copy(rest).negate()
 }
 const targets=[...models.keys(),...lights]
 const stripe=hits.find(m=>m.userData.spindle)
 // Keep the original footprint active when an object lifts away from the cursor.
 const restHits=hits.filter(m=>!lights.includes(m.userData.label)&&!isCushion(m.userData.label)&&m.userData.label!=='Curtains'&&!drawers.includes(m.userData.label)).map(m=>{
   const proxy=new T.Mesh(m.geometry,m.material)
   proxy.userData.label=m.userData.label
   m.updateWorldMatrix(true,false)
   m.matrixWorld.decompose(proxy.position,proxy.quaternion,proxy.scale)
   proxy.updateMatrixWorld()
   return proxy
 })
 updateShadows()
 arrival.assemble()
 function beginArrival(){
   entering=true
   sun.shadow.needsUpdate=key.shadow.needsUpdate=false
   arrival.begin()
 }
 function arrive(elapsed,dir){
   arrival.pose(elapsed,dir)
   // Fade in the cached shadows only when their casters reach the floor.
   sun.shadow.intensity=key.shadow.intensity=arrival.contact.value
   if(elapsed>=arrivalDuration){
     entering=false
     lightThroughGlass()
     updateShadows()
   }
 }
 return {scene,root,arrive,beginArrival,tank,updateShadows,earth,fixture,models,hits,restHits,stripe,targets,lights,setLamp,updateSky,updateClock}
function booksStack(x,y,z){
 for(let i=0;i<3;i++){
   const a=i*.28,h=y+.065+i*.13
   for(const dy of [-.055,.055])box(x,h+dy,z,.63,.022,.48,bookColors[i],.01).rotation.y=a
   box(x,h,z,.585,.09,.435,0xffebc9,.014).rotation.y=a
   box(x-.296*Math.cos(a),h,z+.296*Math.sin(a),.055,.131,.48,bookColors[i],.026).rotation.y=a
 }
}
}
const rooms=[0,1,2].map(createRoom)
const cushion=createCushions(rooms[1])
setCurtains(0)
let active=rooms[0]
let cordReturn=null
function releaseCord(distance){
 cordReturn={start:performance.now(),distance}
 animate()
}
function toggleLamp(){
 lampOn[room]=!lampOn[room]
 const target=Number(lampOn[room])
 if(reduce){lampLevel=target;active.setLamp(lampLevel)}
 else fade={from:lampLevel,to:target,start:performance.now()}
 describe()
 animate()
}
let angle=Math.PI/4,tilt=.48,drag,width,height,unit,playing=false
let focus=null,motion=null,turn=null,frame,quiet=performance.now(),idleIndex=0
const reduce=matchMedia('(prefers-reduced-motion: reduce)').matches
const quarter=Math.PI/2,center=quarter/2
const slideDuration=960
const canvas=renderer.domElement,ray=new T.Raycaster()
// All rooms are resident, with independent lighting and cached shadow maps.
// Project them through the same canvas so neither needs to be built mid-turn.
function drawRoom(view,yaw,scale=1,x=0,depth=0,headroom=0){
 const distance=(19+depth)*Math.cos(tilt)
 camera.position.set(distance*Math.sin(yaw),2+(19+depth)*Math.sin(tilt),distance*Math.cos(yaw))
 camera.lookAt(0,2,0)
 const w=width/(2*unit),h=height/(2*unit)
 camera.left=(-w-x)/scale
 camera.right=(w-x)/scale
 camera.top=(h+headroom)/scale
 camera.bottom=(-h+headroom)/scale
 camera.updateProjectionMatrix()
 renderer.render(view.scene,camera)
}
function render(){
 if(!width||!height)return
 fitBuffer()
 renderer.clear()
 if(!turn){
   drawRoom(active,angle)
   return
 }
 const {dir,next,elapsed}=turn
 // Overlap the cutaway turn with the first arrivals, then render only the
 // incoming room. Leave space above the walls for the high shelves and lamps.
 const p=T.MathUtils.smoothstep(elapsed,0,slideDuration)
 const overhead=T.MathUtils.smoothstep(elapsed,0,820)*(1-T.MathUtils.smoothstep(elapsed,1150,arrivalDuration))
 const framing=1-.115*overhead
 if(p===1){
   drawRoom(rooms[next],center,framing,0,0,.35*overhead)
   return
 }
 // As one cutaway recedes, the next swings into view from the other side.
 // The projected half-widths keep the two plinths clear of each other.
 const edge=dir>0?quarter:0
 const yawA=T.MathUtils.lerp(angle,edge,Math.sin(quarter*p))
 const yawB=T.MathUtils.lerp(center,quarter-edge,Math.cos(quarter*p))
 const zoom=1+.72*p*(1-p)
 const scaleA=zoom*(1-p),scaleB=zoom*p
 const radius=yaw=>3.16*(Math.abs(Math.cos(yaw))+Math.abs(Math.sin(yaw)))
 const gap=1.6*p*(1-p)
 // Move the far room behind the near one, keeping it at miniature scale.
 // At either endpoint the foreground silhouette completely covers the far room.
 function place(view,yaw,weight,scale,offset){
   const behind=Math.max(0,1-2*weight)**2
   const depth=11*(1-T.MathUtils.smoothstep(weight,.40,.50))
   drawRoom(view,yaw,framing*(scale+.34*behind),framing*offset*(1-behind),depth,.35*overhead)
 }
 place(active,yawA,1-p,scaleA,-dir*(scaleB*radius(yawB)+gap*p))
 place(rooms[turn.next],yawB,p,scaleB,dir*(scaleA*radius(yawA)+gap*(1-p)))
}
const hint=document.querySelector('#guide')
const touch=matchMedia('(hover: none) and (pointer: coarse)')
canvas.tabIndex=0
canvas.ariaLabel='Explore the room. Use up and down to select an object, Enter to open, left and right to change rooms.'
const hoverDuration=300
const idleSpeed=.25
let lastSpin=0,rotation=0,hovering=false
function nameFor(label){
 if(label==='Clock')return 'Clock'
 if(shelfItems.has(label))return 'Projects'
 return label
}
function describe(){
 if(active.lights.includes(focus)&&canvas.classList.contains('keyboard')){
   hint.textContent=focus.name
   return
 }
 if(isCushion(focus)){
   hint.textContent=canvas.classList.contains('keyboard')?'Enter to return '+focus.toLowerCase()+' to sofa':'Drag to move · Flick to toss'
   return
 }
 if(drawers.includes(focus)){
   hint.textContent=(focus.open?'Close ':'Open ')+focus.place+' drawer'
   return
 }
 if(upperBooks.includes(focus)){
   hint.textContent='View project '+(focus.projectIndex+1)
   return
 }
 const descriptions={
   Curtains:curtainsClosed?'Open the curtains':'Close the curtains',
   Lamp:lampOn[room]?'Turn the lamp off':'Turn the lamp on',
   Aquarium:'Look inside the aquarium',Globe:'Spin the globe',Clock:'View time',Posters:'View posters',Music:'Open record player',Notifications:'Read notifications',Projects:'View projects',
   'Desk notes':'Read desk notes','Off the clock':'Off the clock','About me':'About me'
 }
 hint.textContent=descriptions[nameFor(focus)]||(touch.matches?'Tap objects to explore':'Hover near objects to explore')
}
// Start each movement where the last frame left the drawer, even on reversal.
function slideDrawer(drawer,to,preview=false){
 const from=drawer.position
 const duration=preview ? 420 : 700
 drawer.slide={start:performance.now(),from,to,duration,preview}
 animate()
}
function hover(label){
 label=label||null
 if(focus===label)return
 const start=performance.now()
 const previous=focus||motion?.label
 if(!motion?.clicked)motion=null
 // Fixed switches stay in place so they never move out from under the pointer.
 // Give each object its own clock so passing another object doesn't restart its return.
 for(const key of [previous,label]){
   if(drawers.includes(key)){
     // Leaving a preview retracts it. A click commits the full slide.
     if(!key.open&&(!key.slide||key.slide.preview)){
       slideDrawer(key,key===label?(reduce ? .09 : .16):0,true)
     }
     continue
   }
   const model=active.models.get(key)
   if(model&&!isCushion(key)&&key!=='Curtains'&&key!=='Lamp')model.tween={start,from:model.lift,to:key===label?(reduce ? .7 : 1):0}
 }
 focus=label
 describe()
 hovering=true
 animate()
}
function animate(){
 if(!frame)frame=requestAnimationFrame(update)
}
function activate(label){
 if(turn||!label||motion?.clicked)return
 quiet=performance.now()
 if(active.lights.includes(label)){
   label.toggle()
   animate()
   return
 }
 if(isCushion(label)){
   cushion.reset(label)
   animate()
   return
 }
 if(drawers.includes(label)){
   label.open=!label.open
   slideDrawer(label,Number(label.open))
   hover(label)
   describe()
   return
 }
 if(label==='Curtains'){
   curtainsClosed=!curtainsClosed
   curtainMotion={start:quiet,from:curtainPosition,to:Number(curtainsClosed)}
   describe()
   animate()
   return
 }
 if(label==='Lamp'){
   releaseCord(active.fixture.travel)
   toggleLamp()
   return
 }
 hover(null)
 if(reduce){open(nameFor(label),label);return}
 motion={label,start:quiet,clicked:true}
 animate()
}
// All the parts, including a spinning record or a lit bulb, move with one pivot.
const heights={Globe:.22,Notifications:.51,Music:.5,'Off the clock':.41,'Desk notes':.36}
function liftModel(label,model,lift){
 const {pivot,rest}=model
 model.lift=lift
 pivot.position.copy(rest)
 if(label==='Aquarium'){
   active.tank.highlight(lift)
   return
 }
 if(upperBooks.includes(label)){
   // Lift vertically, keeping the spine over its own narrow slot.
   pivot.position.y+=.235*lift
   return
 }
 if(shelfItems.has(label)){
   // Leave clearance under the upper board, even at the top of the bob.
   pivot.position.y+=(label.startsWith('Lower') ? .19 : .235)*lift
   pivot.position.z+=.105*lift
   return
 }
 if(label==='Posters'){
   pivot.position.z+=.30*lift
   pivot.position.y+=.14*lift
   pivot.rotation.y=.10*lift
   return
 }
 pivot.position.y+=(heights[label]??.4)*lift
 if(label==='Notifications')pivot.position.z+=.13*lift
 pivot.rotation.y=.085*lift
 pivot.rotation.z=(label==='About me'?-.065:.045)*lift
 pivot.scale.setScalar(1+.045*lift)
}
// Build speed gradually, glide, then brake over the last 12% of the trip.
// Integrate the velocity so the model reaches its endpoint at the end of the configured duration.
function hoverProgress(t){
 const ramp=.60,brake=.12
 const speed=1/(1-(ramp+brake)/2)
 if(t<ramp)return speed*t*t/(2*ramp)
 if(t>1-brake)return 1-speed*(1-t)**2/(2*brake)
 return speed*(t-ramp/2)
}
function pose(now){
 let cue=0
 if(motion){
   const {start,clicked,label}=motion
   const u=T.MathUtils.clamp((now-start)/(clicked?380:4100/idleSpeed),0,1)
   if(u===1){
     motion=null
     if(clicked)open(nameFor(label),label)
   }else if(!clicked)cue=.42*Math.sin(Math.PI*u)**2
 }
 hovering=false
 for(const [label,model] of active.models){
   if(isCushion(label)||drawers.includes(label)||label==='Curtains'||label==='Lamp')continue
   let lift=0
   if(model.tween){
     const {start,from,to}=model.tween
     const elapsed=Math.max(0,now-start)
     const t=Math.min(1,elapsed/hoverDuration)
     lift=T.MathUtils.lerp(from,to,hoverProgress(t))
     if(t<1)hovering=true
     else if(label===focus&&!reduce){
       // Begin the idle float only after the timed lift has finished.
       lift+=.05*Math.sin((elapsed-hoverDuration)*idleSpeed*.00082)
       hovering=true
     }else model.tween=null
   }else if(label===focus)lift=reduce ? .7 : 1
   else if(label===motion?.label)lift=cue
   if(lift===model.lift)continue
   liftModel(label,model,lift)
   if(label!=='Aquarium')active.updateShadows()
 }
}
function setPlaying(value){
 playing=value
 lastSpin=performance.now()
 if(playing&&active.stripe)animate()
}
let orbit=null
function orbitTo(yaw,pitch){
 if(!orbit)orbit={last:performance.now()}
 orbit.yaw=yaw
 orbit.pitch=pitch
 animate()
}
function update(now){
 frame=null
 if(cordReturn){
   const t=T.MathUtils.clamp((now-cordReturn.start)/300,0,1)
   active.fixture.extend(cordReturn.distance*(1-t)**2*Math.cos(5*t))
   if(t===1)cordReturn=null
   else animate()
 }
 for(const drawer of drawers){
   if(!drawer.slide)continue
   const {start,from,to,duration}=drawer.slide
   const t=duration?T.MathUtils.smoothstep(now-start,0,duration):1
   drawer.position=T.MathUtils.lerp(from,to,t)
   const model=rooms[0].models.get(drawer)
   model.pivot.position.x=model.rest.x+.74*drawer.position
   rooms[0].updateShadows()
   if(t===1)drawer.slide=null
   else animate()
 }
 if(curtainMotion){
   const {start,from,to}=curtainMotion
   // Shorten a reversal mid-draw while still easing into both endpoints.
   const duration=curtainDuration*Math.sqrt(Math.abs(to-from))
   // Keep this user-triggered slide visible even when automatic room motion is reduced.
   const t=!duration?1:curtainProgress(T.MathUtils.clamp((now-start)/duration,0,1))
   setCurtains(T.MathUtils.lerp(from,to,t))
   if(t===1)curtainMotion=null
   else animate()
 }
 if(orbit){
   const dt=T.MathUtils.clamp((now-orbit.last)/1000,0,.08)
   orbit.last=now
   const follow=reduce?1:1-Math.exp(-dt*(turn?8:17))
   angle+=(orbit.yaw-angle)*follow
   tilt+=(orbit.pitch-tilt)*follow
   if(Math.abs(orbit.yaw-angle)+Math.abs(orbit.pitch-tilt)<.0001){
     angle=orbit.yaw
     tilt=orbit.pitch
     orbit=null
   }
   updateUnit()
 }
 if(cushion.step(now))animate()
 if(hovering||motion)pose(now)
 if(fade){
   const t=T.MathUtils.clamp((now-fade.start)/530,0,1)
   lampLevel=T.MathUtils.lerp(fade.from,fade.to,t*t*(3-2*t))
   active.setLamp(lampLevel)
   if(t===1)fade=null
 }
 if(turn){
   turn.elapsed=Math.max(0,now-turn.start)
   rooms[turn.next].arrive(turn.elapsed,turn.dir)
   if(!turn.announced&&turn.elapsed>=slideDuration/2){
     turn.announced=true
     displayRoom(turn.next)
   }
   if(turn.elapsed>=arrivalDuration)finishTurn(turn.next)
 }
 if(playing){
   rotation+=(now-lastSpin)*Math.PI/1500
   lastSpin=now
   const {stripe}=rooms[1]
   stripe.position.x=-2.14+.32*Math.sin(rotation)
   stripe.position.z=.35+.32*Math.cos(rotation)
   stripe.rotation.y=rotation
 }
 render()
 if(orbit||turn||motion||hovering||fade||(playing&&active.stripe))animate()
}
function finishTurn(next){
 // Reset the hidden room only after its last visible frame.
 for(const [label,model] of active.models){
   if(model.lift)liftModel(label,model,0)
   model.tween=null
 }
 if(hovering)active.updateShadows()
 active.setLamp(Number(lampOn[room]))
 fade=null
 turn=null
 orbit=null
 canvas.removeAttribute('aria-busy')
 hovering=false
 room=next
 active=rooms[room]
 lampLevel=Number(lampOn[room])
 angle=center
 quiet=performance.now()
 describe()
}
function change(dir){
 if(turn||motion?.clicked)return
 quiet=performance.now()
 hover(null)
 motion=null
 active.fixture.extend(0)
 if(isCushion(drag?.label))cushion.release(null,angle,unit)
 cordReturn=null
 drag=null
 canvas.style.cursor='grab'
 const next=(room+dir+rooms.length)%rooms.length
 // Like drawing the curtains, explicit navigation always plays its animation.
 rooms[next].beginArrival()
 rooms[next].arrive(0,dir)
 turn={dir,next,start:quiet,elapsed:0}
 canvas.setAttribute('aria-busy','true')
 animate()
}
describe()
let ready=false
const gl=renderer.getContext()
const maxSide=Math.min(gl.getParameter(gl.MAX_RENDERBUFFER_SIZE),...gl.getParameter(gl.MAX_VIEWPORT_DIMS))
function fitBuffer(){
 // Browser zoom changes DPR, while pinch zoom can leave the CSS box and DPR unchanged.
 const density=devicePixelRatio*(window.visualViewport?.scale||1)
 // Fit UHD in either orientation while keeping the camera in CSS pixels.
 const long=Math.max(width,height),short=Math.min(width,height)
 // During the turn both scenes share the frame budget. Keep at least
 // display density and save the extra UHD supersampling for the resting room.
 const target=turn?Math.max(2,density):Math.max(3840/long,2160/short,density)
 const ratio=Math.min(target,maxSide/long,3840/Math.sqrt(width*height))
 const bufferWidth=Math.min(maxSide,Math.round(width*ratio))
 const bufferHeight=Math.min(maxSide,Math.round(height*ratio))
 // Different CSS sizes can share a 4K buffer. Refresh picking and framing either way.
 if(canvas.width!==bufferWidth||canvas.height!==bufferHeight){
   renderer.setDrawingBufferSize(bufferWidth,bufferHeight,1)
 }
}
function resizeRoom(){
 width=stage.clientWidth;height=stage.clientHeight
 if(!width||!height)return
 updateUnit()
 if(!ready){
   fitBuffer()
   // Prewarm each destination, including the custom underwater shaders.
   for(const view of rooms.slice(1))drawRoom(view,center)
   ready=true
 }
 render()
}
new ResizeObserver(resizeRoom).observe(stage)
window.visualViewport?.addEventListener('resize',resizeRoom)
function watchDensity(){
 matchMedia(`(resolution: ${devicePixelRatio}dppx)`).addEventListener('change',()=>{
   resizeRoom()
   watchDensity()
 },{once:true})
}
watchDensity()
function updateUnit(){
 unit=Math.min(width/10.25,height/Math.max(9.05,9*Math.sin(tilt)+4.85*Math.cos(tilt)+.58))
}
// A direct hit always wins. Probe nearby visible surfaces from the inside out,
// so approaching an edge works without projecting clickable overlays on the room.
const directions=Array.from({length:12},(_,i)=>new T.Vector2(Math.cos(i*Math.PI/6),Math.sin(i*Math.PI/6)))
const ndc=new T.Vector2()
function probe(x,y){
 ray.setFromCamera(ndc.set(x/width*2-1,1-y/height*2),camera)
 // Most nearby samples miss. Skip the full room occlusion check in that case.
 const nearest=ray.intersectObjects(active.hits,false)[0]
 const resting=ray.intersectObjects(active.restHits,false)[0]
 if(!nearest&&!resting)return null
 const target=(!nearest || resting?.distance<nearest.distance) ? resting : nearest
 const front=ray.intersectObject(active.root,true).find(h=>h.object.material.map!==shade)
 if(front&&front.distance<target.distance-.001)return null
 return target.object.userData.label
}
function hit(e){
 const r=canvas.getBoundingClientRect()
 const x=e.clientX-r.left,y=e.clientY-r.top
 const direct=probe(x,y)
 if(direct)return direct
 const radius=T.MathUtils.clamp(unit*.38,14,28)
 for(const reach of [.48*radius,radius]){
   for(const d of directions){
     const label=probe(x+reach*d.x,y+reach*d.y)
     if(label)return label
   }
 }
 return null
}
// Project the moving handle so the grab area follows the camera and lamp.
const beadPoint=new T.Vector3()
function nearCord(e){
 const r=canvas.getBoundingClientRect()
 active.fixture.bead.getWorldPosition(beadPoint).project(camera)
 const dx=e.clientX-r.left-(1+beadPoint.x)*r.width/2
 const dy=e.clientY-r.top-(1-beadPoint.y)*r.height/2
 const radius=Math.max(e.pointerType==='touch'?17:9,unit*.13)
 const reach=unit*active.fixture.length*Math.cos(tilt)
 return dy>=-reach&&Math.hypot(dx,dy+T.MathUtils.clamp(-dy,0,reach))<=radius
}
canvas.onpointerdown=e=>{
 if(!e.isPrimary||e.button!==0||turn||motion?.clicked)return
 quiet=performance.now()
 orbit=null
 const pulling=nearCord(e)
 if(pulling){
   cordReturn=null
   hover('Lamp')
   canvas.style.cursor='grabbing'
 }
 drag={pulling,distance:0,label:pulling?'Lamp':hit(e),x:e.clientX,y:e.clientY,a:angle,t:tilt,moved:false}
 if(isCushion(drag.label)){
   hover(drag.label)
   cushion.grab(drag.label,e,camera)
   canvas.style.cursor='grabbing'
 }
 canvas.setPointerCapture(e.pointerId)
}
canvas.onpointermove=e=>{
 quiet=performance.now()
 if(!e.isPrimary||turn||motion?.clicked)return
 canvas.classList.remove('keyboard')
 if(!drag){
 const cord=nearCord(e)
 hover(cord?'Lamp':hit(e))
 canvas.style.cursor=cord?'ns-resize':focus&&!isCushion(focus)?'pointer':'grab'
 if(cord)hint.textContent=lampOn[room]?'Pull to turn off':'Pull to turn on'
 else describe()
 return
 }
 const dx=drag.x-e.clientX,dy=e.clientY-drag.y
 if(Math.hypot(dx,dy)>5)drag.moved=true
 if(isCushion(drag.label)){
   cushion.carry(e,unit)
   animate()
   return
 }
 if(!drag.moved)return
 if(drag.pulling){
   drag.distance=T.MathUtils.clamp(dy/(unit*Math.cos(tilt)),0,active.fixture.travel)
   active.fixture.extend(drag.distance)
   if(!drag.switched&&dy>=Math.max(8,unit*.14)){
     drag.switched=true
     toggleLamp()
   }
   animate()
   return
 }
 hover(null)
 canvas.style.cursor='grabbing'
 drag.pitch=T.MathUtils.clamp(drag.t+dy*2.1/height,.17,1.31)
 drag.yaw=drag.a+dx*2.8/width
 // Resistance beyond each open side avoids a hard stop or a wall blocking the view.
 const edge=T.MathUtils.clamp(drag.yaw,0,quarter)
 orbitTo(edge+.14*Math.tanh((drag.yaw-edge)/.32),drag.pitch)
}
canvas.onpointerleave=()=>hover(null)
canvas.onpointercancel=()=>{
 if(isCushion(drag?.label))cushion.release(null,angle,unit)
 if(drag?.pulling)releaseCord(drag.distance)
 drag=null
 canvas.style.cursor='grab'
 orbitTo(T.MathUtils.clamp(angle,.06,quarter-.06),tilt)
}
canvas.onpointerup=e=>{
 if(!e.isPrimary||!drag)return
 const {moved,label,yaw,pitch,pulling,distance}=drag
 drag=null
 canvas.style.cursor=!moved&&label?'pointer':'grab'
 if(isCushion(label)){
   cushion.release(moved?e:null,angle,unit)
   canvas.style.cursor='grab'
   hover(null)
   animate()
   return
 }
 if(pulling&&moved)releaseCord(distance)
 else if(!moved)activate(label)
 else if(yaw<-.14||yaw>quarter+.14)change(yaw<0?-1:1)
 else orbitTo(T.MathUtils.clamp(yaw,.06,quarter-.06),pitch)
}
if(!reduce)setInterval(()=>{
 if(document.hidden||document.querySelector('dialog[open]')||turn||motion||drag||focus||performance.now()-quiet<2800)return
 const order=active.tank?['Aquarium']:room?['Music','Off the clock']:['Notifications','Posters','Desk notes',upperBooks[0],'About me','Clock','Lower right books','Lower left books']
 motion={label:order[idleIndex++%order.length],start:performance.now()}
 animate()
},8500/idleSpeed)
canvas.onfocus=()=>canvas.classList.toggle('keyboard',canvas.matches(':focus-visible'))
canvas.onkeydown=e=>{
 canvas.classList.add('keyboard')
 if(turn)return
 if(e.key==='ArrowDown'||e.key==='ArrowUp'){
   e.preventDefault()
   const {targets}=active
   const i=targets.indexOf(focus)
   const next=e.key==='ArrowDown'?i+1:(i<0?targets.length:i)-1
   hover(targets[(next+targets.length)%targets.length])
 }else if(e.key==='Enter'||e.key===' '){
   e.preventDefault();activate(focus)
 }
}
canvas.onblur=()=>hover(null)
// Limit idle 4K redraws for the small globe. The popup has its own renderer.
const popup=document.querySelector('dialog')
let globeTime=performance.now()
setInterval(()=>{
 const now=performance.now()
 const dt=Math.min(.1,(now-globeTime)/1000)
 globeTime=now
 if(document.hidden||popup.open)return
 const tank=active.tank||rooms[turn?.next]?.tank
 if(tank){
   tank.update(now)
   animate()
 }
 if(!active.earth)return
 active.earth.rotation.y+=globeSpeed*dt
 animate()
},50)
function groundLight(){
 const mix=(a,b)=>new T.Color(a).lerp(new T.Color(b),sky.day).getStyle()
 document.body.style.setProperty('--spill',mix(0x48576b,0xab763e))
 document.body.style.setProperty('--falloff',mix(0x353c47,0x624830))
}
function refreshSky(){
 sky=skyAt(new Date(),coordinates)
 for(const view of rooms)view.updateSky()
 rooms[0].updateClock()
 groundLight()
 animate()
}
groundLight()
if(!skyLocation)grantedLocation().then(location=>{
 if(location){
   coordinates=location
   refreshSky()
 }
})
function tickClock(){
 if(!document.hidden)refreshSky()
 setTimeout(tickClock,30000-Date.now()%30000)
}
setTimeout(tickClock,30000-Date.now()%30000)
document.addEventListener('visibilitychange',()=>{
 if(!document.hidden)refreshSky()
})
return {switchRoom:change,setPlaying,tank:rooms[2].tank}
}
