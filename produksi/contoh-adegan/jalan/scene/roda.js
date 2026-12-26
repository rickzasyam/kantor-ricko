// Roda depan truk: jari-jari 0,5 m, lebar 0,28 m, sumbu z, muka luar menghadap kamera.
import * as THREE from 'three';
import { lathe, pasang, kotakBulat } from 'kit/bentuk.js';
import { acak } from 'kit/waktu.js';
export const R = 0.5, LEBAR = 0.28;
export function buatRoda() {
  const g = new THREE.Group(), p = new THREE.Group(); g.add(p); const w = LEBAR / 2;
  const karet = new THREE.MeshStandardMaterial({ color: '#0e0f10', roughness: 0.6 }), baja = new THREE.MeshStandardMaterial({ color: '#9a9da1', roughness: 0.42, metalness: 0.85 }), gelap = new THREE.MeshStandardMaterial({ color: '#0b0c0d', roughness: 0.9 }), mur = new THREE.MeshStandardMaterial({ color: '#c6c8ca', roughness: 0.3, metalness: 0.95 });
  const alur = (y) => [[R, y - 0.011, 0.002], [R - 0.014, y - 0.008, 0.002], [R - 0.014, y + 0.008, 0.002], [R, y + 0.011, 0.002]];
  const ban = lathe([[0.285, -w + 0.03], [0.31, -w + 0.004, 0.012], [0.4, -w - 0.008, 0.05], [0.47, -w + 0.006, 0.02], [R - 0.006, -w + 0.022, 0.012], ...alur(-0.066), ...alur(0), ...alur(0.066), [R - 0.006, w - 0.022, 0.012], [0.47, w - 0.006, 0.02], [0.452, w + 0.001, 0.003], [0.446, w + 0.006, 0.003], [0.4, w + 0.008, 0.04], [0.345, w + 0.004, 0.003], [0.34, w - 0.002, 0.003], [0.31, w - 0.004, 0.012], [0.285, w - 0.03]], 128);
  ban.rotateX(Math.PI / 2); pasang(p, ban, karet, [0, 0, 0], 'ban');
  const N = 54, balok = new THREE.InstancedMesh(kotakBulat(0.041, 0.024, LEBAR * 0.19, 0.004, 2), karet, N * 2), o = new THREE.Object3D(); // alur melintang di bahu ban
  for (let i = 0; i < N * 2; i++) { const a = (i % N) / N * Math.PI * 2; o.position.set(Math.cos(a) * (R - 0.0125), Math.sin(a) * (R - 0.0125), (i < N ? 1 : -1) * w * 0.8); o.rotation.z = a - Math.PI / 2; o.updateMatrix(); balok.setMatrixAt(i, o.matrix); } balok.name = 'alur bahu'; p.add(balok);
  const velg = lathe([[0.02, w - 0.005], [0.075, w - 0.005, 0.01], [0.085, w - 0.03, 0.008], [0.155, w - 0.035, 0.01], [0.19, w - 0.075, 0.03], [0.245, w - 0.085, 0.02], [0.268, w - 0.01, 0.012], [0.292, w + 0.004, 0.005], [0.296, w - 0.012, 0.004], [0.28, w - 0.05]].reverse(), 96); velg.rotateX(Math.PI / 2);
  const mv = baja.clone(); mv.side = THREE.DoubleSide; pasang(p, velg, mv, [0, 0, 0], 'velg');
  for (let i = 0; i < 10; i++) { const a = i / 10 * Math.PI * 2, m = pasang(p, new THREE.CylinderGeometry(0.0125, 0.0135, 0.03, 6), mur, [Math.cos(a) * 0.122, Math.sin(a) * 0.122, w - 0.02], 'mur'); m.rotation.x = Math.PI / 2; }
  for (let i = 0; i < 8; i++) { const a = (i + 0.5) / 8 * Math.PI * 2, m = pasang(p, new THREE.CylinderGeometry(0.02, 0.02, 0.012, 24), gelap, [Math.cos(a) * 0.218, Math.sin(a) * 0.218, w - 0.079], 'lubang velg'); m.rotation.x = Math.PI / 2; m.scale.x = 1.25; }
  // tulisan timbul di dinding ban, seperti ban truk asli (tanpa merek)
  { const n=2048,c=document.createElement('canvas');c.width=c.height=n;const l=c.getContext('2d');l.fillStyle='#000';l.fillRect(0,0,n,n);l.fillStyle='#fff';l.textAlign='center';l.textBaseline='middle';
    const lingkar=(teks,a0,jari,uk,jarak)=>{l.font='800 '+uk+'px "Inter Unlayer", sans-serif';[...teks].forEach((h,k)=>{const a=a0+(k-(teks.length-1)/2)*jarak;l.save();l.translate(n/2+Math.sin(a)*jari,n/2-Math.cos(a)*jari);l.rotate(a);l.fillText(h,0,0);l.restore();});};
    const m=n/2/0.5; lingkar('11R22.5',-0.9,0.405*m,150,0.115); lingkar('11R22.5',2.25,0.405*m,150,0.115); lingkar('TUBELESS',0.75,0.405*m,96,0.082); lingkar('TUBELESS',3.9,0.405*m,96,0.082);
    l.lineWidth=7;l.strokeStyle='#bbb';for(const q of [0.345,0.352,0.45,0.457]){l.beginPath();l.arc(n/2,n/2,q*m,0,7);l.stroke();}
    const t=new THREE.CanvasTexture(c);t.anisotropy=8;const b=new THREE.MeshStandardMaterial({color:'#2a2c2f',roughness:0.5,bumpMap:t,bumpScale:9,alphaMap:t,transparent:true,depthWrite:false,polygonOffset:true,polygonOffsetFactor:-2});
    const q=new THREE.Mesh(new THREE.RingGeometry(0.33,0.47,128,1),b);{const uv=q.geometry.attributes.uv,p=q.geometry.attributes.position;for(let k=0;k<uv.count;k++)uv.setXY(k,p.getX(k)+0.5,p.getY(k)+0.5);}q.position.z=w+0.0105;p.add(q); }
  return { g, atur(x, y, z) { g.position.set(x, y, z); p.rotation.z = -x / R + 0.35; } };
}
