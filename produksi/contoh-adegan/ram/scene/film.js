import {draw,timing,ease} from './hud.js'
import * as T from 'three'
import {RoundedBoxGeometry} from 'three/addons/geometries/RoundedBoxGeometry.js'
import {pasangHdri} from 'kit/aset.js'
export default async function ram(S){
const {scene,camera}=S,board=await(await fetch('/episode/board.json')).json(), V=(...a)=>new T.Vector3(...a)
const {sin,cos,PI,min,max}=Math, sat=u=>min(1,max(0,u)),smooth=u=>sat(u)**2*(3-2*sat(u))
let seed=713;function rand(){seed=(Math.imul(seed,1664525)+1013904223)>>>0;return seed/4294967296}
camera.near=.3;camera.far=3000;camera.updateProjectionMatrix()
await pasangHdri(S,'hdri/university_workshop-2k.hdr',{intensitas:.84,putar:1.42})
const group=(p=scene)=>{let g=new T.Group;p.add(g);return g},pc=group(),floor=group(),lab=group(),dc=group()
function mat(color,metalness=.25,roughness=.45,o={}){return new T.MeshStandardMaterial({color,metalness,roughness,...o})}
function tex(w,h,fn){let c=document.createElement('canvas');c.width=w;c.height=h;fn(c.getContext('2d'),w,h);let t=new T.CanvasTexture(c);t.colorSpace=T.SRGBColorSpace;t.anisotropy=8;return t}
function grain(c,w,h,n){let l=c.getImageData(0,0,w,h),d=l.data;for(let j=0;j<d.length;j+=4){let a=(rand()-.5)*n;d[j]+=a;d[j+1]+=a;d[j+2]+=a}c.putImageData(l,0,0)}
const cube=new T.BoxGeometry(1,1,1),flat=new T.PlaneGeometry(1,1),cache=new Map
function add(p,g,m,x,y,z,w=1,h=1,d=1){let a=new T.Mesh(g,m);a.position.set(x,y,z);a.scale.set(w,h,d);p.add(a);return a}
function box(p,m,x,y,z,w,h,d,r=0){if(!r)return add(p,cube,m,x,y,z,w,h,d)
let k=[w,h,d,r].join();if(!cache.has(k))cache.set(k,new RoundedBoxGeometry(w,h,d,2,r));return add(p,cache.get(k),m,x,y,z)}
function panel(p,m,x,y,z,w,h){return add(p,flat,m,x,y,z,w,h)}
function disk(p,m,x,y,z,r,d){let a=add(p,new T.CylinderGeometry(r,r,d,96),m,x,y,z);a.rotation.x=PI/2;return a}
const sets=new Map
function repeat(p,m,x,y,z,w,h,d){if(!sets.has(p))sets.set(p,new Map);let a=sets.get(p);if(!a.has(m))a.set(m,[]);a.get(m).push(new T.Matrix4().makeScale(w,h,d).setPosition(x,y,z))}
const jet=mat(0x151c22,.18,.51),rubber=mat(0x090d10,.16,.71),al=mat(0xaab4bf,.91,.27),gold=mat(0xffbe55,.83,.245),cu=mat(0xb36d35,.82,.31),tin=mat(0x99a7ad,.87,.35),cer=mat(0x564431,.26,.38),black=mat(0x20252b,.31,.39)
// Multiscale machining. Planar linear brush for extrusions, circular tool tracks on turned faces.
function marks(turn){
 const height=tex(1024,1024,(c,w,h)=>{
 c.fillStyle='#bbbbbb';c.fillRect(0,0,w,h)
 for(let i=0;i<1400;i++){
 const r=rand()*(turn?732:1024)
 c.strokeStyle='rgba('+(rand()>.52?'255,255,255,':'22,22,22,')+(.06+rand()**3*.42)+')'
 c.lineWidth=.24+rand()*.99;c.beginPath()
 if(turn)c.arc(512,512,r,0,7);else {let x=rand()*1300-710;c.moveTo(x,r);c.lineTo(x+100+rand()*930,r)}
 c.stroke()}
 for(let i=0;i<58;i++){let x=1024*rand(),y=1024*rand();c.strokeStyle='rgba(22,22,22,.33)';c.lineWidth=.62;c.beginPath();c.moveTo(x,y);c.lineTo(x+92*rand(),y+rand()*51-30);c.stroke()}
 grain(c,w,h,24)})
 height.colorSpace=T.NoColorSpace
 return height
}
const groove=marks(true),brush=marks(false)
function mach(m,map,scale){
 m.bumpMap=m.roughnessMap=map;m.bumpScale=scale*1.8;m.roughness*=1.29;m.needsUpdate=true;return m
}
mach(tin,brush,.032);mach(al,brush,.039);mach(cu,brush,.008);mach(gold,brush,.004)
const bright=mach(mat(0xedebe7,.92,.205),groove,.028),dull=mach(mat(0x9cabb6,.78,.335),groove,.034)
const satin=mach(mat(0xc3ccd0,.84,.28),brush,.054),brass=mach(mat(0xda9b55,.82,.244),brush,.016)
const blueSteel=mach(mat(0x344255,.8,.34),brush,.03),enamel=mach(mat(0xebece6,.39,.38),brush,.019)
const cap=new T.CylinderGeometry(1,1,1,24),hex=new T.CylinderGeometry(1,1,1,6)
function bolt(p,x,y,z,r,style=0){
 for(let [geo,m,z0,r0,d] of [[cap,rubber,0,1.17,.16],[cap,style?blueSteel:bright,.13,.97,.27],[hex,jet,.28,.57,.064],[hex,rubber,.314,.41,.022]]){
 let a=add(p,geo,m,x,y,z+z0*r,r0*r,d*r,r0*r);a.rotation.set(PI/2,(x+y)*.12,0)}
}
function tag(p,x,y,z,w,h,code){
 let t=tex(512,160,(c,w,h)=>{
 c.fillStyle='#d9dedd';c.fillRect(0,0,w,h);c.fillStyle='#15202b'
 c.font='bold 48px monospace';c.fillText(code,23,64,459)
 for(let i=25;i<473;){let s=2+~~(rand()*7);c.fillRect(i,82,s,52);i+=s+rand()*5+2}
 grain(c,w,h,17)})
 return panel(p,mat(0xffffff,.34,.49,{map:t}),x,y,z,w,h)
}

const key=new T.DirectionalLight(0xe2f3ff,2.38);key.position.set(-26,54,37);scene.add(key)
const edge=new T.DirectionalLight(0xa4d8ff,3.4);edge.position.set(3,60,-7);scene.add(edge)
const fill=new T.DirectionalLight(0xffe1bb,2.1);fill.position.set(48,-19,8);scene.add(fill)
const textmap=tex(768,968,(c,w,h)=>{
 c.fillStyle='#202326';c.fillRect(0,0,w,h);c.fillStyle='#a5a9ac';c.font='600 67px monospace';c.fillText('D5   2G×8',111,275)
 c.font='52px monospace';c.fillText('U5A  46  1V1',111,362);c.fillText('8   F6  052',111,438)
 c.font='bold 55px monospace';c.fillText('M   524A',111,654);c.fillStyle='#101414';c.beginPath();c.arc(81,867,27,0,7);c.fill()
 for(let i=0;i<15;i++)for(let j=0;j<15;j++)if(rand()>.51)c.fillRect(525+i*9,559+j*9,9,9)
 grain(c,w,h,56)})
const packageTop=mat(0xffffff,.16,.58,{map:textmap,bumpMap:textmap,bumpScale:.016})
let plate=tex(4096,960,(c,w,h)=>{
 c.fillStyle='#102e30';c.fillRect(0,0,w,h)
 for(let j=0;j<630;j++){let x=rand()*w,y=rand()*h,k=rand()>.5?-1:1
 c.beginPath();c.moveTo(x,y);c.lineTo(x,y-100);c.lineTo(x+k*64,y-164);c.lineTo(x+k*64,y-274);c.lineWidth=rand()*3+2;c.strokeStyle=rand()>.34?'#183f42':'#0a2928';c.stroke()
 c.fillStyle='#906b41';c.beginPath();c.arc(x,y,4.8,0,7);c.fill();c.fillStyle='#05211d';c.beginPath();c.arc(x,y,3.25,0,7);c.fill()}
 for(let j=0;j<8;j++){let x=w/2+((j<4?-1:1)*(14+13*(j%4)))*w/133.35;c.shadowBlur=34;c.shadowColor='#010906';c.fillStyle='#010808';c.fillRect(x-162,203,324,427);c.shadowBlur=0;c.strokeStyle='#d8dacf';c.lineWidth=3;c.strokeRect(x-175,189,350,460)
 c.font='26px monospace';c.fillStyle='#dce2df';c.fillText('U0'+(j+1)+'    ◁     C16',x-166,171)}
 c.font='bold 46px monospace';c.fillText('DDR5     16GB     1Rx8   //   5600',190,79);c.fillText('VDD 1.1V     •      DIMM     REV. A',2745,79);grain(c,w,h,10)})
const pcb=mat(0xffffff,.385,.318,{map:plate,bumpMap:plate,bumpScale:.019})
// Dimensions in mm. Contact gap, passives and board art are illustrative.
const ram=group(pc);box(ram,mat(0x164d3c),0,2.2,-.63,133.35,26.85,1.24,.24)
for(const dir of [-1,1])box(ram,mat(0x19493a),dir<0?-34.2:33.35,-13.28,-.63,dir<0?64.8:66.6,4.63,1.23,.12)
panel(ram,pcb,0,2.2,0,133.26,26.7)
for(let i=0;i<144;i++){let x=(i-71.5)*.9+(i<71?-.97:1)
 repeat(ram,gold,x,-13.36,.019,.687,4.22,.058);repeat(ram,gold,x,-13.36,-1.261,.687,4.22,.058)}
const mask=new T.Plane(V(1,0,0),0)
const lid=black.clone(),face=packageTop.clone(); lid.clippingPlanes=face.clippingPlanes=[mask];lid.side=T.DoubleSide
for(let i=0;i<8;i++){let x=(i<4?-1:1)*(14+13*(i%4));box(ram,rubber,x,4.22,.14,10.7,13.15,.27,.07)
 box(ram,i===4?lid:black,x,4.22,.78,10.51,12.99,1.04,.155)
 panel(ram,i===4?face:packageTop,x,4.22,1.31,10.26,12.72)
 for(let j=-3;j<4;j++)for(let k=0;k<2;k++){let y=-5.34-k*2.57+(rand()-.5)*.14,X=x+j*1.51+(rand()-.5)*.077
 if(rand()<.18)continue
 repeat(ram,rubber,X,y,.06,.92,2,.11);box(ram,tin,X,y,.31,.72,1.45,.53,.086);box(ram,rand()>.55?cer:jet,X,y,.34,.75,.89,.57,.072)}
 for(let j=0;j<12;j++)repeat(ram,al,x-5+j*.92,12.01,.22,.57,.31,.3)
}
for(let k=0;k<2;k++){let y=7-k*10;box(ram,black,0,y,.62,5.6,5.34,1.21,.15);for(let i=-4;i<=4;i++)for(let j of [-1,1])repeat(ram,tin,i*.56,y+j*2.87,.18,.26,1.02,.3)}
for(let i=0;i<20;i++){let x=i<10?-5.37:5.37,y=10.2-2*(i%10);repeat(ram,al,x,y,.34,2.5,1.3,.66);repeat(ram,cer,x,y,.36,1.49,1.35,.68)}
const base=group(pc)
let pad=tex(1536,1536,(c,w,h)=>{c.fillStyle='#192127';c.fillRect(0,0,w,h);for(let i=0;i<w;i+=96){c.fillStyle='#212930';c.fillRect(i,0,1.9,h);c.fillRect(0,i,w,1.9)}grain(c,w,h,19)})
panel(base,mat(0xffffff,.28,.62,{map:pad,bumpMap:pad,bumpScale:.08}),0,0,-1.29,320,320)
let shadow=tex(1024,256,(c,w,h)=>{c.shadowBlur=17;c.shadowColor='#000';c.fillRect(33,23,w-75,h-47)})
panel(base,new T.MeshBasicMaterial({map:shadow,transparent:true,depthWrite:false}),.85,-1,-1.26,145,38)
for(let i=0;i<2;i++){let x=[-61,-48,31,55][i],y=[37,50,-47,28][i];panel(base,new T.MeshBasicMaterial({map:shadow,transparent:true,depthWrite:false}),x+1.55,y-1.16,-1.25,8,10);disk(base,al,x,y,.64,3.6,3.8);disk(base,jet,x,y,2.56,2.94,.13);box(base,al,x,y,2.64,4,.67,.18);box(base,al,x,y,2.64,.67,4,.18)}
panel(base,new T.MeshBasicMaterial({map:shadow,transparent:true,depthWrite:false}),37,54,-1.25,32,26);for(let j=0;j<7;j++)box(base,jet,22+j*4,57,2.8,2.6,21,8,.38)
const mb=group(pc)
box(mb,jet,0,-20,-5,211,2.5,165)
for(let i=0;i<3;i++){
 let z=-.63-i*12
 box(mb,black,0,-15.14,z,135,8,6.54,.38)
 box(mb,rubber,0,-11.06,z,132,.26,2.33)
 for(let x of [-1,1]){box(mb,tin,x*69,-10,z,4,16,7,.6);box(mb,black,x*69,-1.7,z,5,3,7,.39)}
 for(let j=0;j<140;j++)repeat(mb,tin,(j-70)*.94,-17,z+3.23,.47,3,.61)
}
for(let i=0;i<23;i++){let x=-84+7*i;box(mb,jet,x,-16,14,5,5,5,.35)
 for(let j=0;j<3;j++)repeat(mb,al,x+j-1,-17.5,16.7,.53,2,.62)}
for(let i=0;i<50;i++)repeat(mb,al,-76+2.6*i,-2,-54,1.35,31,15)
// Wafer on an electrostatic chuck. Iridescent areas are graphic, not metrology.
const dies=tex(2048,2048,(c,w,h)=>{
 c.fillStyle='#1c2636';c.fillRect(0,0,w,h)
 for(let y=-26;y<h;y+=102)for(let x=-32;x<w;x+=84){
 c.fillStyle='#283345';c.fillRect(x+1,y+1,82,100)
 for(let i=0;i<4;i++)for(let j=0;j<4;j++){
 c.fillStyle=['#43667a','#637592','#58678b','#667198'][~~(rand()*4)]
 c.fillRect(x+3+20*i,y+3+24*j,18,22);c.fillStyle='#92a1ad';c.fillRect(x+7+20*i,y+4+24*j,1,20)}
 c.fillStyle='#edb67d';c.fillRect(x+5,y+48,73,3);c.fillRect(x+40,y+3,3,95)
 }
 let g=c.createLinearGradient(0,0,1880,525);['#254185','#99d1e2','#68c49a','#eda13a','#bc6e9e','#496fb6','#69cdbc','#faa053','#f07174','#6264bc'].forEach((a,i)=>g.addColorStop(i/9,a))
 c.globalAlpha=.82;c.globalCompositeOperation='overlay';c.fillStyle=g;c.fillRect(0,0,w,h);grain(c,w,h,7)})
const disc=group(lab)
box(disc,jet,0,0,-25,740,750,31)
for(let i=0;i<4;i++)disk(disc,[al,jet,tin,rubber][i],0,0,-8.6+i*2,202-14*i,2.8)
disk(disc,al,0,0,-1,150,.87)
add(disc,new T.CircleGeometry(149.8,128),new T.MeshPhysicalMaterial({map:dies,metalness:.67,roughness:.235,clearcoat:.48,clearcoatRoughness:.18,iridescence:.32,iridescenceIOR:1.5}),0,0,-.54)
for(let i=0;i<24;i++){let x=185*cos(i*PI/12),y=185*sin(i*PI/12);bolt(disc,x,y,-6.96,3.1)}
for(let i of [-1,1])for(let j=0;j<7;j++){box(disc,al,i*(214+j*8),2,-9,6,600,5,.55)}
const vent=tex(1024,128,(c,w,h)=>{c.fillStyle='#37414b';c.fillRect(0,0,w,h)
 for(let i=0;i<131;i++)for(let j=0;j<17;j++){c.beginPath();c.arc(i*8+(j%2)*4,j*8,3.55,0,7);c.fillStyle='#06090b';c.fill()}
 c.fillStyle='#1a232c';c.fillRect(306,11,620,106)
 for(let i=0;i<10;i++){c.fillStyle='#51606d';c.fillRect(310+i*61,14,58,99);c.fillStyle='#0c171d';c.fillRect(315+i*61,17,48,91);c.fillStyle='#536372';c.fillRect(319+i*61,32,39,8)}
 c.fillStyle='#a1abb3';c.font='bold 16px monospace';c.fillText('R-08',16,105);grain(c,w,h,9)})
const grate=mat(0xffffff,.35,.42,{map:vent}),led=color=>new T.MeshBasicMaterial({color:new T.Color(color).multiplyScalar(3.4)}),green=led(0x46ffbc),blue=led(0x67caff),amber=led(0xffa238),white=led(0xfffaff)
box(dc,mat(0x24384a,.61,.27),0,-.5,-382,485,1,1270)
box(dc,jet,0,217,-382,485,6,1270);box(dc,black,0,107,-890,433,222,4);for(let i=-3;i<=3;i++){box(dc,jet,i*18,102,-886,16,203,5);box(dc,blue,i*18+7,107,-882,.66,186,.39)};const flux=new T.PointLight(0x68cfff,44000,500);dc.add(flux)
const blink=[];for(let j=0;j<14;j++){
 let z=67-j*70
 box(dc,white,0,212,z,14,3,49)
 for(let s of [-1,1]){
 repeat(dc,al,s*57,0,z,2,.17,68)
 let rack=group(dc);rack.position.set(s*63,0,z);rack.rotation.y=-s*PI/2
 box(rack,black,0,104,-39,69,208,76)
 for(let k of [-1,1])repeat(rack,tin,k*32,104,0,1.92,206,3)
 for(let i=0;i<25;i++){
 let y=7.6+7.99*i
 panel(rack,grate,0,y,0,60.33,7.69)
 repeat(rack,jet,0,y-3.88,.3,60,.29,.84)
 for(let k=0;k<6;k++)if(rand()>.24)repeat(rack,rand()>.94?amber:k<2?blue:green,k*5-11,y+2,1,1.18,.62,.18)
 repeat(rack,jet,-26,y,.44,5,4.28,1)
 if(j<=5){
 for(let ix=0;ix<10;ix++){const X=ix*3.58-10.3
 repeat(rack,rubber,X,y,.12,3.41,5.63,.4)
 repeat(rack,black,X,y-.26,.44,2.94,4.49,.41)
 repeat(rack,tin,X-1.17,y,.64,.14,4.91,.48)
 repeat(rack,jet,X+.31,y-1.56,.79,1.61,.88,.25)
 if(i%5===0)repeat(rack,al,X+.01,y-.28,.68,1.4,.71,.17)
 if(rand()>.65)blink.push(box(rack,rand()>.74?amber:green,X,y+1.96,.84,.5,.21,.23)) }
 for(let q of [-1,1]){repeat(rack,jet,q*28.41,y,.52,1.27,7.48,1.23);repeat(rack,al,q*28.41,y+1.4,1.17,.73,.76,.67)}
 }
 }
 box(rack,blue,30,104,.14,.41,199,.7)
 }
}


// Cross section of a generic wire-bonded package, cut in place on the DIMM.
function ring(p,m,x,y,z,r,d){return add(p,new T.TorusGeometry(r,d,10,84),m,x,y,z)}
function wire(p,m,pts,r){
 const curve=new T.CatmullRomCurve3(pts.map(a=>V(...a)))
 return add(p,new T.TubeGeometry(curve,16,r,7,false),m,0,0,0)
}
const charcoal=mach(mat(0x485563,.71,.31),brush,.03),oxide=mat(0x102a32,.34,.4),whiteSteel=mach(mat(0xd6dcdf,.79,.25),brush,.027)
const core=group(ram);core.position.set(14,4.22,0)
box(core,oxide,0,0,.337,10.47,12.96,.14,.053)
box(core,al,0,0,.532,6.74,8.73,.208,.036)
const maskdie=tex(768,1024,(c,w,h)=>{
 c.fillStyle='#183a55';c.fillRect(0,0,w,h)
 for(let x=0;x<4;x++)for(let y=0;y<8;y++){
 let X=17+x*185,Y=13+y*126
 c.fillStyle=['#355476','#375571','#5a6296','#45547e'][~~(rand()*4)];c.fillRect(X,Y,173,113)
 for(let j=0;j<34;j++){c.fillStyle='#97ada9';c.fillRect(X+4+5*j,Y+4,1.6,103)}
 c.fillStyle='#efab62';c.fillRect(X+1,Y+116,171,3);c.fillRect(X-4,Y,2,113)
 for(let j=0;j<14;j++){c.fillStyle='#d2af79';c.fillRect(X+11*j,Y+2,6,4)}
 }
 let g=c.createLinearGradient(10,90,700,930);['#627ecc','#51c5a0','#a86d43','#aa617f','#748aca'].forEach((a,i)=>g.addColorStop(i/4,a));c.globalCompositeOperation='overlay';c.fillStyle=g;c.fillRect(0,0,w,h);grain(c,w,h,9)})
const sil=new T.MeshPhysicalMaterial({map:maskdie,roughness:.31,metalness:.56,clearcoat:.58,iridescence:.65})
panel(core,sil,0,0,.64,6.68,8.65)
for(let side of [-1,1])for(let k=0;k<24;k++){
 let y=(k-11.5)*.342,x=side*3.19,Y=y*1.21
 repeat(core,gold,x,y,.662,.215,.17,.047)
 repeat(core,gold,side*4.55,Y,.42,.435,.178,.044)
 repeat(core,cu,side*4.9,Y,.416,.46,.058,.032)
 wire(core,gold,[[x,y,.676],[x+side*.21,y+.03,1.04],[side*3.96,(y+Y)*.5,1.004],[side*4.55,Y,.418]],.031)
}
for(let i=-12;i<=12;i++)for(let s of [-1,1]){
 let x=i*.308,y=s*4.18
 repeat(core,gold,x,y,.661,.134,.201,.038)
 repeat(core,gold,x*1.13,s*5.57,.411,.17,.41,.057)
 wire(core,gold,[[x,y,.677],[x,s*4.5,1.07],[x*1.1,s*4.98,1.02],[x*1.13,s*5.54,.431]],.028)
}
for(let x of [-64,-60,60,64])for(let j=0;j<9;j++){
 let y=j*2.49-8
 box(ram,jet,x,y,.23,1.36,.76,.43,.083)
 repeat(ram,tin,x+.66,y,.25,.39,.8,.45);repeat(ram,tin,x-.66,y,.25,.39,.8,.45)
}
for(let j=0;j<128;j++){
 let x=(rand()-.5)*122;let y=rand()*1.28-10.2
 repeat(ram,rand()<.5?tin:cu,x,y,.015,.168,.158,.027)
}
for(let n=0;n<5;n++){let x=11*n-30
 disk(mb,jet,x,-15.6,31,4,13).rotation.x=0
 disk(mb,tin,x,-8.78,31,3.78,.52).rotation.x=0
 box(mb,black,x,-8.47,31,4,.1,.26)
}
// Wafer stage, step and scan, alignment marks. UV exposure is visualized in blue.
const optics=group(lab),cassette=group(lab)
const cool=led(0x98d6ff),warm=led(0xffba50),poly=mat(0xb49156,.3,.33)
const radiation=new T.MeshBasicMaterial({color:0x469fff,blending:T.AdditiveBlending,transparent:true,opacity:.15,depthWrite:false,side:T.DoubleSide})
const top=group(optics)
for(let [r,z,d,m] of [[26,8,4,jet],[30,11,3,whiteSteel],[32,16,7,charcoal],[34,20,1.72,al],[35,27,11,jet],[39,34,4,whiteSteel],[45,42,12,charcoal],[51,52,10,tin],[57,71,29,jet],[59,89,7,whiteSteel],[66,112,39,charcoal],[73,137,13,al],[76,152,13,jet]])disk(top,m,0,0,z,r,d)
for(let i=0;i<9;i++)ring(top,satin,0,0,57.7+i*3.41,57.23,.27)
for(let i=0;i<24;i++){
 let a=PI*i/12
 disk(top,black,28.5*cos(a),28.5*sin(a),9.5,1.17,1.6)
 disk(top,al,28.5*cos(a),28.5*sin(a),8.67,.45,.46)
 box(top,black,46*cos(a),46*sin(a),43,3.7,3.8,8,.77)
}
for(let h of [6.8,18.37,28,42])ring(top,h===6.8?cool:gold,0,0,h,h<8?24:h<19?32:h<30?35:45,.48)
disk(top,mat(0x3a69b0,.41,.17),0,0,5.87,21,.75)
const glow=box(top,radiation,0,0,2.71,23.57,1.25,6.25)
const slit=box(top,cool,0,0,-.36,23.57,1.1,.14)
const ray=new T.PointLight(0x4daaff,1050,75);ray.position.set(0,0,3.36);top.add(ray)
const direction=new T.PointLight(0xffcd93,5900,250);direction.position.set(-67,63,29);top.add(direction)
for(let s of [-1,1]){
 box(optics,tin,s*208,15,51,43,480,145,3)
 for(let j=0;j<11;j++)repeat(optics,jet,s*185.5,64,9+j*7.76,4,383,3.44)
 box(optics,al,s*166,180,81,6,47,160,.88)
 box(optics,cool,s*158,157,85,3,4,123)
}
box(optics,charcoal,0,245,120,480,48,290,3)
for(let i=0;i<16;i++)box(optics,i%5===0?warm:al,16*i-120,219,84,7,8,112,.67)
for(let i=0;i<6;i++){
 let a=PI*i/3
 disk(disc,jet,166*cos(a),166*sin(a),-2.16,5.09,3)
 ring(disc,tin,166*cos(a),166*sin(a),-.5,4.1,.72)
}
for(let i=0;i<5;i++)ring(disc,i===3?cu:bright,0,0,-2.14,151.9+i*1.75,.53)
// Stationary storage cassette, seated on a table. Not a count of production capacity.
cassette.position.set(-384,12,-9)
box(cassette,jet,0,0,2,336,351,17,8);box(cassette,tin,0,0,-14,394,425,16,4)
box(cassette,black,0,143,68,331,58,129,6)
for(let side of [-1,1]){box(cassette,poly,side*159,0,69,19,264,127,4)
 box(cassette,tin,side*159,-115,73,25,7,133,1)}
for(let i=0;i<11;i++){
 let z=15.5+9.89*i
 disk(cassette,i%3?charcoal:jet,0,0,z,150,1.26);disk(cassette,jet,0,0,z-1,149.86,.75);add(cassette,new T.CircleGeometry(149.75,96),mat(0xffffff,.74,.34,{map:dies}),0,0,z+.65)
 for(let s of [-1,1])box(cassette,poly,s*144,4,z-1.62,25,192,1.95,.4)
}
add(cassette,new T.CircleGeometry(149.76,96),new T.MeshPhysicalMaterial({map:dies,roughness:.29,metalness:.65,clearcoat:.53,iridescence:.6}),0,0,115.12)


// Enlarged interconnect cutaway, vertical contacts grow from the previous layer.
const trench=group(),metal=mach(mat(0xea8e65,.86,.29),brush,.019),substrate=mat(0x24436a,.34,.37)
const levels=[]
box(trench,jet,0,0,-2.65,88,88,5.02,.5)
for(let z=0;z<3;z++){
 const g=group(trench);levels.push(g);g.position.z=z*2.8
 box(g,substrate,0,z===0?0:9,.34,44,z===0?42:24,.7,.19)
 for(let j=-10;j<11;j++)for(let k=-10;k<11;k++){
 if(z!==0&&k<0)continue
 repeat(g,charcoal,j*1.93,k*1.91,.69,1.438,1.12,.18)}
 for(let j=-5;j<=5;j++){
 let x=j*3.68
 box(g,metal,x,0,1.09,1.56,39,.8,.087);box(g,cu,x+.49,0,1.5,.16,38,.034);box(g,gold,x+.27,0,1.5,.068,38,.043)
 box(g,gold,x-.71,0,1.49,.09,38,.05)
 for(let k=-5;k<=5;k++){
 const y=k*3.68
 if((k+j)%3===0&&z<2){disk(g,tin,x,y,2.55,.65,2.18);ring(g,gold,x,y,1.55,.63,.083);ring(g,gold,x,y,3.46,.63,.083)}
 }
 }
 g.rotation.z=z%2?PI/2:0
}
// Dicing. The cutter's axle is attached to a traveling carriage. Tape retains the dies.
const saw=group(),head=group(saw),wheel=group(head),wafer=group(saw)
box(saw,mat(0x152e39,.36,.45),0,0,-2.44,236,236,3.4,.3)
box(saw,mat(0x536876,.3,.33),0,0,-.68,190,190,.35)
for(let x=-10;x<=10;x++)for(let y=-7;y<=6;y++){
 let q=group(wafer);q.position.set(x*6.8,y*8.88+4.44,-.48)
 repeat(wafer,tin,q.position.x,q.position.y,-.29,6.72,8.87,.42)
 panel(q,sil,0,0,.412,6.58,8.57)
}
const kerf=box(saw,rubber,-50,0,.004,1,.306,.082)
const metalDisc=tex(1024,1024,(c,w,h)=>{
 c.fillStyle='#c6c6c0';c.fillRect(0,0,w,h)
 for(let i=0;i<1100;i++){c.strokeStyle='rgba(44,52,44,'+rand()*.38+')';c.beginPath();c.arc(w*.5,w*.5,510*rand(),0,7);c.stroke()}
 grain(c,w,h,33)})
const blade=mach(mat(0xffffff,.82,.28,{map:metalDisc}),groove,.012)
wheel.position.set(0,0,22.54)
for(const [r,y,d,m] of [[23.1,0,.284,blade],[18.5,-1.24,2.21,dull],[16.4,-2.63,1.03,charcoal],[13.8,-3.35,.73,bright],[8,-4.74,2.23,jet],[6.44,-6.45,1.65,al],[16,2.32,4.18,tin],[10,12,17,charcoal]]){
 let a=disk(wheel,m,0,y,0,r,d);a.rotation.x=0
}
for(let i=0;i<9;i++){let a=i*2*PI/9
 disk(wheel,charcoal,11.15*cos(a),-3.81,11.15*sin(a),1.25,.28).rotation.x=0}
for(let r of [16.18,19.05,21.53,22.77])ring(wheel,r<18?cu:tin,0,r<18?-3.21:-.135,0,r,.085).rotation.x=PI/2
box(head,whiteSteel,0,29,25,45,38,42,2.7)
box(head,jet,0,33,51,52,39,11,1.63)
box(saw,al,0,48,53,210,18,22,1.66)
for(let s of [-1,1]){
 wire(head,tin,[[s*16,24,36],[s*25,12,19],[s*23,-3,10],[s*12,-2,4]],.93)
 
}
const mist=group(head)
const coolWater=mat(0x9ce8ff,.12,.115,{transparent:true,opacity:.71,emissive:0x33526c})
for(let s of [-1,1])wire(mist,coolWater,[[s*9.9,-2,3.32],[s*7.8,-1.61,2.33],[s*4.7,-.61,.32]],.29)
const spray=new T.InstancedMesh(new T.SphereGeometry(1,5,3),coolWater,148);head.add(spray)
const shadowDisc=tex(512,512,(c,w,h)=>{let g=c.createRadialGradient(256,256,3,256,256,245);g.addColorStop(0,'#000d');g.addColorStop(1,'#0000');c.fillStyle=g;c.fillRect(0,0,w,h)})
const dark=new T.MeshBasicMaterial({map:shadowDisc,transparent:true,depthWrite:false})
panel(head,dark,0,1,.013,66,38)
panel(top,dark,0,0,-.49,93,88)

// Rear bridge and the suspended projection barrel. Anodized carriers and steel guide rods.
box(top,blueSteel,0,101,133,116,235,44,6)
box(top,enamel,0,116,151,97,209,14,2)
for(let s of [-1,1]){
 box(top,bright,51*s,118,130,8,209,47,1.6)
 for(let j=0;j<4;j++)bolt(top,52*s,75+34*j,154,3.3,1)
 let b=group(top);b.position.set(44*s,-26,98);b.rotation.x=PI/2
 box(b,satin,s*15,0,0,37,55,19,2);box(b,blueSteel,s*15,0,10,30,47,2.4,.5)
 for(let i of [-1,1])for(let j of [-1,1])bolt(b,s*15+11*i,j*19,11.25,2.45)
 for(let i=0;i<2;i++){
 let x=13*s+4*i
 disk(b,brass,x,10-i*17,13,5.1,6)
 for(let k=0;k<4;k++)ring(b,bright,x,10-i*17,16+k*1.25,3.9,.47)
 wire(b,i?jet:blueSteel,[[x,10-i*17,18],[x,10-i*17,32],[52*s,17-i*23,32],[66*s,41-i*26,12],[105*s,55,-39],[138*s,16,-184]],3.4)
 }
 const c=group(top);c.position.set(49*s,-11,42);c.rotation.x=PI/2
 box(c,enamel,s*7,0,0,32,24,27,1.85)
 box(c,satin,6*s,0,13.8,30,21,2,.55)
 for(let k of [-1,1])bolt(c,s*7+11*k,7,15,1.23,1)
 tag(c,s*7,1,15.02,17.5,5.4,s>0?'R   07-44':'L   07-44')
 disk(c,blueSteel,s*7,-8,1,8.1,7).rotation.x=0
 for(let k=0;k<4;k++)ring(c,bright,s*7,-11-k*2,1,7.4,.58).rotation.x=PI/2
 disk(c,jet,s*7,-14,1,7.48,9).rotation.x=0
 disk(c,mat(0x377195,.57,.094),s*7,-18.6,1,6.47,.8).rotation.x=0
 disk(c,s===1?green:amber,s*18,0,15,1.03,.52)
 wire(top,s>0?brass:satin,[[59*s,-10,54],[68*s,-12,69],[87*s,-8,69],[94*s,34,76],[136*s,126,145],[148*s,218,132]],1.83)
 for(let j=0;j<2;j++){
 let x=s*(119+j*24);box(optics,blueSteel,x,212,57,15,31,172,1)
 for(let k=0;k<15;k++)repeat(optics,al,x,195,9+k*6.51,14,5,2.3)
 }
}
for(let y of [10.1,11.6,19.56,20.72,32.12,33.6,35.6,48.2,50.2,56.5])ring(top,y<19?bright:y===50.2?jet:satin,0,0,y,y<13?30.03:y<23?34:y<40?39:51,.258)
const scaleBand=tex(2048,148,(c,w,h)=>{
 c.fillStyle='#91999f';c.fillRect(0,0,w,h);c.fillStyle='#17212b'
 for(let i=0;i<160;i++){let x=i*w/160;c.fillRect(x,0,2,i%10===0?74:i%5===0?54:28);if(i%10===0){c.font='bold 38px monospace';c.fillText(String(10+i/10),x-20,129)}}grain(c,w,h,16)})
let vernier=add(top,new T.CylinderGeometry(51.17,51.17,6.93,160,1,true),mat(0xffffff,.61,.31,{map:scaleBand}),0,0,52);vernier.rotation.x=PI/2
let badge=group(top);badge.position.set(0,-55,72);badge.rotation.x=PI/2
box(badge,jet,0,0,0,52,19,6,1);box(badge,satin,0,0,3,49,17,1,.42)
tag(badge,0,0,3.6,36,12,'AX   05 / PRJ')
for(let x of [-21,21])bolt(badge,x,0,3.56,1.59,1)
for(let i=0;i<32;i++){
 let a=i*PI/16,sl=group(top);sl.position.set(39*cos(a),39*sin(a),34);sl.rotation.z=a-PI/2
 sl.rotation.order='ZXY';sl.rotation.x=-PI/2
 bolt(sl,0,0,.04,1.41,1)
}
for(let s of [-1,1]){
 for(let j=0;j<2;j++){
 let x=s*(222+j*37)
 for(let k=0;k<9;k++)bolt(disc,x,32*k-128,-6.25,2.55,1)
 }
 let u=group(cassette);u.position.set(s*161,-120,70);u.rotation.x=PI/2
 box(u,blueSteel,0,0,0,27,127,6,1.5)
 for(let k=0;k<11;k++){repeat(u,al,0,k*9.89-57,3.6,23,2.1,2.5);repeat(u,jet,0,k*9.89-54,3.5,18,2,1.4)}
 tag(u,0,53,3.04,21,7,'LOT - 03')
 for(let y of [-54,53])bolt(u,-9,y,3.6,1.83)
}
let front=group(saw);front.position.set(0,33,53);front.rotation.x=PI/2
for(let y of [-6,6]){box(front,blueSteel,0,y,-6,211,6,12,.83);box(front,satin,0,y,1,211,4,2,.62)
 for(let x=-95;x<96;x+=10)bolt(front,x,y,2,1,1)}
let h=group(head);h.rotation.x=PI/2;h.position.set(0,0,22.54)
for(let [r,z,d,m] of [[18,-9,9,dull],[16,-4,2,satin],[13,-3,3,blueSteel]])disk(h,m,0,0,z,r,d)
const hub=group(wheel);hub.rotation.x=PI/2
for(let [r,z,d,m] of [[5.76,7.38,.25,bright],[3.36,7.64,.48,charcoal]])disk(hub,m,0,0,z,r,d)
add(hub,hex,jet,0,0,8,2.43,.43,2.43).rotation.x=PI/2
for(let i=0;i<6;i++)bolt(hub,4.43*cos(i*PI/3),4.43*sin(i*PI/3),7.63,.61,1)
for(let i=0;i<7;i++)ring(hub,i%2?bright:dull,0,0,7.39,5.95-i*.16,.062)
const rim=new T.Shape()
rim.absarc(0,0,26.5,-.36,PI+.36,false);rim.absarc(0,0,23.73,PI+.36,-.36,true);rim.closePath()
add(h,new T.ExtrudeGeometry(rim,{depth:10,bevelSize:.21,bevelThickness:.19,bevelSegments:3,curveSegments:56}),satin,0,0,-6)
for(let s of [-1,1]){
 let x=24.91*s
 box(h,blueSteel,x,-5,0,4.9,7.6,11,.69)
 for(let y of [-3,-7])bolt(h,x,y,5.47,1.26)
 wire(h,black,[[x,-2,4],[30*s,3,6],[31*s,12,4],[24*s,30,-20],[11*s,33,-23]],1.14)
 let j=group(h);j.position.set(13.47*s,-17.71,2);j.rotation.z=1.97*s
 for(let [y,r,l,m] of [[0,1.19,4.1,satin],[1.22,1.67,2.1,brass],[2.56,1,.92,bright],[3.4,.65,1.12,brass]]){
 let a=add(j,y===1.22?hex:cap,m,0,y,0,r,l,r);a.rotation.y=.51}
 for(let k=0;k<4;k++)ring(j,satin,0,-k*.53,0,1.16,.09).rotation.x=PI/2
}
for(let j=0;j<5;j++)ring(wheel,j%2?bright:dull,0,-3.72,0,13.61-j*.32,.043).rotation.x=PI/2
const glint=new T.PointLight(0xe1f3ff,680,95);glint.position.set(-24,-31,39);head.add(glint)
const across=new T.PointLight(0xd5efff,16500,280);across.position.set(-95,-100,84);top.add(across)

for(let [p,mm] of sets)for(let [m,arr] of mm){let ins=new T.InstancedMesh(cube,m,arr.length);arr.forEach((a,i)=>ins.setMatrixAt(i,a));p.add(ins)}
let triangles=0,materials=new Set
scene.traverse(x=>{if(x.isMesh){triangles+=(x.geometry.index?.count||x.geometry.attributes.position.count)*(x.isInstancedMesh?x.count:1)/3;materials.add(x.material.uuid)}})
window.study={rig:'B',triangles,materials:[...materials]}
let current,u
function view(x,y,z,d,a,h,roll,ap){
 const q=V(x,y,z);camera.position.copy(q).add(V(d*sin(a)*cos(h),d*sin(h),d*cos(a)*cos(h)))
 camera.up.set(0,1,0);camera.lookAt(q);camera.rotateZ(roll);camera.userData.fokus=d;camera.userData.bukaan=ap;camera.updateMatrixWorld()
}

function latheView(x,y,z,d,yaw,elevation,ap){
 const q=V(x,y,z);camera.position.copy(q).add(V(d*sin(yaw)*cos(elevation),-d*cos(yaw)*cos(elevation),d*sin(elevation)))
 camera.up.set(0,0,1);camera.lookAt(q);camera.userData.fokus=d;camera.userData.bukaan=ap;camera.updateMatrixWorld()
}
return {update(t){
 let f=Math.min(board.adegan.at(-1).sampai-1,Math.max(0,Math.floor(t*30+.5)))
 const k=board.adegan.findIndex(q=>f<q.sampai),i=current=k===11?8:k===12?11:k,a=board.adegan[k],l=sat((t*30-a.dari)/(a.sampai-a.dari));u=.61*l+.39*(.5-.5*cos(l*PI))
 pc.visible=[0,2,7,10,11].includes(i);mb.visible=i===10;base.visible=!mb.visible;lab.visible=[3,4,8,9].includes(i);dc.visible=i===1
 trench.visible=i===5;saw.visible=i===6;optics.visible=[4,9].includes(i);cassette.visible=i===8
 scene.environmentIntensity=dc.visible?.37:lab.visible?.96:pc.visible?.86:1.035
 key.intensity=dc.visible?.38:lab.visible?2.51:2.34;fill.intensity=dc.visible?.36:lab.visible?1.13:1.59
 edge.intensity=dc.visible?.77:3.3
 key.position.x=-35
 mask.constant=10-(i===2?smooth((l-.51)*3.47):i===7?1-smooth((l-.12)*1.85):0)*32
 core.visible=i===2||i===7
 if(i===0)view(2+9*u,.1,1,219-38*u,-.28+.17*u,-.67+.09*u,-.72+.025*u,3.3)
 if((k===0&&l>.60)||i===1){dc.visible=true;pc.visible=false;scene.environmentIntensity=.38;view(k===0?11+1*l:12+8*u,110,k===0?-48-72*(l-.60)/.4:-120-104*u,219,-.042-.059*u,.033,.0,1.1);flux.position.copy(camera.position);flux.position.z-=96
 for(let j=0;j<blink.length;j++)blink[j].visible=sin(j*525.2+Math.floor(t*(j%6+3))*1.6)>-.3}
 if(i===2||i===7){
 let q=i===2?u:1-u
 const m=smooth(q);view(11.66+2.34*m,3.5+.72*m,.71,112-63*m,-.37+.46*m,-.61+.29*m,-.28+.19*m,.61-.32*m);camera.userData.fokus+=1.75*(1-m)-.11
 }
 if(i===3){let a=smooth(l);view(-18+18*a,8-8*a,0,156*Math.pow(6.35,.21*l+.79*a),.14-.32*a,-.41-.32*a,-.08+.15*a,1.63+2.29*a)}
 if(i===4||i===9){
 let step=l*(i===4?3:2),s=Math.floor(step),p=step-s
 disc.position.x=(2-s-smooth(p*4))*21.37
 ray.intensity=720+4412*smooth((p-.16)*6)*(1-smooth((p-.84)*7))
 radiation.opacity=.085+.22*ray.intensity/5132
 glow.position.y=slit.position.y=-8+16*smooth((p-.16)/.69)
 if(i===4)latheView(-8+13*u,-17,16,364-82*u,.39-.51*u,.238-.094*u,2.34)
 else latheView(-21+29*u,-18,48,683-112*u,-.51+.42*u,.51-.072*u,4.5)
 }else disc.position.x=0
 if(i===5){levels.forEach((g,j)=>{g.scale.z=.001+.999*smooth((l+.17-j*.32)*4.2);g.visible=g.scale.z>.002})
 view(-6+3*u,-6,1.7+3.4*u,94-11*u,-.66+.21*u,-1.05+.12*u,-.17,.79)}
 if(i===6){
 let X=-31+62*l;head.position.x=X;wheel.rotation.y=-51*t
 const end=X+Math.sqrt(23.1**2-22.54**2)
 kerf.position.x=(-62+end)*.5;kerf.scale.x=62+end
 for(let j=0;j<148;j++){
 let v=(t*5.4+j*.673)%1,scale=.035+.076*((j*71%111)/111)
 let y=(j%3===0?1:-1)*v*(5+j%9)
 spray.setMatrixAt(j,new T.Matrix4().makeScale(scale,scale,scale).setPosition((j%2?1:-1)*(4.6+v*(4+j%11)),y,.12+v*(1-v)*(1+j%12)))
 }
 spray.instanceMatrix.needsUpdate=true
 latheView(X+2-4*u,0,7.3,172-45*u,-.55+.33*u,.236-.052*u,1.05)
 }
 if(i===8){view(-303+144*u,-107+30*u,64-28*u,967-111*u,-.34+.28*u,-1.12+.06*u,-.076,8.95);camera.userData.fokus+=-16+53*smooth(u)}
 if(i===10)view(38-21*u,-2,1.19,183-23*u,.53-.31*u,.27+.03*u,-.39,1.84)
 if(i===11)view(15-13*u,0,1,136+83*u,-.08-.20*u,-.54-.13*u,-.63-.09*u,1.94)
},
overlay(c,t,w,h){
 draw(c,t,w,h,board)
 let [i,p]=timing(board,t)
 if(i===11){
 c.save();c.scale(w/1000,h/1777.78);c.fillStyle='#040e15eb';c.beginPath();c.roundRect(93,784,797,410,25);c.fill()
 c.textAlign='left';c.font='700 36px "Inter Unlayer"';c.fillStyle='#bdcacf';c.fillText('INDEKS HARGA KONTRAK',135,850)
 for(let j=0;j<2;j++){let y=940+j*116;c.fillStyle='#ffffff';c.fillText(j?'Q1 2026':'Q4 2025',136,y);c.fillStyle=j?'#8df8d1':'#91a8b9';let len=j?358*ease((p-.39)*4):179;c.fillRect(330,y-32,len,34);if(!j||p>.55)c.fillText(j?'≥ 200':'100',352+len,y)}
 c.fillStyle='#dbe8ec';c.font='550 31px "Inter Unlayer"';c.fillText('Proyeksi Februari 2026  •  basis Q4 = 100',135,1141);c.restore()
 }
}}
}