import * as T from 'three'
import {mergeGeometries} from 'three/addons/utils/BufferGeometryUtils.js'

// Local coordinates are shared by the room and the straight-on viewing camera.
const vertexShader=`
 uniform float time;
 varying vec3 p,N,tint;
 varying vec2 st;
 void main(){
   st=uv;
   tint=color;
   p=position;
   N=normal;
   #ifdef LEAF
     float h=p.y+.8;
     p.x+=h*(.046*sin(1.36*time+p.x*3.+h*2.)+.019*cos(time*2.4+h*4.));
     p.z+=h*.028*sin(p.x*4.+time+h);
   #endif
   gl_Position=projectionMatrix*modelViewMatrix*vec4(p,1.);
 }`
const fragmentShader=`
 uniform float time;
 uniform sampler2D grain;
 uniform highp sampler3D density;
 varying vec3 p,N,tint;
 varying vec2 st;
 float noise(vec2 a){return texture2D(grain,a).r;}
 float caustic(vec2 uv){
   vec2 wave=texture2D(grain,uv*.15+time*vec2(.018,-.014)).rg;
   float v=noise(uv*.29+.12*wave-time*.012);
   return pow(max(0.,1.-abs(v-.5)*6.),3.);
 }
 void main(){
   vec3 normal=normalize(N);
   vec3 light=normalize(vec3(-.32,1.,.15));
   vec2 q=vec2(p.x+.42*p.z,p.y+.77*p.z);
   float grainy=noise(q*1.8);
   float blotch=noise(q*.32);
   vec3 base=tint;
   float spec=0.;
   #ifdef LEAF
     float edge=abs(st.x);
     float ribs=cos(92.*st.y-9.*edge+1.6*sin(18.*st.y));
     float vein=exp(-edge*35.);
     base*=.68+.18*ribs+.42*grainy+.31*vein;
     base=mix(base,vec3(.35,.49,.049),.24*vein);
     if(normal.z<0.)normal=-normal;
     spec=.14*pow(max(0.,dot(normal,normalize(light+vec3(0,0,1)))),12.);
   #elif defined(BARK)
     float ridge=noise(st*vec2(.35,1.6)+.028*blotch);
     base*=.13+1.29*ridge+.28*grainy;
     base=mix(base,vec3(.048,.13,.008),smoothstep(.53,.75,blotch)*max(0.,normal.y));
   #elif defined(STONE)
     float vein=pow(1.-abs(blotch-.49)*1.85,12.);
     float fissure=smoothstep(.01,.075,abs(sin(q.x*43.+q.y*26.+3.*blotch)));
     base*=(.12+blotch*.65+grainy*.66+vein*.63)*(.58+.42*fissure);
     base=mix(base,vec3(.07,.13,.026),smoothstep(.5,.78,grainy)*max(0.,normal.y));
   #else
     float sand=fract(sin(dot(floor(q*480.),vec2(71.18,14.31)))*4137.94);
     base*=.24+.66*blotch+.33*grainy+.54*sand;
   #endif
   // Sample the surrounding planting at several scales for contact shadows,
   // then trace toward the lights to soften shadows from overhead leaves.
   vec3 pos=(p+vec3(2.4,.9,.7))/vec3(4.8,1.8,1.4);
   vec3 stepSize=1./vec3(192.,72.,56.);
   float occlusion=0.;
   for(int i=1;i<=4;i++){
     float s=exp2(float(i));
     occlusion+=textureLod(density,pos+normal*stepSize*(s*.53),float(i)).r;
   }
   float shade=0.;
   for(int i=1;i<=5;i++){
     float s=float(i*i)*1.35;
     shade+=textureLod(density,pos+light*stepSize*s,log2(s)*.72).r;
   }
   float diffuse=dot(normal,light);
   #ifdef LEAF
     diffuse=max(diffuse,-diffuse*.68);
   #endif
   float rays=caustic(p.xz+vec2(.42,.27)*p.y);
   float led=exp(-1.6*pow(abs(abs(p.x)-1.08),2.));
   float direct=(.78+1.13*led)*exp(-1.12*shade)*(.79+.93*rays);
   vec3 color=base*(vec3(.25,.35,.37)*(.75+.25*normal.y)+
                     vec3(1.,1.,.87)*max(0.,diffuse)*direct);
   color+=vec3(.55,.73,.66)*spec*direct;
   color*=exp(-occlusion*1.12);
   #ifdef LEAF
     color+=base*vec3(.69,.96,.21)*(.3+led)*smoothstep(.1,1.,st.y)*exp(-shade);
   #endif
   float depth=clamp((.6-p.z)*.77,0.,1.);
   color=mix(color,vec3(.006,.076,.069)*(.71+.43*p.y),depth*depth*.48);
   gl_FragColor=vec4(color,1.);
   #include <colorspace_fragment>
 }`

function field(rand){
 const size=256,data=new Uint8Array(size*size*4)
 for(let c=0;c<2;c++){
   const channel=new Float32Array(size*size)
   for(const n of [8,16,32,64,128,256]){
     const a=Float32Array.from({length:n*n},()=>rand()-.5)
     const sample=(x,y)=>a[x%n+n*(y%n)]
     for(let i=0;i<channel.length;i++){
       const x=(i%size)*n/size,y=Math.floor(i/size)*n/size
       const j=Math.floor(x),k=Math.floor(y),u=x-j,v=y-k
       channel[i]+=((1-v)*((1-u)*sample(j,k)+u*sample(j+1,k))+
         v*((1-u)*sample(j,k+1)+u*sample(j+1,k+1)))*.52*(8/n)**.35
     }
   }
   channel.forEach((v,i)=>data[4*i+c]=255*T.MathUtils.clamp(.5+v,0,1))
 }
 const t=new T.DataTexture(data,size,size)
 t.wrapS=t.wrapT=T.RepeatWrapping
 t.magFilter=T.LinearFilter
 t.generateMipmaps=true
 t.minFilter=T.LinearMipmapLinearFilter
 t.needsUpdate=true
 return t
}

// The foraging school follows the same undulating surface as the sand mesh.
export const bed=(x,z)=>-.774+(.66-z)*(.072+.052*Math.sin(x*3))+.012*Math.sin(x*10+3*z)

export function aquascape(group,time,rand){
 const voxels=new Uint8Array(192*72*56)
 const density=new T.Data3DTexture(voxels,192,72,56)
 density.format=T.RedFormat
 density.generateMipmaps=true
 density.magFilter=T.LinearFilter
 density.minFilter=T.LinearMipmapLinearFilter
 const uniforms={time,grain:{value:field(rand)},density:{value:density}}
 function add(geometry,type){
   const material=new T.ShaderMaterial({vertexShader,fragmentShader,uniforms,
     vertexColors:true,side:T.DoubleSide,defines:{[type]:1}})
   group.add(new T.Mesh(geometry,material))
   const p=geometry.attributes.position
   for(let i=0;i<p.count;i++){
     const x=Math.floor((p.getX(i)+2.4)*40),y=Math.floor((p.getY(i)+.9)*40),z=Math.floor((p.getZ(i)+.7)*40)
     if(x<0||x>=192||y<0||y>=72||z<0||z>=56)continue
     voxels[x+192*(y+72*z)]=type==='LEAF'?128:255
   }
 }
 function paint(g,tint){
   const color=new T.Color(tint)
   const rgb=new T.BufferAttribute(new Float32Array(g.attributes.position.count*3),3)
   for(let i=0;i<rgb.count;i++)rgb.setXYZ(i,color.r,color.g,color.b)
   g.setAttribute('color',rgb)
   return g
 }
 const sand=paint(new T.BoxGeometry(4.74,.12,1.34,112,2,34),0xd4b783)
 const points=sand.attributes.position
 for(let i=0;i<points.count;i++){
   const x=points.getX(i),z=points.getZ(i)
   points.setY(i,T.MathUtils.lerp(-.88,bed(x,z),(points.getY(i)+.06)/.12))
 }
 sand.computeVertexNormals()
 add(sand,'SAND')
 const rocks=[]
 function rock(x,z,w,h,d,tint,detail){
   const g=paint(new T.IcosahedronGeometry(1,detail),tint)
   const p=g.attributes.position
   const phase=rand()*6
   for(let i=0;i<p.count;i++){
     const a=p.getX(i),b=p.getY(i),c=p.getZ(i)
     const v=1+.095*Math.sin(5*a+phase)*Math.sin(7*b+c)+.054*Math.cos(11*c-4*b)+.027*Math.sin(25*a+7*c)
     p.setXYZ(i,(a*v+.24*b)*w,b*v*h,c*v*d)
   }
   g.computeVertexNormals()
   g.rotateY(rand()*2).translate(x,bed(x,z),z)
   for(let i=0;i<p.count;i++)p.setY(i,Math.max(-.876,p.getY(i)))
   rocks.push(g)
 }
 for(const [x,z,h,w] of [[-1.91,-.11,.35,.26],[-1.52,.06,.49,.27],[-1.18,.14,.29,.26],[-.86,.09,.14,.2],[.42,-.19,.29,.26],[.81,-.08,.52,.42],[1.12,.12,.34,.23],[1.62,-.07,.21,.28],[1.95,-.12,.32,.26]]){
   rock(x,z,w,h,w*.78,0x67716c,8)
   // Leave a strip of open sand along the front pane for the corydoras.
   for(let i=0;i<14;i++)rock(x+(rand()-.5)*.48,Math.min(.33,z+.16+rand()*.19),.05+rand()*.08,.06+rand()*.11,.083,0x8a8370,2)
 }
 for(let i=0;i<1600;i++){
   const x=(rand()-.5)*4.65,z=rand()*1.23-.60
   const s=.004+.029*rand()**3
   rock(x,z,s,s*.65,s*.8,[0xa58965,0xf0d3a1,0x554e40,0xe2c79d,0x857969][i%5],0)
 }
 add(mergeGeometries(rocks),'STONE')

 // Tapered, fluted driftwood. Forks follow the main root down into the substrate.
 const wood=[]
 function branch(path,radius){
   const curve=new T.CatmullRomCurve3(path.map(p=>new T.Vector3(...p)))
   const g=paint(new T.TubeGeometry(curve,36,1,14),0x805332)
   const p=g.attributes.position
   for(let i=0;i<=36;i++){
     const t=i/36,center=curve.getPointAt(t)
     for(let j=0;j<=14;j++){
       const k=i*15+j
       const point=new T.Vector3().fromBufferAttribute(p,k)
       point.sub(center).multiplyScalar(radius*(1-.952*t)*(.92+.13*Math.cos(j*2.69+t*4)+.072*Math.sin(t*23))).add(center)
       p.setXYZ(k,...point)
     }
   }
   g.computeVertexNormals()
   wood.push(g)
 }
 branch([[-1.73,-.76,-.18],[-1.54,-.29,-.18],[-1.13,-.18,-.24],[-.82,.015,-.31],[-.39,.12,-.37]],.154)
 branch([[-1.36,-.27,-.20],[-1.11,-.09,-.24],[-1.04,.163,-.38],[-.91,.26,-.42]],.054)
 branch([[-1.55,-.37,-.15],[-1.34,-.48,.19],[-1.19,-.65,.38],[-.87,-.77,.53]],.089)
 branch([[1.47,-.72,-.19],[1.22,-.28,-.22],[1.37,.024,-.34],[1.29,.31,-.42],[1.48,.51,-.49]],.135)
 branch([[1.24,-.29,-.23],[.89,-.16,-.28],[.61,.04,-.32],[.21,.18,-.41]],.094)
 branch([[.78,-.11,-.29],[.61,-.1,-.33],[.37,-.046,-.42],[.23,-.063,-.48]],.045)
 branch([[1.26,-.34,-.14],[1.25,-.49,.12],[1.53,-.63,.37],[1.71,-.78,.44]],.072)
 branch([[-1.21,-.19,-.23],[-1.07,-.23,-.27],[-.88,-.28,-.28],[-.63,-.23,-.28]],.038)
 branch([[-.8,.02,-.31],[-.72,.092,-.36],[-.66,.20,-.42]],.024)
 branch([[1.34,.02,-.36],[1.53,.11,-.38],[1.67,.29,-.38],[1.81,.36,-.44]],.036)
 branch([[1.58,.15,-.38],[1.71,.16,-.37],[1.79,.21,-.35]],.017)
 add(mergeGeometries(wood),'BARK')

 const pos=[],uv=[],colors=[],index=[]
 // Curved leaves with a raised midrib, twisted tips and pinnate side shoots.
 function leaf(x,y,z,height,lean,spread,width,angle,tint,broad=false){
   const start=pos.length/3,steps=height>.36?18:7
   const color=new T.Color(tint).multiplyScalar(.47+rand()*.76)
   const twist=(rand()-.5)*2.8,phase=rand()*6
   for(let i=0;i<=steps;i++){
     const t=i/steps,w=width*Math.sin(Math.PI*t)**(broad?.59:.83)
     const a=angle+twist*t
     for(let j=-2;j<=2;j++){
       const side=j*.5
       const lateral=w*side*(1+.063*Math.sin(25*t+phase))
       const rib=w*(1-Math.abs(side))*.23
       const curl=Math.sin(t*7+phase)*t*height*.047
       pos.push(T.MathUtils.clamp(x+lean*t+curl+lateral*Math.cos(a),-2.28,2.28),
         y+height*(broad?t*(1.55-.55*t):t)+rib,T.MathUtils.clamp(z+spread*t+lateral*Math.sin(a)+rib,-.62,broad?.437:.62))
       uv.push(side,t)
       const gain=.24+.76*Math.sqrt(t)
       colors.push(color.r*gain,color.g*gain,color.b*gain)
       if(j>-2&&i){
         const k=start+i*5+j+2
         index.push(k-6,k-1,k,k-6,k,k-5)
       }
     }
   }
 }
 for(const [x,z,h,n] of [[-2,-.4,1.48,52],[-1.58,-.54,1.25,35],[-.87,-.54,.78,26],[.32,-.52,.57,18],[1.23,-.49,1.08,36],[1.95,-.42,1.42,68]]){
   for(let i=0;i<n;i++){
     const base=x+.48*(rand()-.5),depth=z+.14*(rand()-.5)
     leaf(base,bed(base,depth)-.05,depth,h*(.4+.6*rand()),(rand()-.5)*.68,(rand()-.5)*.19,
       .013+.035*rand(),rand()*3,[0x408221,0x93c739,0x167041,0x537e23][i%4])
   }
 }
 for(const [x,z,h] of [[-1.87,-.26,1.15],[-.62,-.53,.79],[.62,-.55,.92],[1.72,-.34,1.22]]){
   for(let i=0;i<10;i++){
     const base=x+(rand()-.5)*.39,top=h*(.48+.5*rand()),lean=(rand()-.5)*.49
     const y=bed(base,z)-.034
     leaf(base,y,z,top,lean,.112,.009,0,0x71832c)
     for(let j=0;j<14;j++){
       const t=j/14
       for(const s of [-1,1])leaf(base+lean*t,y+t*top,z+.008*j,.064,s*(.045+rand()*.105)*(1-.48*t),.032,.034,rand()*2, i%3?0x84b131:0xae6122,true)
     }
   }
 }
 for(const [x,z,h,n] of [[-2.06,.26,.46,56],[-1.42,.34,.29,33],[-.85,.37,.24,31],[.51,.27,.31,46],[1.54,.29,.32,29],[2.02,.22,.54,49]]){
   for(let i=0;i<n;i++){
     const base=x+(rand()-.5)*.29,depth=z+(rand()-.5)*.17
     leaf(base,bed(base,depth)-.03,depth,h*(.36+.64*rand()),(rand()-.5)*.56,(rand()-.5)*.23,
       .028+.045*rand(),rand()*3,[0x3c8b19,0x5a9d14,0x227239,0x96bd32][i%4],true)
   }
 }
 for(let i=0;i<540;i++){
   const x=(rand()-.5)*4.52,z=.19+rand()*.42
   if(Math.abs(x+.19)<.44||rand()<.24)continue
   leaf(x,bed(x,z)-.01,z,.032+rand()**2*(z>.42?.019:.135),(rand()-.5)*.126,.017,.009,rand()*3,0x9fca32)
 }
 // Small clumps of epiphytes root directly on the wood and stone.
 for(const [x,y,z] of [[-1.47,-.23,-.10],[-1.27,-.12,-.18],[-1.09,-.097,-.22],
   [-1.59,-.32,.14],[.81,-.08,-.25],[1.20,-.21,-.14],[1.34,.013,-.32],[1.29,-.48,.21]]){
   for(let i=0;i<47;i++){
     const offset=rand()-.5
     leaf(x+offset*.16,y-.04-rand()*.026,z+rand()*.045,.046+rand()*.104,
       offset*.15+(rand()-.5)*.096,.033,.009+.012*rand(),rand()*2, i%3?0x4b8e18:0xbacb38,true)
   }
 }
 const leaves=new T.BufferGeometry()
 leaves.setAttribute('position',new T.Float32BufferAttribute(pos,3))
 leaves.setAttribute('uv',new T.Float32BufferAttribute(uv,2))
 leaves.setAttribute('color',new T.Float32BufferAttribute(colors,3))
 leaves.setIndex(index)
 leaves.computeVertexNormals()
 add(leaves,'LEAF')
 density.needsUpdate=true
 return uniforms
}
