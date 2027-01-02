import * as T from './dependencies/three.js';
import {GLTFLoader} from './dependencies/GLTFLoader.js';
const loader=new GLTFLoader(), container=document.querySelector('#scene'), labels=document.querySelector('#labels');
export async function createScene(onSelect,onCrane){
 const canvas=document.createElement('canvas')
 const context=canvas.getContext('webgl2',{antialias:true,alpha:false})
 const renderer=context?new T.WebGLRenderer({canvas,context,antialias:true,alpha:false}):(await import('./software.js')).softwareRenderer()
 renderer.setPixelRatio(Math.min(devicePixelRatio,1.8));renderer.shadowMap.enabled=true;renderer.shadowMap.type=T.PCFSoftShadowMap;renderer.toneMapping=T.ACESFilmicToneMapping;renderer.toneMappingExposure=1.2;container.append(renderer.domElement);
 const scene=new T.Scene();scene.background=new T.Color('#a4c9d5');scene.fog=new T.FogExp2('#b1d2db',.0027);
 const camera=new T.PerspectiveCamera(44,1,.5,1000);const light=new T.HemisphereLight(0xdaf1ff,0x52606b,2.1);scene.add(light);const sun=new T.DirectionalLight(0xffe5bd,3.1);sun.position.set(-90,110,70);sun.castShadow=true;sun.shadow.mapSize.set(2048,2048);sun.shadow.camera.left=-140;sun.shadow.camera.right=140;sun.shadow.camera.top=130;sun.shadow.camera.bottom=-130;sun.shadow.bias=-.0005;scene.add(sun);
 const mats=new Map();const mat=c=>{if(!mats.has(c))mats.set(c,new T.MeshStandardMaterial({color:c,roughness:.72}));return mats.get(c)};
 function box(w,h,d,x,y,z,c,parent=scene){const m=new T.Mesh(new T.BoxGeometry(w,h,d),mat(c));m.position.set(x,y,z);m.castShadow=true;m.receiveShadow=true;parent.add(m);return m}
 const water=new T.Mesh(new T.PlaneGeometry(1500,1500,1,1),new T.ShaderMaterial({uniforms:{time:{value:0}},vertexShader:'varying vec2 vUv; void main(){vUv=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.0);}',fragmentShader:'uniform float time; varying vec2 vUv;void main(){vec2 p=vUv*800.;float a=sin(p.x*1.2+p.y*.8+time*.4)*sin(p.y*1.8-p.x*.5-time*.3);float b=sin(p.x*3.2+p.y*1.9+time*.9);float f=pow(max(0.,a*.45+b*.12+.42),3.);vec3 color=mix(vec3(.014,.098,.20),vec3(.22,.48,.64),f);gl_FragColor=vec4(color,1.);}' }));water.rotation.x=-Math.PI/2;water.position.y=-.6;scene.add(water);
 const models={};await Promise.all(['freighter','feeder','quay-crane','berth','yard'].map(async name=>models[name]=(await loader.loadAsync('/models/'+name+'.glb')).scene));
 function clone(name,x,y,z,scale=1){let m=models[name].clone(true);m.position.set(x,y,z);m.scale.setScalar(scale);m.traverse(o=>{if(o.isMesh){o.castShadow=true;o.receiveShadow=true}});scene.add(m);return m}
 for(let x of [-45,0,45])clone('berth',x,0,0,1.125);
 const craneViews=new Map();
 box(164,2.8,88,0,-1.4,-60,0x65757a);box(175,2,25,0,-1.2,-111,0x6b7d80);box(165,.04,9,0,.03,-37,0x353d44);
 for(let x=-80;x<=80;x+=7)box(3,.045,.18,x,.06,-37,0xf1e9d4);
 for(let x=-75;x<=75;x+=30){clone('yard',x,0,-58,1.2);clone('yard',x,0,-79,1.1)}
 for(let x of [-59,-18,25,66]){box(24,9,13,x,4.5,-107,0xb4b9b5);box(25,.7,14,x,9.35,-107,0x52717d);for(let j=-9;j<10;j+=4)box(2,2,.1,x+j,4,-100.4,0x354a57)}
 const trucks=[];for(let i=0;i<9;i++){let g=new T.Group();box(4.6,1.4,1.8,0,1,0,[0xc04a36,0x1e6a83,0xd3a24e][i%3],g);box(1.5,1.8,1.9,-3,1.1,0,0xe3ebe8,g);for(let x of [-2.8,1.4])for(let z of [-1,1]){let w=new T.Mesh(new T.CylinderGeometry(.38,.38,.34,10),mat(0x242b30));w.rotation.x=Math.PI/2;w.position.set(x,.4,z);g.add(w)}g.position.set(-76+i*17,.1,-37+(i%2)*3);scene.add(g);trucks.push(g)}
 for(let x of [-78,78])for(let z=-8;z>-107;z-=22){box(.23,13,.23,x,6.5,z,0x31434d);box(2,.3,.8,x,13,z,0xd7e8eb)}
 // Breakwater, distant coastal infrastructure, fenders and bollards.
 for(let i=0;i<40;i++)box(4,1.8,5,-155+i*5,.1,155,0x7f8e92);
 for(let x=-65;x<=65;x+=8){box(.8,.6,.8,x,.3,-.7,0xfbbb44);box(1,1.7,.8,x,-.1,.2,0x283c49)}
 const craneHooks=[];for(let x of [-45,0,45]){let hook=new T.Group();box(5,.35,1.5,0,0,0,0xeeb840,hook);box(4.4,1.2,1.3,0,-.8,0,0xc44c39,hook);hook.position.set(x,8,11);scene.add(hook);craneHooks.push(hook)}
 const ships=new Map(), views={approach:{pos:[120,130,185],look:[0,0,20]},harbour:{pos:[80,75,108],look:[0,1,12]},quay:{pos:[-15,28,47],look:[-44,5,2]},yard:{pos:[90,65,-8],look:[0,0,-52]}};
 let target='approach',zoom=1,look=new T.Vector3(...views.approach.look),state=null,last=0;camera.position.set(...views.approach.pos);
 const reduce=matchMedia('(prefers-reduced-motion: reduce)').matches;
 function update(s){state=s;
 for(const [id,o] of ships)if(!s.ships.some(v=>v.id===id)){scene.remove(o.mesh);o.el.remove();ships.delete(id)}
 for(const [id,o] of craneViews)if(!s.cranes.some(v=>v.id===id)){scene.remove(o.mesh);o.el.remove();craneViews.delete(id)}
 for(const c of s.cranes){if(!craneViews.has(c.id)){let x=({A:-45,B:0,C:45})[c.berth]+s.cranes.filter(z=>z.berth===c.berth).indexOf(c)*8;let mesh=clone('quay-crane',x,0,-5,1.1);let el=document.createElement('button');el.onclick=onCrane;labels.append(el);craneViews.set(c.id,{mesh,el})}let a=craneViews.get(c.id);a.el.textContent=c.id+' · '+c.status;a.el.className='scene-tag '+(c.status==='ready'?'':c.status==='damaged'?'red-label':'amber-label');}
 for(const v of s.ships){if(!ships.has(v.id)){let m=clone(v.model==='feeder'?'feeder':'freighter',v.scene_x||0,0,v.scene_z||50,v.length_m/230);let el=document.createElement('button');el.className='scene-tag';el.addEventListener('click',()=>onSelect(v.id));labels.append(el);ships.set(v.id,{mesh:m,el,desired:m.position.clone()})}let a=ships.get(v.id);let index=s.ships.indexOf(v);let b=s.bookings.find(b=>b.ship===v.id&&['active','turnover'].includes(b.status));let berth=b?.berth||v.berth;if(berth){a.desired.set(({A:-45,B:0,C:45})[berth],0,6)}else if(v.status==='completed'){a.desired.set(-150,0,120)}else if(v.status==='approved'){a.desired.set(-40+index*12,0,22+index*6)}else {
    const distance=Math.max(0,v.ready_min-s.clock)
    a.desired.set(v.scene_x??(-60+index*20),0,(v.scene_z||40+index*11)+Math.min(48,.29*distance))
  }
  if(v.status==='completed'&&!a.leaving)a.leaving=performance.now()
  if(v.status!=='completed')a.leaving=0;
  a.mesh.visible=v.status!=='completed'||performance.now()-a.leaving<8500;a.el.hidden=v.status==='completed';a.el.textContent=v.name+' · '+v.status.replaceAll('_',' ');a.el.className='scene-tag '+(v.status.includes('hold')?'red-label':v.status==='delayed'?'amber-label':'');}
 scene.fog.density=s.weather==='Fog'?.012:s.weather==='Rain'?.005:.0027;scene.background.set(s.weather==='Fog'?'#485e76':'#14253e');scene.fog.color.copy(scene.background);sun.intensity=s.weather==='Dusk'?1.55:2.35;}
 function resize(){if(!container.clientWidth||!container.clientHeight)return;renderer.setSize(container.clientWidth,container.clientHeight,false);camera.aspect=container.clientWidth/container.clientHeight;camera.updateProjectionMatrix()}new ResizeObserver(resize).observe(container);resize();
 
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
 if(renderer.software&&t-last<52)return;last=t;
 const a=views[target],subject=ships.get(tracked)
 const aim=subject?.mesh.visible?subject.mesh.position.clone().add(new T.Vector3(0,3,0)):new T.Vector3(...a.look)
 let arm=subject?.mesh.visible?new T.Vector3(19,15,32):new T.Vector3(...a.pos).sub(aim)
 const polar=new T.Spherical().setFromVector3(arm)
 polar.theta+=angle;polar.phi=Math.max(.13,Math.min(1.46,polar.phi+pitch))
 const goal=new T.Vector3().setFromSpherical(polar).multiplyScalar(zoom*(camera.aspect<1?1.38:1)).add(aim)
 camera.position.lerp(goal,reduce?1:renderer.software?.21:.055);look.lerp(aim,reduce?1:renderer.software?.21:.055);camera.lookAt(look);camera.updateMatrixWorld();water.material.uniforms.time.value=reduce?0:t*.001;for(let [id,o] of ships){if(o.leaving&&t-o.leaving>8500)o.mesh.visible=false;o.mesh.position.lerp(o.desired,reduce?1:renderer.software?(o.leaving?.02:.075):o.leaving?.005:.018);if(!reduce)o.mesh.position.y=Math.sin(t*.001+o.mesh.position.x)*.055;v.copy(o.mesh.position);v.y+=8;v.project(camera);o.el.style.left=((v.x+1)/2*container.clientWidth)+'px';o.el.style.top=((1-v.y)/2*container.clientHeight)+'px';o.el.style.display=v.z>1||Math.abs(v.x)>1||Math.abs(v.y)>1?'none':'';}for(const o of craneViews.values()){v.copy(o.mesh.position);v.y+=20;v.project(camera);o.el.style.left=((v.x+1)/2*container.clientWidth)+'px';o.el.style.top=((1-v.y)/2*container.clientHeight)+'px';o.el.style.display=v.z>1||Math.abs(v.x)>1||Math.abs(v.y)>1?'none':'';}
 if(state){craneHooks.forEach((h,i)=>{const active=state.bookings.some(b=>b.berth===['A','B','C'][i]&&b.status==='active'&&!b.paused);h.visible=active;if(active&&!reduce){h.position.y=5+5*(.5+.5*Math.sin(t*.0014));h.position.z=3+14*(.5+.5*Math.sin(t*.0009));}});trucks.forEach((g,i)=>{
 const truck=state.fleet?.[i];g.visible=state.fleet?!!truck:true
 const rolling=truck?['in transit','outbound'].includes(truck.status):state.bookings.some(b=>b.status==='active'&&!b.paused)
 if(!reduce&&rolling)g.position.x=80-((t*.006+i*19)%160)
 else if(!rolling)g.position.x=-76+i*17
 });}renderer.render(scene,camera)}requestAnimationFrame(frame);
 return {update,focus:id=>{tracked=id;angle=pitch=0;zoom=1},view:n=>{tracked=null;angle=pitch=0;target=n;zoom=1},zoom:v=>{zoom=Math.max(.55,Math.min(1.6,zoom*v))},reset:()=>{target='approach';zoom=1}};
}
