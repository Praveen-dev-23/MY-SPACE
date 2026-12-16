import './solid.css'

// The front stays live HTML so the clock can tick and project links stay usable.
export function buildSolid(shell,kind,name){
 const body=document.createElement('div')
 body.className='solid-body'
 const back=document.createElement('div')
 back.className='reverse'
 back.inert=true
 body.append(back)
 function edge(className,parent=body){
   const side=document.createElement('div')
   side.className=className
   side.setAttribute('aria-hidden','true')
   parent.append(side)
   return side
 }
 function boxEdges(parent){
   for(const side of ['left','right','top','bottom']){
     edge('page-edge '+side,parent)
   }
 }
 if(kind==='music'){
   // Separate slabs expose the inner ledges as the deck turns.
   for(const layer of ['top-plate','walnut-core','bottom-plate']){
     boxEdges(edge('plinth '+layer))
   }
 }else if(kind!=='clock')boxEdges(body)
 if(kind==='book'){
   back.innerHTML=`
     <div class="binding"></div>
     <div class="cover-art">
       <span class="bookplate">✦</span>
       <strong>Projects</strong>
       <span class="author"></span>
     </div>`
   back.querySelector('.author').textContent=name
 }else if(kind==='laptop'){
   back.innerHTML=`
     <svg class="lid-mark" viewBox="0 0 100 120" aria-hidden="true">
       <path d="M50 28Q48 7 74 1Q75 23 50 28Z
         M51 35C41 35 37 27 22 32C-3 40 -2 75 13 99C27 122 32 115 44 112
         C58 107 63 119 74 114Q86 110 96 85C75 76 72 53 90 41
         C73 20 60 35 51 35Z"/>
     </svg>`
   const base=edge('base-housing')
   boxEdges(base)
   edge('underside',base)
 }else if(kind==='paper'){
   back.innerHTML='<span class="clip-loop"></span>'
 }else if(kind==='poster'){
   back.innerHTML=`
     <div class="wire"></div>
     <div class="mount-label"><span class="print-label"></span><em></em></div>
     <i class="tab"></i><i class="tab"></i>`
   back.querySelector('em').textContent=name
 }else if(kind==='music'){
   back.innerHTML=`
     <div class="turntable-bottom">
       <div class="grille"></div>
       <div class="maker">Room Sessions<br><span>STEREO</span></div>
       <div class="grille"></div>
     </div>`
 }else{
   // Each strip is tangent to the dial. A small overlap hides subpixel seams.
   const count=80
   for(let i=0;i<count;i++){
     const side=edge('rim')
     const a=2*Math.PI*i/count
     side.style.setProperty('--angle',i*360/count+'deg')
     side.style.setProperty('--light',(.83-.24*Math.sin(a)+.04*Math.cos(a*4)).toFixed(3))
     side.style.height='calc('+100*Math.tan(Math.PI/count)+'% + 1px)'
   }
   back.innerHTML=`
     <div class="mechanism">
       <div class="vents"></div>
       <div class="winder"></div>
       <div class="screws"></div>
     </div>`
 }
 const close=shell.querySelector('#close').cloneNode(true)
 close.removeAttribute('id')
 close.className='reverse-close'
 close.onclick=()=>shell.closest('dialog').close()
 back.append(close)
 shell.append(body)
 return body
}
