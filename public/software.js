// CPU path for kiosks and browsers without WebGL. Shares the live scene,
// camera, picking, GLB meshes and depth test with the hardware path.
import * as T from './dependencies/three.js'
export function softwareRenderer(){
 const domElement=document.createElement('canvas'),ctx=domElement.getContext('2d',{alpha:false})
 let w,h,pixels,image,depth
 const proj=new T.Matrix4(),mvp=new T.Matrix4(),normalMatrix=new T.Matrix3()
 const sun=new T.Vector3(-.56,.8,.5).normalize(), face=new T.Vector3()
 let points=new Float32Array(4096)
 const shade=new T.Color()
 function setSize(width,height){
  const scale=Math.min(1.3,1100/width,750/height)
  w=domElement.width=Math.round(width*scale);h=domElement.height=Math.round(height*scale)
  image=ctx.createImageData(w,h);pixels=new Uint32Array(image.data.buffer);depth=new Float32Array(w*h)
 }
 function triangle(a,b,c,color){
  const x=points[a],y=points[a+1],z=points[a+2], bx=points[b],by=points[b+1],bz=points[b+2],cx=points[c],cy=points[c+1],cz=points[c+2]
  if(Math.min(z,bz,cz)<-1||Math.max(z,bz,cz)>1)return
  const dx=bx-x,dy=by-y,ex=cx-x,ey=cy-y,area=dx*ey-ex*dy
  if(Math.abs(area)<.15)return
  const l=Math.max(0,Math.ceil(Math.min(x,bx,cx))),r=Math.min(w-1,Math.floor(Math.max(x,bx,cx)))
  const top=Math.max(0,Math.ceil(Math.min(y,by,cy))),bottom=Math.min(h-1,Math.floor(Math.max(y,by,cy)))
  if(l>r||top>bottom)return
  const du=ey/area,dv=-dy/area
  for(let j=top;j<=bottom;j++){
   let u=(l-x)*du-(j-y)*ex/area,v=(l-x)*dv+(j-y)*dx/area
   for(let i=l,k=j*w+l;i<=r;i++,k++,u+=du,v+=dv){
    if(u<-.00001||v<-.00001||u+v>1.00001)continue
    const d=z+u*(bz-z)+v*(cz-z)
    if(d<depth[k]){depth[k]=d;pixels[k]=color}
   }
  }
 }
 function render(scene,camera){
  if(!w||!h)return
  scene.updateMatrixWorld();camera.updateMatrixWorld();proj.multiplyMatrices(camera.projectionMatrix,camera.matrixWorldInverse)
  depth.fill(2)
  const horizon=Math.max(0,Math.min(h,h*(.5+camera.matrixWorld.elements[6]*camera.projectionMatrix.elements[5]*.5/Math.max(.01,camera.matrixWorld.elements[5]))))
  const t=performance.now()*.001
  for(let y=0;y<h;y++){
   const sky=y<horizon,f=sky?y/horizon:1-(y-horizon)/(h-horizon)
   const g=sky?35+80*f:53+44*f+Math.sin(y*.6+t)*3,b=sky?60+90*f:86+39*f
   const rgb=0xff000000|(b<<16)|(g<<8)|(sky?25+55*f:10+15*f)
   pixels.fill(rgb,y*w,(y+1)*w)
   if(!sky)for(let i=0;i<5;i++){
    const u=y*w+Math.floor((.5+.47*Math.sin(y*54.1+i*12+t*.07))*w)
    pixels.fill(rgb+0x0a0a09,u,Math.min((y+1)*w,u+2+Math.floor(y/h*18)))
   }
  }
  scene.traverseVisible(obj=>{
   if(!obj.isMesh||!obj.material?.color)return
   const geo=obj.geometry,pos=geo.attributes.position,norm=geo.attributes.normal,idx=geo.index?.array
   if(points.length<pos.count*3)points=new Float32Array(pos.count*3)
   mvp.multiplyMatrices(proj,obj.matrixWorld);normalMatrix.getNormalMatrix(obj.matrixWorld)
   for(let i=0;i<pos.count;i++)face.fromBufferAttribute(pos,i).applyMatrix4(mvp).set((face.x+1)*w*.5,(1-face.y)*h*.5,face.z).toArray(points,i*3)
   shade.copy(obj.material.color).convertLinearToSRGB()
   const total=idx?idx.length:pos.count
   for(let i=0;i<total;i+=3){
    const a=idx?idx[i]:i,b=idx?idx[i+1]:i+1,c=idx?idx[i+2]:i+2
    const light=norm?Math.max(0,face.fromBufferAttribute(norm,a).applyNormalMatrix(normalMatrix).dot(sun)):.6
    const k=obj.material.isMeshBasicMaterial?255:142+113*light
    const rgb=0xff000000|((shade.b*k)<<16)|((shade.g*k)<<8)|(shade.r*k)
    triangle(3*a,3*b,3*c,rgb)
   }
  })
  ctx.putImageData(image,0,0)
 }
 return {domElement,setSize,render,software:true,shadowMap:{},setPixelRatio(){}}
}
