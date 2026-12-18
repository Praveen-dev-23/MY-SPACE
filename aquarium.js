import * as T from 'three'
import {createWater} from './water.js'

function weave(c){
 c.fillStyle='#f4e6c6'
 c.fillRect(0,0,512,512)
 for(let i=0;i<4;i++){
   c.translate(512,0)
   c.rotate(Math.PI/2)
   for(const y of [4,10,28,33]){
     c.fillStyle='#16364c'
     c.fillRect(0,y,512,3)
   }
   for(let x=16;x<510;x+=16)c.fillRect(x,17,8,8)
 }
 for(let i=0;i<9;i++)for(let j=0;j<9;j++){
   c.save()
   c.translate(64+i*48,64+j*48)
   c.rotate(Math.PI/4)
   c.fillStyle=(i+j)%2?'#285966':'#142d46'
   c.fillRect(-13,-13,26,26)
   c.fillStyle='#f4e6c6'
   c.fillRect(-8,-8,16,16)
   c.fillStyle='#162f46'
   c.fillRect(-4,-4,8,8)
   for(let k=0;k<4;k++){
     c.rotate(Math.PI/2)
     c.fillRect(16,-4,10,8)
   }
   c.restore()
 }
}

export function aquarium({startPart,windowPart,box,cyl,mesh,texture,skyline,cloth,shadow,interactive,root,wood}){
 const enamel=0xf1e7cc,brass=0xc98542,trim=0x34201c
 windowPart()
 // A divided window with a raised slatted blind and pull cords.
 box(.45,2.66,-2.84,2.28,2.31,.12,wood).castShadow=false
 mesh(new T.PlaneGeometry(2.12,2.15),skyline,.45,2.66,-2.766)
 for(const x of [-.65,.45,1.55])box(x,2.66,-2.712,.085,2.32,.115,enamel,.01)
 for(const y of [1.54,3.78])box(.45,y,-2.69,2.39,.11,.23,enamel,.015)
 startPart('Blinds',745,14,900)
 for(let i=0;i<5;i++)box(.45,3.66-i*.105,-2.6,2.15,.028,.15,0xdca771,.009).rotation.x=.56
 for(const x of [1.31,1.4]){
   const length=x===1.31?1.03:1.27
   cyl(x,3.7-length/2,-2.51,.008,length,enamel)
   cyl(x,3.7-length,-2.51,.023,.09,brass)
 }
 startPart('Radiator',575,-17,900)
 shadow(.45,-2.48,2.4,.9)
 for(const y of [.25,.95])box(.45,y,-2.56,1.75,.075,.09,enamel,.025)
 for(let i=-7;i<=7;i++)box(.45+i*.113,.60,-2.54,.073,.83,.19,enamel,.032)
 for(const x of [-.35,1.25])box(x,.12,-2.54,.088,.24,.17,enamel,.01)
 startPart('Rug',300,-25,755)
 // A bound wool edge, soft relief and loose fringe catch the low window light.
 const binding=box(.78,.019,.46,2.72,.035,3.95,0xb19770,.014)
 binding.castShadow=false
 const fringe=new T.InstancedMesh(new T.CylinderGeometry(.006,.009,1,5),
   new T.MeshStandardMaterial({color:0xe3d2ae,roughness:1}),320)
 const strand=new T.Object3D()
 for(let i=0;i<320;i++){
   const side=i<160?-1:1
   const length=.085+.03*Math.sin(i*41.5)
   strand.position.set(-.56+i%160*.0169,.013,.46+side*(1.955+length/2))
   strand.rotation.set(Math.PI/2,.14*Math.sin(i*1.32),0)
   strand.scale.y=length
   strand.updateMatrix()
   fringe.setMatrixAt(i,strand.matrix)
 }
 fringe.receiveShadow=true
 root.add(fringe)
 const rug=mesh(new T.PlaneGeometry(2.72,3.95),texture(weave),.78,.037,.46)
 rug.rotation.x=-Math.PI/2
 const pattern=rug.material.map.image.getContext('2d')
 pattern.globalCompositeOperation='multiply'
 pattern.drawImage(cloth.image,0,0,512,512)
 rug.material=new T.MeshStandardMaterial({map:rug.material.map,bumpMap:cloth,bumpScale:.038,roughness:1})
 rug.receiveShadow=true

 const x=-2.02,z=.14
 startPart('Aquarium cabinet',480,17,975)
 shadow(x,z,2.6,6.6)
 box(x,.59,z,1.38,1.12,4.76,wood,.035)
 for(const y of [.07,1.11]){
   box(x,y,z,1.51,.12,4.92,trim,.022)
 }
 for(const y of [.157,1.17])box(x,y,z,1.46,.055,4.85,brass,.009)
 for(const offset of [-1.55,0,1.55]){
   box(-1.30,.62,z+offset,.087,.83,1.47,trim,.02)
   box(-1.25,.62,z+offset,.047,.68,1.31,wood,.022)
   for(const [cx,r,h] of [[-1.222,.072,.017],[-1.185,.026,.074],[-1.145,.052,.027]]){
     cyl(cx,.82,z+offset,r,h,brass).rotation.z=Math.PI/2
   }
   for(const side of [-1,1]){
     box(-1.221,.62,z+offset+side*.61,.02,.65,.033,wood,.008)
     box(-1.221,.62+side*.307,z+offset,.02,.035,1.22,wood,.008)
   }
 }
 box(x,.62,2.54,1.15,.85,.07,trim,.02)
 box(x,.62,2.58,1.02,.72,.04,wood,.018)
 startPart('Planted tank',810,-19,1140)
 for(const dz of [-1.87,1.85]){
   const spill=new T.PointLight(0x63fedd,2.9,3.6)
   spill.position.set(x,2.40,z+dz)
   root.add(spill)
 }
 const water=createWater()
 water.group.position.set(x,2.17,z)
 water.group.rotation.y=Math.PI/2
 root.add(water.group)
 // A single pick surface keeps the entire tank clickable between fish.
 interactive('Aquarium')
 box(x,1.23,z,1.51,.12,4.92,trim,.022)
 // The crossbar stands on the short glass edges. Each pendant hangs from
 // two steel wires with a separate, slightly slack power lead.
 const steel=0xb2bfc2,ink=0x202334
 const metal=part=>{
   part.material.metalness=.68
   part.material.roughness=.27
   part.material.emissive.setHex(0x252c30)
   return part
 }
 for(const end of [z-2.37,z+2.37]){
   metal(box(x,3.134,end,.22,.095,.085,steel,.012))
   metal(cyl(x,3.73,end,.028,1.19,steel))
   metal(cyl(x,4.305,end,.039,.079,steel))
 }
 metal(cyl(x,4.305,z,.027,4.80,steel)).rotation.x=Math.PI/2
 const beam=texture(c=>{
   for(let y=0;y<512;y++){
     const falloff=(1-y/512)**1.8
     const g=c.createLinearGradient(0,0,512,0)
     for(const [stop,a] of [[0,0],[.17,.42],[.5,.63],[.83,.42],[1,0]]){
       g.addColorStop(stop,'rgba(194,254,255,'+a*falloff+')')
     }
     c.fillStyle=g
     c.fillRect(0,y,512,1)
   }
 },256)
 for(const center of [z-1.1,z+1.1]){
   for(const wire of [center-.49,center+.49]){
     metal(cyl(x,4.06,wire,.009,.49,steel))
     metal(cyl(x,3.84,wire,.024,.06,steel))
   }
   const cord=new T.CatmullRomCurve3([
     new T.Vector3(0,0,0),new T.Vector3(-.027,.27,-.045),
     new T.Vector3(0,.46,.06),new T.Vector3(0,.49,.28)
   ])
   mesh(new T.TubeGeometry(cord,20,.012,8),ink,x,3.81,center+.61)
   box(x,3.745,center,.51,.125,1.58,ink,.028)
   for(let i=-4;i<=4;i++)box(x+i*.048,3.813,center,.022,.023,1.48,0x41465b,.006)
   const led=box(x,3.664,center,.47,.048,1.52,0xffffff,.012)
   led.material=new T.MeshBasicMaterial({color:0xe3ffff})
   led.castShadow=false
   const glow=mesh(new T.PlaneGeometry(2.06,.78),beam,x,3.25,center)
   glow.rotation.y=Math.PI/2
   glow.material.transparent=true
   glow.material.depthWrite=false
   glow.material.blending=T.AdditiveBlending
   glow.material.opacity=.4
   glow.raycast=()=>{}
   const light=new T.PointLight(0xe0fffa,1.8,2.2)
   light.position.set(x,3.57,center)
   root.add(light)
 }
 // Thin polished edges above the waterline leave the surface open.
 const edge=new T.MeshBasicMaterial({color:0xbafff7,transparent:true,opacity:.76})
 for(const side of [-1,1]){
   const long=box(x+side*.68,3.13,z,.021,.025,4.76,steel)
   const short=box(x,3.13,z+side*2.37,1.38,.025,.021,steel)
   for(const part of [long,short]){
     part.material=edge
     part.castShadow=false
   }
 }
 const surface=mesh(new T.PlaneGeometry(1.36,4.74),0x64ece6,x,3.055,z)
 surface.rotation.x=-Math.PI/2
 surface.castShadow=surface.receiveShadow=false
 surface.renderOrder=3
 const seconds={value:0}
 surface.material=new T.ShaderMaterial({
   uniforms:{seconds},transparent:true,depthWrite:false,
   vertexShader:`
     varying vec2 coord;
     void main(){
       coord=position.xy;
       gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);
     }`,
   fragmentShader:`
     varying vec2 coord;
     uniform float seconds;
     void main(){
       float x=coord.x, z=coord.y;
       float wave=sin(37.*x+4.*sin(z*6.+seconds)+seconds*2.)+
                  .6*sin(60.*x+z*13.-seconds*2.6);
       float reflection=(1.-smoothstep(.45,.89,abs(abs(z)-1.1)))*
                         (1.-smoothstep(.02,.32,abs(x+.1*wave)));
       float glint=reflection*(.27+.42*smoothstep(-.2,1.4,wave));
       glint+=.24*reflection*pow(.5+.5*sin(99.*x+wave*4.+7.*z),4.);
       gl_FragColor=vec4(mix(vec3(.03,.56,.54),vec3(.88,1.,1.),glint),.18+.71*glint);
       #include <colorspace_fragment>
     }`
 })
 // Reflect the divided window in the front pane as the camera orbits.
 const sheen=new T.ShaderMaterial({
   transparent:true,depthWrite:false,
   vertexShader:`
     varying vec3 worldP;
     void main(){
       worldP=(modelMatrix*vec4(position,1.)).xyz;
       gl_Position=projectionMatrix*viewMatrix*vec4(worldP,1.);
     }`,
   fragmentShader:`
     varying vec3 worldP;
     void main(){
       vec3 v=transpose(mat3(viewMatrix))[2];
       vec3 ray=reflect(-v,vec3(1.,0.,0.));
       vec3 q=worldP+ray*((-2.77-worldP.z)/min(-.001,ray.z));
       vec2 d=abs(q.xy-vec2(.45,2.66));
       float pane=(1.-smoothstep(.98,1.1,max(d.x,d.y)))*smoothstep(.018,.066,d.x);
       float fresnel=pow(1.-clamp(v.x,0.,1.),4.);
       float rim=smoothstep(.82,.89,abs(worldP.y-2.17));
       gl_FragColor=vec4(.69,.92,.98,.028+.17*pane+.18*fresnel+.13*rim);
     }`
 })
 const pane=mesh(new T.PlaneGeometry(4.76,1.77),0xffffff,x+.691,2.17,z)
 pane.rotation.y=Math.PI/2
 pane.material=sheen
 pane.castShadow=pane.receiveShadow=false
 pane.renderOrder=5
 const glass=box(x,2.17,z,1.38,1.77,4.76,0xabffff)
 glass.castShadow=glass.receiveShadow=false
 glass.material=new T.MeshBasicMaterial({color:0x86ffff,transparent:true,opacity:.014,depthWrite:false})
 glass.renderOrder=4
 for(const dx of [-.68,.68])for(const dz of [-2.37,2.37]){
   const seam=box(x+dx,2.21,z+dz,.018,1.84,.018,0xace4db)
   seam.material=new T.MeshBasicMaterial({color:0xbefff5,transparent:true,opacity:.54})
   seam.castShadow=false
 }
 return {...water,update(now){
   seconds.value=now*.001
   water.update(now)
 },highlight:lift=>glass.material.opacity=.014+.069*lift}
}
