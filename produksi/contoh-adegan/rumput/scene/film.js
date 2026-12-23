import * as T from 'three'
import {RoundedBoxGeometry} from 'three/addons/geometries/RoundedBoxGeometry.js'
import {muatModel,pasangHdri,bahanTekstur} from 'kit/aset.js'
import {lampuArah} from 'kit/panggung.js'
import {rig,alt,ease,timing,draw,point,study} from './hud.js'
export default async function pangkas(S){
 const {scene,camera}=S,pi=Math.PI
 const v=(...a)=>new T.Vector3(...a)
 function add(parent,x=0,y=0,z=0,geo,mat){
   let o=geo?new T.Mesh(geo,mat):new T.Group()
   o.castShadow=o.receiveShadow=!!geo;parent.add(o);o.position.set(x,y,z);return o
 }
 const b=(p,x,y,z,w,h,d,r,m)=>add(p,x,y,z,r?new RoundedBoxGeometry(w,h,d,2,r):new T.BoxGeometry(w,h,d),m)
 const cyl=(p,x,y,z,r,h,m,r2=r)=>add(p,x,y,z,new T.CylinderGeometry(r,r2,h,72),m)
 const ring=(p,x,y,z,r,h,m)=>add(p,x,y,z,new T.TorusGeometry(r,h,12,90),m)
 const mat=(color,r=.45,metalness=0)=>new T.MeshStandardMaterial({color,roughness:r,metalness})
 const solid=(color)=>new T.MeshBasicMaterial({color})
 const tube=(p,pts,r,m,n=110)=>add(p,0,0,0,new T.TubeGeometry(new T.CatmullRomCurve3(pts),n,r,10,false),m)

 const {sin,cos,abs,min,max,sqrt,pow,exp}=Math
 const clamp=t=>min(1,max(0,t)),lerp=(a,b,t)=>a+t*(b-a),sat=(t,a,b)=>ease((t-a)/(b-a))
 let seed=5142
 const rand=()=>(seed=(seed*16807)%2147483647)/2147483647
 const steel=mat('#c9d2d5',.254,.90),dark=mat('#273035',.301,.81),rb=mat('#1a1b1c',.71),knurl=mat('#565857',.39,.71),gloss=mat('#141719',.325,.24),gold=mat('#ce9651',.28,.76),wood=mat('#233331',.37,.49),chrome=mat('#dce3e8',.175,.964),paint=mat('#bf2614',.263,.43),cast=mat('#882115',.374,.56),edge=mat('#ffd9a9',.221,.89),orange=mat('#f29119',.31,.18),alum=mat('#6a767e',.43,.82)
 const brush=document.createElement('canvas');brush.width=brush.height=512;const ctx=brush.getContext('2d')
 ctx.fillStyle='white';ctx.fillRect(0,0,512,512)
 for(let i=0;i<13000;i++){ctx.fillStyle='rgba(40,30,18,'+rand()*.35+')';ctx.fillRect(rand()*512,rand()*512,rand()*56,.37)}
 const hairline=new T.CanvasTexture(brush);hairline.wrapS=hairline.wrapT=T.RepeatWrapping;hairline.repeat.set(2,2)
 for(let m of [steel,alum,chrome,dark,edge]){m.roughnessMap=m.bumpMap=hairline;m.bumpScale=.0014}
 const sky=await pasangHdri(S,'hdri/golf_course_sunrise-2k.hdr',{intensitas:.62,latar:true,intensitasLatar:.38,putar:.52})
 const shop=await pasangHdri(S,'hdri/university_workshop-2k.hdr',{intensitas:.71})
 const sun=lampuArah(S,{pos:[-3.7,6,2.1],daya:3.95,warna:'#ffdfae',lembut:.265,ukuran:4.1,normalBias:.0012,peta:2048})
 const back=lampuArah(S,{pos:[4,1.4,-2.5],warna:'#fff5ce',daya:2.92,bayangan:false})
 const fill=lampuArah(S,{pos:[.6,1.22,4.2],warna:'#d2e8ff',daya:1.09,bayangan:false})
 const pool=new T.PointLight('#ffca86',0,6);pool.position.set(-.4,1.42,1.84);scene.add(pool)
 const studio=add(scene,0,0,0,new T.PlaneGeometry(2,2),new T.ShaderMaterial({depthTest:false,depthWrite:false,
 vertexShader:'varying vec2 q;void main(){q=uv;gl_Position=vec4(position.xy,.999,1.);}',
 fragmentShader:'varying vec2 q;void main(){vec2 a=q-vec2(.25,.64),b=q-vec2(.78,.4);vec3 c=vec3(.005,.009,.019)+vec3(.28,.083,.021)*exp(-5.*dot(a,a)-11.*a.y*a.y)+vec3(.024,.045,.067)*exp(-10.*dot(b,b));gl_FragColor=vec4(c,1.);}' }))
 studio.frustumCulled=false;studio.castShadow=studio.receiveShadow=false;studio.renderOrder=-20
 function rod(p,x,y,z,r,l,m,axis=0){const o=cyl(p,x,y,z,r,l,m);if(!axis)o.rotation.z=-pi/2;else if(axis===2)o.rotation.x=pi/2;return o}
 function bolt(p,x,y,z,r,axis=0){
  const g=add(p,x,y,z);if(axis===0)g.rotation.z=-pi/2;if(axis===2)g.rotation.x=pi/2
  cyl(g,0,0,0,r*1.28,r*.23,knurl);add(g,0,r*.37,0,new T.CylinderGeometry(r,r*.99,r*.63,6),steel);add(g,0,r*.692,0,new T.CylinderGeometry(r*.48,r*.48,.002,6),dark)
  return g
 }
 function bar(p,q,r,w,m){
  const c=q.clone().lerp(r,.5),o=cyl(p,c.x,c.y,c.z,w,r.distanceTo(q),m)
  o.quaternion.setFromUnitVectors(v(0,1,0),r.clone().sub(q).normalize());return o
 }
 function sheet(p,u,vv,f,m){
   const g=new T.PlaneGeometry(1,1,u,vv),P=g.attributes.position
   for(let y=0;y<=vv;y++)for(let x=0;x<=u;x++){let q=f(x/u,y/vv);P.setXYZ(y*(u+1)+x,...q)}
   g.computeVertexNormals();m.side=T.DoubleSide;return add(p,0,0,0,g,m)
 }
 // The axis is X. Positive spin carries the lowest blade towards -Z, the stationary bedknife.
 const drum=add(scene),H=.72,R=.666,W=4.44,twist=1.104,step=2*pi/11
 const reel=add(drum,0,H,0),cap=add(drum),chassis=add(drum),rollers=[],end=add(drum)
 const rest=add(reel)
 const helix=(t,r)=>[-r*cos(t),-r*sin(t)]
 for(let j=0;j<11;j++){
   const theta=j*step
   const hel=(u,q,r)=>[W*(u-.5),...helix(theta+twist*(u-.5)+q,r)]
   for(let k of [0,1])sheet(j?rest:reel,78,2,(u,y)=>hel(u,-.047*k-.059*y,R-.191*y),k?cast:paint)
   sheet(j?rest:reel,78,2,(u,y)=>hel(u,-.047*y,R),steel)
   sheet(j?rest:reel,78,1,(u,y)=>hel(u,-.059-.047*y,R-.191),cast)
   sheet(j?rest:reel,78,1,(u,y)=>hel(u,-.0026*y,R+.0006),chrome)
   for(let i of [0,1])sheet(j?rest:reel,4,2,(u,y)=>hel(i,-.047*u-.059*y,R-.191*y),paint)
 }
 rod(rest,0,0,0,.109,W+.64,knurl)
 for(let x of [-2.09,-1.07,0,1.07,2.09]){
   rod(rest,x,0,0,.19,.17,cast);rod(rest,x,0,0,.372,.051,paint)
   for(let j=0;j<11;j++){
    const t=j*step+x/W*twist-.081
    const arm=b(rest,x,-.407*cos(t),-.407*sin(t),.049,.265,.082,.015,paint);arm.rotation.x=t
   }
 }
 const bed=add(drum,0,H-R-.0025,0)
 b(bed,0,-.019,-.152,W+.053,.037,.302,.005,alum)
 b(bed,0,-.009,-.014,W+.06,.018,.028,.001,steel)
 b(bed,0,-.021,-.287,W+.04,.051,.08,.005,dark)
 const glint=solid(new T.Color(3.2,1.11,.21));const bottom=b(bed,0,.0003,0,W,.0037,.0037,0,glint);bottom.castShadow=false
 const guide=add(drum,0,H-R,.003,new T.SphereGeometry(.006,22,15),solid(new T.Color(5,3.15,.56)));guide.castShadow=false
 for(let j=-5;j<=5;j++)bolt(bed,j*.389,-.008,-.172,.032,1)
 for(let side of [-1,1]){
   const x=side*(W/2+.06),p=add(end,x,H,0);if(side===-1)p.rotation.y=pi
   let plate=new T.Shape()
   const outline=[[.84,-.51],[1.08,-.48],[1.15,-.22],[.715,.26],[.4,.665],[-.28,.82],[-.917,.29],[-1.28,-.276],[-1.262,-.53],[-.92,-.55],[-.495,-.47],[.327,-.623]]
   for(let [i,[z,y]] of outline.entries())i?plate.lineTo(-z*side,y):plate.moveTo(-z*side,y)
   plate.closePath()
   const pl=add(p,0,0,0,new T.ExtrudeGeometry(plate,{depth:.078,bevelSize:.022,bevelThickness:.018,bevelSegments:3}),wood);pl.rotation.y=pi/2
   rod(p,.101,0,0,.34,.139,alum);rod(p,.196,0,0,.273,.072,gloss);rod(p,.237,0,0,.185,.065,chrome);rod(p,.301,0,0,.121,.11,dark)
   for(let k=0;k<6;k++)bolt(p,.182,.292*cos(k*pi/3),.292*sin(k*pi/3),.031)
   for(let [dy,dz] of [[.54,.32],[.13,-.83],[-.31,-1.03],[-.42,.85]])bolt(p,.108,dy,dz*side,.057)
   const zz=.982
   rod(end,x,.717,zz,.048,.935,steel,1)
   for(let i=0;i<19;i++)rod(end,x,.64+i*.025,zz,.059,.012,alum,1)
   rod(end,x,1.22,zz,.115,.165,gloss,1);rod(end,x,1.15,zz,.12,.038,gold,1)
   b(end,x,.555,zz,.208,.154,.25,.03,wood)
   b(end,x,.319,zz,.119,.382,.219,.021,knurl)
   bolt(end,x+.092,.239,zz,.068)
   bar(chassis,v(side*1.79,1.05,-.67),v(side*1.156,1.822,-1.68),.104,dark)
   bar(chassis,v(side*1.156,1.75,-1.73),v(side*.89,4.8,-6.4),.063,steel)
   tube(chassis,[v(side*1.53,1.37,-.99),v(side*1.102,1.92,-2.11),v(side*.99,3.18,-4.39),v(side*.89,4.78,-6.42)],.023,rb)
 }
 rod(chassis,0,1.113,-.608,.091,W+.24,steel)
 rod(chassis,0,4.795,-6.41,.092,1.93,rb)
 const mtr=add(chassis,0,1.326,-1.325)
 b(mtr,0,.125,0,2.99,1.098,1.02,.174,gloss);b(mtr,0,.656,0,2.97,.206,1.025,.098,wood)
 for(let i=0;i<23;i++)b(mtr,-1.126+.1*i,.063,.521,.038,.52,.06,.018,knurl)
 for(let off of [-1,1])rod(mtr,off*1.49,.087,0,.384,.236,knurl)
 for(let side of [-1,1]){
   const sideCap=add(chassis,side*1.479,1.412,-1.36)
   rod(sideCap,side*.134,0,0,.261,.068,steel)
   rod(sideCap,side*.174,0,0,.192,.065,rb)
   for(let j=0;j<8;j++)bolt(sideCap,side*.19,.218*cos(j*pi/4),.218*sin(j*pi/4),.022)
   tube(chassis,[v(side*1.48,1.61,-1.47),v(side*1.8,1.74,-1.055),v(side*2.048,1.464,-.755),v(side*2.234,1.12,-.127)],.054,rb)
   bar(chassis,v(side*1.24,1.61,-1.416),v(side*1.85,1.04,-.87),.092,alum)
 }
 for(let x of [-1.07,1.07])bolt(mtr,x,.745,.227,.058,1)
 const shape=(u,h)=>[W*(u-.5),H+.795*cos(-1.68+2.553*h),.795*sin(-1.68+2.553*h)]
 sheet(cap,12,60,shape,wood)
 for(let k of [0,.956,1]){
   const [,y,z]=shape(.5,k)
   rod(cap,0,y,z,k===1?.035:.017,W+.018,k===1?steel:dark)
 }
 for(let x of [-1.93,-1.5,1.5,1.93])bolt(cap,x,1.50,.086,.049,1)
 for(let [z,r] of [[.987,.185],[-1.06,.312]]){
   const p=add(chassis,0,r,z);rollers.push([p,r]);rod(p,0,0,0,r-.047,W+.156,dark)
   if(z>0){
    for(let j=0;j<=60;j++){
     let x=(j-30)*.0736
     rod(p,x,0,0,r,.038,steel)
     let o=ring(p,x+.016,0,0,r-.003,.0045,chrome);o.rotation.y=pi/2
    }
   }else for(let j=-4;j<=4;j++){
     rod(p,j*.49,0,0,r,.47,rb)
     for(let i=0;i<14;i++)b(p,j*.49,(r-.008)*cos(i*pi/7),(r-.008)*sin(i*pi/7),.47,.015,.023,.003,knurl).rotation.x=i*pi/7
   }
 }
 // Cordless trimmer head, guard, cooling fins, fasteners and radial cutter.
 const trim=add(scene),rot=add(trim,0,.451,0),hood=add(trim),gear=add(trim)
 for(const [y,r,h,m,r2] of [[.558,.21,.103,steel,.16],[.678,.312,.15,knurl,.274],[.837,.343,.177,rb,.31],[1.273,.333,.718,orange,.372],[1.647,.28,.051,rb,.33],[1.717,.122,.15,gloss,.284]])cyl(gear,0,y,0,r,h,m,r2)
 for(let i=0;i<22;i++){let t=i*pi/11;const vent=b(gear,.356*cos(t),1.137,.356*sin(t),.037,.296,.055,.014,gloss);vent.rotation.set(0,-t,-.047)}
 for(let h of [.924,1.426,1.509,1.57])ring(gear,0,h,0,h>1.4?.34:.369,.017,gloss).rotation.x=pi/2
 const arm=add(gear,0,1.34,-.182);arm.rotation.x=-.81
 for(let [y,r,h,m] of [[.409,.226,.771,orange],[.788,.199,.189,gloss],[2.882,.094,4.158,chrome],[1.046,.136,.401,rb],[3.36,.144,.57,gloss],[4.88,.197,.521,orange]])cyl(arm,0,y,0,r,h,m)
 bolt(arm,.216,.355,0,.066)
 const shield=(u,h)=>{let t=(u-.5)*2.535,r=.26+1.088*h;return [r*sin(t),.847-.095*h,-r*cos(t)]}
 sheet(hood,96,8,shield,rb);sheet(hood,96,5,(u,h)=>{let [x,y,z]=shield(u,1);return [x,y-.473*h,z]},gloss)
 tube(hood,Array.from({length:49},(_,i)=>v(...shield(i/48,1))),.033,knurl)
 for(let i=0;i<8;i++){let q=v(...shield(i/7,1));q.y+=.019;bar(hood,v(...shield(i/7,.15)),q,.022,dark)}
 cyl(rot,0,0,0,.197,.146,dark);cyl(rot,0,-.084,0,.146,.067,chrome)
 for(let j of [1,-1]){
  const blade=add(rot);if(j<0)blade.rotation.y=pi
  const f=new T.Shape();f.moveTo(.048,-.103);f.lineTo(.627,-.108);f.lineTo(1.167,-.073);f.lineTo(1.199,.116);f.lineTo(.675,.154);f.lineTo(.05,.109);f.closePath()
  const part=add(blade,0,0,0,new T.ExtrudeGeometry(f,{depth:.042,bevelSize:.009,bevelThickness:.006,bevelSegments:2}),alum);part.rotation.x=pi/2
  bar(blade,v(.653,-.012,-.107),v(1.165,-.012,-.073),.011,chrome)
  bolt(blade,.274,.017,0,.057,1)
 }

 // Side-on enlarged section. A moving honed edge approaches the top of the fixed steel lip.
 const section=add(scene),Rotor=add(section,0,H,0)
 function profile(parent,pairs,dep,m){
   const path=new T.Shape()
   pairs.forEach(([z,y],i)=>i?path.lineTo(-z,y):path.moveTo(-z,y));path.closePath()
   const o=add(parent,-dep*.5,0,0,new T.ExtrudeGeometry(path,{depth:dep,bevelSize:.00051,bevelThickness:.00055,bevelSegments:3}),m)
   o.rotation.y=pi/2;return o
 }
 profile(section,[[0,.052],[-.18,.04],[-.18,.008],[-.012,.021]],.157,dark)
 profile(section,[[0,.052],[-.18,.043],[-.18,.032],[-.011,.036]],.159,steel)
 profile(section,[[0,.052],[-.006,.0518],[-.005,.044]],.16,edge)
 for(let j=-2;j<3;j++){
  const q=add(Rotor);q.rotation.x=j*step
  profile(q,[[0,-R],[.036,-R+.004],[.061,-.451],[.038,-.449]],.122,paint)
  profile(q,[[0,-R],[.036,-R+.004],[.038,-R+.017],[.008,-R+.019]],.124,steel)
 }
 const stems=[]
 for(let i=0;i<9;i++){
   const stalk=add(section,.012*i-.048,0,.008+.002*(i%3)),m=mat(i%2?'#90c738':'#67991a',.52)
   const low=add(stalk,0,0,0),tip=add(stalk,0,.052,0)
   const w=.005+rand()*.004,h=.072+rand()*.077
   const blade=(l,u,p)=>sheet(l,3,10,(a,t)=>[w*(a-.5)*(1-(u?t*.78:0)),(u?h:.052)*t,.0013*abs(a-.5)+(u?.018*t*t:0)],m)
   blade(low,false);blade(tip,true)
   stems.push({stalk,tip,i})
 }
 const field=add(scene),fair=add(field),rough=add(field),green=add(field),under=add(scene)
 const soil=mat('#7ab85d',.92)
 const lawn=await new T.TextureLoader().loadAsync('/aset/tekstur/grass_ground/warna.jpg')
 lawn.wrapS=lawn.wrapT=T.RepeatWrapping;lawn.colorSpace=T.SRGBColorSpace;lawn.anisotropy=8;lawn.repeat.set(4,4);soil.map=lawn
 const ground=add(field,0,-.007,0,new T.PlaneGeometry(27,27),soil);ground.rotation.x=-pi/2;ground.castShadow=false
 scene.backgroundBlurriness=.064;scene.backgroundRotation.x=.058
 const contact=document.createElement('canvas');contact.width=contact.height=128;let g2=contact.getContext('2d'),fall=g2.createRadialGradient(64,64,5,64,64,64)
 fall.addColorStop(0,'#050701ed');fall.addColorStop(.54,'#00040087');fall.addColorStop(1,'#07070000');g2.fillStyle=fall;g2.fillRect(0,0,128,128)
 const shade=(p,x,y,z,w,h)=>{let m=new T.MeshBasicMaterial({map:new T.CanvasTexture(contact),transparent:true,depthWrite:false});let o=add(p,x,y,z,new T.PlaneGeometry(w,h),m);o.rotation.x=-pi/2;o.castShadow=false;return o}
 const golfAO=shade(fair,0,.061,0,.68,.54);shade(chassis,0,.057,0,6.93,3.58);shade(chassis,0,.06,1,5.76,.73);shade(chassis,0,.06,-1,5.96,.83)
 const marker=add(fair,-.76,0,-3.14)
 cyl(marker,0,2.58,0,.031,5.16,mat('#fff6e1',.55))
 for(let i=0;i<6;i++)cyl(marker,0,.33+i*.842,0,.032,.421,mat('#a92212'))
 sheet(marker,25,8,(u,h)=>[.011+1.172*u,5.15-h*.694-.12*u,.15*sin(u*7+h*.42)*u],mat('#d7200b'))
 const cup=cyl(marker,0,.047,0,.542,.018,mat('#0f1d13'))
 ring(marker,0,.058,0,.546,.019,steel).rotation.x=pi/2
 // Curved, tapered, vertex-coloured leaves share the cutting surface with moving steel.
 function turf(group,count,tall,span,narrow=false){
   let pts=[],color=[],ind=[],uv=[],root=[],cut={value:-4},time={value:0}
   let seg=tall?7:3;let cx,cz,ba
   for(let j=0;j<count;j++){
    if(narrow||j%(tall?5:3)===0){cx=(rand()-.5)*span;cz=(rand()-.5)*(narrow?.021:span)+(narrow?.014:0);ba=rand()*pi*2}
    const a=ba+j*2.399+rand()*.53,x=cx+(narrow?0:(rand()-.5)*(tall?.099:.048)),z=cz+(narrow?0:(rand()-.5)*(tall?.099:.047))
    const patch=.5+.25*sin(x*4.3-z*2.2)+.16*cos(6.9*z+3.9*x)+.09*sin(12.8*x+9.1*z)
    const dry=rand()<(tall?.056:.022)*(.42+patch),tw=(rand()-.5)*1.96
    if(!tall&&!narrow&&Math.hypot(x+.76,z+3.14)<.55)continue
    const t=rand(),shade=.42+rand()*.45+patch*.27+.064*sin(x*11+z*8)+.045*cos(x*28-z*15)
    const h=(tall?.34+rand()*.63+.13*patch:narrow?.06+rand()*.055:.061+rand()*.019)*(.87+.16*sin(x*6.4+z*8.6))
    const w=(tall?.0106:narrow?.0053:.0068)*(.56+rand()*.76),sway=(.12+rand()*.43)*h
    let hue=rand(),c=new T.Color().setHSL(dry?.112+.031*hue:.186+.049*hue+.084*patch,dry?.52:.45+rand()*.29,.212+.198*rand())
    let idx=pts.length/3
    for(let i=0;i<=seg;i++){
     let u=i/seg,offset=u*u*sway
     for(let side of [-1,1]){
      let d=side*w*(1-(tall?.96:.55)*u*u),A=a+tw*u
      pts.push(x+cos(A)*d+sin(a)*offset+.054*u*h*sin(3*z),(narrow?1:clamp((span*.5-max(abs(x),abs(z)))*1.24))*h*u,z+sin(A)*d-cos(a)*offset+.14*h*u*sin(x*4+z*3))
      const light=(.137+.965*u)*shade*(side===1?.925:1.06)
      color.push(c.r*light*(1+.34*u*u),c.g*light,c.b*light*(.87+.2*u));root.push(x,z,h);uv.push((side+1)/2,u)
     }
     if(i){let k=idx+2*i;ind.push(k-2,k,k-1,k,k+1,k-1)}
    }
   }
   let g=new T.BufferGeometry()
   for(let [name,ar,n] of [['position',pts,3],['root0',root,3],['color',color,3],['uv',uv,2]])g.setAttribute(name,new T.Float32BufferAttribute(ar,n))
   g.setIndex(ind);g.computeVertexNormals()
   const m=new T.MeshStandardMaterial({roughness:.543,vertexColors:true,side:T.DoubleSide});m.map=new T.CanvasTexture((()=>{const c=document.createElement('canvas');c.width=64;c.height=128;const q=c.getContext('2d');for(let j=0;j<64;j++){let l=189+rand()*48+(Math.abs(j-32)<3?28:0);q.fillStyle='rgb('+l+','+l+','+l+')';q.fillRect(j,0,1,128)}return c})())
   const obj=add(group,0,0,0,g,m)
   obj.castShadow=tall||narrow
   obj.customDepthMaterial=new T.MeshDepthMaterial({depthPacking:T.RGBADepthPacking,side:T.DoubleSide})
   for(let material of [m,obj.customDepthMaterial]){
    material.customProgramCacheKey=()=>tall?'rough':narrow?'tips':'short'
    material.onBeforeCompile=shader=>{
     shader.uniforms.cutz=cut;shader.uniforms.clock0=time
     shader.vertexShader='attribute vec3 root0; uniform float cutz; uniform float clock0;\n'+shader.vertexShader.replace('#include <begin_vertex>',`
       vec3 transformed=vec3(position);
       float u=position.y/root0.z;
       float wind=sin(clock0*3.4+root0.x*2.2+root0.y*4.7)+.5*sin(7.*clock0+root0.y);
       transformed.x+=position.y*u*wind*${tall?'.067':'.026'};
       ${tall?`float z0=root0.y-cutz;
       if(clock0>=7.99&&z0>1.19)transformed.y*=.19;
       if(clock0>=7.99&&z0>1.03&&z0<=1.19)transformed.y*=.59;
       float spin=clock0<7.99?33.*clock0:321.+(clock0-8.)*3.21;
       float since=mod(spin-atan(-z0,root0.x)+.09,3.14159);
       float front=sqrt(max(0.,1.365-root0.x*root0.x))-since*(clock0<7.99?.016:.0866);
       if(abs(root0.x)<1.17&&z0<front)transformed.y=min(position.y,.438);
       transformed.z+=.06*exp(-18.*abs(z0-1.2))*u;`:narrow?`if(root0.x>cutz)transformed.y=min(position.y,.049);else transformed.z+=.164*u-.165*u*exp(-3.*abs(cutz-root0.x));`:`if(root0.y<cutz&&abs(root0.x)<2.2)transformed.y=min(position.y,.05);`}
     `)
     if(material===m)shader.fragmentShader=shader.fragmentShader.replace('#include <color_fragment>','#include <color_fragment>\n diffuseColor.rgb*=gl_FrontFacing?1.0:1.22;')
    }
   }
   return {cut,time}
 }
 const long=turf(rough,25600,true,8.15),short=turf(green,124000,false,10.33),detail=turf(under,466,false,2.69,true)
 b(under,0,-.035,0,7,.067,2.2,0,soil)
 // Individual clippings rise from the shear point then fall under gravity.
 function bits(group,n,size){
  const o=new T.InstancedMesh(new T.PlaneGeometry(1,1),new T.MeshStandardMaterial({side:T.DoubleSide,roughness:.81}),n)
  const temp=new T.Object3D();group.add(o);o.frustumCulled=false
  const ar=Array.from({length:n},(_,i)=>{o.setColorAt(i,new T.Color().setHSL(.185+rand()*.095,.68,.4+rand()*.148));return [rand(),rand()-.5,rand(),rand()]})
  return (t,phase,z,boost)=>{
   ar.forEach(([a,b,c,d],i)=>{
    const u=(t*boost+a+100)%1,f=4*u*(1-u)
    if(size>.08){
      const arc=phase-u*(boost<1?5.136:18.54);const x=cos(arc)*(.83+.28*c)*(-Math.sign(sin(arc)))
      temp.position.set(x+u*(1.16+c),.438+f*(.42+.69*d)-.381*u*u,z+abs(sin(arc))*(.83+.28*c)+u*b*.89)
    }else{
      const ang=phase-.110*u
      const x=(Math.round(ang/step)*step-ang)*W/twist
      temp.position.set(x+b*.091,.058+f*(.046+.079*d),.003+u*(.127+c*.193))
    }
    temp.rotation.set(13*u,b*16+7*u,c+u*17)
    const l=size*(.32+.83*d)*min(1,9*(1-u))
    temp.scale.set(l*.137,l,1);temp.updateMatrix();o.setMatrixAt(i,temp.matrix)
   })
   o.instanceMatrix.needsUpdate=true
  }
 }
 const fly=bits(rough,109,.147),snip=bits(under,30,.041)
 const ballgroup=add(fair)
 const g=new T.SphereGeometry(.213,212,134),P=g.attributes.position
 const dots=Array.from({length:331},(_,i)=>{let h=(i+.5)*2/331-1,q=sqrt(1-h*h);return v(q*cos(i*2.39996323),h,q*sin(i*2.39996323))})
 for(let i=0;i<P.count;i++){
   const p=v().fromBufferAttribute(P,i).normalize();let dot=0
   for(let d of dots)dot=max(dot,d.dot(p))
   let r=.213-.0053*pow(max(0,1-(1-dot)*349),1.52)
   P.setXYZ(i,r*p.x,r*p.y,r*p.z)
 }
 g.computeVertexNormals();const golf=add(ballgroup,0,0,0,g,mat('#fffdf4',.32))
 for(let y of [-.011,.011])ring(ballgroup,0,y,0,.2129,.0029,dark).rotation.x=pi/2
 function cam(x,y,z,d,a,h,off=0,ap=.059){
   const q=v(x,y,z)
   camera.position.copy(q).add(v(d*sin(a)*cos(h),d*sin(h),d*cos(a)*cos(h)))
   camera.lookAt(q);camera.userData.fokus=d+off;camera.userData.bukaan=ap
 }
 study(scene)
 let phase=0,mode=''
 const b0=await(await fetch('/episode/board.json')).json(),marks=[0,80,165,240,365,508,565,636,721,795,866,947,1035]
 let frame=0,beat=0,part=0
 return {update(clock){
   let [j,u]=timing(b0,clock),i=[0,1,2,3,4,4,11,5,6,7,8,9,10,11][j]
   if(j===4)u*=.46
   if(j===5)u=.46+u*.54
   if(j===6)u=u*.67
   if(j===11)u=u<.52?u*.34/.52:.34+(u-.52)*.66/.48
   if(i===9)u=u<.34?u*.50/.34:.50+(u-.34)*.50/.66
   beat=j;part=timing(b0,clock)[1];frame=marks[i]+u*(marks[i+1]-marks[i]-.501)
   const t=frame/30
   const f=Math.round(30*t),l=(a,b)=>sat(t,a,b)
   const cross=f>=795&&f<866;const isTrim=f<80||f>=165&&f<365,isGolf=f>=365&&f<508||f>=947,isBench=f>=508&&f<866,isSlow=f>=721&&f<866
   trim.visible=isTrim;drum.visible=!isTrim&&!isGolf&&!cross;section.visible=cross
   fair.visible=isGolf;green.visible=!isTrim&&!isBench;rough.visible=isTrim
   field.visible=!isBench;studio.visible=isBench;under.visible=isSlow&&!cross
   chassis.visible=!isBench;cap.visible=true;end.visible=!isSlow
   scene.environment=isBench?shop:sky;scene.environmentIntensity=isBench?.53:.32
   sun.intensity=isBench?2.63:isGolf?3.12:3.49;back.intensity=isBench?3.86:2.41;fill.intensity=isBench?1.05:isGolf?.451:.799
   pool.intensity=isBench?.64:0;bottom.visible=isBench&&f>=620
   const z= f<80?-.974+.489*t:f<240?-.724+.66*(t-5.5):-.913+.278*(t-8)
   trim.position.z=z;gear.visible=true
   hood.visible=f<239||f>=365
   rot.rotation.y=f<240?33*t:321+(t-8)*3.21
   long.cut.value=z;long.time.value=t;short.time.value=t;detail.time.value=t*.4
   if(isTrim)fly(t,rot.rotation.y,z,f<240?1.78:.625)
   drum.position.z=isBench?0:f<165?-1.088+.787*(t-2.6):-.87+.72*(t-28.86)
   short.cut.value=isGolf?10:drum.position.z
   for(const [obj,r] of rollers)obj.rotation.x=drum.position.z/r
   cap.rotation.x=-.15*l(17.18,18.742);cap.position.y=isBench?5.24*l(17.18,18.742):0
   cap.visible=f<565||!isBench
   if(!isBench)cap.rotation.x=0
   phase=isBench?(f<721?1.384*(t-17):-.172+.120*(t-24.04)):drum.position.z*6.615
   reel.rotation.x=phase;rest.visible=!isSlow;guide.visible=isSlow
   const shear=(Math.round(phase/step)*step-phase)*W/twist
   guide.position.x=shear;detail.cut.value=shear
   if(isSlow)snip(t,phase,0,.83)
   if(f<80){
    let q=l(0,2.657);cam(0,1.116+.065*q,z-.032,10.65-2.375*q,-.67+.94*q,.404-.214*q,-.22,.13)
   }else if(f<165){
    let q=l(2.65,5.5);cam(0,1.17,drum.position.z-.123,20.196-3.042*q,.644-.375*q,.398-.153*q,-.57,.213)
   }else if(f<240){
    let q=l(5.5,8);cam(.04,1.01,z-.09,9.34-1.55*q,-.44+.811*q,.84-.58*q,-.39,.096)
   }else if(f<365){
    let q=l(8,10.64);cam(.32*q,.503,z+.71+.187*q,7.44-3.21*q,-.382+.44*q,.69-.387*q,-.064,.048-.029*q)
   }else if(f<508||f>=947){
    let s=f>=947?l(31.56,34.52):l(12.15,16.92),d=f>=947?3.86-2.76*s:2.756
    ballgroup.position.set(-.76+.294*d+(beat===6?.24*Math.sin(part*pi):0),.253,-3.14+d);ballgroup.quaternion.setFromAxisAngle(v(1,0,-.294).normalize(),d*1.042/.213)
    const p=ballgroup.position;golfAO.position.set(p.x+.021,.066,p.z-.006)
    if(f<508)cam(p.x,.383-.144*s,p.z,7.716-5.707*s,.175+.354*s,.25-.058*s,-.086,.054-.039*s)
    else if(beat===6)cam(p.x,.287,p.z-.248,5.34-.56*s,-.23+.31*s,.81-.32*s,-.14,.039);else cam(p.x,.287,p.z-.248,5.346-1.23*s,.45-.71*s,.33+.143*s,-.22,.047)
   }else if(f<721){
    let q=l(16.93,20.986),r=l(21.03,24)
    cam(.13-.276*r,.874-.249*q-.317*r,0,17.88-6.69*q-5.782*r,.79-.956*q+.411*r,.26-.169*q-.129*r,-.313-.189*q+.353*r,.112-.073*q)
   }else if(cross){
     const t0=t-27.68;Rotor.rotation.x=t0*.187
     for(let {stalk,tip,i} of stems){const u=max(0,t0),grip=sat(t,27.21,27.69);stalk.position.z=(.01+.002*(i%3))*(1-grip)+.002;tip.position.set(0,.052+.102*u-.263*u*u,-.192*u);tip.rotation.x=-.041-.476*grip-4.83*u;tip.visible=u<.67}
     cam(0,.078,.002,1.123-.228*l(26.5,28.84),1.312+.255*l(26.5,28.84),.046,0,.006)
   }else if(f<866){
    let q=l(24,28.85)
    cam(shear,.076,.021,1.713-1.072*q,-.34+.25*q,.003+.024*q,0,.0042)
   }else{
    let q=l(28.87,31.566)
    cam(.054,.789,drum.position.z+.043,13.324+4.052*q,1.23-.383*q,.18+.193*q,-1.56+1.03*q,.089)
   }
  },overlay(ctx,t,w,h){
    let tag;const f=Math.round(frame)
    if(f>=545&&f<620){
      let angle=phase-.31/W*twist;angle-=step*Math.round((angle+pi/2)/step)
      tag=['Bilah spiral',...point(drum,camera,-.31,H-.573*cos(angle),-.573*sin(angle)),101,1203]
    }
    if(f>=643&&f<721)tag=['Pisau tetap',...point(bed,camera,.36,0,0),441,1213]
    if(f>=734&&f<795)tag=['Titik potong',...point(guide,camera),123,1179]
    if(f>=798&&f<866)tag=['Pisau tetap',...point(section,camera,.078,.047,-.037),494,1216]
    if(f>=875&&f<934)tag=['Rol depan',...point(rollers[0][0],camera,1.68,0,0),413,1255]
    
    draw(ctx,t,w,h,b0,tag)
  }}
}