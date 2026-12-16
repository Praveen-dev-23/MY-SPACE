import {tracks} from './portfolio.js'
import {createIcons,Play,Pause,SkipForward,SkipBack} from 'lucide'
import './player.css'

export function createPlayer(onPlayback){
 const panel=document.createElement('div')
 panel.className='player'
 panel.innerHTML=`
   <small>Listening room</small>
   <div class="deck" aria-hidden="true">
     <div class="vinyl"><div class="label">ROOM<br>SESSIONS</div></div>
     <div class="arm"></div><div class="power"></div>
   </div>
   <div class="track" aria-live="polite"><h2></h2><p></p></div>
   <input type="range" min="0" max="0" step=".1" value="0" aria-label="Seek">
   <div class="times"><time>0:00</time><time>0:00</time></div>
   <div class="transport">
     <button aria-label="Previous track"><i data-lucide="skip-back"></i></button>
     <button aria-label="Play"><i data-lucide="play"></i><i data-lucide="pause"></i></button>
     <button aria-label="Next track"><i data-lucide="skip-forward"></i></button>
   </div>
   <p role="alert"></p>`
 createIcons({icons:{Play,Pause,SkipForward,SkipBack},root:panel})
 const [prev,toggle,next]=panel.querySelectorAll('button')
 const [elapsed,length]=panel.querySelectorAll('time')
 const slider=panel.querySelector('input'),error=panel.querySelector('[role=alert]')
 const vinyl=panel.querySelector('.vinyl')
 let animation
 const audio=new Audio()
 function alignRecord(){
   vinyl.style.transform='rotate('+(audio.currentTime/3)+'turn)'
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
   panel.style.setProperty('--label',index%2?'#417675':'#bd5128')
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
