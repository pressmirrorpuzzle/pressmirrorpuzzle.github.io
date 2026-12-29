(()=>{
// This game and the Daily sample also work if the gallery script fails.
const $=selector=>document.querySelector(selector)
const reducedMotion=matchMedia('(prefers-reduced-motion: reduce)')
const art=(theme,part)=>'art/'+theme+'-'+part+(['tray','backdrop'].includes(part)?'.avif':theme==='Classic'?'.png':'.webp')
// Cells 0–8 are Tray A, 9–17 are Tray B, in reading order.
const start=[3,15],rings=[5,0],walls=[1,13],limit=3
const delta={Left:-1,Right:1,Up:-3,Down:3}
const actions=[...Object.keys(delta),'Press']
const mirror=c=>(c<9?9:-9)+c+2-2*(c%3)
const locked=c=>rings.includes(c)
const describe=c=>['top','middle','bottom'][Math.floor(c%9/3)]+' '+['left','centre','right'][c%3]
function step(state,action){
 const next=state.slice()
 if(action==='Press'){
   const dest=state.map(c=>locked(c)?c:mirror(c))
   if(dest.every(c=>state.includes(c)))return next
   return dest.some(c=>walls.includes(c))||new Set(dest).size!==dest.length?next:dest
 }
 const d=delta[action]
 const order=d>0?(state[0]>state[1]?[0,1]:[1,0]):(state[0]<state[1]?[0,1]:[1,0])
 for(const i of order){
   while(!locked(next[i])){
     const c=next[i],n=c+d
     if(Math.floor(n/9)!==Math.floor(c/9)||Math.abs(d)===1&&Math.floor(n/3)!==Math.floor(c/3)||walls.includes(n)||next.includes(n))break
     next[i]=n
   }
 }
 return next
}
function hint(state,left){
 const queue=[[state,[]]],seen=new Set()
 for(const [cells,path] of queue){
   if(cells.every(locked))return path[0]
   if(path.length>=left||seen.has(String(cells)))continue
   seen.add(String(cells))
   for(const a of actions)queue.push([step(cells,a),[...path,a]])
 }
}
function piece(boards,name,type,cell){
 const img=new Image()
 img.alt=''
 img.src=art(name,type==='base'?'tray':type)
 img.className=type
 boards[Number(cell>=9)].append(img)
 if(type!=='base')position(boards,img,cell)
 return img
}
function position(boards,img,c){
 const board=boards[Number(c>=9)]
 if(img.parentNode!==board)board.append(img)
 img.style.left=19.3+30.7*(c%3)+'%'
 img.style.top=19.3+30.7*Math.floor(c%9/3)+'%'
}
const modal=$('#trial'),game=$('.game'),boards=[...game.querySelectorAll('.board')],status=$('#feedback')
let cells,count,touch
for(const c of [0,9])piece(boards,'Classic','base',c)
for(const c of walls)piece(boards,'Classic','wall',c)
for(const c of rings)piece(boards,'Classic','ring',c)
const balls=start.map(c=>piece(boards,'Classic','bead',c))
function paint(animate){
 const win=cells.every(locked),over=win||count===limit
 const before=balls.map(el=>el.getBoundingClientRect())
 balls.forEach((el,i)=>{
   el.getAnimations().forEach(a=>a.cancel())
   position(boards,el,cells[i])
   el.style.width=locked(cells[i])?'15%':'21%'
   if(animate&&!reducedMotion.matches){
     const rect=el.getBoundingClientRect()
     const x=before[i].left-rect.left,y=before[i].top-rect.top
     if(x||y)el.animate([{translate:x+'px '+y+'px'},{translate:'0 0'}],{duration:300,easing:'cubic-bezier(.17,.82,.25,1.06)'})
   }
 })
 boards.forEach((board,i)=>{
   const inTray=arr=>arr.filter(c=>Number(c>=9)===i).map(describe).join(', ')||'none'
   board.setAttribute('aria-label','Tray '+(i?'B':'A')+'. Beads at '+inTray(cells)+'. Empty rings at '+inTray(rings.filter(c=>!cells.includes(c)))+'. Wall at '+inTray(walls))
 })
 for(const button of modal.querySelectorAll('.moves button,#movePress,#hint'))button.disabled=over
 modal.classList.toggle('won',win)
 $('#finish').hidden=!win
 status.textContent=win?'You actually did that! Both rings in '+count+' moves.':over?'Out of moves. Give it another go.':(limit-count)+(count===2?' move':' moves')+' left · '+cells.filter(locked).length+' of 2 rings filled'
}
function move(action){
 if(count>=limit||cells.every(locked))return
 const next=step(cells,action)
 if(String(next)===String(cells)){status.textContent='Blocked. Try another move.';return}
 cells=next;count++
 paint(true)
}
function restart(){cells=start.slice();count=0;touch=null;paint(false)}
$('#play').onclick=()=>{restart();modal.showModal();game.focus()}
$('#finish').onclick=$('#close').onclick=()=>modal.close()
$('#reset').onclick=()=>{restart();game.focus()}
$('#movePress').onclick=()=>move('Press')
$('#hint').onclick=()=>{
 const a=hint(cells,limit-count)
 status.textContent=a?(a==='Press'?'Time to Press.':'Swipe '+a.toLowerCase()+'.'):'Too few moves left. Restart and try a different first move.'
}
game.tabIndex=0
game.setAttribute('role','group')
game.setAttribute('aria-label','Puzzle. Use arrow keys to slide and Space to Press.')
for(const [i,dir] of Object.keys(delta).entries()){
 const button=document.createElement('button')
 button.setAttribute('aria-label','Slide '+dir.toLowerCase())
 button.innerHTML='<svg width="22" height="22" aria-hidden="true" viewBox="0 0 24 24" style="transform:rotate('+[270,90,0,180][i]+'deg)"><path d="M12 21V3M4 11l8-8 8 8" fill="none" stroke="currentColor" stroke-width="3" stroke-linecap="round" stroke-linejoin="round"/></svg>'
 button.onclick=()=>move(dir)
 $('.moves').append(button)
}
modal.onkeydown=e=>{
 if(e.key.startsWith('Arrow')){e.preventDefault();move(e.key.slice(5))}
 if(e.code==='Space'&&e.target===game){e.preventDefault();move('Press')}
}
game.onpointerdown=e=>{
 if(!e.isPrimary||e.button!==0||e.target.closest('button'))return
 touch={id:e.pointerId,x:e.clientX,y:e.clientY}
 game.setPointerCapture(e.pointerId)
}
game.onpointercancel=()=>touch=null
game.onpointerup=e=>{
 if(!touch||touch.id!==e.pointerId)return
 const dx=e.clientX-touch.x,dy=e.clientY-touch.y
 touch=null
 if(Math.max(Math.abs(dx),Math.abs(dy))<16)return
 move(Math.abs(dx)>Math.abs(dy)?dx>0?'Right':'Left':dy>0?'Down':'Up')
}
// Cosmos sample. Right, Down, Press solves it in three. EndlessGenerator allows five.
let timer,elapsed=0
const daily=$('.dailyArt')
new IntersectionObserver(([entry])=>{
 clearInterval(timer)
 if(!entry.isIntersecting)return
 if(!daily.dataset.ready){
   daily.dataset.ready='true'
   daily.style.backgroundImage='url('+art('Cosmos','backdrop')+')'
   const sample=[...daily.querySelectorAll('.board')]
   for(const [type,positions] of Object.entries({base:[0,9],wall:[2,6,8,10,17],ring:[1,7,14],bead:[0,11,15]})){
     positions.forEach(c=>piece(sample,'Cosmos',type,c))
   }
 }
 if(!reducedMotion.matches)timer=setInterval(()=>{
   elapsed++
   $('.clock time').textContent=[Math.floor(elapsed/60),elapsed%60].map(x=>String(x).padStart(2,'0')).join(':')
 },1000)
}).observe(daily)
})()
