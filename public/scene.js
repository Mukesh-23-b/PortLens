import * as T from './dependencies/three.js';
import {carrier,gantry,terminal,vehicle} from './shipyard.js'
import {inlet} from './inlet.js'
const container=document.querySelector('#scene'), labels=document.querySelector('#labels');
export async function createScene(onSelect,onCrane){
 const canvas=document.createElement('canvas')
 const context=canvas.getContext('webgl2',{antialias:true,alpha:true})
 const renderer=context?new T.WebGLRenderer({canvas,context,antialias:true,alpha:true}):(await import('./software.js')).softwareRenderer()
 renderer.setPixelRatio(Math.min(devicePixelRatio,1.6));renderer.shadowMap.enabled=true;renderer.shadowMap.type=T.PCFSoftShadowMap;renderer.toneMapping=T.ACESFilmicToneMapping;renderer.toneMappingExposure=1.2;container.append(renderer.domElement);
 const sea=await inlet(container)
 const scene=new T.Scene();scene.fog=new T.FogExp2('#243d60',.0036)
 const camera=new T.PerspectiveCamera(45,1,.28,1000)
 scene.add(new T.HemisphereLight(0xaecaff,0x415573,1.04))
 const sun=new T.DirectionalLight(0xffcf98,2.23);sun.position.set(55,72,34);sun.castShadow=true
 sun.shadow.mapSize.set(2048,2048);Object.assign(sun.shadow.camera,{left:-91,right:91,top:86,bottom:-86});sun.shadow.normalBias=.03;scene.add(sun)
 const rim=new T.DirectionalLight(0x8ab4ff,1.2);rim.position.set(-40,50,-88);scene.add(rim)
 const mats=new Map();const mat=c=>{if(!mats.has(c))mats.set(c,new T.MeshStandardMaterial({color:c,roughness:.72}));return mats.get(c)};
 function box(w,h,d,x,y,z,c,parent=scene){const m=new T.Mesh(new T.BoxGeometry(w,h,d),mat(c));m.position.set(x,y,z);m.castShadow=true;m.receiveShadow=true;parent.add(m);return m}
 const dock=terminal(),crane=gantry(),tractor=vehicle(),cache=new Map()
 scene.add(dock)
 const craneViews=new Map(),trucks=[]
 for(let i=0;i<40;i++){const g=tractor.clone();g.position.set(-76+i*4,0,-13.5-i%2*4.7);scene.add(g);trucks.push(g)}
 function clone(name,x,y,z,scale=1,index=0){
  if(name!=='quay-crane'&&!cache.has(index))cache.set(index,carrier(index+1,!renderer.software||index<6))
  const obj=(name==='quay-crane'?crane:cache.get(index)).clone()
  obj.position.set(x,y,z);obj.scale.setScalar(scale);scene.add(obj);return obj
 }
 const craneHooks=[];for(let x of [-45,0,45]){let hook=new T.Group();box(5,.35,1.5,0,0,0,0xeeb840,hook);box(4.4,1.2,1.3,0,-.8,0,0xc44c39,hook);hook.position.set(x,8,11);scene.add(hook);craneHooks.push(hook)}
 const ships=new Map(), views={
  approach:{pos:[-7,13,173],look:[-13,3,89]},
  harbour:{pos:[75,18,59],look:[-4,3,8]},
  quay:{pos:[-15,9,27],look:[-45,5,3]},
  yard:{pos:[79,33,1],look:[-7,2,-49]}}
 let target='approach',zoom=1,look=new T.Vector3(...views.approach.look),state=null,last=0;camera.position.set(...views.approach.pos);
 const reduce=matchMedia('(prefers-reduced-motion: reduce)').matches;
 function update(s){state=s;
 for(const [id,o] of ships)if(!s.ships.some(v=>v.id===id)){scene.remove(o.mesh);o.el.remove();ships.delete(id)}
 for(const [id,o] of craneViews)if(!s.cranes.some(v=>v.id===id)){scene.remove(o.mesh);o.el.remove();craneViews.delete(id)}
 for(const c of s.cranes){if(!craneViews.has(c.id)){let x=({A:-45,B:0,C:45})[c.berth]+s.cranes.filter(z=>z.berth===c.berth).indexOf(c)*8;let mesh=clone('quay-crane',x,.22,-1,1.06);let el=document.createElement('button');el.onclick=onCrane;labels.append(el);craneViews.set(c.id,{mesh,el})}let a=craneViews.get(c.id);a.el.textContent=c.id+' · '+c.status;a.el.className='scene-tag '+(c.status==='ready'?'':c.status==='damaged'?'red-label':'amber-label');}
 for(const v of s.ships){if(!ships.has(v.id)){let m=clone(v.model==='feeder'?'feeder':'freighter',v.scene_x||0,0,v.scene_z||50,Math.max(.58,Math.min(1.24,v.length_m/230)),s.ships.indexOf(v)%9);let el=document.createElement('button');el.className='scene-tag';el.addEventListener('click',()=>onSelect(v.id));labels.append(el);ships.set(v.id,{mesh:m,el,desired:m.position.clone()})}let a=ships.get(v.id);let index=s.ships.indexOf(v);let b=s.bookings.find(b=>b.ship===v.id&&['active','turnover'].includes(b.status));let berth=b?.berth||v.berth;if(berth){a.desired.set(({A:-45,B:0,C:45})[berth],0,6)}else if(v.status==='completed'){a.desired.set(-150,0,120)}else if(v.status==='approved'){a.desired.set(({A:-45,B:0,C:45})[s.bookings.find(r=>r.ship===v.id&&r.status==='approved')?.berth]??0,0,21)}else {
    const distance=Math.max(0,v.ready_min-s.clock)
    a.desired.set(v.scene_x??(-60+index*20),0,(v.scene_z||40+index*11)+Math.min(48,.29*distance))
  }
  if(v.status==='completed'&&!a.leaving)a.leaving=performance.now()
  if(v.status!=='completed')a.leaving=0;
  a.mesh.visible=v.status!=='completed'||performance.now()-a.leaving<8500;a.el.hidden=v.status==='completed';a.el.textContent=v.name+' · '+v.status.replaceAll('_',' ');a.el.className='scene-tag '+(v.status.includes('hold')?'red-label':v.status==='delayed'?'amber-label':'');}
 scene.fog.density=s.weather==='Fog'?.012:s.weather==='Rain'?.005:.0027;scene.fog.color.set(s.weather==='Fog'?'#7b93ae':'#203b5e');sun.intensity=s.weather==='Dusk'?1.55:2.35;}
 function resize(){if(!container.clientWidth||!container.clientHeight)return;sea.resize(container.clientWidth,container.clientHeight);renderer.setSize(container.clientWidth,container.clientHeight,false);camera.aspect=container.clientWidth/container.clientHeight;camera.updateProjectionMatrix()}new ResizeObserver(resize).observe(container);resize();
 
 const bulb=new T.MeshBasicMaterial({color:0xffde91})
 for(let x of [-78,78])for(let z=-8;z>-107;z-=22)box(1.8,.3,.7,x,12.8,z,0xffd689).material=bulb
 for(let x of [-45,0,45]){
   for(let j=-19;j<20;j+=4)box(.36,.32,.36,x+j,.44,-.75,0xffd689).material=bulb
   const lamp=new T.PointLight(0xffb769,110,39);lamp.position.set(x,12,-3);scene.add(lamp)
 }
 let angle=0,pitch=0,lastPos=null,tracked=null,travel=0
 const surface=renderer.domElement
 surface.addEventListener('pointerdown',e=>{travel=0;lastPos=[e.clientX,e.clientY];surface.setPointerCapture(e.pointerId)})
 surface.addEventListener('pointermove',e=>{if(lastPos){
    const dx=e.clientX-lastPos[0],dy=e.clientY-lastPos[1]
    angle-=dx*.009;pitch=Math.max(-.85,Math.min(1.15,pitch+dy*.008));travel+=Math.abs(dx)+Math.abs(dy)
    lastPos=[e.clientX,e.clientY]
 }})
 surface.onlostpointercapture=()=>lastPos=null
 surface.addEventListener('click',e=>{
   if(travel>5)return
   const r=surface.getBoundingClientRect(),ray=new T.Raycaster()
   ray.setFromCamera({x:2*(e.clientX-r.left)/r.width-1,y:1-2*(e.clientY-r.top)/r.height},camera)
   for(const [id,ship] of ships)if(ship.mesh.visible&&ray.intersectObject(ship.mesh,true).length)return onSelect(id)
   for(const item of craneViews.values())if(ray.intersectObject(item.mesh,true).length)return onCrane()
 })
 const v=new T.Vector3();function frame(t){requestAnimationFrame(frame);if(!container.clientWidth||container.hidden)return;
 if(t-last<(renderer.software?65:29))return;last=t;
 const a=views[target],subject=ships.get(tracked)
 const aim=subject?.mesh.visible?subject.mesh.position.clone().add(new T.Vector3(0,3,0)):new T.Vector3(...a.look)
 let arm=subject?.mesh.visible?new T.Vector3(30,7.1,27).multiplyScalar(subject.mesh.scale.x):new T.Vector3(...a.pos).sub(aim)
 const polar=new T.Spherical().setFromVector3(arm)
 polar.theta+=angle;polar.phi=Math.max(.13,Math.min(1.46,polar.phi+pitch))
 const goal=new T.Vector3().setFromSpherical(polar).multiplyScalar(zoom*(camera.aspect<1?1.38:1)).add(aim)
 camera.position.lerp(goal,reduce?1:renderer.software?.21:.055);look.lerp(aim,reduce?1:renderer.software?.21:.055);camera.lookAt(look);camera.updateMatrixWorld();for(let [id,o] of ships){if(o.leaving&&t-o.leaving>8500)o.mesh.visible=false;o.moving=o.mesh.position.distanceTo(o.desired)>.25;o.mesh.position.lerp(o.desired,reduce?1:renderer.software?(o.leaving?.02:.075):o.leaving?.005:.018);if(!reduce)o.mesh.position.y=Math.sin(t*.001+o.mesh.position.x)*.055;v.copy(o.mesh.position);v.y+=9.1*o.mesh.scale.x;v.project(camera);o.el.style.left=((v.x+1)/2*container.clientWidth)+'px';o.el.style.top=((1-v.y)/2*container.clientHeight)+'px';o.el.style.display=v.z>1||Math.abs(v.x)>1||Math.abs(v.y)>1?'none':'';}for(const o of craneViews.values()){v.copy(o.mesh.position);v.y+=18.5;v.project(camera);o.el.style.left=((v.x+1)/2*container.clientWidth)+'px';o.el.style.top=((1-v.y)/2*container.clientHeight)+'px';o.el.style.display=v.z>1||Math.abs(v.x)>1||Math.abs(v.y)>1?'none':'';}
 if(state){craneHooks.forEach((h,i)=>{const active=state.bookings.some(b=>b.berth===['A','B','C'][i]&&b.status==='active'&&!b.paused);h.visible=active;if(active&&!reduce){
 const f=(t/9500)%1,lift=Math.min(1,f*6,(1-f)*6)
 h.position.y=7.4+lift*2.75;h.position.z=6-11*Math.min(1,Math.max(0,(f-.2)*1.7))
 h.visible=f<.91
 }});trucks.forEach((g,i)=>{
 const truck=state.fleet?.[i];g.visible=state.fleet?!!truck:true
 const rolling=truck?['in transit','outbound'].includes(truck.status):state.bookings.some(b=>b.status==='active'&&!b.paused)
 if(!reduce&&rolling)g.position.x=80-((t*.006+i*19)%160)
 else if(!rolling)g.position.x=-76+i%20*7.75
 });}renderer.render(scene,camera);sea.draw(camera,scene,reduce?0:t*.001,ships,state?.weather)}requestAnimationFrame(frame);
 return {update,rotate:delta=>{angle+=delta},focus:id=>{tracked=id;angle=pitch=0;zoom=1},view:n=>{tracked=null;angle=pitch=0;target=n;zoom=1},zoom:v=>{zoom=Math.max(.55,Math.min(1.6,zoom*v))},reset:()=>{target='approach';zoom=1}};
}
