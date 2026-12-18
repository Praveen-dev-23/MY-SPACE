import {tankView} from './tank-view.js'
import * as T from 'three'
import {createSchools} from './schools.js'
import {fishFactory} from './fish.js'
import {aquascape} from './aquascape.js'
import {lilyPipes} from './lily-pipes.js'

export function createWater(){
 const group=new T.Group(),time={value:0}
 let seed=89
 const rand=()=>((seed=Math.imul(1664525,seed)+1013904223>>>0)/4294967296)
 const uniforms=aquascape(group,time,rand)
 const backdrop=new T.Mesh(new T.PlaneGeometry(4.76,1.77),new T.ShaderMaterial({
   uniforms,
   vertexShader:`
     varying vec2 st;
     void main(){
       st=position.xy;
       gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);
     }`,
   fragmentShader:`
     varying vec2 st;
     uniform float time;
     uniform sampler2D grain;
     void main(){
       float depth=.885-st.y;
       float u=st.x+.24*depth;
       float ray=texture2D(grain,vec2(.46*u,time*.024+.026*depth)).r;
       float wave=texture2D(grain,vec2(.73*u,time*.034+.68*depth)).r;
       float lamp=exp(-2.1*pow(abs(abs(st.x)-1.09),2.));
       float beam=(.49+.76*ray)*(.35+.65*lamp);
       vec3 c=mix(vec3(.002,.014,.018),vec3(.028,.205,.19),exp(-1.8*depth));
       c+=vec3(.16,.45,.34)*beam*exp(-2.7*depth);
       c+=vec3(.69,.85,.7)*lamp*wave*exp(-24.*depth);
       gl_FragColor=vec4(c,1.);
       #include <colorspace_fragment>
     }`
 }))
 backdrop.position.z=-.675
 group.add(backdrop)
 // At the side limits a narrow portion of the front is seen from inside.
 // Only the inward face shades that distant water, leaving the front clear.
 const farGlass=new T.Mesh(backdrop.geometry,backdrop.material)
 farGlass.rotation.y=Math.PI
 farGlass.position.z=.675
 farGlass.layers.set(1)
 group.add(farGlass)
 // Each end shades the water only when viewed from inside the tank.
 for(const side of [-1,1]){
   const end=new T.Mesh(new T.PlaneGeometry(1.35,1.77),backdrop.material)
   end.rotation.y=-side*Math.PI/2
   end.position.x=side*2.38
   group.add(end)
 }
 const dustGeometry=new T.BufferGeometry()
 const dust=Float32Array.from({length:540},(_,i)=>(rand()-.5)*[4.58,1.46,1.16][i%3])
 dustGeometry.setAttribute('position',new T.BufferAttribute(dust,3))
 const specks=new T.Points(dustGeometry,new T.ShaderMaterial({
   uniforms:{time},transparent:true,depthWrite:false,
   vertexShader:`
     uniform float time;
     varying float light;
     void main(){
       vec3 p=position;
       p.x+=.048*sin(time*.55+p.z*26.);
       p.y+=.067*sin(time*.39+position.x*13.);
       light=.09+.12*sin(9.*p.x+p.z+time*.5);
       gl_PointSize=1.5+1.1*sin(p.y*28.);
       gl_Position=projectionMatrix*modelViewMatrix*vec4(p,1.);
     }`,
   fragmentShader:`
     varying float light;
     void main(){
       gl_FragColor=vec4(.86,1.,.78,max(0.,light)*(1.-smoothstep(.2,.5,length(gl_PointCoord-.5))));
     }`
 }))
 group.add(specks)
 const schools=createSchools(group,fishFactory(),rand)
 lilyPipes(group,time,rand)
 const bubbles=new T.InstancedMesh(new T.SphereGeometry(1,16,12),new T.ShaderMaterial({
   transparent:true,depthWrite:false,
   vertexShader:`
     varying vec3 n;
     void main(){
       n=normalMatrix*normal;
       gl_Position=projectionMatrix*modelViewMatrix*instanceMatrix*vec4(position,1.);
     }`,
   fragmentShader:`
     varying vec3 n;
     void main(){
       vec3 N=normalize(n);
       float rim=pow(1.-abs(N.z),1.8);
       float glint=pow(max(0.,dot(N,normalize(vec3(-.4,.68,.6)))),13.);
       gl_FragColor=vec4(vec3(.52,.92,1.)*(rim+glint+.2),.07+.8*rim+glint);
       #include <colorspace_fragment>
     }`
 }),78)
 const matrix=new T.Matrix4()
 bubbles.frustumCulled=false
 group.add(bubbles)
 function update(now){
   const t=now*.001
   time.value=t
   schools.update(t)
   for(let i=0;i<bubbles.count;i++){
     const u=(t*(.19+.022*(i%5))+i*.618)%1
     const r=.004+.0021*(i%8)
     matrix.makeScale(r,r,r).setPosition((i%2?-1.69:1.23)+.08*Math.sin(i*11+u*7),u*1.53-.69,.28+.09*Math.cos(i))
     bubbles.setMatrixAt(i,matrix)
   }
   bubbles.instanceMatrix.needsUpdate=true
 }
 update(performance.now())
 group.traverse(o=>o.raycast=()=>{})
 return {group,update,...tankView(group,time,schools,update)}
}
