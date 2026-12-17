import {turnDistance,dragAngles,hoverAngles} from './object-rotation.js'
import {createBook} from './book.js'
import {createGlobe} from './globe.js'
import {finishes} from './lounge-finishes.js'
import {createGallery} from './gallery.js'
import {createPlayer} from './player.js'
import '@fontsource/dm-serif-display/latin-400.css'
import './style.css'
import './popups.css'
import {showClock} from './shelf-clock.js'
import './study-popups.css'
import './devices.css'
import {buildSolid} from './solid.js'
import {createIcons,Box,ArrowUpRight,Move,ChevronLeft,ChevronRight,MousePointerClick,X,UserRound,LibraryBig,Bell,NotebookPen,Camera} from 'lucide'
import {profile as p} from './portfolio.js'
import {setup} from './scene.js'
const $=s=>document.querySelector(s)
const icons=()=>createIcons({icons:{Box,ArrowUpRight,Move,ChevronLeft,ChevronRight,MousePointerClick,X,UserRound,LibraryBig,Bell,NotebookPen,Camera}})
icons()
document.title=$('#brand').textContent=p.name+'’s Space'
for(let key of ['role','intro'])$('#'+key).textContent=p[key]
$('#person').textContent=p.name
const dialog=$('dialog'),article=$('article')
for(const [key,color] of Object.entries(finishes))dialog.style.setProperty('--lounge-'+key,color)
function add(tag,text,parent=article){
 const el=document.createElement(tag);el.textContent=text;parent.append(el);return el
}
function link(text,url,parent){
 if(!url)return
 let a=add('a',text+' ↗',parent);a.href=url;a.target='_blank';a.rel='noopener'
}
const emblems={'About me':'user-round',Projects:'library-big',Notifications:'bell','Desk notes':'notebook-pen','Off the clock':'camera'}
const shell=$('.case')
// The keyboard is a separate plane so the display can scroll independently.
const keyboard=add('div','',shell)
keyboard.className='laptop-base'
keyboard.setAttribute('aria-hidden','true')
const rows=[
 ['esc','☀','☼','▤','⌕','♩','☾','◀◀','▶Ⅱ','▶▶','◁','◀','◀︎))','◉'],
 ['~',...'1234567890-=','delete'],
 ['tab',...'QWERTYUIOP[]','\\'],
 ['caps lock',..."ASDFGHJKL;'",'return'],
 ['shift',...'ZXCVBNM,./','shift'],
 ['fn','control','option','⌘',' ','⌘','option','←','↕','→']
]
for(const keys of rows){
 const row=add('span','',keyboard)
 for(const key of keys){
   const cap=add('i',key,row)
   if(key.length>3)cap.className='modifier'
 }
}
const reduced=matchMedia('(prefers-reduced-motion: reduce)')
const face=$('.face')
let globe,book
let tiltDrag=null,solid=null,restAngle=0
function turnOver(direction){
 restAngle+=180*direction
 shell.style.setProperty('--rest',restAngle+'deg')
 const reversed=Math.abs(restAngle%360)===180
 const back=solid.querySelector('.reverse')
 face.inert=reversed
 back.inert=!reversed
 const control=reversed?back.querySelector('button'):$('#close')
 control.focus({preventScroll:true,focusVisible:!tiltDrag})
}
dialog.addEventListener('keydown',e=>{
 if(!solid||tiltDrag||e.defaultPrevented||e.target.matches("input")||!['ArrowLeft','ArrowRight'].includes(e.key))return
 e.preventDefault()
 e.stopPropagation()
 if(e.repeat)return
 const direction=e.key==='ArrowRight'?1:-1
 turnOver(direction)
})
function centerCard(){
 tiltDrag=null
 shell.classList.remove('tilting')
 shell.style.removeProperty('--pitch')
 shell.style.removeProperty('--yaw')
}
// Clamp the combined tilt so diagonals lean as far as the cardinal directions.
function tiltCard(x,y){
 const {pitch,yaw}=hoverAngles(x,y,tiltDrag?12:7)
 shell.style.setProperty('--pitch',pitch+'deg')
 shell.style.setProperty('--yaw',yaw+'deg')
}
function updateTouchArea(){
 face.classList.toggle('can-tilt',face.scrollHeight<=face.clientHeight+1)
}
const sizeWatch=new ResizeObserver(updateTouchArea)
sizeWatch.observe(face)
sizeWatch.observe(article)
shell.addEventListener('pointerdown',e=>{
 if(dialog.matches('.globe,[data-object=book],[data-object=aquarium]'))return
 if(!e.isPrimary||e.button!==0||e.target.closest('button,a,input'))return
 tiltDrag={id:e.pointerId,x:e.clientX,y:e.clientY,yaw:0}
 if(solid)tiltDrag.distance=turnDistance(dialog.offsetWidth)
 shell.classList.add('tilting')
 // Keep the print as the capture target so the gallery can also recognize swipes.
 const target=e.target.closest('.print')||shell
 target.setPointerCapture(e.pointerId)
})
dialog.onpointermove=e=>{
 if(dialog.matches('.globe,[data-object=book],[data-object=aquarium]'))return
 if(!e.isPrimary)return
 if(tiltDrag){
   if(e.pointerId!==tiltDrag.id)return
   const dx=e.clientX-tiltDrag.x,dy=e.clientY-tiltDrag.y
   if(solid){
     const {pitch,yaw}=dragAngles(dx,dy,tiltDrag.distance)
     tiltDrag.yaw=yaw
     shell.style.setProperty('--yaw',tiltDrag.yaw+'deg')
     shell.style.setProperty('--pitch',pitch+'deg')
   }else tiltCard(dx/85,dy/85)
   return
 }
 if(reduced.matches||e.pointerType!=='mouse'||e.buttons)return
 const rect=dialog.getBoundingClientRect()
 const x=2*(e.clientX-rect.left)/rect.width-1
 const y=2*(e.clientY-rect.top)/rect.height-1
 if(Math.max(Math.abs(x),Math.abs(y))>1)return centerCard()
 tiltCard(x,y)
}
shell.addEventListener('pointerup',e=>{
 if(solid&&tiltDrag?.id===e.pointerId){
   if(!e.defaultPrevented&&Math.abs(tiltDrag.yaw)>90)turnOver(Math.sign(tiltDrag.yaw))
   centerCard()
 }
})
shell.addEventListener('lostpointercapture',e=>{
 if(tiltDrag?.id===e.pointerId)centerCard()
})
dialog.onpointerleave=()=>{if(!tiltDrag)centerCard()}
function resetPopup(){
 tank.stop()
 book?.stop()
 globe?.stop()
 dialog.classList.remove('globe')
 centerCard()
 solid?.remove()
 solid=null
 restAngle=0
 face.inert=false
 shell.style.removeProperty('--rest')
}
// A queued close event can arrive after another object has already opened.
dialog.onclose=()=>{if(!dialog.open)resetPopup()}
function open(title,source){
 if(dialog.open)return
 resetPopup()
 article.replaceChildren()
 const isBook=title==='Projects'&&source
 const objects={'Desk notes':'paper',Clock:'clock',Notifications:'laptop',Posters:'poster',Music:'music'}
 dialog.dataset.object=isBook?'book':objects[title]||''
 dialog.ariaLabel=title
 dialog.classList.toggle('updates',title==='Notifications')
 if(isBook){
   book??=createBook()
   article.append(book.canvas)
   dialog.append(book.controls)
   dialog.showModal()
   book.start(source)
   return
 }
 if(title==='Aquarium'){
   dialog.dataset.object='aquarium'
   tank.show(article)
   dialog.showModal()
   return
 }
 if(dialog.dataset.object)solid=buildSolid(shell,dialog.dataset.object,p.name)
 if(title==='Globe'){
   dialog.classList.add('globe')
   globe??=createGlobe()
   article.append(globe.canvas)
   add('p','Drag or use arrow keys to spin')
   dialog.showModal()
   globe.start()
   return
 }
 if(title==='Clock')showClock(article,dialog)
 else if(title==='Desk notes')add('h2',title)
 else if(title==='Notifications'){
   const heading=add('h2',title)
   add('i','',heading).dataset.lucide='bell'
   const list=add('ul','')
   for(const update of p.updates)add('li',update,list)
   createIcons({icons:{Bell},root:heading})
 }
 else if(title==='Music')article.append(player)
 else if(title==='Posters')article.append(createGallery(solid.querySelector('.print-label')))
 else {
   const badge=add('span','')
   badge.className='emblem'
   badge.setAttribute('aria-hidden','true')
   add('i','',badge).dataset.lucide=emblems[title]
   icons()
   add('h2',title)
 }
 if(title==='Projects'){
   for(const project of p.projects){
     const row=add('div','')
     add('strong',project.title,row)
     add('p',project.description,row)
     link('View on GitHub',project.url,row)
   }
 }else if(title!=='Notifications'&&title!=='Music'&&title!=='Posters'&&title!=='Clock')add('p',{'About me':p.about,'Desk notes':p.notes,'Off the clock':p.hobbies}[title])
 if(title==='About me'){link('GitHub',p.github);if(p.email)link(' Email me','mailto:'+p.email)}
 dialog.showModal();$('.face').scrollTop=0
 if(title==='Posters')article.querySelector('[aria-label="Next poster"]')?.focus({preventScroll:true})
}
$('#close').onclick=()=>dialog.close()
dialog.onclick=e=>{
 if(e.target===dialog)dialog.close()
}
document.querySelectorAll('[data-open]').forEach(el=>el.onclick=()=>open(el.dataset.open))
const {switchRoom,setPlaying,tank}=setup($('#stage'),open,displayRoom)
const player=createPlayer(setPlaying)
function change(dir){
 switchRoom(dir)
}
function displayRoom(index){
 const names=['The Study','The Lounge','The Aquarium']
 $('#room').textContent=names[index]
 $('#dots').innerHTML=names.map((_,i)=>i===index?'●':'<span>●</span>').join(' ')
}
displayRoom(0)
document.querySelectorAll('.switch button').forEach((el,i)=>el.onclick=()=>change(i?1:-1))
window.onkeydown=e=>{if(!dialog.open&&['ArrowLeft','ArrowRight'].includes(e.key))change(e.key==='ArrowLeft'?-1:1)}
