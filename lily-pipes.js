import * as T from 'three'
import {mergeGeometries} from 'three/addons/utils/BufferGeometryUtils.js'

// Both views share the same glassware. Reflect two long strips of light on
// the curved glass without a separate environment render or refraction pass.
export function lilyPipes(group,time,rand){
 const glass=new T.ShaderMaterial({
   transparent:true,depthWrite:false,side:T.DoubleSide,forceSinglePass:true,
   vertexShader:`
     varying vec3 n,eye;
     void main(){
       vec4 view=modelViewMatrix*vec4(position,1.);
       n=normalMatrix*normal;
       eye=-view.xyz;
       gl_Position=projectionMatrix*view;
     }`,
   fragmentShader:`
     varying vec3 n,eye;
     void main(){
       vec3 N=normalize(n),V=normalize(eye);
       float facing=abs(dot(N,V));
       float edge=pow(1.-facing,2.);
       vec3 R=reflect(-V,N);
       float strip=pow(max(0.,dot(R,normalize(vec3(-.9,.38,.3)))),12.);
       strip+=.78*pow(max(0.,R.y),16.)+.74*pow(abs(R.x),32.);
       float band=exp(-150.*pow(abs(facing-.43),2.));
       vec3 tint=mix(vec3(.025,.21,.19),vec3(.005,.026,.03),band);
       vec3 color=tint+vec3(.86,1.,.96)*(1.4*strip+1.16*edge);
       float alpha=.12+.57*edge+.47*band+.76*strip;
       gl_FragColor=vec4(color,min(alpha,.95)*(gl_FrontFacing?1.:.58));
       #include <colorspace_fragment>
     }`
 })
 const parts=[]
 function part(geometry,x=0,y=0,z=0){
   const mesh=new T.Mesh(geometry,glass)
   mesh.position.set(x,y,z)
   parts.push(mesh)
   return mesh
 }
 function turned(profile,x,y,z){
   return part(new T.LatheGeometry(profile.map(([r,h])=>new T.Vector2(r,h)),48),x,y,z)
 }
 const intake=new T.Vector3(-2.14,.125,-.067)
 const outlet=new T.Vector3(-1.57,.723,.016)
 const radius=.047
 // Hook over the back pane and run the hoses down behind the cabinet.
 function hook(x,z,h,crest,tail){
   const path=[
     [x+.17,-.91,-.815],[x+.17,.88,-.815],[x+.16,1.025,-.79],
     [x+.13,crest-.034,-.675],[x+.07,crest,-.48],[x+.016,crest-.05,z-.14],
     [x,1.002,z],[x,h,z],...tail
   ]
   const curve=new T.CatmullRomCurve3(path.map(p=>new T.Vector3(...p)))
   part(new T.TubeGeometry(curve,112,radius,28))
 }
 hook(intake.x,intake.z,intake.y,1.13,[])
 hook(-1.89,outlet.z,.844,1.20,[[-1.859,.761,outlet.z],[-1.80,.729,outlet.z],[-1.747,outlet.y,outlet.z]])
 // Open, flared return with a rolled lip, directed along the surface.
 turned([[radius,-.177],[.048,-.146],[.054,-.115],[.072,-.075],[.103,-.036],
   [.129,-.011],[.135,-.004],[.134,.003],[.127,.005],[.121,-.002]],
   ...outlet.toArray()).rotation.z=-Math.PI/2
 // Rounded intake guard with open horizontal slots and two vertical ribs.
 const {x,y,z}=intake
 turned([[.058,-.048],[.058,-.02],[radius,0]],x,y,z)
 turned([[0,-.397],[.03,-.391],[.05,-.374],[.058,-.345]],x,y,z)
 for(let i=0;i<10;i++){
   const top=-.058-i*.03
   turned([[.054,top-.02],[.058,top-.016],[.058,top-.004],[.054,top]],x,y,z)
 }
 for(const s of [-1,1])part(new T.BoxGeometry(.01,.31,.021),x+s*.053,y-.197,z)
 // Clear suction cup and short clip against the left pane.
 turned([[.09,0],[.082,.01],[.032,.049],[.022,.06],[.022,.197]],
   -2.376,.47,z).rotation.z=-Math.PI/2
 part(new T.TorusGeometry(.051,.008,10,32),x,.47,z).rotation.x=Math.PI/2
 // The glass never articulates. Batch the ribs, guards and bends together.
 const glassware=new T.Mesh(mergeGeometries(parts.map(mesh=>{
   mesh.updateMatrix()
   return mesh.geometry.applyMatrix4(mesh.matrix)
 })),glass)
 glassware.name='Glass lily pipe and slotted intake'
 group.add(glassware)

 // Fine suspended particles fan out from the lily and accelerate toward
 // the intake slots. Fade at each end so there is no visible reset.
 const motes=new T.BufferGeometry()
 motes.setAttribute('position',new T.Float32BufferAttribute(Array.from({length:3*92},rand),3))
 const flow=new T.Points(motes,new T.ShaderMaterial({
   uniforms:{time,intake:{value:intake},outlet:{value:outlet}},transparent:true,depthWrite:false,
   vertexShader:`
     uniform float time;
     uniform vec3 intake,outlet;
     varying float visibility;
     void main(){
       float t=fract(position.x+time*(.27+.11*position.y));
       float a=6.283185*position.y;
       vec3 p;
       if(position.z<.66){
         float spread=(.03+.19*t)*sqrt(position.z);
         p=outlet+vec3(1.26*t-.34*t*t,spread*sin(a+t)-.065*t,spread*cos(a+t));
       }else{
         float distanceToSlot=.054+.35*(1.-t*t);
         p=intake+vec3(abs(cos(a))*distanceToSlot,.51-position.z*.83+.14*(1.-t),sin(a)*distanceToSlot);
       }
       visibility=.54*smoothstep(0.,.13,t)*(1.-smoothstep(.7,1.,t));
       gl_PointSize=1.4+1.6*position.x;
       gl_Position=projectionMatrix*modelViewMatrix*vec4(p,1.);
     }`,
   fragmentShader:`
     varying float visibility;
     void main(){
       gl_FragColor=vec4(.85,1.,.99,visibility*(1.-smoothstep(.12,.5,length(gl_PointCoord-.5))));
     }`
 }))
 flow.frustumCulled=false
 group.add(flow)
}
