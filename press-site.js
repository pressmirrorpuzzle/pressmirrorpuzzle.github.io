const $=s=>document.querySelector(s)
const names=Array.from(document.querySelectorAll('.track .board'),b=>b.dataset.theme)
// Keep the natural colour of sand, linen and sunlit wood.
const daylight=new Set('Tidepool Porcelain Safari PiratesCove Workshop Marble ToyBox'.split(' '))
const bright=new Set('Blossom Bakery Gumball Frost Diner Letterpress Terracotta'.split(' '))
for(const theme of daylight)bright.add(theme)
const labels={HauntedManor:'Haunted Manor',PiratesCove:'Pirate’s Cove',RobotLab:'Robot Lab',ToyBox:'Toy Box',CatCafe:'Cat Café'}
const scenery=$('.scenery')
const backgrounds=names.map((name,i)=>{
 const layer=document.createElement('div')

 scenery.append(layer)
 return layer
})
function backdrop(index){
 const from=Math.floor(index),mix=ease(index-from)
 backgrounds.forEach((layer,i)=>{
  const opacity=i===from?1:i===from+1?mix:0
  if(layer.style.opacity!==String(opacity))layer.style.opacity=opacity
 })
}
const art=(name,kind)=>'art/'+name+'-'+kind+(['tray','backdrop'].includes(kind)?'.avif':name==='Classic'?'.png':'.webp')
for(const [i,b] of [...document.querySelectorAll('.stage .board,.pair .board,.track .board')].entries()){
 const name=b.dataset.theme
 function part(kind,x,y){
 let im=new Image();im.alt='';im.className=kind;const src=art(name,kind==='base'?'tray':kind)
 if(i<3)im.src=src
 else{im.decoding='async';im.dataset.src=src}
 if(kind!=='base'){im.style.left=19.3+x*30.7+'%';im.style.top=19.3+y*30.7+'%'}
 b.append(im);return im
 }
 part('base')
 if(i===1||i===2){
 part('wall',1,i===1?0:1);if(i===1){part('ring',2,1);part('ring',0,2)}part('bead',0,i===1?1:2)
 }else{
 part('wall',2,0);part('wall',0,2);part('ring',1,1);part('ring',2,2);part('bead',0,0);part('bead',2,1)
 }
}
// Load the nearest trays first on direct gallery visits.
function loadTray(i){
 const board=cards[i]
 if(!board||board.dataset.ready)return
 board.dataset.ready='true'
 if(i)backgrounds[i].style.backgroundImage='url("art/'+names[i]+'-backdrop.avif")'
 board.querySelectorAll('img').forEach(im=>im.src=im.dataset.src)
}
const clamp=n=>Math.min(1,Math.max(n,0)),ease=n=>n*n*(3-2*n)
const reducedMotion=matchMedia('(prefers-reduced-motion:reduce)')
const reduce=matchMedia('(prefers-reduced-motion:reduce), (max-height:610px)')
const pair=[...document.querySelectorAll('.pair .board')],track=$('.track')
const cards=Array.from(track.children),gallery=$('#themes')
let nearGallery=false
function warm(index){
 const radius=Math.max(2,Math.ceil(innerWidth/(1.7*cards[0].offsetWidth)))
 for(let d=0;d<=radius;d++){loadTray(index+d);if(d)loadTray(index-d)}
}
const nearby=new IntersectionObserver(([entry])=>{
 nearGallery=entry.isIntersecting
 if(nearGallery)warm(Math.max(0,selected))
},{rootMargin:'85% 0px'})
nearby.observe(gallery)
let tween=0, target=0, cursor=0, lastTime=0
function stopScrub(){
 cancelAnimationFrame(tween)
 tween=0
}
function scrub(now){
 const dt=Math.max(1,Math.min(48,now-lastTime))
 lastTime=now
 cursor+=(target-cursor)*(1-Math.exp(-dt/64))
 const done=Math.abs(target-cursor)<.003
 if(done)cursor=target
 scrollToTheme(cursor)
 tween=done?0:requestAnimationFrame(scrub)
}
function aim(value){
 if(!tween){
   cursor=23*clamp(-gallery.getBoundingClientRect().top/Math.max(1,gallery.offsetHeight-innerHeight))
   lastTime=performance.now()
   tween=requestAnimationFrame(scrub)
 }
 target=Math.max(0,Math.min(23,value))
}
let firstDot=0,selected=-1
const dots=Array.from({length:7},(_,i)=>{
 const button=document.createElement('button')
 button.onclick=()=>centerTray(firstDot+i)
 $('.dots').append(button)
 return button
})
function updateDots(n){
 if(n===selected)return
 selected=n
 if(nearGallery)warm(n)
 $('.show').classList.toggle('light',bright.has(names[n]))
 $('.show').classList.toggle('daylight',daylight.has(names[n]))
 // Preserve warm sand and pale linen, with more backing for ink on darker stone.
 const wash={Tidepool:.89,Porcelain:.8,Safari:.96,PiratesCove:.88,Workshop:.96,Marble:1,ToyBox:.95}
 scenery.style.setProperty('--wash',wash[names[n]]??1)
 $('#quip').textContent=cards[n].dataset.line
 cards.forEach((card,i)=>card.tabIndex=i===n?0:-1)
 const last=names.length-dots.length
 firstDot=Math.min(last,Math.max(0,Math.min(n-2,Math.max(firstDot,n-4))))
 dots.forEach((button,i)=>{
   const j=firstDot+i
   const edge=Math.min(firstDot?i:2,firstDot<last?6-i:2)
   button.style.setProperty('--size',[.45,.72,1][edge])
   button.setAttribute('aria-label',labels[names[j]]||names[j])
   button.setAttribute('aria-current',String(j===n))
   button.tabIndex=j===n?0:-1
   if(j===n && $(".dots").contains(document.activeElement))button.focus({preventScroll:true})
 })
}
gallery.onkeydown=e=>{
 const pos=tween?Math.round(target):selected
 const next={ArrowRight:pos+1,ArrowLeft:pos-1,Home:0,End:names.length-1}
 if(Object.hasOwn(next,e.key)){e.preventDefault();centerTray(Math.min(names.length-1,Math.max(0,next[e.key])))}
}
window.addEventListener('wheel',stopScrub,{passive:true})
window.addEventListener('pointerdown',stopScrub,{passive:true})
reduce.addEventListener('change',stopScrub)
const key=$('#mirror'),beads=pair.map(el=>el.querySelector('.bead'))
let mirrored=false,swipe=0,passed=false,manual=false
let pendingPress
key.onclick=()=>{
 if(mirrored||key.disabled)return
 manual=true
 if(swipe<1){
   $(".pair").classList.add("slide")
   swipe=1
   placeBeads()
   key.disabled=true
   pendingPress=setTimeout(()=>{$(".pair").classList.remove("slide");key.disabled=false;flip(false)},reducedMotion.matches?0:330)
 }else flip(false)
}
function resetDemo(){
 clearTimeout(pendingPress)
 key.disabled=false
 manual=false
 passed=mirrored
 $('.pair').classList.remove('slide')
}
function flip(demo){
 const before=beads.map(el=>el.getBoundingClientRect())
 mirrored=!mirrored
 $('#demoStatus').textContent=mirrored?'Both rings filled!':'One bead left.'
 $('.pair').classList.toggle('solved',mirrored)
 key.setAttribute('aria-pressed',mirrored)
 placeBeads()
 if(reducedMotion.matches)return
 if(demo){
   const down={translate:'0 .4em',boxShadow:'0 .08em #263c67,0 .2em .4em #14265234'}
   key.getAnimations().forEach(a=>a.cancel())
   key.animate([{translate:'0 0'}, {...down,offset:.31}, {...down,offset:.48}, {translate:'0 0'}],{duration:340,easing:'ease-in-out'})
 }
 beads.forEach((el,i)=>{
   const r=el.getBoundingClientRect(), dx=before[i].left-r.left,dy=before[i].top-r.top
   if(Math.abs(dx)<2)return
   el.getAnimations().forEach(a=>a.cancel())
   el.animate([{translate:dx+'px '+dy+'px'},{translate:dx/2+'px '+(dy/2-(i?-1:1)*r.width*.74)+'px',scale:1.22},{translate:'0px 0px'}],{duration:480,delay:demo?90:0,fill:'backwards',easing:'cubic-bezier(.25,.75,.3,1)'})
 })
}
function placeBeads(){
 beads.forEach((bead,i)=>{
 const swap=mirrored&&i
 const parent=pair[swap?1-i:i]
 if(bead.parentNode!==parent)parent.append(bead)
 bead.style.left=19.3+61.4*(swap?1-swipe:swipe)+'%'
 bead.style.width=(i?(swap?15:21):21-swipe*6)+'%'

 })
}
track.addEventListener('scroll',update,{passive:true})
const orbit=document.querySelectorAll('.orbit img')
function render(){
 const h=innerHeight,w=innerWidth
 const progress=s=>{let r=$(s).getBoundingClientRect();return clamp(-r.top/Math.max(1,r.height-h))}
 const enter=s=>clamp(1-$(s).getBoundingClientRect().top/h)
 const simple=reduce.matches
 const p=simple?0:clamp(scrollY/$('.hero').offsetHeight)
 const flight=simple?0:enter('#how')
 $('.scroll').style.opacity=1-clamp(scrollY/75)
 $('.stage').style.opacity=1-ease(clamp((flight-.91)/.09))
 const distance=reducedMotion.matches?0:clamp(($('#maker').getBoundingClientRect().bottom-h)/Math.min(h,$('#maker').offsetHeight))
 orbit.forEach((im,i)=>im.style.transform='translateY('+(distance*[-265,-110,-140,235,185,125][i])+'%) rotate('+distance*390+'deg)')
 $('.stage').style.transform='translateY('+p*26+'%) rotate('+p*33+'deg)'
 $('.loose').style.transform='translate('+p*120+'%,'+p*55+'%) scale('+(1+p*1.7)+')'
 $('.halo').style.rotate=-p*175+'deg'
 const fly=simple?0:ease(clamp((p-.24)*1.6))
 $('.stage .board').style.rotate=fly*-32+'deg'
 $('.stage .board').querySelectorAll('img:not(.base)').forEach((piece,j)=>{
   piece.style.translate=(parseFloat(piece.style.left)-50)*fly*8+'% '+(-2+(parseFloat(piece.style.top)-50)*fly*8)+'%'
   piece.style.rotate=fly*(j%2?-1:1)*65+'deg'
 })
 const phase=reducedMotion.matches?0:simple?clamp(1.15-$('.pair').getBoundingClientRect().top/h-$('.pair').offsetHeight/(2*h)):progress('#how')
 const a=simple?1:ease(clamp(enter('#how')*1.45)),b=ease(clamp((phase-.1)*2.8))
 const how=$('#how').getBoundingClientRect()
 if((manual||key.disabled)&&(how.top>=h-1||scrollY<=0)){
   resetDemo()
 }else if(manual&&how.bottom<=0){
   resetDemo()
 }
 pair.forEach((el,i)=>{
   const t=(1-a)*(i?1:-1)
   el.style.transform='translateX('+t*130+'%)'
 })
 if(!manual){
   if(phase<.47&&passed){
     passed=false
     if(mirrored)flip(true)
   }
   if(b!==swipe){
     swipe=b
     placeBeads()
     $('#demoStatus').textContent=b===1?'One bead left.':'Fill both rings.'
   }
   if(!passed&&phase>=.55){
     passed=true
     if(!mirrored)flip(true)
   }
 }
 const f=simple?1:ease(clamp(enter('#film')*1.35))
 $('#film').style.clipPath='circle('+(12+f*75)+'% at 50% 50%)'
 $('video').style.transform='scale('+(0.72+f*.28)+') rotate('+(1-f)*-7+'deg)'

 const x=progress('#themes'), index=simple?Math.min(23,Math.max(0,(track.scrollLeft+track.clientWidth/2-track.firstChild.offsetLeft-track.firstChild.offsetWidth/2)/(track.children[1].offsetLeft-track.firstChild.offsetLeft))):23*x
 const size=track.firstChild.offsetWidth
 const entrance=simple?1:ease(clamp(enter('#themes')*1.14))
 backdrop(simple?Math.round(index):index)
 $('.show').style.clipPath=simple?'none':'ellipse('+(35+entrance*70)+'% '+(10+entrance*100)+'% at 50% 52%)'
 const n=Math.round(index)
 updateDots(n)
 cards.forEach((card,i)=>{
   const d=i-index,dist=Math.abs(d),side=Math.sign(d)
   card.lastElementChild.style.opacity=simple?1:clamp(2.35-dist)
   if(simple){card.style.cssText='';return}
   if(dist>3.8){card.style.visibility='hidden';return}
   const arc=Math.min(dist,2.4),focus=Math.min(dist,1)
   const travel=size*d*(1.05-.075*arc)
   card.style.visibility='visible'
   card.style.transform='perspective(1100px) translate3d('+travel+'px,'+(arc*arc*5+(1-entrance)*78)+'%,0) rotateZ('+(d*7+(1-entrance)*-32)+'deg) rotateY('+(-side*focus*24)+'deg) scale('+(1-.16*focus-.4*(1-entrance))+')'
 })
 const bar=document.querySelector('meta[name="theme-color"]')
 const colour=scrollY<$('.hero').offsetHeight-5?'#ffdf66':$('#film').getBoundingClientRect().top>0?'#fffaf0':gallery.getBoundingClientRect().top>0?'#101d45':$('#daily').getBoundingClientRect().top>0?(bright.has(names[n])?'#fffaf0':'#101d45'):$('#maker').getBoundingClientRect().top>0?'#101d45':'#f9f1ff'
 if(bar.content!==colour)bar.content=colour

}
let frame
function update(){if(!frame)frame=requestAnimationFrame(()=>{frame=0;render()})}
addEventListener('scroll',update,{passive:true});addEventListener('resize',update);reduce.addEventListener('change',update);reducedMotion.addEventListener('change',update);document.fonts.ready.then(update);render()

// A horizontal drag sets the same fractional theme position as page scrolling.
let pull=null
function centerTray(index){
 if(index<0)return
 if(reduce.matches){
   const card=cards[index]
   track.scrollTo({left:card.offsetLeft+(card.offsetWidth-track.clientWidth)/2,behavior:reducedMotion.matches?'instant':'smooth'})
 }else aim(index)
}
cards.forEach((card,i)=>{
 card.setAttribute('role','button')
 card.tabIndex=i===selected?0:-1
 card.setAttribute('aria-label','Centre '+(labels[names[i]]||names[i]))
 card.onclick=e=>{if(e.detail===0)centerTray(i)}
 card.onkeydown=e=>{
   if(e.key==='Enter'||e.key===' '){e.preventDefault();centerTray(i)}
 }
})
track.ondragstart=e=>e.preventDefault()
track.onpointerdown=e=>{
 if(!e.isPrimary||e.button!==0)return
 const range=gallery.offsetHeight-innerHeight
 const step=reduce.matches?cards[1].offsetLeft-cards[0].offsetLeft:cards[0].offsetWidth
 const start=reduce.matches?track.scrollLeft/step:23*clamp(-gallery.getBoundingClientRect().top/range)
 pull={card:cards.indexOf(e.target.closest("figure")),id:e.pointerId,x:e.clientX,y:e.clientY,last:e.clientX,time:e.timeStamp,speed:0,step,start,value:start,active:false}
 track.setPointerCapture(e.pointerId)
}
track.onpointermove=e=>{
 const d=pull
 if(!d||e.pointerId!==d.id)return
 const delta=d.x-e.clientX
 if(!d.active){
   if(Math.max(Math.abs(delta),Math.abs(e.clientY-d.y))<7)return
   if(Math.abs(delta)<Math.abs(e.clientY-d.y)){pull=null;return}
   d.active=true
   track.classList.add('pulling')
 }
 const dt=Math.max(1,e.timeStamp-d.time)
 d.speed=.65*(d.last-e.clientX)/dt+.35*d.speed
 d.time=e.timeStamp
 d.last=e.clientX
 d.value=Math.max(0,Math.min(23,d.start+delta/d.step))
 if(reduce.matches)track.scrollLeft=d.value*d.step
 else scrollToTheme(d.value)
}
function endPull(e){
 const d=pull
 if(!d||e.pointerId!==d.id)return
 pull=null
 track.classList.remove('pulling')
 if(!d.active){
   if(e.type==='pointerup'&&Math.hypot(e.clientX-d.x,e.clientY-d.y)<8)centerTray(d.card)
   return
 }
 const flick=e.type==='pointerup'&&e.timeStamp-d.time<90?Math.max(-.45,Math.min(.45,d.speed*150/d.step)):0
 const end=Math.max(0,Math.min(23,Math.round(d.value+flick)))
 if(reduce.matches)track.scrollLeft=end*d.step
 else aim(end)
}
track.onpointerup=track.onpointercancel=track.onlostpointercapture=endPull
function scrollToTheme(value){
 const y=gallery.getBoundingClientRect().top+scrollY+value/23*(gallery.offsetHeight-innerHeight)
 window.scrollTo({top:y,behavior:'instant'})
}

const menu=$('#menu')
function setMenu(open){menu.setAttribute('aria-expanded',String(open))}
menu.onclick=()=>setMenu(menu.getAttribute('aria-expanded')!=='true')
document.addEventListener('click',e=>{if(!menu.contains(e.target))setMenu(false)})
document.addEventListener('focusin',e=>{if(!e.target.closest('header'))setMenu(false)})
document.addEventListener('keydown',e=>{
 if(e.key==='Escape'&&menu.getAttribute('aria-expanded')==='true'){setMenu(false);menu.focus()}
})
const film=$('video')
$('#watch').onclick=()=>{film.play().catch(()=>film.focus({preventScroll:true}))}
new IntersectionObserver(([entry])=>{
 if(entry.isIntersecting||film.paused||document.pictureInPictureElement===film||document.fullscreenElement)return
 film.pause()
}).observe(film)
reducedMotion.addEventListener('change',()=>{
 resetDemo()
 render()
})
