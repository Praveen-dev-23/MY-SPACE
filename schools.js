import {MathUtils,Vector3} from 'three'
import {bed} from './aquascape.js'

const {clamp,damp}=MathUtils
const sizeScale=.75,cruiseRate=.55

// Stagger rows so neighbors can pass through a turn without trading places.
const layouts=[
 {name:'Cherry barbs',x:-.94,y:-.18,z:.34,speed:.39,size:.207,beat:10,
  slots:[[-.53,.07],[-.05,.15],[.48,.09],[-.38,-.13],[.13,-.085],[.63,-.15]]},
 {name:'Neon tetras',x:.74,y:.38,z:.29,speed:-.48,size:.162,beat:13,
  slots:[[-.69,.09],[-.26,.15],[.2,.10],[.62,.16],[-.57,-.10],[-.12,-.055],[.31,-.13],[.73,-.025]]},
 {name:'Angelfish',x:1.05,y:.085,z:.085,speed:-.245,size:.315,beat:6,
  slots:[[-.58,.08],[.02,-.09],[.59,.045]]},
 {name:'Panda corydoras',x:-.24,y:-.66,z:.51,speed:.19,size:.188,beat:8,bottom:true,
  slots:[[-.61,.032],[-.30,0],[.015,.05],[.33,.004],[.63,.03]]}
]

export function createSchools(group,model,rand){
 const schools=layouts.map(layout=>{
   const members=layout.slots.map(([dx,dy],i)=>{
     const fish=model(layout.name)
     fish.name=layout.name
     group.add(fish)
     fish.userData.phase.value=i*2.4
     fish.scale.setScalar(layout.size*sizeScale*(.94+.12*rand()))
     fish.rotation.order='YXZ'
     fish.rotation.y=layout.speed>0?0:Math.PI
     fish.position.set(layout.x+dx,layout.y+dy,layout.z)
     return {fish,dx,dy,phase:i*2.4,vx:0,vy:0,ox:0,oy:0}
   })
   return {...layout,members}
 })
 // A nearby startle travels through the shoal. Each fish bolts away from
 // the point of contact, then swims back to its place as the impulse fades.
 function startle(x,y){
   for(const school of schools){
     const distance=({fish})=>Math.hypot(fish.position.x-x,fish.position.y-y)
     const nearest=Math.min(...school.members.map(distance))
     if(nearest>.87)continue
     const alarm=1-MathUtils.smoothstep(nearest,.28,.87)
     const direction=school.x>x?1:-1
     school.speed=Math.abs(school.speed)*(Math.abs(school.x)>1.08?-Math.sign(school.x):direction)
     for(const member of school.members){
       const {position:p}=member.fish
       const power=alarm*(1.05+2.4*Math.exp(-distance(member)*2))
       let dx=p.x-x,dy=p.y-y
       if(Math.abs(dx)<.06)dx=.12*Math.sign(school.speed)
       if(Math.abs(dy)<.035)dy=.065*Math.sign(member.dy)
       if(Math.abs(p.x)>1.72&&p.x*dx>0)dy+=p.y>0?-.52:.52
       const length=Math.hypot(dx,dy)
       member.vx=power*dx/length
       member.vy=power*(school.bottom?.45*Math.abs(dy):.65*dy)/length
     }
   }
 }
 let last
 function update(now){
   const dt=last===undefined?0:clamp(now-last,0,.1)
   last=now
   const t=now*cruiseRate
   for(const school of schools){
     const {bottom}=school
     const pace=bottom?.65+.35*Math.cos(t*2.2):1
     school.x+=school.speed*dt*cruiseRate*pace
     if(Math.abs(school.x)>(bottom?.81:1.26))school.speed=-Math.sign(school.x)*Math.abs(school.speed)
     const centerY=school.y+.062*Math.sin(.95*t+school.beat)
     const angel=school.name==='Angelfish'
     for(const m of school.members){
       const {fish,phase}=m
       const p=fish.position
       const panic=Math.hypot(m.vx,m.vy)
       // Integrate the burst and a slower return independently of frame rate.
       const decay=Math.exp(-4.4*dt),returning=Math.exp(-1.28*dt)
       m.ox=m.ox*returning+m.vx*(returning-decay)/(4.4-1.28)
       m.oy=m.oy*returning+m.vy*(returning-decay)/(4.4-1.28)
       m.vx*=decay
       m.vy*=decay
       const x=school.x+m.dx+.044*Math.sin(t*1.55+phase)+m.ox
       // Keep individual swimming lanes visible through the end panes as well.
       const z=school.z+(bottom?.028*Math.cos(t+phase):.116*Math.sin(phase+1.8)+.065*Math.cos(t*1.3+phase))
       const limit=bottom?1.74:angel?1.93:2
       const nx=clamp(x,-limit,limit)
       // Dip the snout to sift sand between short glides. A startle can
       // lift a cory off the bed but never drive it under the substrate.
       const forage=bottom?(.5+.5*Math.cos(t*4.5+phase))**3:0
       const ny=bottom?bed(nx,z)+.098+m.dy-.024*forage+m.oy:
         clamp(centerY+m.dy+.032*Math.sin(t*2+phase)+m.oy,angel?-.28:-.51,angel?.47:.735)
       const vx=dt?(nx-p.x)/dt:school.speed,vy=dt?(ny-p.y)/dt:0
       const heading=Math.abs(vx)<.04||bottom&&panic<.1?Math.sign(school.speed):Math.sign(vx)
       const yaw=(heading>0?0:Math.PI)+.16*Math.sin(phase+t*1.3)
       fish.rotation.y=damp(fish.rotation.y,yaw,panic>.3?25:10,dt)
       const pitch=Math.atan2(vy,Math.abs(vx)+(bottom?.45:.1))-.31*forage
       fish.rotation.z=damp(fish.rotation.z,clamp(pitch,-.42,.42),10,dt)
       // Leave room for the tail to swing past the front pane on a U-turn.
       const clearance=fish.scale.x*(.31+.89*Math.abs(Math.sin(fish.rotation.y)))
       p.set(nx,ny,Math.min(z,.67-clearance))
       fish.userData.phase.value+=dt*(school.beat*.78+panic*6)
     }
   }
 }
 // Pick at the depth of the nearest fish along the viewing ray, so the
 // same tap works through the front glass, either end or the water surface.
 function startleAlong(ray){
   const point=new Vector3()
   let best=Infinity
   for(const school of schools)for(const {fish} of school.members){
     const distance=ray.distanceSqToPoint(fish.position)
     if(distance>=best)continue
     best=distance
     ray.closestPointToPoint(fish.position,point)
   }
   if(best<.87**2)startle(point.x,point.y)
 }
 return {update,startleAlong,names:schools.map(s=>s.name)}
}
