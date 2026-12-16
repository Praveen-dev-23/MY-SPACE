import {createGallery} from './gallery.js'
import {createPlayer} from './player.js'
import '@fontsource/dm-serif-display/latin-400.css'
import './style.css'
import {createIcons,Box,ArrowUpRight,Move,ChevronLeft,ChevronRight,MousePointerClick,X} from 'lucide'
import {profile as p} from './portfolio.js'
import {setup} from './scene.js'
const $=s=>document.querySelector(s)
const icons=()=>createIcons({icons:{Box,ArrowUpRight,Move,ChevronLeft,ChevronRight,MousePointerClick,X}})
icons()
document.title=$('#brand').textContent=p.name+'’s Space'
for(let key of ['role','intro'])$('#'+key).textContent=p[key]
$('#person').textContent=p.name
const dialog=$('dialog'),article=$('article')
function add(tag,text,parent=article){
 const el=document.createElement(tag);el.textContent=text;parent.append(el);return el
}
function link(text,url,parent){
 if(!url)return
 let a=add('a',text+' ↗',parent);a.href=url;a.target='_blank';a.rel='noopener'
}
function open(title){
 if(dialog.open)return
 article.replaceChildren()
 dialog.ariaLabel=title
 dialog.classList.toggle('updates',title==='Notifications')
 if(title==='Music')article.append(player)
 else if(title==='Posters')article.append(createGallery())
 else add('h2',title)
 if(title==='Projects'){
 for(let project of p.projects){
 let row=add('div','');add('strong',project.title,row);add('p',project.description,row);link('View on GitHub',project.url,row)
 }
 }else if(title==='Notifications')p.updates.forEach(u=>add('div',u))
 else if(title!=='Music'&&title!=='Posters')add('p',{'About me':p.about,'Desk notes':p.notes,'Off the clock':p.hobbies}[title])
 if(title==='About me'){link('GitHub',p.github);if(p.email)link(' Email me','mailto:'+p.email)}
 dialog.showModal();dialog.scrollTop=0
 if(title==='Posters')article.querySelector('[aria-label="Next poster"]')?.focus({preventScroll:true})
}
$('#close').onclick=()=>dialog.close()
dialog.onclick=e=>{
 const r=dialog.getBoundingClientRect()
 if(e.target===dialog&&(e.clientX<r.left||e.clientX>r.right||e.clientY<r.top||e.clientY>r.bottom))dialog.close()
}
document.querySelectorAll('[data-open]').forEach(el=>el.onclick=()=>open(el.dataset.open))
const {switchRoom,setPlaying}=setup($('#stage'),open,displayRoom)
const player=createPlayer(setPlaying)
function change(dir){
 switchRoom(dir)
}
function displayRoom(lounge){
 $('#room').textContent=lounge?'The Lounge':'The Study'
 $('#dots').innerHTML=lounge?'<span>●</span> ●':'● <span>●</span>'
}
document.querySelectorAll('.switch button').forEach((el,i)=>el.onclick=()=>change(i?1:-1))
window.onkeydown=e=>{if(!dialog.open&&['ArrowLeft','ArrowRight'].includes(e.key))change(e.key==='ArrowLeft'?-1:1)}
