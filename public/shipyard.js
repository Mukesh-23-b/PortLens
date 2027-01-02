import * as T from './dependencies/three.js'

// Bake static port structures into a handful of indexed meshes. The same geometry
// and face colours work in the native GPU and the small software renderer.
const basis=new T.BoxGeometry(), up=new T.Vector3(0,1,0)
function workshop(){
 const root=new T.Group(), batches=[[],[]], tones=new Map()
 root.userData.lights=[]
 function colour(hex){
  if(!tones.has(hex))tones.set(hex,new T.Color(hex))
  return tones.get(hex)
 }
 function surface(points,hex,lit=false){
  const c=colour(hex),a=batches[+lit]
  for(const i of [0,1,2,0,2,3])a.push(...points[i],c.r,c.g,c.b)
 }
 const point=new T.Vector3()
 function box(x,y,z,w,h,d,c,lit=false,rotation=null){
  const a=batches[+lit],color=colour(c)
  for(const i of basis.index.array){
   point.fromBufferAttribute(basis.attributes.position,i)
   point.x*=w;point.y*=h;point.z*=d
   if(rotation)point.applyQuaternion(rotation)
   a.push(x+point.x,y+point.y,z+point.z,color.r,color.g,color.b)
  }
 }
 function beam(a,b,size,c,lit=false){
  const dir=new T.Vector3(...b).sub(new T.Vector3(...a)),len=dir.length()
  box(...a.map((q,i)=>(q+b[i])*.5),size,len,size,c,lit,new T.Quaternion().setFromUnitVectors(up,dir.normalize()))
 }
 function lamp(x,y,z,power=1,tint='#ffbb64',reflect=true){
  root.userData.lights.push({x,y,z,power,tint,reflect})
  box(x,y,z,.12*power,.09*power,.12*power,0xffedbf,true)
 }
 function finish(){
  batches.forEach((arr,i)=>{
   if(!arr.length)return
   const g=new T.BufferGeometry(),n=arr.length/6,xyz=new Float32Array(n*3),rgb=new Float32Array(n*3)
   for(let j=0;j<n;j++)for(let k=0;k<3;k++){xyz[j*3+k]=arr[j*6+k];rgb[j*3+k]=arr[j*6+3+k]}
   g.setAttribute('position',new T.BufferAttribute(xyz,3));g.setAttribute('color',new T.BufferAttribute(rgb,3));g.computeVertexNormals();g.computeBoundingSphere()
   const material=i?new T.MeshBasicMaterial({vertexColors:true,toneMapped:false}):new T.MeshStandardMaterial({vertexColors:true,flatShading:true,roughness:.72,metalness:.12})
   material.side=T.DoubleSide
   const mesh=new T.Mesh(g,material)
   mesh.castShadow=mesh.receiveShadow=!i;root.add(mesh)
  })
  return root
 }
 return {box,beam,lamp,surface,finish}
}
const paint=[0x84251f,0x2e546d,0xe69e43,0xad4a2f,0x36545d,0x334761,0x739084,0xb83d2b,0x263c52,0xd5d1b9,0xc46736,0x2b596a,0x52383d]
export function carrier(seed=1,detail=true){
 const {box,beam,lamp,surface,finish}=workshop()
 const steel=0xb8c5cc,navy=0x101f34,rail=0x83909c
 // Waterline, flared bow, rub rail and forecastle, with true tapered sections.
 const form=[[-16.2,1.63],[-15.75,2.27],[-14,2.57],[-11,2.7],[8.4,2.7],[11.9,2.55],[13.7,2.07],[15.2,1.34],[16.5,.54],[17.15,0]]
 function point(i,side,h){
  const [x,width]=form[i],bow=Math.max(0,(x-11)/6),stern=Math.max(0,(-x-14)/3)
  return [x-(1-h)*bow*1.07+(1-h)*stern*.8,-.12+2.75*h+(.58*bow+.16*stern)*h,width*(.87+.13*h)*side]
 }
 for(let i=1;i<form.length;i++){
  for(const side of [-1,1]){
   for(const [lo,hi,c] of [[0,.155,0x932d21],[.155,.19,0x481f20],[.19,.8,navy],[.8,.835,0x29394e],[.835,.97,navy],[.97,1,0x87664a]]){
    const pts=[point(i-1,side,lo),point(i-1,side,hi),point(i,side,hi),point(i,side,lo)]
    surface(side===1?pts.reverse():pts,c)
   }
   for(const h of [1.04,1.12])beam(point(i-1,side,h),point(i,side,h),.027,rail)
  }
  surface([point(i-1,-1,1),point(i-1,1,1),point(i,1,1),point(i,-1,1)],0x414244)
 }
 surface([point(0,-1,0),point(0,1,0),point(0,1,1),point(0,-1,1)],navy)
 for(const s of [-1,1]){
  for(let i=-14;i<12;i+=1.25)box(i,2.81,s*2.65,.033,.33,.033,steel)
  for(let i=-13;i<13;i+=5.9)lamp(i,2.98,s*2.6,.55)
  for(let j=0;j<5;j++)box(11.4,1.02+j*.15,s*2.47,.18,.048,.06,steel)
  box(-10,3.05,s*2.32,1.1,.48,.32,0xdb5c23)
  box(-14,2.96,s*1.55,.55,.6,.55,0x3f4850)
  beam([12,3,s*2.35],[15,3.46,s*1.4],.035,steel)
  beam([14.8,3.2,0],[12.1,3.1,s*1.95],.03,navy)
 }
 // Forward anchor winch, light mast, bridge wings, radar and funnel.
 box(14,3.07,0,1.45,.42,1.09,0x434943);box(14.7,4,0,.095,2.43,.095,steel)
 box(14.7,4.7,0,.045,.045,1.32,steel);lamp(14.7,5.2,0,.7,'#b7e5ff')
 box(-11.2,4.28,0,3.05,3.34,3.86,0xbfcbd0)
 for(let i=0;i<4;i++){
  box(-11.15,3.07+i*.85,0,3.44,.09,4.15,0xd8dfdf)
  for(const side of [-1,1])for(let j=0;j<5;j++)box(-12.3+j*.52,3.47+i*.85,side*1.935,.29,.29,.055,(i+j+seed)%4?0x172633:0xffca77,(i+j+seed)%4===0)
  for(let j=0;j<6;j++)box(-9.65,3.49+i*.85,-1.5+j*.6,.09,.29,.29,(i+j)%4===0?0xffd398:0x172633,(i+j)%4===0)
 }
 box(-11,6.08,0,2.94,.21,5.4,0xe7e5d9);box(-10.9,6.48,0,2.6,.6,4.71,0x172636)
 for(let j=-4;j<=4;j++)box(-9.58,6.5,j*.5,.08,.6,.07,steel)
 box(-10.96,6.86,0,3,.22,5.25,0xd8ddda)
 box(-12.92,6.07,.7,1.05,2.78,1.23,0x98392b);box(-12.92,7.48,.7,1.09,.48,1.25,0x202431)
 box(-11,7.95,0,.095,2.12,.095,steel)
 for(const y of [7.4,8.2,8.72])box(-11,y,0,.1,.09,y===7.4?2.46:1.46,steel)
 for(const s of [-1,1]){beam([-11,6.9,s*1.8],[-11,8.7,0],.027,steel);lamp(-10.4,6.99,2.34*s,.9,s<0?'#68ffe8':'#ff7057')}
 lamp(-11,9.07,0,.95,'#fff0ce');lamp(-9.41,6.01,0,1.05)
 for(let i=0;i<7;i++)for(let j=0;j<5;j++){
  const x=-7.75+i*3.03,z=(j-2)*.91
  const levels= i===6?2:3+Number((seed+i*3+Math.floor(j/2))%5>1)
  for(let k=0;k<levels;k++){
   const y=3.075+k*.901,color=paint[(seed*7+i*11+j*17+k*5)%paint.length]
   box(x,y,z,2.95,.86,.86,color)
   if(!detail)continue
   if(j===0||j===4){
    const side=z+Math.sign(z)*.438
    for(let q=0;q<13;q++)surface([[x-1.4+q*.22,y-.36,side],[x-1.36+q*.22,y-.36,side],[x-1.36+q*.22,y+.36,side],[x-1.4+q*.22,y+.36,side]],0x263042)
    box(x-.97,y+.17,side,.5,.12,.02,0xc3b9a0)
   }
   if(i===6||i===0||k===levels-1)for(const u of [-.27,.27])box(x+(i===0?-1.48:1.48),y,z+u,.025,.78,.033,rail)
   if(k===levels-1)for(let q=0;q<11;q++){
    const a=x-1.32+q*.26
    surface([[a,y+.435,z-.36],[a,y+.435,z+.36],[a+.034,y+.435,z+.36],[a+.034,y+.435,z-.36]],0x47505a)
   }
  }
 }
 return finish()
}

export function gantry(){
 const {box,beam,lamp,finish}=workshop()
 const orange=0xe0802e,deep=0x99501f,ink=0x293b49,gray=0x657082
 for(const s of [-1,1]){
  const x=s*2.3
  for(const z of [-8,0]){
   box(x,.95,z,1.1,.95,3.7,ink)
   for(let q=-1;q<=1;q++)box(x,.61,z+q*1.22,1.28,.44,.94,deep)
   beam([x,1,z],[s*1.29,11,z*.78-1],.62,orange)
   lamp(x,1.88,z,.75)
  }
  beam([x,2,-8],[s*1.29,10,-1],.25,orange)
  beam([x,2,0],[s*1.29,10,-7.3],.25,deep)
  beam([s*1.29,10,-7.3],[s*1.29,18,-2.4],.36,orange)
  beam([s*1.29,10,-1],[s*1.29,18,-2.4],.49,orange)
  box(s*1.29,11,1,.43,.68,34,orange)
  for(let z=-15;z<18;z+=1.55){
   beam([s*1.29,10.65,z],[s*1.29,11.36,z+.78],.094,ink)
   beam([s*1.29,11.36,z+.78],[s*1.29,10.65,z+1.55],.094,ink)
  }
  for(const z of [-15,-11,6,12,17.8])beam([s*1.29,18,-2.4],[s*1.29,11.33,z],.059,gray)
  box(x,3,-4,.52,.61,9.3,orange)
  lamp(s*1.3,11.37,17.8,1.5);lamp(s*1.3,10.4,2,1.9)
 }
 for(const z of [-7.3,-1])box(0,10.3,z,3.23,1.09,.79,orange)
 for(let z=-15;z<18;z+=2.2)box(0,10.9,z,2.66,.24,.17,ink)
 box(0,17.95,-2.4,3.38,.48,.67,orange)
 box(0,12.5,-11.9,2.93,2.55,6.17,deep);box(0,13.82,-11.9,3.12,.18,6.46,gray)
 for(let j=0;j<6;j++)box(1.5,12.74,-14.45+j,.1,.6,.64,0xeeb779,true)
 box(0,10.1,1.95,1.42,1.31,1.2,0xa9afac);box(0,10.23,2.56,1.28,.55,.05,ink)
 lamp(0,18.6,-2.4,1.58,'#ff5240',false);lamp(0,12,-14,1.42)
 return finish()
}
export function terminal(){
 const {box,lamp,surface,finish}=workshop()
 box(0,-.43,-65,171,1.86,130,0x4f5360)
 box(0,.54,-16,167,.05,12,0x262e3b)
 for(const z of [-20,-12,-1,-9])box(0,.59,z,167,.05,.115,0xebc482)
 for(let x=-82;x<83;x+=5.3){
  box(x,.6,-16,2.65,.04,.095,0xdbd2bd)
  box(x,.14,.26,.81,1.42,.59,0x172331)
  box(x,.74,-.35,.71,.42,.51,0xe59834)
  box(x,.54,-7,.08,.05,7,0xe6e3c4)
 }
 for(let x=-80;x<83;x+=10){
  lamp(x,.7,.09,.93);box(x,1,-3,.3,.89,.43,0xdf932a)
 }
 for(let x=-78;x<=78;x+=15)for(let z=-30;z>-88;z-=14){
  const n=(x+80)*(z+140)
  for(let j=0;j<4;j++)for(let k=0;k<3;k++){
   const levels=2+((n+j*7+k*13)%3)
   for(let t=0;t<levels;t++)box(x+j*3.2,.99+1.04*t,z+k*1.25,3.11,1,1.14,paint[(n+7*j+11*k+5*t)%paint.length])
   if(k===2)surface([[x+j*3.2-.8,1,z+3.08],[x+j*3.2+.9,1,z+3.08],[x+j*3.2+.9,1.2,z+3.08],[x+j*3.2-.8,1.2,z+3.08]],0xeee0b6)
  }
 }
 for(let i=-2;i<=2;i++){
  box(i*33,5,-105,29,9,28,0x596577);box(i*33,9.7,-105,30,.57,29,0x7891a8)
  for(let q=-3;q<=3;q++){
   box(i*33+q*3.9,2.92,-90.9,3.21,4.77,.2,0x24354a)
   box(i*33+q*3.9,6.4,-90.88,3.34,.53,.16,q%3?0xedbe77:0x425469,!!(q%3))
  }
 }
 for(let x=-75;x<=75;x+=25)for(const z of [-11,-46,-88]){
  box(x,6,z,.17,11.3,.17,0x667688);box(x,11.8,z,1.3,.3,.73,0x363a43)
  lamp(x,11.72,z,2.1,z===-11?'#ffd79a':'#c4e6ff',z===-11)
 }
 return finish()
}
export function vehicle(){
 const {box,lamp,finish}=workshop()
 box(0,.93,0,4,.24,1.06,0x243443);box(.6,1.58,0,3.07,1.11,1,0xaa4830)
 box(-1.53,1.56,0,.93,1.38,1.1,0xc7cfd7);box(-1.61,1.77,0,.87,.45,1.13,0x182238)
 for(const s of [-.42,.42]){
  for(const x of [-1.5,.88,1.55])box(x,.77,s,.51,.46,.26,0x122031)
  lamp(-2,1.21,s,.51,'#d7f3ff',false)
 }
 return finish()
}
