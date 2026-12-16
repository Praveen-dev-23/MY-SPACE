// A listening room with brass trim, a night skyline and a walnut hi-fi.
export function lounge({box,cyl,mesh,texture,interactive,end,shadow,lamp,mat,T}){
 const walnut=0x63351f,brass=0xd9a558,cream=0xffe4b4,ink=0x201f22,wine=0x933a2d
 for(let i=0;i<35;i++)box(-2.88,2.225,-2.77+i*.163,.08,3.76,.122,walnut,.018)
 for(let x=-2.7;x<3;x+=.68)box(x,.9525,-2.87,.048,1.215,.06,0x304743)
 box(0,1.56,-2.84,5.86,.08,.14,brass)
 const skyline=texture(c=>{
 const sky=c.createLinearGradient(0,0,0,512);sky.addColorStop(0,'#102039');sky.addColorStop(.74,'#bc6961');sky.addColorStop(1,'#ffae64')
 c.fillStyle=sky;c.fillRect(0,0,512,512)
 c.fillStyle='#fff1bb'
 for(let i=0;i<100;i++)c.fillRect(i*137%512,i*i*53%280,1.6,3)
 c.beginPath();c.ellipse(349,142,34,75,0,0,7);c.fill()
 for(let j=0;j<2;j++)for(let i=0;i<24;i++){
 const x=i*23-j*9,y=318+94*j+Math.sin(i*45+j)*79
 c.fillStyle=j?'#16202a':'#393445';c.fillRect(x,y,25,512-y)
 c.fillStyle='#ffc274'
 for(let u=0;u<3;u++)for(let v=0;v<10;v++)if((u*7+v*5+i)%4===0)c.fillRect(x+4+6*u,y+12+19*v,2.6,7)
 }
 })
 box(0,2.96,-2.84,4.44,1.97,.12,walnut)
 mesh(new T.PlaneGeometry(4.26,1.8),skyline,0,2.96,-2.766)
 for(let x of [-.72,.72])box(x,2.96,-2.74,.055,1.85,.09,walnut)
 for(let z of [-1.35,.02,1.39]){
 box(-2.79,2.89,z,.1,1.26,1.16,brass)
 box(-2.73,2.89,z,.035,1.18,1.08,cream)
 cyl(-2.69,2.89,z,.461,.04,ink).rotation.z=1.571
 cyl(-2.66,2.89,z,.152,.04,z<0?wine:z>1?brass:0x478887).rotation.z=1.571
 }
 mesh(new T.CircleGeometry(2.01,96),mat,.25,.016,.65).rotation.x=-Math.PI/2
 shadow(-2,.17,1.95,5)
 box(-2.21,.58,.22,1.13,.94,3.62,walnut,.04)
 for(let z of [-1,1.44]){
 box(-1.64,.6,z,.07,.76,.82,ink,.03)
 for(let [y,r] of [[.48,.235],[.83,.085]]){
 cyl(-1.59,y,z,r,.06,0x524a40).rotation.z=1.571
 cyl(-1.55,y,z,r*.49,.055,ink).rotation.z=1.571
 }}
 for(let i=0;i<17;i++)box(-1.62,.57,-.47+i*.085,.085,.71,.073,[brass,cream,wine,ink][i%4])
 interactive('Music')
 box(-2.15,1.14,.23,1.13,.18,1.59,brass,.035)
 cyl(-2.14,1.26,.35,.5,.08,ink)
 cyl(-2.14,1.31,.35,.16,.025,wine)
 cyl(-2.14,1.34,.35,.035,.05,cream)
 const stripe=box(-2.14,1.307,.67,.038,.008,.23,brass)
 stripe.userData.spindle=true
 cyl(-2.51,1.32,-.374,.092,.17,ink)
 box(-2.28,1.404,-.195,.64,.045,.048,cream).rotation.y=-.65
 end()
 shadow(.57,-1.6,5.3,3)
 box(.55,.43,-1.72,3.53,.55,1.65,wine,.18)
 for(let s of [-1,1]){
 box(.55+s*.74,.78,-1.53,1.46,.34,1.33,0xbc5134,.15)
 box(.55+s*.74,1.17,-2.26,1.51,1.43,.46,wine,.21)
 box(.55+s*1.64,.89,-1.71,.42,1.23,1.77,wine,.19)
 }
 for(let s of [-1,1]){
 interactive(s<0?'Cream cushion':'About me')
 box(.55+s*1.08,1.34,-1.79,.76,.8,.38,s<0?cream:brass,.16).rotation.z=-s*.27
 end()
 }
 lamp(2.62,0,-1.98,2.59)
 shadow(.53,.66,3,3)
 cyl(.53,.37,.66,.22,.67,brass,.45);cyl(.53,.75,.66,1.05,.14,walnut)
 interactive('Off the clock')
 box(.43,.95,.7,.79,.31,.32,ink,.04)
 box(.43,1.12,.7,.7,.08,.31,0xb6aaa1)
 box(.43,1.2,.7,.24,.11,.26,ink)
 for(let [r,z,col] of [[.21,.95,ink],[.19,1.055,brass],[.15,1.076,ink],[.112,1.09,0x28424d]])cyl(.43,.99,z,r,z===.95?.21:.024,col).rotation.x=1.571
 end()
 cyl(1.21,.97,.63,.13,.3,cream);cyl(1.21,1.121,.63,.11,.006,ink)
}
