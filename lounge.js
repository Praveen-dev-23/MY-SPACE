import {cushionLabels} from './cushion.js'
import {finishes} from './lounge-finishes.js'
import {leather} from './materials.js'
import {pillow,tuft,plant} from './details.js'
// A listening room with brass trim, a night skyline and a walnut hi-fi.
export function lounge({startPart,windowPart,box,cyl,mesh,piping,texture,skyline,cloth,finish,interactive,end,shadow,lamp,mat,T}){
 const {walnut,brass,cream,ink,wine}=Object.fromEntries(
   Object.entries(finishes).map(([key,color])=>[key,parseInt(color.slice(1),16)])
 )
 for(let i=0;i<35;i++)box(-2.88,2.225,-2.77+i*.163,.08,3.76,.122,walnut,.018)
 for(let x=-2.7;x<3;x+=.68)box(x,.9525,-2.87,.048,1.215,.06,0x304743)
 box(0,1.56,-2.84,5.86,.08,.14,brass)
 windowPart()
 box(0,2.96,-2.84,4.44,1.97,.12,walnut).castShadow=false
 mesh(new T.PlaneGeometry(4.26,1.8),skyline,0,2.96,-2.766)
 for(let x of [-.72,.72])box(x,2.96,-2.74,.055,1.85,.09,walnut)
 function ring(x,y,z,r,wire,color,axis){
   mesh(new T.TorusGeometry(r,wire,8,64),color,x,y,z).rotation[axis]=Math.PI/2
 }
 for(const [i,z] of [-1.35,.02,1.39].entries()){
 startPart('Record frame '+i,510+95*i,19)
 box(-2.79,2.89,z,.1,1.26,1.16,brass)
 box(-2.73,2.89,z,.035,1.18,1.08,cream)
 cyl(-2.69,2.89,z,.461,.04,ink).rotation.z=1.571
 for(const r of [.22,.32,.388,.416])ring(-2.666,2.89,z,r,.0055,0x5a5551,'y')
 cyl(-2.63,2.89,z,.025,.025,cream).rotation.z=1.571
 cyl(-2.66,2.89,z,.152,.04,z<0?wine:z>1?brass:0x478887).rotation.z=1.571
 }
 startPart('Rug',305,24,755)
 mesh(new T.CircleGeometry(2.01,96),mat,.25,.016,.65).rotation.x=-Math.PI/2
 startPart('Record console',470,-21,940)
 shadow(-2,.17,1.95,5)
 box(-2.21,.58,.22,1.13,.94,3.62,walnut,.04)
 for(const z of [-1.31,1.73])cyl(-1.83,.062,z,.08,.124,brass)
 box(-1.639,1.002,.22,.042,.026,3.46,brass)
 for(let z of [-1,1.44]){
 box(-1.64,.6,z,.07,.76,.82,ink,.03)
 for(let [y,r] of [[.48,.235],[.83,.085]]){
 cyl(-1.59,y,z,r,.06,0x524a40).rotation.z=1.571
 ring(-1.559,y,z,r*.92,.012,brass,'y')
 cyl(-1.55,y,z,r*.49,.055,ink).rotation.z=1.571
 }}
 for(let i=0;i<17;i++)box(-1.62,.57,-.47+i*.085,.085,.71,.073,[brass,cream,wine,ink][i%4])
 startPart('Plant',835,36,900)
 plant(mesh,-2.27,1.05,-1.13,1.04)
 startPart('Headphones',910,-33,900)
 // Park a pair of headphones on the stand beside the turntable.
 cyl(-2.16,1.085,1.49,.23,.07,walnut)
 cyl(-2.16,1.49,1.49,.022,.81,brass)
 cyl(-2.16,1.885,1.49,.043,.28,walnut).rotation.z=Math.PI/2
 mesh(new T.TorusGeometry(.326,.044,12,48,Math.PI),ink,-2.11,1.61,1.49).rotation.y=Math.PI/2
 for(const side of [-1,1]){
   const z=1.49+side*.318
   cyl(-2.11,1.52,z,.145,.121,ink)
     .rotation.x=Math.PI/2
   cyl(-2.11,1.52,z+side*.062,.114,.014,brass).rotation.x=Math.PI/2
   cyl(-2.11,1.52,z+side*.072,.09,.014,walnut).rotation.x=Math.PI/2
 }
 startPart('Record player',960,34,960)
 interactive('Music')
 box(-2.15,1.14,.23,1.13,.18,1.59,brass,.035)
 box(-2.15,1.152,.23,1.136,.066,1.596,walnut,.012)
 cyl(-2.14,1.246,.35,.513,.035,0xbcb2a1)
 cyl(-2.14,1.274,.35,.5,.052,ink)
 for(let r of [.23,.34,.43,.46])ring(-2.14,1.301,.35,r,.006,0x595753,'x')
 for(const z of [-.39,-.23]){
   cyl(-1.74,1.26,z,.053,.07,ink)
   cyl(-1.74,1.297,z,.042,.006,cream)
   box(-1.72,1.302,z,.034,.005,.009,ink)
 }
 cyl(-2.14,1.31,.35,.16,.025,wine)
 cyl(-2.14,1.34,.35,.035,.05,cream)
 const stripe=box(-2.14,1.307,.67,.038,.008,.23,brass)
 stripe.userData.spindle=true
 cyl(-2.51,1.32,-.374,.092,.17,ink)
 cyl(-2.51,1.412,-.374,.067,.02,cream)
 box(-2.28,1.404,-.195,.64,.032,.034,0xbcb2a1).rotation.y=-.65
 box(-2.025,1.38,.002,.122,.06,.078,ink,.012).rotation.y=-.65
 box(-2.01,1.335,.015,.036,.055,.036,cream)
 end()
 startPart('Sofa',535,17,1010)
 shadow(.57,-1.6,5.3,3)
 for(const x of [-.85,1.95])cyl(x,.09,-1.07,.083,.18,walnut,.065)
 box(.55,.43,-1.72,3.53,.55,1.65,wine,.18)
 for(let s of [-1,1]){
 piping(.55+s*.74,.82,-1.53,1.46,1.33,.15,0x572721)
 box(.55+s*.74,.78,-1.53,1.46,.34,1.33,leather.cushion,.15)
 tuft(box(.55+s*.74,1.17,-2.26,1.51,1.43,.46,wine,.21),[-.41,0,.41],[.02,.39],.08)
 piping(.55+s*1.64,1.31,-1.71,.42,1.77,.19,0x50251e)
 box(.55+s*1.64,.89,-1.71,.42,1.23,1.77,wine,.19)
 }
 const pillowMap=texture(c=>{
   c.drawImage(cloth.image,0,0,512,512)
   c.fillStyle='#8f573b'
   for(const x of [94,111,390,407])c.fillRect(x,0,10,512)
   for(let y=44;y<512;y+=85){
     c.save();c.translate(256,y);c.rotate(Math.PI/4)
     c.fillRect(-26,-26,52,52);c.fillStyle="#ffedcc";c.fillRect(-12,-12,24,24);c.restore()
   }
 })
 for(let s of [-1,1]){
 startPart('Cushion '+s,945+s*90,42*s)
 interactive(cushionLabels[s<0?0:1])
 const cushion=pillow(mesh,.55+s*1.04,1.37,-1.79,s<0?cream:0xe39b44,-s)
 finish(cushion,s<0?pillowMap:cloth,1.26,.012)

 end()
 }
 startPart('Floor lamp',730,-39,975,.37)
 lamp(2.62,0,-1.98,2.59)
 startPart('Coffee table',640,-47,965)
 shadow(.53,.66,3,3)
 cyl(.53,.37,.66,.22,.67,brass,.45);cyl(.53,.75,.66,1.05,.14,walnut)
 ring(.53,.72,.66,1.048,.015,brass,'x')
 startPart('Camera',1050,48,900)
 interactive('Off the clock')
 box(.43,.95,.7,.79,.31,.32,ink,.04)
 box(.43,1.12,.7,.7,.08,.31,0xb6aaa1)
 box(.43,1.2,.7,.24,.11,.26,ink)
 for(let [r,z,col] of [[.21,.95,ink],[.19,1.055,brass],[.15,1.076,ink],[.112,1.09,0x28424d]])cyl(.43,.99,z,r,z===.95?.21:.024,col).rotation.x=1.571
 // Focus rings, lens glass and shutter release.
 for(const z of [.892,.935,.978,1.021])mesh(new T.TorusGeometry(.21,.007,8,64),0x655e54,.43,.99,z)
 const glass=mesh(new T.SphereGeometry(.076,32,20),0x193343,.43,.99,1.106)
 glass.scale.z=.32
 glass.material.roughness=.16
 mesh(new T.SphereGeometry(.015,16,12),0xc4e2e9,.408,1.025,1.126)
 cyl(.68,1.18,.72,.065,.04,ink)
 cyl(.68,1.21,.72,.042,.025,brass)
 box(.43,1.26,.7,.16,.01,.132,0xb6aaa1)
 box(.43,1.268,.7,.092,.009,.131,ink)
 cyl(.17,1.183,.7,.071,.056,ink)
 cyl(.17,1.218,.7,.043,.016,brass)
 box(.43,1.207,.837,.134,.063,.023,0x476073)
 box(.73,.995,.874,.092,.214,.052,walnut,.02)
 mesh(new T.TorusGeometry(.083,.024,10,48),0x758a94,.43,.99,1.11)
 end()
 startPart('Cup',960,-42,900)
 cyl(1.21,.837,.63,.208,.03,cream)
 mesh(new T.TorusGeometry(.085,.023,10,36),cream,1.34,.98,.63)
 cyl(1.21,.97,.63,.13,.3,cream);cyl(1.21,1.121,.63,.11,.006,ink)
}
