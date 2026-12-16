const $ = selector => document.querySelector(selector)
const all = selector => document.querySelectorAll(selector)
const theme = document.documentElement.dataset
const motion = $('#motion')
const reduced = matchMedia('(prefers-reduced-motion: reduce)')
const paused = () => document.body.classList.contains('paused')
const changed = () => document.dispatchEvent(new Event('settingschange'))
function setPause(value){
  document.body.classList.toggle('paused',value)
  motion.title = value ? 'Play animation' : 'Pause animation'
  motion.setAttribute('aria-label',motion.title)
  changed()
}
motion.onclick = () => setPause(!paused())
reduced.onchange = () => setPause(reduced.matches)
setPause(reduced.matches)
$('#theme').onclick = () => {
  theme.theme = theme.theme === 'dark' ? 'light' : 'dark'
  try { localStorage.setItem('theme',theme.theme) } catch {}
  changed()
}

// Project cards move toward the pointer without shifting their text or link targets.
const cards=all('.project')
function enter(card,index){
  if(reduced.matches || paused())return
  card.animate([{opacity:0,transform:'translateY(24px)'},{opacity:1,transform:'translateY(0)'}],
    {duration:520,delay:index*58,fill:'backwards',easing:'cubic-bezier(.16,.75,.28,1)'})
}
const reveal=new IntersectionObserver(entries=>{
  let index=0
  for(const e of entries){
    if(!e.isIntersecting)continue
    reveal.unobserve(e.target)
    enter(e.target,index++)
  }
},{rootMargin:'0px 0px 40px 0px'})
for(const card of cards){
  reveal.observe(card)
  card.onpointermove=e=>{
    if(e.pointerType==='touch'||paused())return
    const rect=card.getBoundingClientRect()
    card.style.setProperty('--px',((e.clientX-rect.left)/rect.width-.5)*5+'%')
    card.style.setProperty('--py',((e.clientY-rect.top)/rect.height-.5)*7+'%')
  }
}
for(const button of all('[data-filter]')){
  button.onclick=()=>{
    if(button.getAttribute('aria-pressed')==='true')return
    for(const tab of all('[data-filter]'))tab.setAttribute('aria-pressed',tab===button)
    let index=0
    for(const card of cards){
      reveal.unobserve(card)
      card.hidden=button.dataset.filter!=='all' && card.dataset.topic!==button.dataset.filter
      if(!card.hidden)enter(card,index++)
    }
  }
}

function line(c,points,color,width=1){
  c.beginPath()
  for(const [x,y] of points)c.lineTo(x,y)
  c.strokeStyle=color
  c.lineWidth=width
  c.stroke()
}
function oval(c,x,y,rx,ry,color,angle=0){
  c.beginPath()
  c.ellipse(x,y,rx,ry,angle,0,Math.PI*2)
  c.fillStyle=color
  c.fill()
}

// A shallow point cloud spans the horizon. The mouse bends nearby samples.
const terrain=$('#terrain')
const c=terrain.getContext('2d')
let width,height,visible=false,frame=0,last=0,t=0
let px=-1000,py=-1000
const hero=$('.hero')
hero.addEventListener('pointermove',e=>{
  const bounds=hero.getBoundingClientRect()
  px=e.clientX-bounds.x
  py=e.clientY-bounds.y
})
hero.onpointerleave=()=>{px=py=-1000}
function wake(){if(visible&&!frame)frame=requestAnimationFrame(renderTerrain)}
function renderTerrain(now){
  frame=0
  if(!paused() && now-last<40){wake();return}
  if(!paused())t+=Math.min(60,now-last)/1000
  last=now
  const mobile=width<761, dark=theme.theme==='dark'
  c.clearRect(0,0,width,height)
  const ink=dark?'#6bd9ff':'#148eff'
  c.fillStyle=ink
  for(let i=0;i<56;i++){
    const x=(i*.618033%1)*width
    const y=(.14+((i*.413)%1)*.66)*height + 14*Math.sin(i+t*.5)
    if((!mobile && x<width*.47) || (mobile && y<height*.55))continue
    c.globalAlpha=.42+.23*Math.sin(t+i)
    const r=i%5===0?3.4:1
    c.fillRect(x-r,y,r*2,1)
    c.fillRect(x,y-r,1,r*2)
  }
  for(let i=0;i<width;i+=mobile?6:7){
    const u=i/width
    const a=Math.min(1,Math.abs(u-.71)*2.5)
    const peak=Math.sin(u*12+t*.5)+Math.cos(u*22-t*.38)*.51
    const right=u>.46||mobile
    const level=mobile?.77:right?.54:.941
    const amp=mobile?.025:right?.115:.021
    const ridge=height*(level+amp*peak)
    const fade=mobile?.6:right?Math.min(1,(u-.46)*8)*(.39+a):Math.max(0,1-u*2.2)*.6
    const dist=Math.hypot(px-i,py-ridge)
    const lift=dist<155 ? 27*(1-dist/155)**2 : 0
    for(let j=0;j<28;j++){
      const y=ridge + j*4.3 + Math.sin(u*21-j*.09+t*.62)*j*.88-lift
      c.globalAlpha=fade*(1-j/28)*.67
      c.fillRect(i+Math.sin(j/17)*9,y,j%3?1.25:1.9,1.4)
    }
  }
  if(!paused())wake()
}
new ResizeObserver(()=>{
  width=hero.clientWidth
  height=hero.clientHeight
  const dpr=Math.min(devicePixelRatio,1.5)
  terrain.width=width*dpr
  terrain.height=height*dpr
  c.setTransform(dpr,0,0,dpr,0,0)
  wake()
}).observe(hero)
new IntersectionObserver(entries=>{visible=entries[0].isIntersecting;wake()}).observe(hero)
document.addEventListener('settingschange',wake)

// Each project uses its own illustration, painted once at double resolution.
function drawing(selector,top,bottom){
  const ctx=$(selector+' canvas').getContext('2d')
  ctx.scale(2,2)
  const wash=ctx.createLinearGradient(0,0,445,230)
  wash.addColorStop(0,top)
  wash.addColorStop(1,bottom)
  ctx.fillStyle=wash
  ctx.fillRect(0,0,480,230)
  return ctx
}
const map=drawing('.map','#102c57','#096593')
for(let i=-80;i<80;i++){
  for(let j=-48;j<50;j++){
    const x=240+i*4+j*2.6
    const z=36*Math.sin(i*.079)+28*Math.sin(j*.11+i*.15)+10*Math.sin(j*.21)
    const y=123+j*2.5-i*.66-z
    oval(map,x,y,1.17,1.17,z>33?'#ecffff':z>3?'#56ecff':'#4da2e9')
  }
}
for(const [x,y] of [[84,110],[312,84],[405,134]]){
  line(map,[[x,y],[x,y-37]],'#fff9')
  oval(map,x,y,4,4,'#ddffff')
  oval(map,x,y,18,6,'#62fcff55')
  map.strokeStyle='#5ff6ff'
  map.stroke()
}
const swarm=drawing('.bees','#fef6dc','#ffd69d')
const bee=(ctx,x,y,size,angle)=>{
  ctx.save()
  ctx.translate(x,y)
  ctx.rotate(angle)
  ctx.scale(size,size)
  const black='#2c2421'
  ctx.lineCap='round'
  for(const d of [-1,1]){
    line(ctx,[[4*d,-12],[6*d,-23],[13*d,-29]],black,1.6)
    for(let i=-1;i<2;i++)line(ctx,[[0,0],[15*d,6*i],[20*d,13*i]],black,2)
  }
  oval(ctx,0,8,10,18,black)
  for(const k of [3,11,19])oval(ctx,0,k,10-(k===19?2:0),2.4,'#f5a624')
  oval(ctx,0,-12,8,8,black)
  oval(ctx,0,-3,10,10,'#b26c14')
  for(const d of [-1,1]){
    oval(ctx,17*d,2,15,7,'#fffef7ef',d*.35)
    ctx.strokeStyle='#8d7b64'
    ctx.lineWidth=.86
    ctx.stroke()
    line(ctx,[[4*d,0],[19*d,-1],[26*d,7]],'#c8aa7d',.65)
  }
  ctx.restore()
}
swarm.setLineDash([3,5])
swarm.beginPath()
swarm.moveTo(-10,210)
swarm.bezierCurveTo(120,170,205,-40,305,133)
swarm.bezierCurveTo(385,255,411,55,510,100)
swarm.strokeStyle='#ab6606'
swarm.lineWidth=1.6
swarm.stroke()
swarm.setLineDash([])
for(const [x,y,a,id] of [[77,158,-1,3],[230,76,.71,8],[382,149,.42,5],[68,-4,.6,2],[397,-17,1.6,7],[226,225,-1,9]]){
  bee(swarm,x,y,1.26,a)
  swarm.strokeStyle='#af7414'
  swarm.lineWidth=1
  swarm.strokeRect(x-45,y-41,90,82)
  swarm.fillStyle='#704208'
  swarm.font='bold 13px monospace'
  swarm.fillText('ID 0'+id,x-45,y-47)
}
const pose=drawing('.pose','#cffaf2','#82d8d5')
for(let x=0;x<480;x+=18)for(let y=0;y<230;y+=18)oval(pose,x,y,1,1,'#519b9b66')
bee(pose,240,116,3.38,.97)
line(pose,[[281,88],[175,160]],'#037ed9',3)
for(const [x,y,label] of [[281,88,'HEAD'],[175,160,'TAIL']]){
  oval(pose,x,y,9,9,'white')
  oval(pose,x,y,5,5,'#1668ff')
  pose.font='bold 14px monospace'
  const left=label==='HEAD'?x+58:x-95
  line(pose,[[x+(label==='HEAD'?8:-8),y],[left+10,y]],'#245597',1.6)
  pose.fillStyle='#123b66'
  pose.fillRect(left,y-13,55,26)
  pose.fillStyle='white'
  pose.fillText(label,left+11,y+5)
}
const store=drawing('.warehouse','#d4eaff','#a5c9ff')
store.scale(1.24,1.24)
function box(x,y,h,colors) {
  const top=[x,y-h-13],right=[x+26,y-h],front=[x,y-h+13],left=[x-26,y-h]
  const sides=[[top,right,front,left],[left,front,[x,y+13],[x-26,y]],[front,right,[x+26,y],[x,y+13]]]
  sides.forEach((shape,k)=>{
    store.beginPath()
    for(const [u,v] of shape) store.lineTo(u,v)
    store.closePath()
    store.fillStyle=colors[k]
    store.fill()
    store.lineWidth=1
    store.strokeStyle='#4673ae'
    store.stroke()
  })
}
for(let i=-9;i<10;i++) {
  for(const d of [-1,1]) line(store,[[0,30*i],[390,30*i+d*195]],'#84b7ea')
}
for(let i=0;i<9;i++) for(let j=0;j<7;j++) {
  const x=140+(i-j)*29,y=-17+(i+j)*14.5
  if(i===4||i===5||j===3) continue
  for(let n=0;n<1+(i+j*2)%3;n++) box(x,y-n*24,24,['#f7fafb','#91bded','#5087d0'])
}
box(198,99,13,['#ff945d','#f45824','#bc421b'])
box(140,128,13,['#ff945d','#f45824','#bc421b'])
const tracks=drawing('.tracks','#172752','#574093')
for(let k=0;k<5;k++){
  const color=['#ff955a','#77ceff','#e9e29d','#b2fee9','#bbb2ff'][k]
  const points=[]
  for(let x=0;x<=486;x+=3){
    const y=115+61*Math.cos(x/61+k*1.4)+22*Math.sin(x/33+k)
    points.push([x,y])
    if(x%45===0){
      oval(tracks,x,y,5,5,color)
      oval(tracks,x,y,10,10,color+'45')
    }
  }
  line(tracks,points,color,2)
}
const data=drawing('.data','#e5e4ff','#bdbdff')
for(let k=0;k<6;k++){
  const angle=Math.PI*k/3
  const x=240+112*Math.cos(angle),y=115+91*Math.sin(angle)
  oval(data,x,y,28,22,'#3d45a9')
  oval(data,x,y,25,19,'#fff')
  oval(data,x,y,11,8,'#7997ff')
  data.beginPath()
  data.ellipse(240,115,112,91,0,angle+.31,angle+.74)
  data.strokeStyle='#585ecc'
  data.lineWidth=2
  data.stroke()
}
bee(data,240,115,1.72,.45)
const trace=$('.trace').appendChild(document.createElement('canvas'))
trace.width=640
trace.height=260
const wave=trace.getContext('2d')
for(let k=0;k<20;k++){
  const path=[]
  for(let x=0;x<=640;x+=4){
    const y=130+Math.sin(.021*x+k*.18)*95*Math.sin(Math.PI*x/640)
    path.push([x,y])
  }
  line(wave,path,'#128bff72',1.8)
}
