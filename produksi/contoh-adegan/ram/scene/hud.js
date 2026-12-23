import * as T from 'three'
export const rig=new URLSearchParams(location.search).get('rig')||'B',alt=rig==='B'
export const ease=t=>{t=Math.max(0,Math.min(1,t));return t*t*(3-2*t)}
export function study(scene){
 let triangles=0,materials=new Set()
 scene.traverse(x=>{if(x.isMesh){triangles+=(x.geometry.index?.count||x.geometry.attributes.position.count)/3;materials.add(x.material.name||x.material.type)}})
 window.study={rig,triangles,materials:[...materials]}
}
export function point(obj,camera,x=0,y=0,z=0){
 camera.updateMatrixWorld();obj.updateWorldMatrix(true,false)
 const q=new T.Vector3(x,y,z).applyMatrix4(obj.matrixWorld).project(camera)
 return [500*(q.x+1),888.89*(1-q.y)]
}
export function timing(b,t){
 const f=Math.max(0,Math.min(t*30,b.adegan.at(-1).sampai-.001))
 const i=b.adegan.findIndex(a=>f<a.sampai),a=b.adegan[i]
 return [i,(f-a.dari)/(a.sampai-a.dari)]
}
export function draw(ctx,t,w,h,b,tag){
 const [i,u]=timing(b,t),a=b.adegan[i],c=b.accent
 ctx.save();ctx.scale(w/1000,h/1777.78)
 function label(x,y,s,size,weight,align,col){
  ctx.font=weight+' '+size+'px "Inter Unlayer",sans-serif';ctx.textAlign=align
  ctx.shadowBlur=w*.012;ctx.shadowColor='#000c';ctx.shadowOffsetY=w*.002
  ctx.lineWidth=3;ctx.strokeStyle='#05091055';ctx.strokeText(s,x,y,812)
  ctx.fillStyle=col;ctx.fillText(s,x,y,812);ctx.shadowBlur=0;ctx.shadowOffsetY=0
 }
 let mood=ctx.createLinearGradient(0,0,0,1778)
 for(const [k,col] of [[0,'#030709d3'],[.19,'#05081167'],[.32,'#05061100'],[.61,'#03061900'],[.79,'#04080980'],[1,'#030409c9']])mood.addColorStop(k,col)
 ctx.fillStyle=mood;ctx.fillRect(0,0,1000,1778)
 label(90,177,'U N L A Y E R',25,760,'left','#ffffffed')
 let [x,y]=(a.atas.split(" / ")[Math.min(a.atas.split(" / ").length-1,Math.floor(u*a.atas.split(" / ").length))]).split('|')
 label(480,(y?322:369)+6*(1-ease(u*14)),x,73,820,'center','#fffdf8')
 if(y)label(480,409,y,78,840,'center',c)
 if(b.id==='LAB-RUMPUT'&&i<2){
 label(95,1211,i?'Rp158.723.744':'Rp281.900',61,810,'left',c)
 label(95,1267,i?'Contoh harga  •  Indoteknik':'Contoh harga  •  Blibli',32,610,'left','#fff9ec')
 label(95,1312,i?'Greenmaster RM22  •  sebelum PPN':'Xenon CDGT360',29,570,'left','#fff9ec')
 }
 if(tag){
 const [name,xx,yy,x2,y2]=tag
 if(xx>12&&xx<977&&yy>438&&yy<1278){
 ctx.save();ctx.strokeStyle='#fff7d8';ctx.lineWidth=2.8;ctx.beginPath();ctx.moveTo(xx,yy);ctx.lineTo(x2+44,y2-18);ctx.lineTo(x2,y2-18);ctx.stroke()
 ctx.beginPath();ctx.arc(xx,yy,7,0,Math.PI*2);ctx.fillStyle=c;ctx.fill()
 label(x2,y2+29,name,39,710,'left',c);ctx.restore()
 }}
 if(a.bawah)label(480,1396,a.bawah,b.id==='LAB-RUMPUT'&&i<2?27:36,640,'center','#fffdf7')
 ctx.restore()
}