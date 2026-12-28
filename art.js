// Original brass engraving for the idle trade pane.
const art=document.getElementById('art')
function engraving(){
 const c=art.getContext('2d'),w=art.clientWidth,h=art.clientHeight,d=devicePixelRatio
 if(!w||!h)return
 art.width=w*d;art.height=h*d;c.scale(d,d)
 let seed=101
 const rand=()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296)
 function line(x,y,a,b,color,width=1){c.beginPath();c.moveTo(x,y);c.lineTo(a,b);c.strokeStyle=color;c.lineWidth=width;c.stroke()}
 function ring(r,color,width=1){c.beginPath();c.arc(0,0,r,0,Math.PI*2);c.strokeStyle=color;c.lineWidth=width;c.stroke()}
 function shape(p,fill,stroke){
   c.beginPath();for(const [x,y] of p)c.lineTo(x,y)
   c.closePath();c.fillStyle=fill;c.fill()
   if(stroke){c.lineWidth=.8;c.strokeStyle=stroke;c.stroke()}
 }
 const y=h*.335,s=Math.min(h/900,w/790)
 const g=c.createRadialGradient(w/2,y,0,w/2,y,Math.max(w,h)*.69)
 g.addColorStop(0,'#48301a');g.addColorStop(.25,'#211c16');g.addColorStop(.62,'#101113');g.addColorStop(1,'#0a0b0d')
 c.fillStyle=g;c.fillRect(0,0,w,h)
 for(let i=0;i<Math.floor(w*h/680);i++){c.globalAlpha=rand()*.45;c.fillStyle='#dbb578';c.fillRect(rand()*w,rand()*h,rand()*1.6,.95)}
 c.globalAlpha=1
 c.save();c.translate(w/2,y);c.scale(s,s)
 for(let i=0;i<500;i++){
   c.rotate(Math.PI*2/500)
   const n=rand()
   line(0,102,0,130+n*n*126,'rgba(206,153,78,'+(.03+rand()*.22)+')',rand()+.2)
 }
 for(const [r,col] of [[229,'#b9914833'],[185,'#896434'],[178,'#70502e'],[141,'#c49a5259'],[119,'#ba8749'],[111,'#dea953']])ring(r,col)
 for(let i=0;i<120;i++){
   c.rotate(Math.PI/60)
   line(0,166,0,i%5?174:185,i%5?'#845c32':'#d4ab66')
   if(i%10===0)shape([[0,180],[3,185],[0,192],[-3,185]],'#d5af72')
 }
 const gleam=c.createRadialGradient(0,0,85,0,0,146)
 gleam.addColorStop(0,'#ffe9a5');gleam.addColorStop(.38,'#df9f3e');gleam.addColorStop(1,'#ffaf3400')
 c.fillStyle=gleam;c.beginPath();c.arc(0,0,146,0,7);c.fill()
 c.fillStyle='#111112';c.beginPath();c.arc(0,0,105,0,7);c.fill()
 ring(104,'#fae1aa',1.6);ring(94,'#553d26')
 for(const m of [-1,1]){
   c.save();c.scale(m,1)
   line(105,0,325,0,'#ae83483d')
   shape([[168,0],[210,-4],[287,0],[210,4]],'#896337')
   shape([[0,-129],[22,-82],[12,-58],[10,122],[0,224]],m===1?'#b58a4a':'#ffe4a7','#ffe4a7')
   shape([[0,-97],[11,-75],[5,-56],[3,89],[0,163]],m===1?'#765026':'#ac773c')
   shape([[0,-105],[57,-112],[103,-138],[85,-110],[35,-78],[0,-73]],'#171411','#e1ad60')
   shape([[0,-99],[62,-109],[87,-123],[65,-104],[0,-83]],'#c19857')
   shape([[0,-124],[8,-139],[6,-197],[0,-211]],m===1?'#9c733d':'#e3b465','#edcc85')
   for(let j=0;j<6;j++)line(0,-143-j*8,7,-148-j*8,'#3e2a16',2)
   c.restore()
 }
 shape([[0,-238],[13,-213],[0,-187],[-13,-213]],'#473019','#fddd99')
 shape([[0,-223],[5,-213],[0,-203],[-5,-213]],'#ffdb89')
 shape([[0,-128],[18,-93],[0,-55],[-18,-93]],'#2f2012','#f6ce84')
 shape([[0,-113],[9,-93],[0,-73],[-9,-93]],'#ffdb8e')
 shape([[0,-113],[9,-93],[0,-73]],'#ae6228')
 line(0,-50,0,205,'#f7d491',1)
 c.restore()
 for(const side of [1,-1]){
  c.save();if(side<0){c.translate(w,0);c.scale(-1,1)}
  for(let j=0;j<4;j++){
   const points=[[0,h]]
   for(let i=0;i<=150;i++){
     const t=i/150,x=t*w*.65,yy=h*(.49+j*.108+t*.52+Math.sin(t*14+j)*.067+Math.sin(t*33+j)*.03+rand()*.04)
     points.push([x,yy])
   }
   points.push([w*.65,h]);shape(points,['#191918','#151616','#101112','#0c0d0e'][j],'#8c6c3838')
   for(const [x,yy] of points)line(x,yy,x-15,yy+rand()*72,'#b9955620')
  }
  c.restore()
 }
 const shade=c.createLinearGradient(0,h*.55,0,h)
 shade.addColorStop(0,'#0d0e1000');shade.addColorStop(1,'#0a0b0dda')
 c.fillStyle=shade;c.fillRect(0,h*.55,w,h*.45)
 for(const x of [18,w-18])for(const a of [18,h-18]){
  line(x,a,x+(x<30?1:-1)*32,a,'#745631');line(x,a,x,a+(a<30?1:-1)*32,'#745631')
 }
}
new ResizeObserver(engraving).observe(art)
