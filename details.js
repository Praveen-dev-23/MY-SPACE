import * as T from 'three'

// Closed fabric shell with a crowned center, tapered corners and pinched seams.
export function pillow(mesh,x,y,z,color,lean){
 const segments=48,points=[],uv=[],indices=[]
 function point(u,v,side){
   const loft=Math.pow(Math.max(0,(1-u*u)*(1-v*v)),.52)
   const wrinkles=.011*Math.sin(19*u+3*v)*Math.cos(16*v-u)*Math.exp(-5*loft)
   return new T.Vector3(.4*u*(1-.055*v*v),.41*v*(1-.055*u*u),side*loft*(.215+wrinkles*8))
 }
 for(const side of [1,-1]){
   const base=points.length/3
   for(let j=0;j<=segments;j++)for(let i=0;i<=segments;i++){
     const u=i/segments,v=j/segments
     points.push(...point(2*u-1,2*v-1,side).toArray())
     uv.push(u,v)
     if(i===segments||j===segments)continue
     const a=base+j*(segments+1)+i,b=a+segments+1
     if(side===1)indices.push(a,a+1,b,b,a+1,b+1)
     else indices.push(a,b,a+1,b,b+1,a+1)
   }
 }
 const shell=new T.BufferGeometry()
 shell.setAttribute('position',new T.Float32BufferAttribute(points,3))
 shell.setAttribute('uv',new T.Float32BufferAttribute(uv,2))
 shell.setIndex(indices);shell.computeVertexNormals()
 const cushion=mesh(shell,color,x,y,z)
 const edge=[]
 for(let i=0;i<4;i++)for(let j=0;j<segments;j++){
   const t=2*j/segments-1
   edge.push(point([t,1,-t,-1][i],[-1,t,1,-t][i],1))
 }
 const seam=mesh(new T.TubeGeometry(new T.CatmullRomCurve3(edge,true),192,.009,8,true),0xbe7943,x,y,z)
 cushion.rotation.set(-.19,lean*.12,lean*.26)
 seam.rotation.copy(cushion.rotation)
 return cushion
}

export function keyboard(mesh,box,texture){
 const keys=texture(c=>{
   c.fillStyle='#181b1e';c.fillRect(0,0,512,512)
   c.fillStyle='#eee8d8';c.font='bold 24px monospace';c.textAlign='center'
   const rows=['1234567890-=',' QWERTYUIOP ',' ASDFGHJKL  ',' ZXCVBNM    ','            ']
   for(let j=0;j<5;j++)for(let i=0;i<12;i++)c.fillText(rows[j][i],(i+.5)*512/12,62+j*512/5)
 })
 box(0,1.364,-1.88,1.28,.011,.49,0x89898b,.005)
 const caps=[]
 for(let j=0;j<5;j++)for(let i=0;i<12;i++){
   if(j===4&&i>2&&i<9)continue
   const space=j===4&&i===2
   caps.push([space?-.053:(i-5.5)*.105,(j-2)*.096,space?.722:.09])
 }
 // Use a single mesh so the whole keyboard casts shadows and lifts together.
 const vertices=[],uv=[],normals=[]
 for(const [x,z,w] of caps){
   const geo=new T.BoxGeometry(w,.015,.079).toNonIndexed()
   geo.translate(x,0,z)
   const {position,normal}=geo.attributes
   vertices.push(...position.array);normals.push(...normal.array)
   for(let i=0;i<position.count;i++)uv.push(.5+position.getX(i)/1.26,.5-position.getZ(i)/.48)
 }
 const geo=new T.BufferGeometry()
 geo.setAttribute('position',new T.Float32BufferAttribute(vertices,3))
 geo.setAttribute('normal',new T.Float32BufferAttribute(normals,3))
 geo.setAttribute('uv',new T.Float32BufferAttribute(uv,2))
 const board=mesh(geo,keys,0,1.377,-1.88)
 board.castShadow=true
 box(0,1.363,-1.49,.53,.006,.236,0x828589,.003)
 box(0,1.367,-1.49,.505,.004,.215,0xbabbb9,.002)
}
