import * as T from 'three'

// Broad light sources for reflections in the lacquer, brass and leather.
// Both rooms share one small prefiltered environment.
export function studio(renderer){
 const scene=new T.Scene()
 scene.background=new T.Color(0x72665d)
 function panel(x,y,z,w,h,color,power){
   const card=new T.Mesh(new T.PlaneGeometry(w,h),new T.MeshBasicMaterial({color}))
   card.material.color.multiplyScalar(power)
   card.position.set(x,y,z)
   card.lookAt(0,0,0)
   scene.add(card)
 }
 panel(-4,2,-1,2,3,0xf3f8ff,3)
 panel(3,4,2,5,4,0xfff3de,1.8)
 panel(1,1,-4,1,3,0xffdeb0,2)
 const generator=new T.PMREMGenerator(renderer)
 const map=generator.fromScene(scene,.025,.1,20,{size:128}).texture
 generator.dispose()
 for(const card of scene.children){
   card.geometry.dispose()
   card.material.dispose()
 }
 return map
}

// Voxelize fixed furniture once, in room coordinates. Sampling progressively
// wider mip levels along the surface normal shades recesses without a
// full-screen pass or a separate bake for every camera angle.
export function contactLight(root,glass,room,beamSlope,contact){
 const size=128, density=size/8
 const voxels=new Uint8Array(size**3)
 const origin=new T.Vector3(4,1,4)
 const bounds=new T.Box3()
 root.updateMatrixWorld()
 for(const mesh of root.children){
   if(!mesh.isMesh||!mesh.castShadow||mesh.userData.openFoliage)continue
   bounds.setFromObject(mesh)
   const a=bounds.min.add(origin).multiplyScalar(density).round().clampScalar(0,size)
   const b=bounds.max.add(origin).multiplyScalar(density).round().clampScalar(0,size)
   const circular=mesh.geometry.type==='CylinderGeometry' && mesh.rotation.z===0 && mesh.rotation.x===0
   for(let z=a.z;z<b.z;z++)for(let x=a.x;x<b.x;x++){
     if(circular && ((2*x+1-a.x-b.x)/(b.x-a.x))**2+((2*z+1-a.z-b.z)/(b.z-a.z))**2>1)continue
     for(let y=a.y;y<b.y;y++)voxels[x+size*(y+size*z)]=255
   }
 }
 const volume=new T.Data3DTexture(voxels,size,size,size)
 volume.format=T.RedFormat
 volume.generateMipmaps=true
 volume.magFilter=T.LinearFilter
 volume.minFilter=T.LinearMipmapLinearFilter
 volume.needsUpdate=true
 function shade(shader){
   shader.uniforms.contact=contact
   shader.uniforms.beamSlope=beamSlope
   shader.uniforms.glass=glass
   shader.uniforms.aquarium={value:room===2}
   shader.uniforms.lounge={value:Boolean(room)}
   shader.fragmentShader='uniform float contact; uniform vec2 beamSlope; uniform float glass; uniform bool lounge; uniform bool aquarium;\n'+shader.fragmentShader
   shader.uniforms.roomVolume={value:volume}
   shader.fragmentShader='uniform highp sampler3D roomVolume;\n'+shader.fragmentShader.replace('#include <opaque_fragment>',`
     vec3 worldP = cameraPosition - transpose(mat3(viewMatrix)) * vViewPosition;
     vec3 worldN = transpose(mat3(viewMatrix)) * nonPerturbedNormal;
     vec3 uvw = (worldP + vec3(4.,1.,4.)) * .125;
     float blocked = .90 * textureLod(roomVolume, uvw + worldN * .015, 1.5).r
                   + .95 * textureLod(roomVolume, uvw + worldN * .031, 2.6).r
                   + 1.15 * textureLod(roomVolume, uvw + worldN * .066, 3.7).r;
     ${this.userData.floor ? `
       // Project the window onto each polished plank along the reflected
       // orthographic view ray. Roughness softens the frame and muntins.
       vec3 ray = reflect(-transpose(mat3(viewMatrix))[2], transpose(mat3(viewMatrix)) * normal);
       float dist = (lounge ? -2.77-worldP.z : -2.89-worldP.x) / min(-.001,lounge ? ray.z : ray.x);
       vec3 hit = worldP + dist*ray;
       vec2 pane = lounge ? vec2(hit.x,hit.y-2.96) : vec2(hit.z-.1,hit.y-2.48);
       vec2 edge = abs(pane) - (lounge ? vec2(2.13,.90) : vec2(1.35,1.29));
       if(aquarium)edge=abs(pane+vec2(-.45,.30))-vec2(1.06,1.075);
       float reflection = 1.-smoothstep(-.32,.32,max(edge.x,edge.y));
       float bar = abs(abs(pane.x)-(lounge ? .72 : .52));
       if(aquarium)bar=abs(pane.x-.45);
       if(!lounge)bar = min(bar,abs(pane.y-.43));
       outgoingLight += glass * reflection * (.046+.057*smoothstep(0.,.18,bar)) * (lounge ? vec3(.75,.91,1.) : vec3(1.,.66,.34));
     ` : ''}
     outgoingLight *= exp(-blocked * 1.28 * contact);

     // Integrate a soft shaft up to this surface along the view ray.
     // Shear into window space so the haze follows the projected light.
     vec3 eye = transpose(mat3(viewMatrix))[2];
     vec3 q = lounge ? worldP.zyx - vec3(-2.77,2.96,0.) : worldP - vec3(-2.89,2.48,.1);
     if(aquarium)q.yz+=vec2(.30,-.45);
     vec3 v = lounge ? eye.zyx : eye;
     q.yz += q.x*beamSlope;
     v.yz += v.x*beamSlope;
     q.y -= .23;
     float t = max(0., -dot(q.yz,v.yz)/max(.01,dot(v.yz,v.yz)));
     vec3 nearBeam = q + v*t;
     float density = exp(-dot(nearBeam.yz,nearBeam.yz)*.85 - max(0.,nearBeam.x)*.52);
     float mist = density*(.27+.73*smoothstep(0.,1.6,t))*smoothstep(-.15,.32,nearBeam.x);
     outgoingLight += glass*mist*(aquarium ? vec3(.48,.34,.16) : lounge ? vec3(.09,.24,.40) : vec3(.30,.12,.022));

     #include <opaque_fragment>
   `)
 }
 root.traverse(({material})=>{
   if(!material?.isMeshStandardMaterial)return
   material.onBeforeCompile=shade
   material.customProgramCacheKey=()=>material.userData.floor?'polished-floor':'room-contact'
 })
}

// Extend the window wall in the shadow pass only. Light enters through the
// actual opening, even where the cutaway has no ceiling or exterior wall.
export function windowMask(scene,lounge){
 const mask=new T.Shape()
 mask.moveTo(-12,-12)
 mask.lineTo(-12,12)
 mask.lineTo(12,12)
 mask.lineTo(12,-12)
 mask.closePath()
 const w=lounge===2?1.06:lounge?2.13:1.55,h=lounge===2?1.075:lounge ? .90 : 1.29
 const hole=new T.Path()
 hole.moveTo(-w,-h)
 hole.lineTo(w,-h)
 hole.lineTo(w,h)
 hole.lineTo(-w,h)
 hole.closePath()
 mask.holes.push(hole)
 const wall=new T.Mesh(new T.ShapeGeometry(mask),new T.MeshBasicMaterial({
   colorWrite:false,depthWrite:false,side:T.DoubleSide
 }))
 if(lounge===2)wall.position.set(.45,2.66,-2.79)
 else if(lounge)wall.position.set(0,2.96,-2.79)
 else{
   wall.rotation.y=Math.PI/2
   wall.position.set(-2.89,2.48,.1)
 }
 wall.castShadow=true
 scene.add(wall)
}

// The long curtain light has one continuous diffuser and overlapping beams.
// Its mounts, light sources and shade all share a single switch.
export function pictureLights({startPart,root,box,cyl,haze,room,hits}){
 const fixtures=[]
 function install(name,at,y,side,long=false){
   startPart(name,860+fixtures.length*65,side?16:-16,900)
   const length=long?4.08:.77
   const point=(out,height,offset=0)=>side?[-out,height,at+offset]:[at+offset,height,-out]
   const size=(width,height,depth)=>side?[depth,height,width]:[width,height,depth]
   const parts=[]
   for(const offset of long?[-1.54,1.54]:[0]){
     const plate=cyl(...point(2.82,y,offset),.091,.12,0xb87a32)
     plate.rotation[side?'z':'x']=Math.PI/2
     const arm=cyl(...point(2.58,y,offset),.025,.47,0xd9a558)
     arm.rotation.copy(plate.rotation)
     parts.push(plate,arm)
   }
   const shade=cyl(...point(2.38,y),.079,length,0xb87a32)
   shade.rotation[side?'x':'z']=Math.PI/2
   const strip=box(...point(long?2.322:2.38,y-.066),...size(length-.11,.036,.078),0xffecb0,.016)
   strip.castShadow=false
   strip.material.emissive.setHex(0xffdc83)
   const beams=[]
   for(const offset of long?[-1.5,-.5,.5,1.5]:[0]){
     // Spread the tube's light out from the wall and past the sill.
     // The end beams fan out over the globe and the desk.
     const light=long
       ?new T.SpotLight(0xffcf8b,4.6,4.55,1.12,.92,1)
       :new T.SpotLight(0xffc36f,2.65,2.9,.91,.88,1.75)
     light.position.set(...point(long?1.72:2.32,y-.10,offset))
     light.target.position.set(...(long
       ?point(2.55,1.32,offset*1.32)
       :point(2.85,y-1.12,offset)))
     const glow={map:haze,blending:T.AdditiveBlending,depthWrite:false,transparent:true}
     // Align the overlapping glows with the tube so they cannot slice its surface.
     const halo=long
       ?new T.Mesh(new T.PlaneGeometry(1.95,1.18),new T.MeshBasicMaterial({...glow,opacity:.30}))
       :new T.Sprite(new T.SpriteMaterial({...glow,opacity:.55}))
     if(long)halo.rotation.y=Math.PI/2
     else halo.scale.set(1.54,1.25,1)
     halo.position.set(...point(long?2.27:2.31,y-.13,offset))
     halo.raycast=()=>{}
     root.add(light,light.target,halo)
     beams.push({light,halo,power:light.intensity})
   }
   if(room){
     // Keep the tight highlight on the record and wash the console beneath
     // it with a softer beam from the same switch.
     const spill=new T.SpotLight(0xffd199,10,4.1,.68,.9,1.1)
     spill.position.set(...point(1.38,y-.24))
     spill.target.position.set(...point(2.26,1.27))
     root.add(spill,spill.target)
     beams.push({light:spill,power:spill.intensity})
   }
   // Warm reflected light from the sill softens the undersides of the
   // leaves and the front of the globe without lighting the whole room.
   const bounce=long?new T.PointLight(0xffd59b,2.4,3.15,1):null
   if(bounce){
     bounce.position.set(-1.04,2.18,.68)
     root.add(bounce)
   }
   strip.material.emissiveIntensity=2
   let on=true
   const fixture={name,toggle(){
     on=!on
     strip.material.emissiveIntensity=on?2:0
     if(bounce)bounce.intensity=on?2.4:0
     for(const {light,halo,power} of beams){
       light.intensity=on?power:0
       if(halo)halo.visible=on
     }
   }}
   // Pad the tap area without adding visible geometry.
   const target=new T.Mesh(new T.BoxGeometry(...size(length+.15,long ? .3 : .38,.36)),shade.material)
   target.position.copy(shade.position)
   target.updateMatrixWorld()
   for(const part of [target,shade,strip,...parts]){
     part.userData.label=fixture
     hits.push(part)
   }
   fixtures.push(fixture)
 }
 if(room){
   install('Right record light',-1.35,3.79,true)
   install('Middle record light',.02,3.79,true)
   install('Left record light',1.39,3.79,true)
 }else{
   install('Poster light',1.98,4.13,false)
   install('Curtain light',.1,4.21,true,true)
 }
 return fixtures
}
