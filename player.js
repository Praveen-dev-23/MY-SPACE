import {tracks} from './portfolio.js'
import {createIcons,Play,Pause,SkipForward,SkipBack} from 'lucide'
import './player.css'

export function createPlayer(onPlayback){
 const panel=document.createElement('div')
 panel.className='player'
 panel.innerHTML=`
   <small>Listening room</small>
   <div class="deck">
     <div class="platter"></div>
     <div class="vinyl"><div class="label">ROOM<br>SESSIONS</div></div>
     <div class="shine"></div>
     <div class="spindle"></div>
     <div class="pivot"></div>
     <div class="arm"><span></span></div>
     <div class="arm-rest"></div>
     <div class="power"></div>
     <div class="volume">
       <button aria-label="Volume down">−</button>
       <button aria-label="Volume up">+</button>
       <output aria-live="polite"></output>
     </div>
   </div>
   <div class="console">
   <div class="track" aria-live="polite"><h2></h2><p></p></div>
   <input type="range" min="0" max="0" step=".1" value="0" aria-label="Seek">
   <div class="times"><time>0:00</time><time>0:00</time></div>
   <div class="transport">
     <button aria-label="Previous track"><i data-lucide="skip-back"></i></button>
     <button aria-label="Play"><i data-lucide="play"></i><i data-lucide="pause"></i></button>
     <button aria-label="Next track"><i data-lucide="skip-forward"></i></button>
   </div>
   <p role="alert"></p>
   </div>`
 createIcons({icons:{Play,Pause,SkipForward,SkipBack},root:panel})
 const [prev,toggle,next]=panel.querySelectorAll('.transport button')
 const [elapsed,length]=panel.querySelectorAll('time')
 const slider=panel.querySelector('input'),error=panel.querySelector('[role=alert]')
 const vinyl=panel.querySelector('.vinyl')
 // Tangent strips keep the platter round at grazing angles.
 const platter=panel.querySelector('.platter')
 const segments=80
 for(let i=0;i<segments;i++){
   const strip=document.createElement('i')
   const angle=i*360/segments
   strip.style.transform='rotate('+angle+'deg)'
   strip.style.setProperty('--shade',.82+.17*Math.sin((angle+35)*Math.PI/180))
   platter.append(strip)
 }
 let animation
 const audio=new Audio()
 const volume=panel.querySelector('.volume')
 const meter=volume.querySelector('output')
 let hideMeter
 volume.querySelectorAll('button').forEach((button,i)=>{
   button.onclick=()=>{
     const next=Math.round(audio.volume*10)+(i?1:-1)
     audio.volume=Math.max(0,Math.min(10,next))/10
     meter.textContent=Math.round(100*audio.volume)+'%'
     clearTimeout(hideMeter)
     hideMeter=setTimeout(()=>meter.textContent='',1400)
   }
 })
 function alignRecord(){
   vinyl.style.transform='rotate('+(audio.currentTime/1.8)+'turn)'
 }
 function spin(){
   alignRecord()
   animation=requestAnimationFrame(spin)
 }
 audio.preload='metadata'
 let index=0
 function clock(seconds){
   return Math.floor(seconds/60)+':'+String(Math.floor(seconds%60)).padStart(2,'0')
 }
 function progress(){
   const duration=Number.isFinite(audio.duration)?audio.duration:0
   // Track the groove radius from the lead-in to the runout.
   panel.style.setProperty('--needle',(37+20*(duration?audio.currentTime/duration:0))+'deg')
   slider.max=duration
   slider.value=audio.currentTime
   slider.style.setProperty('--progress',(duration?audio.currentTime/duration*100:0)+'%')
   elapsed.textContent=clock(audio.currentTime)
   length.textContent=clock(duration)
   slider.setAttribute('aria-valuetext',elapsed.textContent+' of '+length.textContent)
 }
 function playback(playing){
   cancelAnimationFrame(animation)
   if(playing)spin()
   else alignRecord()
   panel.classList.toggle('playing',playing)
   toggle.ariaLabel=playing?'Pause':'Play'
   onPlayback(playing)
 }
 function load(i){
   audio.pause()
   index=(i+tracks.length)%tracks.length
   const track=tracks[index]
   panel.querySelector('h2').textContent=track.title
   panel.querySelector('.track p').textContent=track.artist
   panel.style.setProperty('--label',index%2?'#417675':'var(--lounge-wine)')
   error.textContent=''
   audio.src=import.meta.env.BASE_URL+'music/'+encodeURIComponent(track.file)
   progress()
   alignRecord()
 }
 async function play(){
   error.textContent=''
   try{await audio.play()}
   catch(e){if(e.name!=='AbortError')error.textContent='Couldn’t play this track. Check the audio file or try another track.'}
 }
 function skip(offset){
   const resume=!audio.paused
   load(index+offset)
   if(resume)play()
 }
 slider.oninput=()=>{audio.currentTime=Number(slider.value);alignRecord();progress()}
 audio.ontimeupdate=audio.ondurationchange=progress
 audio.onplaying=()=>playback(true)
 audio.onpause=audio.onwaiting=audio.onended=()=>playback(false)
 audio.onerror=()=>{playback(false);error.textContent='Track unavailable. Check the file in public/music/.'}
 toggle.onclick=()=>audio.paused?play():audio.pause()
 prev.onclick=()=>skip(-1)
 next.onclick=()=>skip(1)
 next.disabled=prev.disabled=tracks.length<2
 if(!tracks.length){panel.textContent='No records in the collection yet.'}
 else load(0)
 return panel
}
