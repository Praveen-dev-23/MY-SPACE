import {turnDistance,dragAngles,hoverAngles} from './object-rotation.js'
import * as T from 'three'

const quarter=Math.PI/2
const bounds=new T.Box3(new T.Vector3(-2.4,-.97,-.7),new T.Vector3(2.4,.96,.7))
const radians=Math.PI/180

// Extra glazing and trim for the inspection camera only. The room already
// supplies its own glass, base, lighting and reflections.
function glazing(group,time){
 const edge=new T.MeshBasicMaterial({color:0xaffcef,transparent:true,opacity:.58,depthWrite:false})
 function part(geometry,material,x,y,z){
   const mesh=new T.Mesh(geometry,material)
   mesh.position.set(x,y,z)
   mesh.layers.set(1)
   mesh.raycast=()=>{}
   group.add(mesh)
   return mesh
 }
 function bar(x,y,z,w,h,d,material=edge){
   return part(new T.BoxGeometry(w,h,d),material,x,y,z)
 }
 for(const side of [-1,1]){
   bar(side*2.38,.02,.678,.014,1.86,.014)
   bar(side*2.38,.02,-.678,.014,1.86,.014)
   bar(side*2.38,.95,0,.018,.018,1.37)
   bar(0,.95,side*.678,4.76,.018,.018)
   bar(0,.885,side*.678,4.76,.006,.006)
   bar(side*2.38,.885,0,.006,.006,1.36)
 }
 bar(0,-.921,0,4.80,.08,1.40,new T.MeshBasicMaterial({color:0x152928}))
 bar(0,-.905,0,4.803,.009,1.403,new T.MeshBasicMaterial({color:0xbb9264}))
 const pane=new T.ShaderMaterial({
   transparent:true,depthWrite:false,uniforms:{time},
   vertexShader:`
     varying vec2 st;
     varying vec3 n,v;
     void main(){
       st=uv;
       vec4 eye=modelViewMatrix*vec4(position,1.);
       v=-eye.xyz;
       n=normalMatrix*normal;
       gl_Position=projectionMatrix*eye;
     }`,
   fragmentShader:`
     uniform float time;
     varying vec2 st;
     varying vec3 n,v;
     void main(){
       vec3 N=normalize(n);
       float glancing=pow(1.-clamp(dot(N,normalize(v)),0.,1.),3.);
       float streak=st.x-.14*st.y+.28*N.x;
       float opacity=.012+.14*glancing+.065*smoothstep(.56,1.,st.y)*
          (1.-smoothstep(.04,.09,abs(streak-.24)));
       #ifdef SURFACE
         float wave=sin(51.*st.y+time*2.+sin(39.*st.x+time)*3.)+
           .72*cos(31.*st.y+47.*st.x-time*1.4);
         float lamp=1.-smoothstep(.09,.21,abs(abs(st.x-.5)-.23));
         if(!gl_FrontFacing){
           float ripple=.5+.28*wave;
           gl_FragColor=vec4(mix(vec3(.14,.42,.43),vec3(.75,1.,.94),.22*ripple+lamp*ripple*.79),.97);
           return;
         }
         opacity=.19+.59*lamp*exp(-abs(st.y-.5+.081*wave)*12.);
       #endif
       gl_FragColor=vec4(.71,1.,.95,opacity);
     }`
 })
 part(new T.PlaneGeometry(4.76,1.85),pane,0,.025,.68)
 for(const side of [-1,1]){
   part(new T.PlaneGeometry(1.36,1.85),pane,2.38*side,.025,0).rotation.y=side*quarter
 }
 const water=pane.clone()
 water.uniforms.time=time
 water.side=T.DoubleSide
 water.forceSinglePass=true
 water.defines={SURFACE:1}
 part(new T.PlaneGeometry(4.76,1.36),water,0,.884,0).rotation.x=-quarter
}

export function tankView(group,time,schools,update){
 glazing(group,time)
 const camera=new T.PerspectiveCamera(24,1,.1,20)
 camera.layers.enable(1)
 const raycaster=new T.Raycaster(),inverse=new T.Matrix4()
 const center=new T.Vector3(),direction=new T.Vector3(),corner=new T.Vector3()
 const reduced=matchMedia('(prefers-reduced-motion: reduce)')
 let renderer,canvas,frame,drag,last
 let yaw,pitch,targetYaw,targetPitch
 let returning=null
 const held=new Set()
 const returnDuration=1500
 // Match the clock's turn and tilt gestures by moving the camera in the
 // opposite direction. All gestures share the same front-facing rest pose.
 function aim(y,elevation){
   targetYaw=T.MathUtils.clamp(y,-quarter,quarter)
   targetPitch=T.MathUtils.clamp(elevation,-65*radians,65*radians)
 }
 function resetPose(){
   yaw=pitch=targetYaw=targetPitch=0
   returning=null
   if(canvas.dataset.view!=='front')canvas.dataset.view='front'
 }
 function returnToFront(){
   if(returning||drag||held.size)return
   if(reduced.matches)return resetPose()
   // A quick swipe or key press can finish before the next painted frame.
   // Keep that gesture visible instead of returning from a stationary pose.
   if(!yaw&&!pitch){
     yaw=targetYaw
     pitch=targetPitch
   }
   if(!yaw&&!pitch)return resetPose()
   returning={start:performance.now(),yaw,pitch}
   aim(0,0)
   canvas.dataset.view='returning'
 }
 function frameTank(){
   group.updateWorldMatrix(true,false)
   inverse.copy(group.matrixWorld).invert()
   group.getWorldPosition(center)
   direction.setFromSphericalCoords(8.6,quarter-pitch,yaw)
   camera.position.copy(direction.applyMatrix4(group.matrixWorld))
   camera.lookAt(center)
   camera.updateMatrixWorld()
   // Fit the projected corners, including the nearer end at oblique angles.
   // Recenter the asymmetric silhouette without changing the viewing angle.
   const width=canvas.clientWidth,height=canvas.clientHeight
   camera.aspect=width/height
   camera.zoom=1
   camera.clearViewOffset()
   let l=Infinity,r=-Infinity,b=Infinity,t=-Infinity
   for(let i=0;i<8;i++){
     // Include the two glass loops above and behind the open rim.
     corner.set(i&1?2.40:-2.40,i&2 ? 1.26 : -.97,i&4 ? .70 : -.87)
     corner.applyMatrix4(group.matrixWorld).project(camera)
     l=Math.min(l,corner.x)
     r=Math.max(r,corner.x)
     b=Math.min(b,corner.y)
     t=Math.max(t,corner.y)
   }
   camera.zoom=1.91/Math.max(r-l,t-b)
   camera.setViewOffset(width,height,(l+r)*width*camera.zoom/4,-(t+b)*height*camera.zoom/4,width,height)
 }
 function tap(event){
   const rect=canvas.getBoundingClientRect()
   raycaster.setFromCamera({
     x:2*(event.clientX-rect.left)/rect.width-1,
     y:1-2*(event.clientY-rect.top)/rect.height
   },camera)
   const ray=raycaster.ray.applyMatrix4(inverse)
   if(ray.intersectsBox(bounds))schools.startleAlong(ray)
 }
 function build(){
   renderer=new T.WebGLRenderer({antialias:true,alpha:true})
   canvas=renderer.domElement
   canvas.tabIndex=0
   canvas.ariaLabel='Aquarium with '+schools.names.join(', ')+'. Glass lily pipe and filter intake at the upper left. Drag to rotate and tilt. Hold the arrow keys to turn or tilt. Release to return to the front. Tap near fish to startle them.'
   canvas.onpointerdown=e=>{
     if(!e.isPrimary||e.button!==0)return
     canvas.setPointerCapture(e.pointerId)
     drag={id:e.pointerId,x:e.clientX,y:e.clientY,distance:turnDistance(canvas.clientWidth),moved:false}
   }
   canvas.onpointermove=e=>{
     if(!e.isPrimary)return
     if(!drag){
       if(returning||held.size||reduced.matches||e.pointerType!=='mouse'||e.buttons)return
       const rect=canvas.getBoundingClientRect()
       const {yaw,pitch}=hoverAngles(2*(e.clientX-rect.left)/rect.width-1,2*(e.clientY-rect.top)/rect.height-1)
       aim(-yaw*radians,-pitch*radians)
       return
     }
     if(drag.id!==e.pointerId)return
     const dx=e.clientX-drag.x,dy=e.clientY-drag.y
     if(!drag.moved&&Math.hypot(dx,dy)<5)return
     if(!drag.moved){
       drag.yaw=yaw
       drag.pitch=pitch
       drag.moved=true
       returning=null
       canvas.dataset.view='dragging'
     }
     const angles=dragAngles(dx,dy,drag.distance)
     aim(drag.yaw-angles.yaw*radians,drag.pitch-angles.pitch*radians)
   }
   canvas.onpointerup=e=>{
     if(drag?.id!==e.pointerId)return
     const moved=drag.moved
     drag=null
     if(moved)returnToFront()
     else tap(e)
   }
   canvas.onpointerleave=returnToFront
   canvas.onlostpointercapture=canvas.onpointercancel=e=>{
     if(drag?.id!==e.pointerId)return
     drag=null
     returnToFront()
   }
 }
 function keys(e){
   if(drag)return
   if(e.key==='Home'){
     held.clear()
     returnToFront()
   }else if(['ArrowLeft','ArrowRight','ArrowUp','ArrowDown'].includes(e.key)){
     held.add(e.key)
     returning=null
     if(e.key==='ArrowLeft'||e.key==='ArrowRight'){
       const right=e.key==='ArrowRight'
       aim(right?quarter:-quarter,targetPitch)
       canvas.dataset.view=right?'right':'left'
     }else aim(targetYaw,targetPitch+(e.key==='ArrowUp' ? .085 : -.085))
   }else return
   e.preventDefault()
 }
 function releaseKey(e){
   if(held.delete(e.key))returnToFront()
 }
 function blur(){
   held.clear()
   drag=null
   returnToFront()
 }
 function draw(now){
   frame=requestAnimationFrame(draw)
   const width=canvas.clientWidth,height=canvas.clientHeight
   if(!width||!height)return
   const density=Math.min(2,2080/width)
   const w=Math.round(width*density),h=Math.round(height*density)
   if(canvas.width!==w||canvas.height!==h)renderer.setSize(w,h,false)
   const follow=reduced.matches?1:1-Math.exp(-Math.max(0,now-last)*(drag?.moved ? .027 : .014))
   last=now
   if(returning){
     const elapsed=now-returning.start
     const remaining=1-T.MathUtils.smoothstep(elapsed,0,returnDuration)
     yaw=returning.yaw*remaining
     pitch=returning.pitch*remaining
     if(elapsed>=returnDuration)resetPose()
   }else{
     yaw+=(targetYaw-yaw)*follow
     pitch+=(targetPitch-pitch)*follow
   }
   update(now)
   frameTank()
   renderer.render(group,camera)
 }
 function show(article){
   if(!renderer)build()
   article.append(canvas)
   resetPose()
   last=performance.now()
   window.addEventListener('keydown',keys)
   window.addEventListener('keyup',releaseKey)
   window.addEventListener('blur',blur)
   frame=requestAnimationFrame(draw)
 }
 function stop(){
   cancelAnimationFrame(frame)
   window.removeEventListener('keydown',keys)
   window.removeEventListener('keyup',releaseKey)
   window.removeEventListener('blur',blur)
   held.clear()
   drag=null
 }
 return {show,stop}
}
