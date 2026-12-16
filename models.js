import * as T from './assets/three.js'

const pi = Math.PI
const metal = (color, metalness=.45, roughness=.35) => new T.MeshStandardMaterial({color,metalness,roughness})
const ink=metal(0x111b2b,.48,.3), rubber=metal(0x111826,.08,.68)
const graphite=metal(0x2b3748,.67,.25), steel=metal(0x9eb4c9,.77,.24)
const shell=metal(0xe7f0f9,.34,.22), white=metal(0xf9fcff,.15,.25)
const blue=metal(0x007ae0,.45,.21), glass=metal(0x040e21,.43,.12)
const led=new T.MeshBasicMaterial({color:0x38e4ff})
const ice=new T.MeshBasicMaterial({color:0xb8fdff})
const sides=[-1,1]
function group(parent,x=0,y=0,z=0){
  const g=new T.Group()
  if(parent)parent.add(g)
  g.position.set(x,y,z)
  return g
}
function mesh(parent,geo,material,x=0,y=0,z=0){
  const m=new T.Mesh(geo,material)
  m.position.set(x,y,z)
  parent.add(m)
  return m
}
function block(g,m,x,y,z,w,h,d,r=.02){
  return mesh(g,new T.RoundedBoxGeometry(w,h,d,r<.04?1:3,r),m,x,y,z)
}
function ellipsoid(g,m,x,y,z,a,b,c){
  const o=mesh(g,new T.SphereGeometry(1,36,24),m,x,y,z)
  o.scale.set(a,b,c)
  return o
}
function disk(g,m,x,y,z,r,len,axis='z',segments=36){
  const d=mesh(g,new T.CylinderGeometry(r,r,len,segments),m,x,y,z)
  if(axis==='z') d.rotation.x=pi/2
  if(axis==='x') d.rotation.z=pi/2
  return d
}
function ring(g,m,x,y,z,r,t,axis='z'){
  const o=mesh(g,new T.TorusGeometry(r,t,8,56),m,x,y,z)
  if(axis==='x') o.rotation.y=pi/2
  if(axis==='y') o.rotation.x=pi/2
  return o
}
function curve(g,m,points,r){
  const path=new T.CatmullRomCurve3(points.map(p=>new T.Vector3(...p)))
  return mesh(g,new T.TubeGeometry(path,16,r,7,false),m)
}
function plate(g,m,outline,depth,z,edge=.018){
  const path=new T.Shape(outline.map(p=>new T.Vector2(...p)))
  const shape=new T.ExtrudeGeometry(path,{depth,bevelThickness:edge,bevelSize:edge,bevelSegments:3})
  return mesh(g,shape,m,0,0,z-depth/2)
}

// Combine fixed parts by material. The individual joints stay articulated.
function batch(root){
  const sets=new Map()
  root.updateWorldMatrix(true,true)
  const inv=root.matrixWorld.clone().invert()
  root.traverse(m=>{
    if(!m.isMesh) return
    const geo=m.geometry.index ? m.geometry.toNonIndexed() : m.geometry
    geo.applyMatrix4(new T.Matrix4().multiplyMatrices(inv,m.matrixWorld))
    if(!sets.has(m.material)) sets.set(m.material,[])
    sets.get(m.material).push(geo)
  })
  root.clear()
  for(const [mat,parts] of sets) mesh(root,T.mergeGeometries(parts),mat)
}
function actuator(g,x,y,z,r,s){
  disk(g,graphite,x,y,z,r,.115)
  disk(g,ink,x,y,z+s*.064,r*.87,.04)
  ring(g,steel,x,y,z+s*.088,r*.78,.008)
  disk(g,graphite,x,y,z+s*.086,r*.60,.025)
  disk(g,ink,x,y,z+s*.102,r*.46,.013)
  ring(g,led,x,y,z+s*.112,r*.38,r*.04)
  disk(g,steel,x,y,z+s*.115,r*.16,.01,'z',6)
  for(let j=0;j<6;j++){
    const a=pi*j/3
    disk(g,steel,x+r*.685*Math.sin(a),y+r*.685*Math.cos(a),z+s*.088,r*.037,.008,'z',6)
  }
}

function torso(g){
  block(g,ink,0,0,0,3.14,.61,1.035,.21)
  block(g,graphite,.06,-.23,0,2.83,.34,.92,.13)
  block(g,steel,.03,.194,0,3.12,.35,1.07,.15)
  block(g,shell,0,.24,0,3.22,.36,1.09,.165)
  block(g,white,.17,.379,0,2.14,.107,.82,.051)
  // Recessed stereo camera and visor.
  const face=group(g,-1.49,.02,0)
  face.rotation.z=-.10
  block(face,steel,-.018,0,0,.38,.585,.99,.15)
  block(face,ink,-.068,0,0,.36,.53,.938,.148)
  block(face,glass,-.13,.006,0,.27,.439,.905,.125)
  block(face,blue,-.266,.112,0,.018,.038,.65,.009)
  block(face,ice,-.277,.112,0,.009,.017,.61,.004)
  for (const s of sides){
    disk(face,graphite,-.266,-.034,.242*s,.096,.028,'x')
    ring(face,steel,-.283,-.034,.242*s,.078,.007,'x')
    disk(face,glass,-.284,-.034,.242*s,.065,.018,'x')
    disk(face,blue,-.294,-.034,.242*s,.033,.006,'x')
    disk(face,led,-.298,-.023,.25*s,.012,.005,'x')
    block(face,led,-.187,.077,s*.434,.12,.025,.02,.009)
  }
  block(face,graphite,-.272,-.047,0,.016,.088,.20,.008)
  block(face,ink,-.281,-.047,0,.01,.074,.185,.004)
  block(g,shell,-1.44,-.236,0,.453,.16,.96,.079)
  block(g,ink,-1.33,-.338,0,.44,.146,.77,.06)
  // Rotating scanner housing, side vents, end caps and rails.
  for(const [y,r,d,m] of [[.434,.315,.075,graphite],[.5,.257,.089,steel],[.59,.248,.15,glass],[.61,.252,.032,led],[.682,.27,.051,graphite],[.719,.249,.034,shell],[.74,.145,.01,steel]]){
    disk(g,m,-.875,y,0,r,d,'y',56)
  }
  for(let i=0;i<10;i++){
    block(g,ink,.35+.073*i,.437,0,.034,.013,.37,.006)
  }
  for (const s of sides){
    block(g,steel,.48,.436,s*.349,1.38,.064,.078,.03)
    block(g,graphite,0,-.012,s*.526,2.2,.319,.075,.037)
    block(g,ink,0,-.018,s*.565,1.68,.24,.041,.019)
    block(g,shell,-.265,.014,s*.585,.83,.186,.064,.028)
    block(g,blue,-.21,-.113,s*.585,1,.03,.02,.009)
    for(let k=0;k<3;k++)block(g,blue,-.48+k*.09,.014,s*.62,.049,.118,.012,.004).rotation.z=-.42
    for(let i=0;i<8;i++)block(g,graphite,.182+i*.067,-.014,s*.591,.03,.167,.065,.012).rotation.z=-.33
    block(g,led,.22,.153,s*.545,1.15,.015,.014,.006)
    for(const x of [-1.04,1.04]){
      disk(g,graphite,x,-.056,s*.528,.327,.218)
      disk(g,ink,x,-.056,s*.632,.29,.154)
      ring(g,steel,x,-.056,s*.693,.251,.023)
    }
    block(g,rubber,1.51,-.01,s*.3,.166,.267,.29,.07)
    block(g,led,1.596,.024,s*.3,.014,.036,.225,.006)
  }
  batch(g)
}

// Two equal links close the leg triangle while each foot stays on the ground.
const length=1.018
function makeLeg(root,s,x){
  const upper=group(root,x,0,.73*s)
  const lower=group(root,0,0,.73*s)
  const footX=x*1.11-s*.09
  plate(upper,steel,[[-.19,.02],[.185,.025],[.124,-.86],[.072,-1.01],[-.102,-1],[-.173,-.34]],.162,0,.034)
  plate(upper,shell,[[-.172,.062],[.183,.026],[.131,-.656],[.083,-.84],[-.114,-.86],[-.16,-.34]],.176,s*.029,.03)
  plate(upper,graphite,[[-.094,-.35],[-.026,-.39],[-.004,-.71],[-.062,-.657]],.016,s*.15,.004)
  block(upper,blue,.074,-.53,s*.148,.027,.263,.012,.005)
  for(let k=0;k<3;k++)block(upper,graphite,.012,-.705-k*.042,s*.15,.132,.014,.013,.005)
  disk(upper,shell,0,0,0,.243,.26)
  actuator(upper,0,0,s*.128,.209,s)
  actuator(upper,0,-length,s*.056,.149,s)
  block(lower,ink,0,-.48,-s*.07,.113,.952,.112,.048)
  plate(lower,graphite,[[-.11,.018],[.105,.02],[.061,-.51],[-.025,-.67],[-.067,-.52]],.116,-s*.071)
  plate(lower,shell,[[-.113,-.112],[.067,-.136],[.055,-.36],[-.05,-.55],[-.092,-.387]],.133,-s*.069,.014)
  block(lower,steel,.036,-.694,-s*.07,.053,.416,.123,.019)
  disk(lower,graphite,0,-.881,-s*.07,.086,.149,'y')
  disk(lower,led,0,-.899,-s*.07,.088,.024,'y')
  ellipsoid(lower,rubber,0,-length,-s*.07,.113,.112,.096)
  batch(upper)
  batch(lower)
  return (height)=>{
    const dx=footX-x, dy=height-.112
    const bend=Math.acos(Math.hypot(dx,dy)/(2*length))
    const tilt=Math.atan2(dx,dy)
    upper.position.y=height
    upper.rotation.z=tilt+bend
    lower.position.x=x+length*Math.sin(tilt+bend)
    lower.position.y=height-length*Math.cos(tilt+bend)
    lower.rotation.z=tilt-bend
  }
}
export function quadruped(){
  const root=group(), body=group(root)
  torso(body)
  const legs=sides.flatMap(s=>[-1.04,1.04].map(x=>makeLeg(root,s,x)))
  function animate(t){
    const height=1.68+.035*Math.sin(t*1.65)
    body.position.y=height+.056
    for(const move of legs)move(height)
  }
  animate(0)
  return {root,animate,focus:body,landmark:new T.Vector3(-.875,.74,0)}
}

// A magnified honeybee with articulated wings and a striped abdomen.
export function honeybee(){
  const root=group(), body=group(root)
  const amber=metal(0xffab21,.28,.32), dark=metal(0x251b18,.14,.45)
  const honey=metal(0xffc448,.27,.32)
  ellipsoid(body,amber,-.185,0,0,.54,.493,.48)
  ellipsoid(body,dark,-.78,-.07,0,.399,.365,.385)
  const abdomen=group(body,.83,-.105,0)
  abdomen.rotation.z=-.22
  const bounds=[0,.47,.87,1.21,1.56,1.92,2.23,2.6,pi]
  for(let k=1;k<bounds.length;k++){
    const segment=new T.SphereGeometry(1,48,12,0,2*pi,bounds[k-1],bounds[k]-bounds[k-1])
    const o=mesh(abdomen,segment,k%2?dark:honey)
    o.rotation.z=-pi/2
    o.scale.set(.436,.84,.434)
  }
  const wings=[]
  const film=new T.MeshStandardMaterial({color:0xabe5ff,side:T.DoubleSide,transparent:true,opacity:.58,metalness:.3,roughness:.19,depthWrite:false})
  for(const s of sides){
    ellipsoid(body,glass,-.873,.007,s*.282,.258,.284,.157)
    curve(body,dark,[[-.99,.1,.12*s],[-1.21,.37,.17*s],[-1.552,.443,.27*s]],.017)
    ellipsoid(body,dark,-1.54,.44,.27*s,.062,.027,.025)
    for(let j=-1;j<=1;j++){
      const x=-.28+j*.26
      curve(body,dark,[[x,-.24,.14*s],[x+.16*j,-.4,.49*s],[x+.36*j,-.75,.45*s],[x+.52*j,-.862,.378*s]],j===1?.036:.026)
      ellipsoid(body,dark,x+.31*j,-.65,.468*s,.061,.16,.049).rotation.z=j*.58
    }
    const wing=group(root,-.24,.287,s*.255)
    for(const back of [0,1]){
      const part=group(wing,back*.16,0,0)
      part.rotation.y=(back?-.64:-.02)*s
      const outer=[[-.09,0],[-.31,.528],[-.3,1.16],[-.14,1.46],[.18,1.5],[.401,1.16],[.34,.59],[.09,0]]
      const border=new T.CatmullRomCurve3(outer.map(([x,z])=>new T.Vector3(x,0,z*s)),true)
      mesh(part,new T.TubeGeometry(border,58,.014,6,true),steel)
      const shape=new T.Shape(border.getPoints(60).map(p=>new T.Vector2(p.x,p.z)))
      const geo=new T.ExtrudeGeometry(shape,{depth:.004,bevelEnabled:false})
      geo.rotateX(pi/2)
      mesh(part,geo,film)
      for(const vein of [[[-.07,0],[-.09,.78],[-.14,1.46]],[[.07,0],[.176,.65],[.337,1.195]],[[-.28,.914],[-.09,.78],[.18,.91],[.32,.63]],[[-.115,1.206],[.108,1.163],[.162,1.417]]]){
        curve(part,steel,vein.map(([x,z])=>[x,0,z*s]),.006)
      }
      if(back)part.scale.setScalar(.73)
    }
    batch(wing)
    wings.push([wing,s])
  }
  batch(body)
  function animate(t){
    root.position.y=1.15+.065*Math.sin(t*2.67)
    root.rotation.z=-.14+.032*Math.sin(t*2)
    for(const [wing,s] of wings)wing.rotation.x=-s*(.54+Math.sin(t*13)*.35)
  }
  animate(0)
  return {root,animate,focus:body,landmark:new T.Vector3(-.89,.2,.324)}
}
