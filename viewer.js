import * as T from './assets/three.js'
import {quadruped,honeybee} from './models.js'

const canvas=document.querySelector('#model')
const stage=document.querySelector('.stage')
const poster=document.querySelector('#poster')
const scan=document.querySelector('#scan')
const tag=document.querySelector('.tag')
const reduced=matchMedia('(prefers-reduced-motion: reduce)')
let current='quadruped'
let viewer
function fallback(){
  stage.classList.remove('ready')
  stage.classList.add('flat')
  poster.src='assets/'+current+'.webp'
  poster.alt=current==='bee'?'Honeybee with translucent wings':'Silver robotic quadruped'
}
for(const btn of stage.querySelectorAll('[data-model]')){
  btn.onclick=()=>{
    if(btn.dataset.model===current) return
    current=btn.dataset.model
    for(const option of stage.querySelectorAll('[data-model]'))option.setAttribute('aria-pressed',option===btn)
    if(viewer) viewer.select()
    else fallback()
  }
}

// Large softboxes reflected by the satin shell and dark glass.
function studio(){
  const sky=document.createElement('canvas')
  sky.width=512
  sky.height=256
  const c=sky.getContext('2d')
  const skyColor=c.createLinearGradient(0,0,0,256)
  for(const [stop,color] of [[0,'#e2f2ff'],[.4,'#c4e4ff'],[.51,'#35435c'],[.56,'#bacadf'],[1,'#edf7ff']])skyColor.addColorStop(stop,color)
  c.fillStyle=skyColor
  c.fillRect(0,0,512,256)
  c.fillStyle='#ffffff'
  c.fillRect(34,48,110,62)
  c.fillRect(175,12,153,38)
  c.fillRect(342,66,57,62)
  c.fillRect(408,66,35,62)
  c.fillStyle='#293345'
  c.fillRect(225,70,75,86)
  const map=new T.CanvasTexture(sky)
  map.mapping=T.EquirectangularReflectionMapping
  map.colorSpace=T.SRGBColorSpace
  return map
}

function shadow(root,bee){
  const sheet=document.createElement('canvas')
  sheet.width=512
  sheet.height=512
  const c=sheet.getContext('2d')
  function blob(x,z,w,h,a){
    c.save()
    c.translate(256+x*100,256+z*100)
    c.scale(w,h)
    const grad=c.createRadialGradient(0,0,0,0,0,1)
    grad.addColorStop(0,'rgba(20,65,120,'+a+')')
    grad.addColorStop(1,'rgba(34,96,151,0)')
    c.fillStyle=grad
    c.fillRect(-1,-1,2,2)
    c.restore()
  }
  blob(0,0,bee?145:225,154,bee?.21:.27)
  if(!bee)for(const s of [-1,1])for(const x of [-1.154,1.154]){
    blob(x-.09*s,.66*s,53,29,.34)
    blob(x-.09*s,.66*s,18,15,.8)
  }
  const mat=new T.MeshBasicMaterial({map:new T.CanvasTexture(sheet),transparent:true,depthWrite:false})
  const plane=new T.Mesh(new T.PlaneGeometry(5.12,5.12),mat)
  plane.rotation.x=-Math.PI/2
  root.add(plane)
  return plane
}

// Sample triangles by area so fine details and broad panels have the same dot density.
function pointCloud(mesh,material){
  const coords=mesh.geometry.attributes.position
  const points=[]
  const a=new T.Vector3(),u=a.clone(),v=a.clone(),cross=a.clone()
  for(let i=0;i<coords.count;i+=3){
    a.fromBufferAttribute(coords,i)
    u.fromBufferAttribute(coords,i+1).sub(a)
    v.fromBufferAttribute(coords,i+2).sub(a)
    const n=Math.floor(cross.crossVectors(u,v).length()*480+Math.random())
    for(let k=0;k<n;k++){
      const p=Math.sqrt(Math.random()),q=p*Math.random()
      points.push(a.x+u.x*(p-q)+v.x*q,a.y+u.y*(p-q)+v.y*q,a.z+u.z*(p-q)+v.z*q)
    }
  }
  const geo=new T.BufferGeometry()
  geo.setAttribute('position',new T.Float32BufferAttribute(points,3))
  return new T.Points(geo,material)
}
function makeViewer(){
  const gl=canvas.getContext('webgl2',{alpha:true,antialias:true,powerPreference:'low-power'})
  if(!gl) return
  const render=new T.WebGLRenderer({canvas,context:gl,alpha:true,antialias:true})
  const scene=new T.Scene()
  scene.environment=studio()
  scene.environmentIntensity=.82
  scene.add(new T.HemisphereLight(0xddecff,0xaacbff,1.1))
  function light(x,y,z,color,intensity){
    const lamp=new T.DirectionalLight(color,intensity)
    lamp.position.set(x,y,z)
    scene.add(lamp)
  }
  light(-3,6,4,0xfffaff,2.05)
  light(3,2,-4,0x80dfff,3.2)
  light(-4,.3,-1,0x77baff,1)
  const camera=new T.PerspectiveCamera(20.6,4/3,.1,60)
  camera.position.set(0,4.13,10.3)
  camera.lookAt(0,1.17,0)
  camera.updateMatrixWorld()
  const turntable=new T.Group()
  scene.add(turntable)

  const plane={value:3.1}
  const night={value:0},sweep={value:0}
  const base=stage.querySelector('.base')
  const dots=new T.ShaderMaterial({
    uniforms:{plane,night,sweep,size:{value:2}},
    vertexShader:`
      uniform float size;
      varying vec3 world;
      void main(){
        world=(modelMatrix*vec4(position,1.)).xyz;
        gl_Position=projectionMatrix*viewMatrix*vec4(world,1.);
        gl_PointSize=size*11./gl_Position.w;
      }`,
    fragmentShader:`
      uniform float plane,night,sweep;
      varying vec3 world;
      void main(){
        if(world.y<plane) discard;
        float a=1.-smoothstep(.28,.5,distance(gl_PointCoord,vec2(.5)));
        float f=clamp(world.z*.37+.45,0.,1.);
        vec3 low=mix(vec3(.09,.72,1.),vec3(.1,.66,1.),night);
        vec3 high=mix(vec3(.0,.18,.49),vec3(.42,1.,1.),night);
        vec3 col=mix(low,high,f);
        col=mix(vec3(.05,.93,1.),col,smoothstep(.0,.12,world.y-plane));
        float pulse=1.-smoothstep(.0,.085,abs(world.y-sweep));
        col=mix(col,vec3(.03,.92,1.),pulse);
        gl_FragColor=vec4(col,(.13+.62*f+.14*night+.26*pulse)*a);
      }`,transparent:true,depthWrite:false
  })
  const designs={}
  function prepare(builder,bee){
    const design=builder()
    const parts=[]
    design.root.traverse(obj=>{if(obj.isMesh)parts.push(obj)})
    design.parts=parts
    design.clouds=parts.map(part=>{
      part.material.onBeforeCompile=shader=>{
        shader.uniforms.plane=plane
        shader.vertexShader='varying float worldY;\n'+shader.vertexShader.replace('#include <project_vertex>',
          '#include <project_vertex>\nworldY=(modelMatrix*vec4(transformed,1.)).y;')
        shader.fragmentShader='varying float worldY; uniform float plane;\n'+shader.fragmentShader.replace('#include <opaque_fragment>',`
          if(worldY>plane) discard;
          outgoingLight+=vec3(0.,1.9,2.4)*(1.-smoothstep(0.,.075,plane-worldY));
          #include <opaque_fragment>`)
      }
      const cloud=pointCloud(part,dots)
      part.parent.add(cloud)
      return cloud
    })
    design.shadow=shadow(turntable,bee)
    turntable.add(design.root)
    return design
  }
  const marker=new T.Vector3()
  const restAngle=()=>current==='quadruped'?.60:.59
  let active,yaw=restAngle(),tilt=0,targetYaw=yaw,targetTilt=0,velocity=0,transition=1
  let drag=null,scanAmount=0,scanning=false,time=0,visible=true,frame=0,last=0
  const paused=()=>document.body.classList.contains('paused')
  function select(){
    const bee=current==='bee'
    stage.classList.toggle('bee-view',bee)
    if(active){
      active.root.visible=active.shadow.visible=false
      if(!reduced.matches&&!paused()) transition=0
    }
    if(!designs[current])designs[current]=prepare(bee?honeybee:quadruped,bee)
    active=designs[current]
    active.root.visible=active.shadow.visible=true
    tag.lastElementChild.textContent=bee?'Compound eye':'LiDAR'
    canvas.setAttribute('aria-label','3D '+(bee?'honeybee':'quadruped')+'. Drag or use the arrow keys to rotate. Press Home to reset.')
    targetYaw=yaw=restAngle()
    targetTilt=tilt=velocity=0
    wake()
  }
  function dimensions(){
    const w=canvas.clientWidth
    const density=Math.min(devicePixelRatio,2,1360/w)
    render.setPixelRatio(density)
    render.setSize(w,w*.75,false)
    dots.uniforms.size.value=Math.max(1.4,w*density/410)
    wake()
  }
  function wake(){
    if(visible&&active&&!frame) frame=requestAnimationFrame(draw)
  }
  function draw(stamp){
    frame=0
    const dt=Math.max(0,Math.min(.05,(stamp-last)/1000))
    last=stamp
    const moving=!paused()
    if(moving)time+=dt
    const ease=(!moving||reduced.matches)?1:1-Math.exp(-dt*15)
    if(!drag&&moving){
      targetYaw+=velocity*dt
      velocity*=Math.exp(-dt*5)
    }
    yaw+=(targetYaw-yaw)*ease
    tilt+=(targetTilt-tilt)*ease
    transition=moving?Math.min(1,transition+dt*1.8):1
    const remaining=(1-transition)**3
    turntable.rotation.set(tilt,yaw+.06*Math.sin(time*.78)-remaining*.95,0,'XYZ')
    turntable.scale.setScalar(1-remaining*.23)
    base.style.transform='translate(-50%,-50%) scaleY('+(.275+tilt*.54)+')'
    sweep.value=2.9-(time*.72)%3.3
    active.animate(time)
    const to=Number(scanning)
    scanAmount=moving&&!reduced.matches?scanAmount+Math.sign(to-scanAmount)*Math.min(Math.abs(to-scanAmount),dt*.96):to
    const reveal=transition<1 && !scanning && !reduced.matches ? (1-transition)**1.5 : 0
    const cloudFraction=Math.max(reveal,scanAmount)
    plane.value=3.1-cloudFraction*3.4
    night.value=Number(document.documentElement.dataset.theme==='dark')
    for(const part of active.parts)part.visible=cloudFraction<1
    for(const cloud of active.clouds)cloud.visible=cloudFraction>0
    render.render(scene,camera)
    marker.copy(active.landmark).applyMatrix4(active.focus.matrixWorld).project(camera)
    tag.style.left=(marker.x+1)*50+'%'
    tag.style.top=(1-marker.y)*50+'%'
    tag.hidden=!!drag || Math.cos(yaw-restAngle())<.76 || marker.y>.70 || marker.x<-.47 || Math.abs(tilt)>.17 || transition<.8
    stage.classList.add('ready')
    if(moving)wake()
  }
  scan.onclick=()=>{
    scanning=!scanning
    scan.setAttribute('aria-pressed',scanning)
    stage.classList.toggle('scanning',scanning)
    wake()
  }
  canvas.onpointerdown=e=>{
    if(!e.isPrimary||e.button!==0)return
    canvas.setPointerCapture(e.pointerId)
    drag={x:e.clientX,y:e.clientY,last:e.timeStamp}
    velocity=0
    wake()
  }
  canvas.onpointermove=e=>{
    if(!drag||!e.isPrimary) return
    const dx=(e.clientX-drag.x)*6/canvas.clientWidth
    targetYaw+=dx
    if(e.pointerType!=='touch')targetTilt=Math.max(-.22,Math.min(.17,targetTilt+(e.clientY-drag.y)*2/canvas.clientHeight))
    velocity=Math.max(-3,Math.min(3,dx*1000/Math.max(12,e.timeStamp-drag.last)))
    drag={x:e.clientX,y:e.clientY,last:e.timeStamp}
    wake()
  }
  canvas.onlostpointercapture=e=>{
    if(!drag)return
    if(e.timeStamp-drag.last>90 || paused() || reduced.matches)velocity=0
    drag=null
    wake()
  }
  canvas.onkeydown=e=>{
    if(!['ArrowLeft','ArrowRight','ArrowUp','ArrowDown','Home'].includes(e.key))return
    e.preventDefault()
    velocity=0
    if(e.key==='ArrowLeft')targetYaw-=.24
    if(e.key==='ArrowRight')targetYaw+=.24
    if(e.key==='ArrowUp')targetTilt=Math.max(-.22,targetTilt-.1)
    if(e.key==='ArrowDown')targetTilt=Math.min(.17,targetTilt+.1)
    if(e.key==='Home'){targetYaw=restAngle();targetTilt=0}
    wake()
  }
  canvas.addEventListener('dblclick',()=>{velocity=targetTilt=0;targetYaw=restAngle();wake()})
  new ResizeObserver(dimensions).observe(canvas)
  new IntersectionObserver(entries=>{
    visible=entries[0].isIntersecting
    if(visible)wake()
  }).observe(stage)
  document.addEventListener('settingschange',wake)
  canvas.addEventListener('webglcontextlost',()=>{visible=false;viewer=null;fallback()})
  dimensions()
  select()
  return {select}
}
try { viewer=makeViewer() } catch(error) { console.error(error) }
if(!viewer) fallback()
