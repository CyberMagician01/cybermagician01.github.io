const $ = selector => document.querySelector(selector)
const theme = document.documentElement.dataset
$('#theme').onclick = () => {
  theme.theme = theme.theme === 'dark' ? 'light' : 'dark'
  localStorage.setItem('theme', theme.theme)
  landscape()
}
for (const button of document.querySelectorAll('[data-filter]')) {
  button.onclick = () => {
    for (const tab of document.querySelectorAll('[data-filter]')) tab.setAttribute('aria-pressed', tab === button)
    for (const item of document.querySelectorAll('.project')) {
      item.hidden = button.dataset.filter !== 'all' && item.dataset.topic !== button.dataset.filter
    }
  }
}

// Draw in logical units on a double-resolution canvas.
function drawing(selector) {
  const ctx = $(selector + ' canvas').getContext('2d')
  ctx.setTransform(2,0,0,2,0,0)
  return ctx
}
function line(c, points, color, width=1) {
  c.beginPath()
  for (const [x,y] of points) c.lineTo(x,y)
  c.strokeStyle = color
  c.lineWidth = width
  c.stroke()
}
function oval(c,x,y,rx,ry,color,angle=0) {
  c.beginPath()
  c.ellipse(x,y,rx,ry,angle,0,Math.PI*2)
  c.fillStyle=color
  c.fill()
}

function landscape() {
  const c=drawing('figure')
  c.clearRect(0,0,600,460)
  const dark=theme.theme==='dark'
  const ink=dark?'#ccd4d7':'#475159'
  const orange='#ff6025'
  // A sampled height field behind the quadruped.
  for(let z=0;z<55;z++) {
    for(let i=0;i<144;i++) {
      const x=11+i*4+Math.sin(z*.35+i*.2)*2
      const crest=70+38*Math.sin(i*.058+.7)+28*Math.cos(i*.102)-25*Math.cos(i*.03)
      const y=207+z*2.5-crest*Math.exp(-((z-13)**2)/340)+8*Math.sin(i*.17+z*.25)
      c.globalAlpha=Math.sin(Math.PI*i/144)*.59*(1-z/59)
      oval(c,x,y,1,1,ink)
    }
  }
  c.save()
  c.translate(300,354)
  c.scale(1,.31)
  c.rotate(.58)
  for(let i=-12;i<=12;i++) {
    c.globalAlpha=.14*(1-Math.abs(i)/13)
    const end=Math.sqrt(310**2-(i*25)**2)
    line(c,[[i*25,-end],[i*25,end]],ink,1.6)
    line(c,[[-end,i*25],[end,i*25]],ink,1.6)
  }
  c.restore()
  c.strokeStyle=orange
  for(const r of [54,105,159,209]) {
    c.globalAlpha=.78-r/385
    c.beginPath()
    c.ellipse(378,121,r,r*.25,0,0,Math.PI*2)
    c.lineWidth=1.2
    c.stroke()
  }
  c.globalAlpha=1
  for(const [x,y] of [[26,28],[574,28],[26,430],[574,430]]) {
    line(c,[[x-6,y],[x+6,y]],ink)
    line(c,[[x,y-6],[x,y+6]],ink)
  }
  line(c,[[378,110],[322,48],[257,48]],orange,1.2)
  oval(c,378,110,3.5,3.5,orange)
  c.font='bold 12px Consolas,monospace'
  c.fillStyle=ink
  c.fillText('LiDAR',260,40)
}
landscape()

// Project illustrations.
const map=drawing('.map')
for(let i=-48;i<49;i++) {
  for(let j=-39;j<40;j++) {
    const x=192+i*4.3+j*2.5
    const ridge=34*Math.sin(i/12)+22*Math.sin(j/10+i/6)+8*Math.sin(j/5)
    const y=94+j*2-i*.7-ridge
    oval(map,x,y,1,1,ridge>20?'#ff9261':ridge>1?'#f7e0ab':'#83b6b8')
  }
}
const bee=(c,x,y,size,angle)=>{
  c.save()
  c.translate(x,y)
  c.rotate(angle)
  c.scale(size,size)
  const black='#25201b'
  for(const d of [-1,1]){
    line(c,[[4*d,-12],[6*d,-23],[13*d,-29]],black,1.6)
    for(let i=-1;i<2;i++) line(c,[[0,0],[15*d,6*i],[20*d,13*i]],black,2)
  }
  oval(c,0,8,10,18,black)
  for(const k of [3,11,19]) oval(c,0,k,10-(k===19?2:0),2.4,'#f5a624')
  oval(c,0,-12,8,8,black)
  oval(c,0,-3,10,10,black)
  for(const d of [-1,1]) {
    oval(c,17*d,2,15,7,'#fffdf2df',d*.35)
    c.strokeStyle='#767167'
    c.lineWidth=1
    c.stroke()
  }
  c.restore()
}
const swarm=drawing('.bees')
for (const [x,y,a,id] of [[54,120,-1,3],[191,75,.7,8],[318,133,.25,5],[75,5,.6,2],[315,5,1.6,7],[185,188,-1,9]]) {
  bee(swarm,x,y,1.07,a)
  swarm.strokeStyle='#965122'
  swarm.strokeRect(x-37,y-36,74,72)
  swarm.fillStyle='#783912'
  swarm.font='bold 11px monospace'
  swarm.fillText('ID 0'+id,x-37,y-41)
}
const pose=drawing('.pose')
bee(pose,195,90,2.6,.97)
line(pose,[[237,61],[144,125]],'#ff5318',3)
for(const [x,y,label] of [[237,61,'HEAD'],[144,125,'TAIL']]) {
  oval(pose,x,y,8,8,'#fff')
  oval(pose,x,y,5,5,'#ff5318')
  pose.font='bold 13px monospace'
  pose.fillStyle='#252724'
  pose.fillText(label,x+12,y)
}
const store=drawing('.warehouse')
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
    store.strokeStyle='#395778'
    store.stroke()
  })
}
for(let i=-9;i<10;i++) {
  for(const d of [-1,1]) line(store,[[0,30*i],[390,30*i+d*195]],'#b0c4de')
}
for(let i=0;i<9;i++) for(let j=0;j<7;j++) {
  const x=140+(i-j)*29,y=-17+(i+j)*14.5
  if(i===4||i===5||j===3) continue
  for(let n=0;n<1+(i+j*2)%3;n++) box(x,y-n*24,24,['#f7fafb','#98b4d5','#6283a8'])
}
box(198,99,13,['#ff945d','#f45824','#bc421b'])
box(140,128,13,['#ff945d','#f45824','#bc421b'])
const tracks=drawing('.tracks')
for(let k=0;k<4;k++){
  const color=['#ff7748','#b0c6ff','#e9e29d','#70cdb8'][k]
  const points=[]
  for(let x=0;x<=395;x+=3) {
    const y=90+52*Math.cos(x/61+k*1.4)+18*Math.sin(x/33+k)
    points.push([x,y])
    if(x%45===0) oval(tracks,x,y,4,4,color)
  }
  line(tracks,points,color,2)
}
const data=drawing('.data')
for(let k=0;k<6;k++){
  const angle=Math.PI*k/3
  const x=195+86*Math.cos(angle),y=90+64*Math.sin(angle)
  oval(data,x,y,24,19,'#202629')
  oval(data,x,y,21,16,'#fff3df')
  oval(data,x,y,9,7,'#fd6931')
  data.beginPath()
  data.ellipse(195,90,86,64,0,angle+.31,angle+.74)
  data.strokeStyle='#202629'
  data.lineWidth=2
  data.stroke()
}
bee(data,195,90,1.3,.45)
