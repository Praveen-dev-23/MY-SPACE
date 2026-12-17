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

// Pad a box around a grid of recessed buttons. Keep the rim fixed so the
// backrest still meets the arms and seat at its original dimensions.
export function tuft(back,columns,rows,depth){
 const {width:w,height:h,depth:d,radius:r}=back.geometry.parameters
 const shape=new T.BoxGeometry(w,h,d,80,72,12)
 const {position:p}=shape.attributes
 const point=new T.Vector3(),core=new T.Vector3()
 const limit=new T.Vector3(w/2-r,h/2-r,d/2-r)
 const colors=[]
 for(let i=0;i<p.count;i++){
   point.fromBufferAttribute(p,i)
   core.x=T.MathUtils.clamp(point.x,-limit.x,limit.x)
   core.y=T.MathUtils.clamp(point.y,-limit.y,limit.y)
   core.z=T.MathUtils.clamp(point.z,-limit.z,limit.z)
   point.sub(core).normalize().multiplyScalar(r).add(core)
   const x=point.x,y=point.y
   const edge=T.MathUtils.smoothstep(Math.min(w/2-Math.abs(x),h/2-Math.abs(y)),0,r*1.2)
   let pinch=0
   for(const bx of columns)for(const by of rows){
     const dx=x-bx,dy=y-by
     const distance=dx*dx+dy*dy
     const crease=Math.abs(Math.abs(dx)-Math.abs(dy))
     pinch+=Math.exp(-distance/.008)+.24*Math.exp(-distance/.026-crease*crease/.0006)
   }
   const face=T.MathUtils.smoothstep(point.z,0,d/2)
   point.z+=face*edge*(.024-depth*pinch)
   const shade=1-.53*pinch*face
   colors.push(shade,shade,shade)
   p.setXYZ(i,point.x,point.y,point.z)
 }
 shape.setAttribute('color',new T.Float32BufferAttribute(colors,3))
 shape.computeVertexNormals()
 back.geometry.dispose()
 back.geometry=shape
 back.material.vertexColors=true
}

// A rosette of arched leaves with a folded midrib and tapered tips.
export function plant(mesh,x,y,z,scale){
 const profile=[[0,0],[.153,0],[.195,.25],[.21,.26],[.21,.305],[.181,.305],[.18,.27],[0,.27]]
 const pot=mesh(new T.LatheGeometry(profile.map(([r,h])=>new T.Vector2(r,h)),48),0x956544,x,y,z)
 pot.scale.setScalar(scale)
 pot.material.roughness=.56
 const rim=mesh(new T.TorusGeometry(.201,.009,8,48),0xd9a558,x,y+.26*scale,z)
 rim.rotation.x=Math.PI/2
 rim.scale.setScalar(scale)
 const soil=mesh(new T.CylinderGeometry(.18,.18,.013,40),0x2c1c13,x,y+.277*scale,z)
 soil.scale.setScalar(scale)
 const positions=[],colors=[],indices=[]
 for(let i=0;i<26;i++){
   const angle=2.4*i,s=Math.sin(angle),c=Math.cos(angle)
   const tint=new T.Color([0x6f893b,0x879449,0x47714a,0x355a39][i%4])
   const height=.58+.22*Math.sin(i*3.6)
   const reach=.49-.016*i
   for(let j=0;j<=14;j++){
     const t=j/14,r=reach*(.16+t*t)
     const width=.071*Math.sin(Math.PI*t)**.82
     for(let k=-1;k<=1;k++){
       const n=positions.length/3
       const h=.27+height*t-reach*1.24*t**3-Math.abs(k)*width*.48
       positions.push(c*r-s*k*width,h,s*r+c*k*width)
       const light=(.42+.72*t)*(k===0?1.3:1)
       colors.push(tint.r*light,tint.g*light,tint.b*light)
       if(k<1&&j<14)indices.push(n,n+1,n+3,n+1,n+4,n+3)
     }
   }
 }
 const shape=new T.BufferGeometry()
 shape.setAttribute('position',new T.Float32BufferAttribute(positions,3))
 shape.setAttribute('color',new T.Float32BufferAttribute(colors,3))
 shape.setIndex(indices)
 shape.computeVertexNormals()
 const leaves=mesh(shape,0xffffff,x,y,z)
 // The gaps between the leaves should not cast a box-shaped contact shadow.
 leaves.userData.openFoliage=true
 leaves.scale.setScalar(scale)
 leaves.material.side=T.DoubleSide
 leaves.material.vertexColors=true
 leaves.material.roughness=.47
}
