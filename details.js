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

export function atlas(c){
 c.fillStyle='#295962';c.fillRect(0,0,512,512)
 c.fillStyle='#d8bd80'
 for(const outline of [
   '208,190 234,158 268,167 278,211 306,239 287,265 286,298 266,346 246,324 239,263 213,252 201,223',
   '216,148 228,119 245,108 261,58 285,89 317,69 361,53 423,72 479,66 448,117 414,122 401,183 379,204 367,245 350,197 325,237 310,191 296,217 277,173 258,153 251,129 236,157',
   '17,83 62,49 102,73 138,62 166,112 114,158 107,190 122,229 93,205 60,145 47,101',
   '120,228 143,225 166,256 189,267 166,311 148,337 134,403 124,350 128,298 111,257',
   '141,37 201,30 183,75 157,93','396,322 438,292 458,340 440,368 421,343 394,353'
 ]){
   c.beginPath()
   for(const p of outline.split(' '))c.lineTo(...p.split(',').map(Number))
   c.closePath();c.fill()
 }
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
