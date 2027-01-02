import * as T from './dependencies/three.js'
export async function inlet(root){
 const sky=new Image()
 sky.src='/assets/shoreline.webp'
 await sky.decode()
 const sea=document.createElement('canvas'),bloom=document.createElement('canvas')
 const ctx=sea.getContext('2d'),fx=bloom.getContext('2d')
 sea.style.pointerEvents=bloom.style.pointerEvents='none'
 root.prepend(sea);root.append(bloom)
 let w=0,h=0
 const v=new T.Vector3(),plane=new T.Vector3(),lamps=[],icons=new Map()
 function sprite(tint){
  if(!icons.has(tint)){
   const c=document.createElement('canvas');c.width=c.height=96
   const b=c.getContext('2d'),g=b.createRadialGradient(48,48,0,48,48,48)
   for(const [at,col] of [[0,'#fffefa'],[.063,'#fff4d4'],[.14,tint+'b5'],[.34,tint+'52'],[.72,tint+'13'],[1,tint+'00']])g.addColorStop(at,col)
   b.fillStyle=g;b.fillRect(0,0,96,96);icons.set(tint,c)
  }
  return icons.get(tint)
 }
 function resize(width,height){
  w=sea.width=bloom.width=Math.round(width);h=sea.height=bloom.height=Math.round(height)
 }
 const rnd=Float32Array.from({length:8192},()=>Math.random())
 const stripes=document.createElement('canvas');stripes.width=1024;stripes.height=512
 const sc=stripes.getContext('2d')
 for(let i=0;i<37000;i++){
  const x=Math.random()*1024,y=Math.random()*512
  sc.fillStyle=i%2?'rgba(122,173,222,.19)':'rgba(0,9,24,.33)'
  sc.fillRect(x,y,1+Math.random()*14,.45+Math.random()*.78)
 }
 function draw(camera,scene,t,ships,weather){
  if(!w||!h)return
  const m=camera.matrixWorld.elements,f=h*.5*camera.projectionMatrix.elements[5]
  const hor=h*.5-f*m[9]/Math.max(.02,m[5])
  const angle=Math.atan2(m[8],m[10])
  const line=Math.max(0,hor),span=f*Math.PI*.84,top=hor-span*.271
  ctx.fillStyle='#132b4e';ctx.fillRect(0,0,w,h)
  const origin=w*.5-span*.48-angle*span/Math.PI
  for(let i=-4;i<=4;i++)if(origin+(i+1)*span>0&&origin+i*span<w)ctx.drawImage(sky,origin+i*span,top,span+1,span/3)
  let g=ctx.createLinearGradient(0,line,0,Math.max(line+1,h))
  g.addColorStop(0,'#305074');g.addColorStop(.25,'#183959');g.addColorStop(.7,'#0c2646');g.addColorStop(1,'#071a30')
  ctx.fillStyle=g;ctx.fillRect(0,line,w,h)
  ctx.save()
  for(let y=Math.floor(line);y<h;){
   const d=(y-line)/(h-line),hh=2+Math.floor(6*d)
   let dx=Math.sin(t*.8+y*.83)*4+Math.sin(t*.65+y*.39)*2
   const yy=Math.floor((y+angle*40+4000+t*3)%496)
   ctx.globalAlpha=.46+d*.44
   for(let x=-1024+dx;x<w;x+=1024)ctx.drawImage(stripes,0,yy,1024,9,x,y,1024,hh)
   y+=hh
  }
  ctx.restore()
  // Waterline silhouettes, contact shadows and bow foam follow each vessel.
  for(const item of ships.values()){
   const ship=item.mesh
   if(!ship.visible)continue
   ctx.beginPath()
   for(const [i,p] of [[-16,-2.6],[11,-2.6],[17,0],[11,2.6],[-16,2.6]].entries()){
    v.set(p[0],0,p[1]).applyMatrix4(ship.matrixWorld).project(camera)
    const x=(v.x+1)*w/2,y=(1-v.y)*h/2
    if(v.z>1)break
    if(!i)ctx.moveTo(x,y);else ctx.lineTo(x,y)
   }
   ctx.closePath();ctx.save();ctx.lineJoin='round';ctx.lineWidth=8;ctx.strokeStyle='rgba(3,10,19,.42)';ctx.stroke()
   ctx.lineWidth=item.moving?3:1;ctx.strokeStyle=item.moving?'#bfdcec9c':'#6687ad64';ctx.stroke();ctx.restore()
  }
  fx.clearRect(0,0,w,h);fx.globalCompositeOperation='lighter';ctx.globalCompositeOperation='lighter'
  lamps.length=0
  scene.traverseVisible(obj=>{if(obj.userData.lights)for(const p of obj.userData.lights){
   v.set(p.x,p.y,p.z).applyMatrix4(obj.matrixWorld)
   const distance=v.distanceTo(camera.position)
   plane.copy(v);plane.y=-.03
   v.project(camera);plane.project(camera)
   if(v.z>1||v.z<0||Math.abs(v.x)>1.14)continue
   const x=(v.x+1)*w/2,y=(1-v.y)*h/2
   const r=Math.max(2,Math.min(48,p.power*f*1.2/(distance+12)))
   const size=r*(weather==='Fog'?1.6:1)
   fx.drawImage(sprite(p.tint),x-size,y-size,2*size,2*size)
   if(r>8){fx.fillStyle='#ffdfae42';fx.fillRect(x-r*.98,y-.45,r*1.96,.9)}
   const sy=(1-plane.y)*h*.5,sx=(plane.x+1)*w*.5
   if(!p.reflect||sy<line||sy>h||plane.z>1||r<2.7)continue
   lamps.push([sx,sy,r,p.tint])
  }})
  for(const [x,y,size,tint] of lamps){
   const len=Math.min(h-y,Math.max(14,size*10))
   ctx.fillStyle=tint
   for(let k=0;k<len;k+=1.65){
    const fade=1-k/len,n=Math.floor(x*21+k*37)&8191
    const u=rnd[n],ripple=Math.sin(t*2.1+u*24+k*.28)*.48+.52
    ctx.globalAlpha=fade*(.09+.63*ripple)
    const width=size*(.13+u*.78)*(.28+.72*ripple)
    ctx.fillRect(x+(rnd[(n+7)&8191]-.5)*size*(2-fade)-width*.5,y+k,width,1.28)
   }
  }
  ctx.globalAlpha=1;ctx.globalCompositeOperation='source-over';fx.globalCompositeOperation='source-over'
  if(weather==='Fog'||weather==='Rain'){
   fx.fillStyle=weather==='Fog'?'#a9c3dc5e':'#172c4940';fx.fillRect(0,0,w,h)
  }
 }
 return {resize,draw}
}
