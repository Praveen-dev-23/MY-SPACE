import * as T from 'three'

// Build one reusable skin and a set of flexible fin membranes per species.
// The body profile stores length, dorsal height, belly depth and half-width.
function anatomy(type){
 const angel=type==='ANGEL',neon=type==='NEON',panda=type==='PANDA'
 const profile=panda?
   [[-.71,0,0,0],[-.69,.065,.068,.04],[-.48,.102,.104,.074],[-.3,.164,.14,.105],[-.08,.275,.166,.15],[.13,.314,.176,.183],[.32,.263,.178,.177],[.47,.159,.176,.133],[.59,.035,.166,.095],[.68,-.075,.137,.052],[.71,-.116,.116,0]]:
   angel?
   [[-.653,0,0,0],[-.64,.055,.065,.034],[-.49,.12,.12,.05],[-.32,.295,.30,.098],[-.1,.431,.396,.147],[.1,.436,.374,.154],[.32,.31,.254,.124],[.46,.14,.149,.089],[.55,.068,.087,.055],[.615,.026,.02,.014],[.627,.005,-.005,0]]:
   [[-.745,0,0,0],[-.73,.044,.043,.022],[-.57,.066,.068,.044],[-.32,.13,.122,.078],[-.07,.193,.166,.115],[.19,.214,.206,.132],[.38,.18,.193,.122],[.55,.129,.121,.093],[.69,.066,.042,.051],[.766,.034,-.011,.009],[.776,.021,-.021,0]]
 const curves=[1,2,3].map(k=>new T.SplineCurve(profile.map(r=>new T.Vector2(r[0],r[k]))))
 function grid(){
   const positions=[],coords=[],indices=[]
   function patch(rows,cols,part,point){
     const start=positions.length/3
     for(let i=0;i<=rows;i++)for(let j=0;j<=cols;j++){
       const u=i/rows,v=j/cols
       positions.push(...point(u,v))
       coords.push(u,v,part)
       if(i&&j){
         const d=start+i*(cols+1)+j,b=d-cols-1
         indices.push(b-1,b,d,b-1,d,d-1)
       }
     }
   }
   function build(){
     const g=new T.BufferGeometry()
     g.setAttribute('position',new T.Float32BufferAttribute(positions,3))
     g.setAttribute('detail',new T.Float32BufferAttribute(coords,3))
     g.setIndex(indices)
     g.computeVertexNormals()
     return g
   }
   return {patch,build}
 }
 const skin=grid(),fins=grid(),pi=Math.PI
 skin.patch(60,32,0,(u,v)=>{
   const [top,low,side]=curves.map(c=>c.getPoint(u))
   const a=v*2*pi
   return [top.x,((top.y-low.y)+(top.y+low.y)*Math.cos(a))*.5*(neon?.83:1),side.y*Math.sin(a)]
 })
 for(const s of [-1,1]){
   skin.patch(14,20,1,(u,v)=>{
     const r=panda?.071:angel?.063:.066,a=u*pi,b=v*pi*2
     return [(panda?.39:angel?.405:.538)+r*Math.sin(a)*Math.cos(b),(panda?.093:.051)+r*Math.cos(a),
       s*((panda?.139:angel?.093:.087)+.035*Math.sin(a)*Math.sin(b))]
   })
 }
 // Each row follows a fin ray. Thin pleats let light catch the leading edges.
 function fan(part,a,b,edge){
   fins.patch(12,36,part,(u,v)=>{
     const end=edge(v)
     return end.map((value,i)=>T.MathUtils.lerp(T.MathUtils.lerp(a[i],b[i],v),value,u)+
       (i===2?.009*Math.sin(v*56)*u:0))
   })
 }
 fan(2,[-.56,-.068,0],[-.56,.068,0],v=>{
   const f=v*2-1
   return angel?[-.935-.13*f*f,.41*f,0]:[-.91-.22*Math.abs(f)**1.35,.24*f,0]
 })
 if(angel){
   for(const s of [-1,1]){
     fan(3,[.19,.32*s,0],[-.39,.18*s,0],v=>[
       -.81+.42*v+.055*Math.sin(5*v),s*((s>0?1.14:.97)*(1-v)**1.7+.23*v),0])
     fan(5,[.13,-.28,s*.065],[.158,-.28,s*.065],v=>[-.21+.082*s+.006*v,-1.02+.058*s,s*.19])
   }
 }else if(panda){
   fan(3,[.105,.27,0],[-.26,.15,0],v=>[-.08-.23*v,.54-.31*v**1.65,0])
   fan(4,[-.22,-.115,0],[-.39,-.066,0],v=>[-.33-.15*v,-.23+.093*v,0])
   for(const s of [-1,1]){
     fan(4,[.32,-.075,s*.15],[.23,-.14,s*.105],v=>[.066-.21*v,-.23+.07*v,s*(.39-.19*v)])
     // Two fine pairs of barbels under the downturned mouth.
     for(const reach of [.09,.22]){
       fan(6,[.612,-.118,s*.06],[.628,-.135,s*.06],v=>[.7+reach*.32+.005*v,-.254+.009*v,s*reach])
     }
   }
 }else{
   fan(3,[.08,.15,0],[-.28,.10,0],v=>[-.14-.21*v,.372-.18*v**1.6,0])
   fan(4,[-.16,-.11,0],[-.42,-.079,0],v=>[-.31-.21*v,-.254+.129*v,0])
 }
 if(!panda)for(const s of [-1,1]){
   fan(4,[.305,.018,s*.106],[.29,-.052,s*.096],v=>[
     (angel?-.19:.01)-.046*Math.sin(pi*v),-.06-.174*v,s*(.246-.066*v)])
 }
 return [skin.build(),fins.build()]
}

const vertexShader=`
 attribute vec3 detail;
 uniform float beat;
 varying vec3 p,n,d;
 varying vec3 world;
 void main(){
   p=position;
   d=detail;
   vec3 q=p;
   float a=beat+p.x*3.5;
   float flex=max(0.,.28-p.x);
   q.z+=.125*flex*flex*sin(a);
   q.x+=.019*flex*flex*sin(a)*sin(a);
   if(d.z==5.)q.x+=.093*sin(d.x*3.14159)+.026*d.x*sin(beat*.64+5.*p.y);
   if(d.z>=2.)q.z+=.036*d.x*d.x*sin(beat*.76+3.*p.y)*sign(.001+p.z);
   float slope=.125*flex*(3.5*flex*cos(a)-2.*sin(a));
   n=normalMatrix*vec3(normal.x-normal.z*slope,normal.yz);
   world=(modelMatrix*vec4(q,1.)).xyz;
   gl_Position=projectionMatrix*modelViewMatrix*vec4(q,1.);
 }`
const fragmentShader=`
 varying vec3 p,n,d;
 varying vec3 world;
 uniform float beat;
 float stripe(float x,float width,float feather){
   return 1.-smoothstep(width,width+feather,abs(x));
 }
 void main(){
   vec3 N=normalize(n);
   if(N.z<0.)N=-N;
   float x=p.x,y=p.y;
   vec3 L=normalize(vec3(-.38,.86,.37));
   float shine=pow(max(dot(N,normalize(L+vec3(0,0,1))),0.),22.);
   float light=.28+.92*max(0.,dot(N,L))+.18*N.z;
   vec3 col;
   float alpha=1.;
   #ifdef MEMBRANE
     float ray=pow(.5+.5*cos((d.y+.03*sin(3.*d.x))*94.),5.);
     float rim=stripe(d.y,.018,.06)+stripe(1.-d.y,.015,.05);
     col=vec3(.60,.79,.72);
     #ifdef BARB
       col=mix(vec3(.42,.022,.004),vec3(1.,.19,.04),d.x);
     #endif
     float ink=0.;
     #ifdef BARB
       ink=.45;
       col+=vec3(.36,.021,.007);
     #endif
     #ifdef ANGEL
       ink=stripe(x+.48*y*y+.15,.045,.055)+.75*stripe(x+.22*y*y+.456,.035,.055);
       if(d.z==3.)ink=max(ink,stripe(d.y,.10,.09));
       col=mix(vec3(.72,.79,.68),vec3(.012,.025,.031),min(ink,1.));
       if(d.z==5.)col=vec3(.98,.79,.46);
     #endif
     #ifdef PANDA
       ink=d.z==3.?1.-smoothstep(.78,1.,d.x):0.;
       col=mix(vec3(1.,.84,.64),vec3(.012,.015,.018),ink);
     #endif
     col*=.63+.35*ray+.29*rim;
     alpha=clamp(.5+.33*ray+.34*rim+.31*ink-.23*d.x+.17*shine,.12,.95);
     if(d.z>=5.)alpha=.86;
   #else
     if(d.z>.5){
       float iris=smoothstep(.56,.70,length(N.xy));
       col=mix(vec3(.003,.006,.007),vec3(1.,.51,.086)*(.36+.64*light),iris);
       col+=vec3(1.3)*pow(max(0.,dot(N,normalize(vec3(-.35,.42,1.)))),28.);
     }else{
       float gill=x+.43*y*y+.047*cos(y*10.);
       float line=y-.012-.036*x+.012*x*x;
       #ifdef NEON
         col=mix(vec3(.87,.90,.77),vec3(.018,.063,.106),smoothstep(-.08,.066,y));
         col=mix(col,vec3(.95,.004,.019),smoothstep(-.07,.08,.13-x+y)*smoothstep(-.012,.004,-line));
         float glow=stripe(line,.014,.024)*(1.-smoothstep(.37,.48,x));
         col=mix(col,vec3(.008,.45+N.z*.53,1.55)*1.58,glow);
       #elif defined(ANGEL)
         float bar=x+.24*y*y-.047*y+.01*sin(18.*y);
         float dark=stripe(bar+.398,.043,.04)+stripe(bar+.108,.064,.052)
                    +stripe(bar-.154,.039,.043)+stripe(bar-.408,.026,.024);
         col=mix(vec3(.73,.79,.74),vec3(.99,.46,.034),smoothstep(.16,.41,y+.27*x));
         col=mix(col,vec3(.009,.017,.022),min(1.,dark));
       #elif defined(PANDA)
         float mask=stripe(x+.30*y-.423,.078,.044);
         float spot=1.-smoothstep(.105,.147,length(vec2(x+.514,y*1.08)));
         col=mix(vec3(.98,.90,.75),vec3(.66,.46,.32),smoothstep(.0,.33,y));
         col=mix(col,vec3(.009,.012,.015),max(mask,spot));
       #else
         col=mix(vec3(.88,.036,.013),vec3(1.,.50,.20),smoothstep(.075,.21,-y));
         col=mix(col,vec3(.25,.021,.006),smoothstep(.10,.22,y));
         col=mix(col,vec3(.12,.004,.002),.86*stripe(line,.009,.023)*(1.-smoothstep(.33,.52,x)));
       #endif
       // Offset rows of overlapping scales, with glints on the raised edges.
       vec2 uv=vec2(x*23.,(y+.035*x*x)*29.);
       uv.x+=mod(floor(uv.y),2.)*.5;
       vec2 cell=fract(uv)-.5;
       float scale=stripe(cell.x-.24+1.35*cell.y*cell.y,.04,.13);
       float sparkle=fract(sin(dot(floor(uv),vec2(23.45,71.52)))*4231.);
       float cover=1.-smoothstep(.26,.43,x);
       col*=light*(1.+cover*(.19*sparkle-.16*scale-.08));
       col+=vec3(.76,.92,1.)*(shine*(.29+.42*scale)+.13*cover*scale*sparkle*light);
       col*=1.-.5*stripe(gill-.379,.003,.012)*stripe(y,.10,.08);
       col+=.077*pow(1.-N.z,3.);
     }
   #endif
   // The suspended lamps are spaced along the room's Z axis.
   float hotspot=exp(-2.6*pow(abs(abs(world.z-.14)-1.1),2.));
   float shimmer=.5+.5*sin(26.*world.z+8.*world.y+2.8*sin(13.*world.y+beat*.17));
   col*=.77+.31*hotspot+.19*shimmer*shimmer*max(0.,N.y);
   col=mix(col,vec3(.008,.105,.09),clamp((-world.x-1.56)*.18,0.,.16));
   gl_FragColor=vec4(col,alpha);
   #include <colorspace_fragment>
 }`

const species={'Angelfish':'ANGEL','Neon tetras':'NEON','Cherry barbs':'BARB','Panda corydoras':'PANDA'}
export function fishFactory(){
 const models=new Map()
 return name=>{
   const type=species[name]
   if(!models.has(type))models.set(type,anatomy(type))
   const fish=new T.Group(),beat={value:0}
   fish.userData.phase=beat
   models.get(type).forEach((geometry,i)=>{
     const defines={[type]:1}
     if(i)defines.MEMBRANE=1
     const material=new T.ShaderMaterial({uniforms:{beat},defines,vertexShader,fragmentShader,
       side:T.DoubleSide,transparent:!!i,depthWrite:!i,forceSinglePass:true})
     fish.add(new T.Mesh(geometry,material))
   })
   return fish
 }
}
