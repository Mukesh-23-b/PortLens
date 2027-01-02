// Independent animated elevation of the selected berth.
export function animate(canvas,get,focus,progress){
 const c=canvas.getContext('2d'),paints=['#087982','#d14e32','#d98426','#21445c','#dedacb','#923e32','#15799c','#509686']
 let last=0,w=0,h=0,bg,theme='',t=0,phase=0,current='',entry=0
 const r=(x,y,w,h,k)=>{c.fillStyle=k;c.fillRect(x,y,w,h)}
 function grad(y,h,...list){let g=c.createLinearGradient(0,y,0,y+h);list.forEach((k,i)=>g.addColorStop(i/(list.length-1),k));return g}
 function line(x,y,a,b,k,d=1){c.strokeStyle=k;c.lineWidth=d;c.beginPath();c.moveTo(x,y);c.lineTo(a,b);c.stroke()}
 function poly(pts,k){c.fillStyle=k;c.beginPath();for(const [x,y] of pts)c.lineTo(x,y);c.closePath();c.fill()}
 function dot(x,y,z,k){c.fillStyle=k;c.beginPath();c.arc(x,y,z,0,6.29);c.fill()}
 function txt(text,x,y,size,color){c.fillStyle=color;c.font='bold '+size+'px Arial';c.fillText(text,x,y)}
 function box(x,y,z,t,col){
  r(x,y,z,t,col);r(x,y,z,1.2,'#fff7');r(x,y+t-2,z,2,'#10152266')
  for(let i=3;i<z;i+=4){r(x+i,y+2,1,t-5,'#001d2a40');r(x+i+1,y+2,1,t-5,'#fffcde30')}
  r(x+3,y+3,2,2,'#fff7');r(x+z-5,y+3,2,2,'#fff7')
 }
 function truck(x,y,z=1,load=true,col=paints[0]){
  c.save();c.translate(x,y);c.scale(z,z);r(-33,0,84,5,'#202f35');r(-31,-2,62,3,'#d68b43')
  if(load)box(-30,-25,60,23,col)
  poly([[33,1],[33,-23],[46,-23],[53,-12],[53,2]],'#eff0df')
  poly([[38,-19],[46,-19],[51,-11],[38,-11]],'#173449');r(32,-7,21,3,'#ec672b');r(50,-2,3,2,'#ffed96')
  for(const a of [-23,-13,28,45]){dot(a,5,5,'#132129');dot(a,5,2,'#b6bdbd')}c.restore()
 }
 function terrain(weather){
  const sunset=weather==='Dusk',rain=weather==='Rain',fog=weather==='Fog'
  r(-1000,-700,3200,1100,grad(-45,354,...(sunset?['#192c50','#835972','#f4a675','#f7deaa']:rain?['#304359','#829bb3','#adc1c9','#eef4ef']:['#1971a7','#64b1de','#c5e3ee','#ffefd3'])))
  for(let i=0;i<3;i++){let a=[[-900,340]];for(let x=-900;x<1900;x+=5)a.push([x,225+18*i+12*Math.cos(x/29+i)+19*Math.cos(x/66+3*i)+3*Math.sin(x/5)]);a.push([1900,340]);poly(a,['#7192a897','#5c7d9798','#526e81aa'][i])}
  for(let i=-27;i<65;i++){let x=i*30,y=267+14*Math.sin(i*31.5)+8*Math.cos(i*.9)
   r(x,y,29,310-y,i%3===0?'#758a98':'#899ba5')
   for(let n=0;n<4;n++)for(let j=0;j<3;j++)r(x+6+6*n,y+4+7*j,3,3,sunset?'#fde8a3':'#e5ecf1aa')
  }
  for(let x=-500;x<1700;x+=173){
   for(let j of [0,28]){line(x+j-5,304,x+j,210,'#5c7482',4);line(x+j,210,x+j+3,179,'#5c7482',3)}
   line(x-70,216,x+56,216,'#506e80',5);line(x-64,214,x,179,'#596d7c',1);line(x+3,179,x+54,213,'#596d7c',1)
  }
  r(-1000,293,3000,200,'#697882')
  for(let i=-20;i<45;i++)for(let j=0;j<3+(i%2);j++)box(i*44,295-j*15,43,15,paints[Math.abs(i*7+j*3)%8])
  r(-1000,-600,3200,940,fog?'#e4f1f3a6':sunset?'#53355236':'#dce5ec42')
  r(-1000,310,3200,65,grad(310,65,'#758892','#505e67'))
  for(let x=-900;x<1900;x+=38){r(x,330,16,1,'#fff4ce');r(x,354,22,2,'#efc667')}
  r(-1000,367,3200,37,grad(367,37,'#445663','#192f3d'));r(-1000,366,3200,2,'#ffdb9a')
  for(let x=-950;x<1900;x+=46){r(x,372,8,26,'#121f26');r(x+1,368,5,5,'#dfad48')}
  r(-1100,393,3200,1500,grad(393,150,sunset?'#4a5361':'#24758a','#094257','#052f42'))
  for(let j=0;j<1600;j++){let y=393+Math.random()*300,x=-300+Math.random()*1600;r(x,y,Math.random()*28,.6+Math.random(),j%3?'#acdddf40':'#081f2c55')}
 }
 function ship(v,x,jobs){
  c.save();c.translate(x,0)
  poly([[44,338],[572,338],[627,325],[611,370],[557,418],[84,418],[48,389]],grad(345,86,'#304658','#183442','#101e2d','#9c352a','#591c1d'))
  line(45,339,574,339,'#ebccc2',2);line(574,339,626,326,'#ebccc2',2)
  for(let j=0;j<34;j++)r(60+j*16,344,6,2,'#0a161a')
  for(let j=0;j<5;j++)r(571,374+j*3,6,1,'#fcdbbf')
  for(let j=0;j<9;j++){r(67+j*58,349,1,51,'#fff1');r(65+j*58,349,1,52,'#07152455')}
  txt(v.name.toUpperCase().slice(0,16),435,372,14,'#e6e2d4')
  r(93,247,50,91,'#d7dfdc');r(93,247,13,91,'#8a9ea5')
  for(let a=0;a<4;a++){r(88,257+a*18,59,2,'#eaece5');for(let j=0;j<4;j++)r(110+j*8,262+a*18,4,5,'#143142')}
  r(75,232,83,18,'#f4eee2');r(71,231,91,4,'#d8d7ca');for(let i=0;i<11;i++)r(78+i*7,237,5,6,'#173649')
  r(110,191,3,42,'#efece1');r(95,207,28,2,'#edf1f0');r(102,199,19,2,'#f7f6ef');dot(111,190,2,'#ff8453');r(72,273,14,65,'#bb4934');r(72,266,14,14,'#183945')
  for(let j=0;j<7;j++)for(let k=0;k<4;k++)if((j===3&&k<3&&jobs||k*7+j<jobs)&&!(j===3&&k===3))box(149+61*j,315-24*k,60,23,paints[(k*5+j*11)%8])
  line(595,332,595,302,'#f6efdb',2);r(595,304,11,6,'#e85c3b');c.restore()
 }
 function crane(ok){
  let steel=ok?'#db4c22':'#6a6e6e',edge=ok?'#803321':'#4e5254'
  const girder=(x,y,b,z,d)=>{line(x,y,b,z,edge,d+3);line(x-1,y-1,b-1,z-1,steel,d);line(x-3,y-3,b-3,z-3,'#fff1bc75',1.6)}
  for(const x of [680,868]){girder(x,351,x+(x===680?44:-44),138,13);r(x-22,347,44,10,edge);for(let j=-3;j<=3;j++)dot(x+6*j,359,3.4,'#152538')}
  girder(724,138,742,48,9);girder(824,138,810,48,9);girder(740,48,812,48,8)
  for(const a of [0,4])for(const [x,y]of [[260,742],[434,742],[558,742],[961,810]])line(x,127+a,y,48+a,'#393f45',1.8)
  girder(251,125,970,125,5);girder(251,145,970,145,8)
  for(let i=0;i<34;i++)line(251+i*21,i%2?125:145,272+i*21,i%2?145:125,steel,4)
  for(let i=0;i<60;i++)r(251+i*12,114,1,11,'#343d42');line(251,114,962,114,edge)
  r(709,93,131,38,'#e4e6e3');r(708,112,132,15,steel);r(739,93,93,16,'#f4f2ee');txt('PORTLENS   /   '+focus(),744,105,10,'#263744')
  r(700,172,32,26,'#e0ddd1');r(703,175,24,15,'#16435c');girder(688,221,860,221,7)
  for(let i=0;i<26;i++)r(812+i*1.55,148+i*7.5,10,1.2,'#ffdd88')
  for(let x of [251,742,810,970])dot(x,x>300&&x<900?41:119,3,Math.sin(t*4)>0?'#ff5031':'#742e23')
 }
 const ease=t=>t<0?0:t>1?1:t*t*(3-2*t)
 function frame(ms){
  requestAnimationFrame(frame)
  if(!canvas.clientWidth||!canvas.clientHeight||ms-last<32||!get())return
  const delta=Math.min(70,ms-last);last=ms;t+=delta/1000
  const s=get(),b=s.bookings.find(b=>b.berth===focus()&&b.status==='active'),v=s.ships.find(v=>v.berth===focus()),active=b&&!b.paused,ready=s.cranes.some(cr=>cr.berth===focus()&&cr.status==='ready'&&(!b||b.crane===cr.id))
  if(v?.id!==current){current=v?.id;entry=t;phase=0}
  if(active&&t-entry>1.45)phase+=delta/1000
  if(w!==canvas.clientWidth||h!==canvas.clientHeight||theme!==s.weather){
   w=canvas.clientWidth;h=canvas.clientHeight;theme=s.weather;let scale=Math.min(w/960,h/450)
   let dpr=Math.min(2,devicePixelRatio||1);canvas.width=w*dpr;canvas.height=h*dpr;c.setTransform(scale*dpr,0,0,scale*dpr,(w/2-500*scale)*dpr,(h/2-245*scale)*dpr)
   terrain(s.weather);bg=document.createElement('canvas');bg.width=canvas.width;bg.height=canvas.height;bg.getContext('2d').drawImage(canvas,0,0)
  }
  c.save();c.resetTransform();c.drawImage(bg,0,0);c.restore()
  for(let j=0;j<145;j++)r((j*83+t*19)%1400-170,394+(j*277)%188,5+j%21,1,'#93f4fa5a')
  for(let j=0;j<4;j++)truck((j*385+t*39)%1540-280,316,.59,true,paints[(j+2)%8])
  const step=phase%11,dx=ease((step-3.4)/2.2)-ease((step-9)/2),x=362+407*dx
  const y=172+69*(ease(step/1.7)-ease((step-1.9)/1.5))+149*(ease((step-5.6)/1.8)-ease((step-7.6)/1.4))
  const attached=step>=1.8&&step<7.5,load=paints[(Math.floor(phase/11)*3+1)%8]
  if(v){const vx=b?-610*(1-ease((t-entry)/1.6)):0;ship(v,vx,b?Math.ceil((1-progress(b))*28):v.status==='turnover'?0:26);if(b&&step<1.8)box(332+vx,243,60,23,load)}
  crane(ready)
  if(b)truck(769+(step<9.6?390*ease((step-8)/1.6):-175*(1-ease((step-9.6)/1.4))),348,1,step>=7.5&&step<9.6,load)
  const hookY=b?y:175,hx=b?x:554
  r(hx-23,142,46,11,'#293f50')
  for(const i of [-17,-13,13,17])line(hx+i,152,hx+i*1.45,hookY,'#22343e',1.5)
  r(hx-32,hookY-2,64,5,'#ffb626')
  if(attached&&b)box(hx-30,hookY+2,60,23,load)
  if(s.weather==='Rain')for(let j=0;j<250;j++){let x=(j*433-t*44)%1700-300,y=(t*555+j*93)%850-200;line(x,y,x-2,y+9,'#b7e4ef80')}
 }
 requestAnimationFrame(frame)
}
