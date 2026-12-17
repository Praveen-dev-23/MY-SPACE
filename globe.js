import * as T from 'three'
import coastlines from './coastlines.js'

export const globeSpeed=2*Math.PI/24 // radians per second

function atlasMap(){
 const sheet=document.createElement('canvas')
 sheet.width=4096
 sheet.height=2048
 const c=sheet.getContext('2d')
 c.scale(sheet.width/7200,sheet.height/3600)
 c.fillStyle='#225563'
 c.fillRect(0,0,7200,3600)
 const land=new Path2D(coastlines)
 c.strokeStyle='#72a09b'
 c.lineWidth=10
 c.stroke(land)
 c.fillStyle='#e6bf7e'
 c.fill(land,'evenodd')
 c.strokeStyle='#ffe4a4'
 c.lineWidth=3
 c.stroke(land)
 for(let y=300;y<3600;y+=300){
   c.fillStyle=y===1800?'#fff0b9aa':'#fff0b94a'
   c.fillRect(0,y-1,7200,y===1800?5:2)
 }
 c.fillStyle='#fff0b94a'
 for(let x=0;x<7200;x+=300)c.fillRect(x,0,2,3600)
 const map=new T.CanvasTexture(sheet)
 map.colorSpace=T.SRGBColorSpace
 map.wrapS=T.RepeatWrapping
 map.anisotropy=4
 return map
}

let worldMap
export function createGlobeModel(){
 const model=new T.Group()
 const brass=new T.MeshStandardMaterial({color:0xe7ab50,metalness:.48,roughness:.28})
 const walnut=new T.MeshStandardMaterial({color:0x63311d,roughness:.42})
 function part(shape,material,y=0,parent=model){
   const m=new T.Mesh(shape,material)
   m.position.y=y
   parent.add(m)
   return m
 }
 const frame=new T.Group()
 frame.rotation.z=-.29
 model.add(frame)
 const globe=part(new T.SphereGeometry(1,128,96),new T.MeshStandardMaterial({map:worldMap??=atlasMap(),roughness:.56}),0,frame)
 globe.rotation.order='XYZ'
 globe.rotation.y=-2.62
 part(new T.TorusGeometry(1.092,.033,16,80,Math.PI),brass,0,frame).rotation.z=-Math.PI/2
 part(new T.CylinderGeometry(.027,.027,2.29,32),brass,0,frame)
 for(const y of [-1.13,1.13])part(new T.SphereGeometry(.057,32,20),brass,y,frame)
 const profile=[[0,-1.59],[.62,-1.59],[.65,-1.56],[.65,-1.51],[.60,-1.49],[.57,-1.44],[.42,-1.41],[.2,-1.38],[.13,-1.31],[.1,-1.18],[.14,-1.13],[.14,-1.09],[0,-1.09]]
 part(new T.LatheGeometry(profile.map(([r,y])=>new T.Vector2(r,y)),96),walnut)
 for(const [r,y] of [[.642,-1.52],[.565,-1.44],[.13,-1.12],[.11,-1.28]]){
   part(new T.TorusGeometry(r,.015,12,96),brass,y).rotation.x=Math.PI/2
 }
 return {model,globe}
}

// Reuse one viewer across openings. Only draw while the globe is moving.
export function createGlobe(){
 const renderer=new T.WebGLRenderer({alpha:true,antialias:true})
 const canvas=renderer.domElement
 canvas.tabIndex=0
 canvas.setAttribute('aria-label','World globe. Drag or use arrow keys to spin.')
 const scene=new T.Scene()
 const camera=new T.OrthographicCamera(-1.48,1.48,1.48,-1.48,.1,20)
 camera.position.set(0,.48,6)
 camera.lookAt(0,-.24,0)
 const {model,globe}=createGlobeModel()
 scene.add(model)
 scene.add(new T.HemisphereLight(0xfff8e9,0xffd5ae,1.26))
 for(const [x,y,z,power] of [[-3,4,4,2.1],[3,2,-3,3],[2,-1,3,.38]]){
   const light=new T.DirectionalLight(0xfff6e4,power)
   light.position.set(x,y,z)
   scene.add(light)
 }
 const draw=()=>renderer.render(scene,camera)
 function resize(){
   if(!canvas.clientWidth)return
   const side=Math.min(2048,Math.round(canvas.clientWidth*Math.max(2,devicePixelRatio)))
   renderer.setSize(side,side,false)
   draw()
 }
 const watch=new ResizeObserver(resize)
 const reduced=matchMedia('(prefers-reduced-motion: reduce)')
 let drag,frameId,speed,last
 function rotate(dx,dy){
   globe.rotation.y+=dx
   globe.rotation.x=T.MathUtils.clamp(globe.rotation.x+dy,-Math.PI/2,Math.PI/2)
   draw()
 }
 function spin(now){
   const dt=Math.min(.05,(now-last)/1000)
   last=now
   if(!drag){
     speed=T.MathUtils.damp(speed,globeSpeed,3,dt)
     rotate(speed*dt,0)
   }
   frameId=requestAnimationFrame(spin)
 }
 canvas.onpointerdown=e=>{
   if(!e.isPrimary||e.button!==0)return
   canvas.setPointerCapture(e.pointerId)
   speed=0
   drag=e
 }
 canvas.onpointermove=e=>{
   if(drag?.pointerId!==e.pointerId)return
   const scale=4/canvas.clientWidth
   const dx=(e.clientX-drag.clientX)*scale
   speed=T.MathUtils.clamp(1000*dx/Math.max(8,e.timeStamp-drag.timeStamp),-7,7)
   rotate(dx,(e.clientY-drag.clientY)*scale)
   drag=e
 }
 canvas.onpointerup=e=>{
   if(drag?.pointerId!==e.pointerId)return
   if(reduced.matches||e.timeStamp-drag.timeStamp>=80)speed=0
   drag=null
 }
 canvas.onlostpointercapture=()=>{if(drag)speed=0;drag=null}
 canvas.onkeydown=e=>{
   const step={ArrowLeft:[-.2,0],ArrowRight:[.2,0],ArrowUp:[0,-.2],ArrowDown:[0,.2]}[e.key]
   if(!step)return
   e.preventDefault()
   speed=0
   rotate(...step)
 }
 return {
   canvas,
   start(){
     watch.observe(canvas)
     canvas.focus({preventScroll:true})
     speed=globeSpeed
     last=performance.now()
     frameId=requestAnimationFrame(spin)
   },
   stop(){watch.disconnect();cancelAnimationFrame(frameId);drag=null;canvas.remove()}
 }
}
