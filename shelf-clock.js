export function showClock(article,dialog){
 article.innerHTML=`
   <div class="dial" aria-hidden="true">
     <i class="hour"></i><i class="minute"></i><i class="second"></i>
   </div>
   <time></time>`
 const dial=article.querySelector('.dial')
 for(let i=1;i<=12;i++){
   const numeral=document.createElement('span')
   numeral.textContent=i
   const angle=i*Math.PI/6
   numeral.style.left=50+39*Math.sin(angle)+'%'
   numeral.style.top=50-39*Math.cos(angle)+'%'
   dial.append(numeral)
 }
 const time=article.querySelector('time')
 const format=new Intl.DateTimeFormat(undefined,{hour:'2-digit',minute:'2-digit',second:'2-digit'})
 function tick(){
   const now=new Date(),m=now.getMinutes(),s=now.getSeconds()
   dial.style.setProperty('--hours',(now.getHours()*30+m/2)+'deg')
   dial.style.setProperty('--minutes',m*6+'deg')
   dial.style.setProperty('--seconds',s*6+'deg')
   time.dateTime=now.toISOString()
   time.textContent=format.format(now)
 }
 tick()
 const timer=setInterval(tick,1000)
 dialog.addEventListener('close',()=>clearInterval(timer),{once:true})
}
