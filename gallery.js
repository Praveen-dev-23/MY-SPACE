import {createIcons,ChevronLeft,ChevronRight} from 'lucide'
import {posters,posterUrl} from './portfolio.js'
import './gallery.css'

export function createGallery(label){
 const gallery=document.createElement('figure')
 gallery.className='gallery'
 gallery.innerHTML=`
   <small>Poster collection <span></span></small>
   <div class="print"></div>
   <figcaption>
     <button aria-label="Previous poster"><i data-lucide="chevron-left"></i></button>
     <div aria-live="polite"><h2></h2><p></p></div>
     <button aria-label="Next poster"><i data-lucide="chevron-right"></i></button>
   </figcaption>`
 if(!posters.length){
   gallery.textContent='No posters on display yet.'
   return gallery
 }
 createIcons({icons:{ChevronLeft,ChevronRight},root:gallery})
 const [prev,next]=gallery.querySelectorAll('button')
 const print=gallery.querySelector('.print')
 const title=gallery.querySelector('h2')
 const description=gallery.querySelector('p')
 const count=gallery.querySelector('small span')
 let index=0
 function show(i){
   print.style.setProperty('--turn',i<index?'-32deg':'32deg')
   index=(i+posters.length)%posters.length
   const poster=posters[index]
   title.textContent=poster.title
   if(label)label.textContent=poster.title
   description.textContent=poster.description||''
   count.textContent=String(index+1).padStart(2,'0')+' / '+String(posters.length).padStart(2,'0')
   const image=new Image()
   image.alt=poster.alt||poster.title
   image.draggable=false
   image.onerror=()=>{
     if(print.contains(image))print.textContent='This poster couldn’t be loaded.'
   }
   print.replaceChildren(image)
   image.src=posterUrl(poster)
 }
 show(0)
 if(posters.length===1){
   prev.remove()
   next.remove()
   return gallery
 }
 prev.onclick=()=>show(index-1)
 next.onclick=()=>show(index+1)
 gallery.addEventListener('keydown',e=>{
   if(e.key==='ArrowLeft'||e.key==='ArrowRight'){
     e.preventDefault()
     show(index+(e.key==='ArrowLeft'?-1:1))
   }
 })
 let start
 print.onpointerdown=e=>{
   if(!e.isPrimary||e.button!==0)return
   start={x:e.clientX,y:e.clientY,id:e.pointerId,time:e.timeStamp}
 }
 print.onpointercancel=()=>{start=null}
 print.onpointerup=e=>{
   if(!start||start.id!==e.pointerId)return
   const dx=e.clientX-start.x,dy=e.clientY-start.y
   const quick=e.timeStamp-start.time<260
   start=null
   // A quick flick browses prints. A deliberate drag turns the entire frame.
   if(quick&&Math.abs(dx)>Math.max(60,print.clientWidth*.2)&&Math.abs(dx)>Math.abs(dy)*1.5){
     e.preventDefault()
     show(index+(dx<0?1:-1))
   }
 }
 return gallery
}
