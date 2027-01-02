// CPU path for kiosks and browsers without WebGL. Shares the live scene,
// camera, picking, GLB meshes and depth test with the hardware path.
import * as T from './dependencies/three.js'
export function softwareRenderer(){
 const domElement=document.createElement('canvas'),ctx=domElement.getContext('2d',{alpha:true})
 let w,h,pixels,image,depth
 const proj=new T.Matrix4(),mvp=new T.Matrix4(),normalMatrix=new T.Matrix3()
 const sun=new T.Vector3(-.56,.8,.5).normalize(), face=new T.Vector3()
 let points=new Float32Array(4096)
 const shade=new T.Color()
 function setSize(width,height){
  const scale=Math.min(1.3,1500/width,1000/height)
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
  pixels.fill(0)
  const frustum=new T.Frustum().setFromProjectionMatrix(proj)
  scene.traverseVisible(obj=>{
   if(!obj.isMesh||!obj.material?.color||!frustum.intersectsObject(obj))return
   const geo=obj.geometry,pos=geo.attributes.position,norm=geo.attributes.normal,idx=geo.index?.array
   if(points.length<pos.count*3)points=new Float32Array(pos.count*3)
   mvp.multiplyMatrices(proj,obj.matrixWorld);normalMatrix.getNormalMatrix(obj.matrixWorld)
   for(let i=0;i<pos.count;i++)face.fromBufferAttribute(pos,i).applyMatrix4(mvp).set((face.x+1)*w*.5,(1-face.y)*h*.5,face.z).toArray(points,i*3)
   shade.copy(obj.material.color).convertLinearToSRGB()
   const colors=geo.attributes.color
   if(colors&&!geo.srgb){
    geo.srgb=new Uint8ClampedArray(colors.count*3)
    for(let i=0;i<colors.count;i+=3){
     shade.fromBufferAttribute(colors,i).convertLinearToSRGB()
     geo.srgb[i*3]=255*shade.r; geo.srgb[i*3+1]=255*shade.g; geo.srgb[i*3+2]=255*shade.b
    }
   }
   const total=idx?idx.length:pos.count
   for(let i=0;i<total;i+=3){
    const a=idx?idx[i]:i,b=idx?idx[i+1]:i+1,c=idx?idx[i+2]:i+2
    const light=norm?Math.max(0,face.fromBufferAttribute(norm,a).applyNormalMatrix(normalMatrix).dot(sun)):.6
    const basic=obj.material.isMeshBasicMaterial,k=basic?1:.5+.46*light
    const rgb=colors? (0xff000000|((geo.srgb[a*3+2]*k)<<16)|((geo.srgb[a*3+1]*k)<<8)|(geo.srgb[a*3]*k)):(0xff000000|((shade.b*k*255)<<16)|((shade.g*k*255)<<8)|(shade.r*k*255))
    triangle(3*a,3*b,3*c,rgb)
   }
  })
  ctx.putImageData(image,0,0)
 }
 return {domElement,setSize,render,software:true,shadowMap:{},setPixelRatio(){}}
}
