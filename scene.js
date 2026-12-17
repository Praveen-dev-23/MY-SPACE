import {createCushions,isCushion} from './cushion.js'
import {createGlobeModel,globeSpeed} from './globe.js'
import {keyboard} from './details.js'
import {makeMaterials} from './materials.js'
import {walls} from './walls.js'
import {lounge} from './lounge.js'
import {posters, posterUrl} from './portfolio.js'
import * as T from 'three'
import {RoundedBoxGeometry} from 'three/addons/geometries/RoundedBoxGeometry.js'
export function setup(stage,open,displayRoom){
const renderer=new T.WebGLRenderer({alpha:true,antialias:true})
stage.append(renderer.domElement)
renderer.shadowMap.enabled=true
renderer.shadowMap.type=T.PCFShadowMap
renderer.autoClear=false
const camera=new T.OrthographicCamera(-5,5,5,-5,7,39)
const wood=0x995533, oak=0xd59358, dark=0x38291e, green=0x52674b, ivory=0xffedcd, rust=0xc45a2d
const palette=[green,rust,ivory,0xd59635,0x40585b,0x833c28]
function texture(paint,size=1024){
 const c=document.createElement('canvas');c.width=c.height=size
 const ctx=c.getContext('2d')
 ctx.scale(size/512,size/512)
 paint(ctx)
 const t=new T.CanvasTexture(c);t.colorSpace=T.SRGBColorSpace;t.anisotropy=Math.min(16,renderer.capabilities.getMaxAnisotropy());return t
}
const {decorate,cloth,pleats,finish}=makeMaterials(texture)
const shade=texture(c=>{const g=c.createRadialGradient(256,256,0,256,256,256);g.addColorStop(0,'#411c0f99');g.addColorStop(1,'#411c0f00');c.fillStyle=g;c.fillRect(0,0,512,512)})
const landscape=nighttime=>texture(c=>{
 const sky=c.createLinearGradient(0,0,0,380);sky.addColorStop(0,nighttime?'#0c1e35':'#f6ba80');sky.addColorStop(1,nighttime?'#7590a1':'#fff2b4');c.fillStyle=sky;c.fillRect(0,0,512,512)
 c.fillStyle='#fff8d6'
 if(nighttime){
   for(let i=1;i<=84;i++){
     c.beginPath();c.arc(i*139%512,i*i*47%224,.6+i%3*.55,0,7);c.fill()
   }
 }
 c.beginPath()
 if(nighttime)c.arc(264,88,35,0,7)
 else c.arc(318,161,63,0,7)
 c.fill()
 const layers=nighttime?['#506578','#405566','#253745','#1a2f35','#132627']:['#dfa069','#b76b45','#805338','#425849','#263f34']
 layers.forEach((color,j)=>{
 c.fillStyle=color;c.beginPath();for(let x=0;x<=512;x++){
 let y=224+j*49+42*Math.sin(x*.011+j*2)+12*Math.sin(x*.033+j)
 c.lineTo(x,y)
 if(j>=3&&x%13===0){let h=20+35*Math.sin(x*33)+j*6;c.lineTo(x+6,y-h);c.lineTo(x+13,y+5)}
 }c.lineTo(512,512);c.lineTo(0,512);c.fill()})
},2048)
const art=landscape(false),moonrise=landscape(true)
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
const rug=texture(c=>{
 c.fillStyle='#e5b977';c.fillRect(0,0,512,512)
 for(let i of [10,17,41,48,72]){c.strokeStyle='#9e4627';c.lineWidth=i===41?28:4;c.strokeRect(i,i,512-i*2,512-i*2)}
 for(let side=0;side<4;side++){
   c.save();c.translate(256,256);c.rotate(side*Math.PI/2);c.translate(-256,-256)
   for(let x=40;x<=472;x+=18){
     c.save();c.translate(x,41);c.rotate(Math.PI/4)
     c.fillStyle='#f3cf8c';c.fillRect(-5,-5,10,10);c.fillStyle='#663621';c.fillRect(-2,-2,4,4);c.restore()
   }
   c.restore()
 }
 for(let x=96;x<448;x+=64)for(let y=96;y<448;y+=64){
 c.save();c.translate(x,y);c.rotate(Math.PI/4);c.fillStyle=(x+y)%128?'#984725':'#faf0cf';c.fillRect(-15,-15,30,30);c.fillStyle='#77402c';c.fillRect(-6,-6,12,12);c.restore()}
},2048)
// Draw all concentric bands on one surface to avoid depth fighting.
const mat=texture(c=>{
 for(const [r,color] of [[256,'#163e42'],[245,'#d9a558'],[240,'#285659'],[214,'#ffe4b4'],[210,'#245051'],[197,'#356563']]){
 c.fillStyle=color;c.beginPath();c.arc(256,256,r,0,Math.PI*2);c.fill()
 }
},2048)
// The object is both the interaction key and the selection passed to the reader.
const upperBooks=Array.from({length:10},(_,projectIndex)=>({
 projectIndex,color:palette[projectIndex%palette.length]
}))
const shelfItems=new Set([...upperBooks,'Stacked books','Clock','Lower left books','Lower right books'])
for(const carpet of [rug,mat]){
 const c=carpet.image.getContext('2d')
 c.globalCompositeOperation='multiply'
 c.globalAlpha=.68
 c.drawImage(cloth.image,0,0,512,512)
}
let room=0,fade,level=1
const drawers=['bottom','middle','top'].map(place=>({place,position:0,open:false,slide:null}))
const curtainDuration=700
// Ease over the first and last fifth, with steady travel in between.
function curtainProgress(t){
 const ramp=.2
 if(t<ramp)return t*t/(2*ramp*(1-ramp))
 if(t>1-ramp)return 1-(1-t)**2/(2*ramp*(1-ramp))
 return (t-ramp/2)/(1-ramp)
}
let curtainsClosed=true,curtainPosition=1,curtainMotion,setCurtains
const lampOn=[true,true]
function createRoom(room){
const scene=new T.Scene()
const ambient=new T.HemisphereLight(0xfff4df,0xffd4ba,1.65)
scene.add(ambient)
const sun=new T.DirectionalLight(0xffebc4,2.15)
sun.position.set(3,8,4);sun.castShadow=true
Object.assign(sun.shadow.camera,{left:-6,right:6,top:6,bottom:-6})
sun.shadow.autoUpdate=false
const shadowSize=Math.min(4096,renderer.capabilities.maxTextureSize)
sun.shadow.mapSize.set(shadowSize,shadowSize)
sun.shadow.normalBias=.016
sun.shadow.radius=3*shadowSize/2048
scene.add(sun)
const root=new T.Group(),models=new Map(),hits=[]
scene.add(root)
let action,fixture,moon,updateClock,earth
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
 for(let i=0;i<n;i++){
 if(selections)interactive(selections[i])
 let h=scale*(.46+.18*Math.abs(Math.sin(i*5)));box(x+i*.142,y+h/2,z,.135,h,.36,selections?.[i].color??palette[i%palette.length],.016)
 box(x+i*.142,y+h+.002,z-.018,.096,.008,.29,0xecd3a6)
 for(let a of [.07,h-.09])box(x+i*.142,y+a,z+.18,.11,.018,.01,ivory)
 }
}
const daylight=new T.Color(0xffebc4),moonlight=new T.Color(0xb7d2f6)
const warmSky=new T.Color(0xfff4df),coolSky=new T.Color(0xa9c1da)
const windowLight=new T.PointLight(0xafcef5,0,5)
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
 const light=new T.PointLight(0xffb566,4,3.5)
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
 fixture={light,cap,diffuser,bead,extend,length,travel:room ? .24 : .135}
 action=null
}
function illuminate(value){
 ambient.intensity=.55+1.1*value
 ambient.color.lerpColors(coolSky,warmSky,value)
 sun.intensity=.43+1.72*value
 sun.color.lerpColors(moonlight,daylight,value)
 fixture.light.intensity=4*value
 fixture.cap.material.emissiveIntensity=.68*value
 fixture.diffuser.material.emissiveIntensity=.62*value
 windowLight.intensity=(1-value)*2.5*(room?1:1-.85*curtainPosition)
 if(moon)moon.material.opacity=1-value
 // Unlit printed textures need to dim too. The windows and computer emit their own light.
 for(const m of printed)m.color.setScalar(.16+.84*value)
}
const printed=[]
 if(room)windowLight.position.set(0,2.85,-2.28)
 else windowLight.position.set(-2.3,2.35,.1)
 root.add(windowLight)
 shadow(0,0,11,10,-.48);shadow(.4,.4,8,8,-.455)
 // A solid plinth under every board. Keep the contact shadows below its underside.
 const base=box(0,-.218,0,6.32,.384,6.32,wood,.046)
 base.receiveShadow=false
 for(let i=0;i<18;i++)box(0,-.028,-2.975+i*.35,6.25,.056,.347,[0xd69a64,0xdfaa73,0xdaa06a,0xe1af7b][i%4],.009)
 walls(box,room,wood,oak)
 if(room){
 lounge({box,cyl,mesh,piping,texture,cloth,finish,mat,interactive,end:()=>action=null,shadow,lamp,T})
 }else{
 for(let i=0;i<23;i++)box(-2.75+i*.25,2.225,-2.899,.024,3.76,.023,0x77886a)
 for(let i=0;i<12;i++)box(-2.89,.705,-2.7+i*.49,.06,.72,.045,wood)
 box(-2.88,1.08,0,.12,.09,5.9,wood)
 mesh(new T.PlaneGeometry(3.1,2.58),art,-2.895,2.48,.1).rotation.y=Math.PI/2
 moon=mesh(new T.PlaneGeometry(3.1,2.58),moonrise,-2.883,2.48,.1)
 moon.rotation.y=Math.PI/2
 moon.material.transparent=true
 moon.material.depthWrite=false
 for(let z of [-1.45,-.42,.62,1.65])box(-2.81,2.48,z,.14,2.7,.09,wood)
 for(let y of [1.18,2.91,3.78])box(-2.8,y,.1,.17,.1,3.25,wood)
 box(-2.57,1.14,.1,.78,.13,3.56,oak,.025)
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
   const panel=mesh(fabric,0xce6532,-2.625,2.55,.1)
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
   sun.shadow.needsUpdate=true
   windowLight.intensity=(1-level)*2.5*(1-.85*position)
 }
 booksStack(-2.30,1.21,1.12)
 cyl(-2.65,3.91,.1,.044,4.43,dark).rotation.x=Math.PI/2
 flat(.19,.009,.45,4.5,3.8,rug)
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
   cyl(-1.56,y,2.18,.061,.09,dark).rotation.z=Math.PI/2
   box(-2.12,y-.146,2.18,.91,.044,1.15,wood,.007)
   for(const z of [1.625,2.735])box(-2.12,y,z,.91,.29,.04,oak,.008)
   box(-2.555,y,2.18,.04,.29,1.08,oak,.008)
 })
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
 // The boards stay fixed. Only the upright books on the upper board lift individually.
 const upper=3.2,lower=2.3
 for(const y of [upper,lower])box(-.74,y-.06,-2.62,3.48,.115,.58,wood,.02)
 books(-2.22,upper,-2.57,upperBooks.length,1,upperBooks)
 interactive('Stacked books')
 for(let i=0;i<3;i++)box(-.45,upper+.06+i*.12,-2.57,.62,.11,.39,palette[i+1],.022)
 interactive('Clock')
 cyl(.48,upper+.32,-2.56,.32,.16,dark).rotation.x=1.571
 cyl(.48,upper+.32,-2.47,.27,.04,ivory).rotation.x=1.571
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
 interactive('Posters')
 box(1.98,2.87,-2.82,1.39,1.73,.12,dark,.02)
 box(1.98,2.87,-2.748,1.24,1.58,.04,ivory)
 mesh(new T.PlaneGeometry(1,1.29),poster,1.98,2.87,-2.72)
 action=null

 shadow(.2,-1.85,5.9,2.5)
 box(.2,1.2,-1.94,4.54,.16,1.6,oak,.045)
 for(let x of [-1.76,2.16])for(let z of [-1.38,-2.48])box(x,.56,z,.16,1.12,.16,wood,.02)
 for(let i=0;i<3;i++){box(1.87,.32+i*.31,-1.92,.87,.298,1.21,wood,.025);box(1.87,.32+i*.31,-1.3,.26,.04,.055,dark)}
 interactive('Desk notes')
 for(let i=0;i<4;i++)box(1.22,1.29+i*.012,-1.77,.58,.012,.76,ivory).rotation.y=i*.13
 for(let i=0;i<6;i++)box(1.20,1.336,-1.98+i*.071,.34+.09*Math.sin(i),.004,.013,0x807360).rotation.y=.09
 box(1.2,1.36,-1.75,.035,.033,.54,dark).rotation.y=-.28
 action=null
 lamp(2,1.28,-2.2,.95)
 cyl(-1.68,1.5,-2.04,.16,.44,green)
 for(let i=-2;i<3;i++)cyl(-1.68+i*.055,1.74,-2.04,.023,.64,palette[i+2]).rotation.z=-i*.15
 cyl(-1.13,1.44,-1.57,.14,.32,ivory);cyl(-1.13,1.602,-1.57,.12,.006,dark)
 mesh(new T.TorusGeometry(.09,.024,12,32),ivory,-.99,1.45,-1.57)
 cyl(-1.13,1.295,-1.57,.208,.027,ivory)
 interactive('Notifications')
 box(0,1.32,-1.77,1.44,.08,.89,0xc4c4bf,.036)
 keyboard(mesh,box,texture)
 box(0,1.79,-2.18,1.44,.94,.065,0x202023,.03)
 mesh(new T.PlaneGeometry(1.34,.82),editor,0,1.79,-2.143)
 action=null
 shadow(.1,-.22,2.45,2)
 for(let x of [-.44,.54])for(let z of [-.57,.32])box(x,.34,z,.105,.68,.105,wood,.03)
 for(let x of [-.44,.54])for(let z of [-.57,.32])cyl(x,.064,z,.068,.113,0xb87a32)
 piping(.05,.715,-.13,1.34,1.25,.15,0xf59351)
 box(.05,.7,-.13,1.34,.32,1.25,rust,.15)
 box(.05,1.13,.39,1.35,1.1,.32,0xb84b22,.155).rotation.x=.14
 for(let x of [-.31,.05,.41])for(let y of [.98,1.36])
   ball(x,y,.544+(y-1.13)*.14,.037,.037,.019,0x873419)
 for(let x of [-.57,.67])box(x,.88,-.12,.17,.46,1.08,rust,.08)

 shadow(2.16,1.82,1.9,1.8)
 cyl(2.16,.35,1.82,.17,.7,wood,.32);cyl(2.16,.73,1.82,.63,.1,oak)
 interactive('About me')
 booksStack(2.15,.78,1.85)
 }
 root.traverse(({material})=>{
   if(material?.map&&[poster].includes(material.map))printed.push(material)
 })
 illuminate(Number(lampOn[room]))
 for(const {pivot,parts,rest} of models.values()){
   new T.Box3().setFromObject(parts).getCenter(rest)
   pivot.position.copy(rest)
   parts.position.copy(rest).negate()
 }
 const targets=[...models.keys()]
 const stripe=hits.find(m=>m.userData.spindle)
 // Keep the original footprint active when an object lifts away from the cursor.
 const restHits=hits.filter(m=>!isCushion(m.userData.label)&&m.userData.label!=='Curtains'&&!drawers.includes(m.userData.label)).map(m=>{
   const proxy=new T.Mesh(m.geometry,m.material)
   proxy.userData.label=m.userData.label
   m.updateWorldMatrix(true,false)
   m.matrixWorld.decompose(proxy.position,proxy.quaternion,proxy.scale)
   proxy.updateMatrixWorld()
   return proxy
 })
 sun.shadow.needsUpdate=true
 return {scene,root,sun,earth,fixture,models,hits,restHits,stripe,targets,illuminate,updateClock}
function booksStack(x,y,z){
 for(let i=0;i<3;i++){
   const a=i*.28,h=y+.065+i*.13
   for(const dy of [-.055,.055])box(x,h+dy,z,.63,.019,.48,palette[i],.007).rotation.y=a
   box(x,h,z,.594,.092,.45,0xf2d6ac,.008).rotation.y=a
   box(x-.296*Math.cos(a),h,z+.296*Math.sin(a),.038,.125,.48,palette[i],.012).rotation.y=a
 }
}
}
const rooms=[createRoom(0),createRoom(1)]
const cushion=createCushions(rooms[1])
setCurtains(1)
let active=rooms[0]
let cordReturn=null
function releaseCord(distance){
 cordReturn={start:performance.now(),distance}
 animate()
}
function toggleLamp(){
 lampOn[room]=!lampOn[room]
 const target=Number(lampOn[room])
 if(reduce){level=target;active.illuminate(level)}
 else fade={from:level,to:target,start:performance.now()}
 describe()
 animate()
}
let angle=Math.PI/4,tilt=.48,drag,width,height,unit,playing=false
let focus=null,motion=null,turn=null,frame,quiet=performance.now(),idleIndex=0
const reduce=matchMedia('(prefers-reduced-motion: reduce)').matches
const quarter=Math.PI/2,center=quarter/2
const canvas=renderer.domElement,ray=new T.Raycaster()
// Both rooms are resident, with independent lighting and cached shadow maps.
// Project them through the same canvas so neither needs to be built mid-turn.
function drawRoom(view,yaw,scale=1,x=0,depth=0){
 const distance=(19+depth)*Math.cos(tilt)
 camera.position.set(distance*Math.sin(yaw),2+(19+depth)*Math.sin(tilt),distance*Math.cos(yaw))
 camera.lookAt(0,2,0)
 const w=width/(2*unit),h=height/(2*unit)
 camera.left=(-w-x)/scale
 camera.right=(w-x)/scale
 camera.top=h/scale
 camera.bottom=-h/scale
 camera.updateProjectionMatrix()
 renderer.render(view.scene,camera)
}
function render(){
 if(!width||!height)return
 renderer.clear()
 if(!turn){
   drawRoom(active,angle)
   return
 }
 const {dir,progress:p}=turn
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
   drawRoom(view,yaw,scale+.34*behind,offset*(1-behind),depth)
 }
 place(active,yawA,1-p,scaleA,-dir*(scaleB*radius(yawB)+gap*p))
 place(rooms[1-room],yawB,p,scaleB,dir*(scaleA*radius(yawA)+gap*(1-p)))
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
   Globe:'Spin the globe',Clock:'View time',Posters:'View posters',Music:'Open record player',Notifications:'Read notifications',Projects:'View projects',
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
   active.sun.shadow.needsUpdate=true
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
   rooms[0].sun.shadow.needsUpdate=true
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
   level=T.MathUtils.lerp(fade.from,fade.to,t*t*(3-2*t))
   active.illuminate(level)
   if(t===1)fade=null
 }
 if(turn){
   const t=T.MathUtils.clamp((now-turn.start)/turn.duration,0,1)
   turn.progress=t*t*(3-2*t)
   if(!turn.announced&&t>=.5){
     turn.announced=true
     displayRoom(1-room)
   }
   if(t===1)finishTurn()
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
function finishTurn(){
 // Reset the hidden room only after its last visible frame.
 for(const [label,model] of active.models){
   if(model.lift)liftModel(label,model,0)
   model.tween=null
 }
 if(hovering)active.sun.shadow.needsUpdate=true
 active.illuminate(Number(lampOn[room]))
 fade=null
 turn=null
 canvas.removeAttribute('aria-busy')
 hovering=false
 room=1-room
 active=rooms[room]
 level=Number(lampOn[room])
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
 if(reduce){
   orbit=null
   finishTurn()
   displayRoom(room)
   render()
   if(playing)animate()
   return
 }
 turn={dir,start:quiet,duration:2700,progress:0}
 canvas.setAttribute('aria-busy','true')
 animate()
}
describe()
let ready=false
const gl=renderer.getContext()
const maxSide=Math.min(gl.getParameter(gl.MAX_RENDERBUFFER_SIZE),...gl.getParameter(gl.MAX_VIEWPORT_DIMS))
function resizeRoom(){
 width=stage.clientWidth;height=stage.clientHeight
 if(!width||!height)return
 // Browser zoom changes DPR, while pinch zoom can leave the CSS box and DPR unchanged.
 const density=devicePixelRatio*(window.visualViewport?.scale||1)
 // Fit UHD in either orientation while keeping the camera in CSS pixels.
 const long=Math.max(width,height),short=Math.min(width,height)
 const target=Math.max(3840/long,2160/short,density)
 const ratio=Math.min(target,maxSide/long,3840/Math.sqrt(width*height))
 const bufferWidth=Math.min(maxSide,Math.round(width*ratio))
 const bufferHeight=Math.min(maxSide,Math.round(height*ratio))
 // Different CSS sizes can share a 4K buffer. Refresh picking and framing either way.
 if(canvas.width!==bufferWidth||canvas.height!==bufferHeight){
   renderer.setDrawingBufferSize(bufferWidth,bufferHeight,1)
 }
 updateUnit()
 if(!ready){
   // Upload buffers, compile the second room and cache its shadows before interaction.
   drawRoom(rooms[1],center)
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
 const order=room?['Music','Off the clock']:['Notifications','Posters','Desk notes',upperBooks[0],'About me','Clock','Stacked books','Lower right books','Lower left books']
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
 if(document.hidden||popup.open||!active.earth)return
 active.earth.rotation.y+=globeSpeed*dt
 animate()
},50)
function tickClock(){
 rooms[0].updateClock()
 if(active===rooms[0])animate()
 setTimeout(tickClock,60000-Date.now()%60000)
}
setTimeout(tickClock,60000-Date.now()%60000)
return {switchRoom:change,setPlaying}
}
