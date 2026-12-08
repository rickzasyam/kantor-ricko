// PANGGUNG: mesin render film untuk adegan Unlayer. Diadaptasi dari stage.js Episode 001 (kode Pak Ricko via
// Google AI Studio). three.js (c) 2010-2026 three.js authors, lisensi MIT (lihat kit/LISENSI.md).
//
// Kenapa akumulasi: tiap frame adalah rata-rata N render kecil. Dengan itu kita dapat anti-aliasing bersih (supersampling),
// motion blur asli (waktu digeser dalam bukaan rana), depth of field asli (kamera bergeser di bukaan lensa) dan bayangan
// lembut dari lampu berukuran (posisi lampu digeser di permukaannya), tanpa trik post-process yang bisa "berenang".
// Setelah itu: bloom HDR, tone mapping filmis, vinyet, grain halus, lalu lapisan 2D (label) yang tajam di atas.
import * as THREE from 'three';
import { halton, jepit } from './waktu.js';

const QUAD_VS = 'varying vec2 vUv; void main(){ vUv = uv; gl_Position = vec4(position.xy, 0.0, 1.0); }';
const TONE = `
  vec3 tmFilmic(vec3 c){ mat3 a = mat3(0.59719,0.07600,0.02840, 0.35458,0.90834,0.13383, 0.04823,0.01566,0.83777);
    mat3 b = mat3(1.60475,-0.10208,-0.00327, -0.53108,1.10813,-0.07276, -0.07367,-0.00605,1.07602);
    c = a * (c / 0.6); vec3 x = c * (c + 0.0245786) - 0.000090537; vec3 y = c * (0.983729 * c + 0.4329510) + 0.238081;
    return clamp(b * (x / y), 0.0, 1.0); }
  vec3 tmNeutral(vec3 c){ float x = min(c.r, min(c.g, c.b)); float off = x < 0.08 ? x - 6.25 * x * x : 0.04; c -= off;
    float peak = max(c.r, max(c.g, c.b)); if (peak < 0.76) return c;
    float d = 1.0 - 0.76; float np = 1.0 - d * d / (peak + d - 0.76); c *= np / peak;
    float g = 1.0 - 1.0 / (0.15 * (peak - np) + 1.0); return mix(c, vec3(np), g); }
  vec3 tmAgx(vec3 c){ mat3 m = mat3(0.842479062253094,0.0423282422610123,0.0423756549057051, 0.0784335999999992,0.878468636469772,0.0784336, 0.0792237451477643,0.0791661274605434,0.879142973793104);
    mat3 mi = mat3(1.19687900512017,-0.0528968517574562,-0.0529716355144438, -0.0980208811401368,1.15190312990417,-0.0980434501171241, -0.0990297440797205,-0.0989611768448433,1.15107367264116);
    c = m * c; c = clamp((log2(max(c, 1e-10)) + 12.47393) / 16.5, 0.0, 1.0);
    vec3 x2 = c * c, x4 = x2 * x2;
    c = 15.5 * x4 * x2 - 40.14 * x4 * c + 31.96 * x4 - 6.868 * x2 * c + 0.4298 * x2 + 0.1191 * c - 0.00232;
    c = mi * c; return pow(max(c, 0.0), vec3(2.2)); }`;
const pass = (frag, uniforms) => new THREE.ShaderMaterial({ vertexShader: QUAD_VS, fragmentShader: 'precision highp float; varying vec2 vUv;\n' + frag, uniforms, depthTest: false, depthWrite: false });

// Gaya rumah Unlayer: AgX lembut, bloom tipis hanya untuk sumber terang (api, kilau logam), vinyet halus.
export const RENDER_BAKU = { sampel: 8, rana: 0.5, fps: 30, eksposur: 1, tone: 'agx', bloom: 0.05, ambangBloom: 1.3, radiusBloom: 1,
  vinyet: 0.22, grain: 0.012, saturasi: 1.06, kontras: 1.04, angkat: 0, fov: 30, dekat: 0.05, jauh: 120, latar: '#cfc7bb', bayangan: true };

// buatPanggung(canvas, { lebar, tinggi, sampel, render }) -> S. S.seek(t) merender satu frame jadi ke canvas.
export function buatPanggung(canvas, opsi = {}) {
  const R = Object.assign({}, RENDER_BAKU, opsi.render || {});
  const W = opsi.lebar || 720, H = opsi.tinggi || Math.round(W * 16 / 9);
  const N = Math.max(1, opsi.sampel || R.sampel);
  const renderer = new THREE.WebGLRenderer({ canvas, antialias: false, alpha: false, preserveDrawingBuffer: true, powerPreference: 'high-performance' });
  renderer.setPixelRatio(1); renderer.setSize(W, H, false);
  renderer.toneMapping = THREE.NoToneMapping; renderer.localClippingEnabled = true;
  renderer.shadowMap.enabled = !!R.bayangan; renderer.shadowMap.type = THREE.PCFShadowMap;
  const scene = new THREE.Scene(); scene.background = new THREE.Color(R.latar);
  const camera = new THREE.PerspectiveCamera(R.fov, W / H, R.dekat, R.jauh);
  camera.position.set(0, 1, 6); camera.userData.bukaan = 0; camera.userData.fokus = 6;
  // MSAA hanya saat sampel sedikit (pratinjau); dengan banyak sampel, jitter akumulasi sudah jadi anti-aliasing
  const msaa = N >= 6 ? 0 : 4;
  const S = { THREE, renderer, scene, camera, W, H, R, sampel: N, lampuLembut: [], lampuLangit: [], durasi: opsi.durasi || 10 };

  const HF = { type: THREE.HalfFloatType, depthBuffer: false };
  const sceneRT = new THREE.WebGLRenderTarget(W, H, { type: THREE.HalfFloatType, samples: msaa });
  const accRT = new THREE.WebGLRenderTarget(W, H, HF);
  const quad = new THREE.Mesh(new THREE.PlaneGeometry(2, 2)), qScene = new THREE.Scene(), qCam = new THREE.Camera(); qScene.add(quad);
  const gambar = (mat, target) => { quad.material = mat; renderer.setRenderTarget(target); renderer.render(qScene, qCam); };

  const mAcc = pass('uniform sampler2D tex; uniform float w; void main(){ gl_FragColor = vec4(min(texture2D(tex, vUv).rgb, vec3(64.0)) * w, w); }', { tex: { value: sceneRT.texture }, w: { value: 1 } });
  Object.assign(mAcc, { blending: THREE.CustomBlending, blendEquation: THREE.AddEquation, blendSrc: THREE.OneFactor, blendDst: THREE.OneFactor, transparent: true });

  // bloom: ambang, lalu rantai turun-naik resolusi (lebar, lembut, tanpa kotak-kotak)
  const bl = [];
  for (let i = 0, w = W >> 1, h = H >> 1; i < 7 && w > 4 && h > 4; i++, w >>= 1, h >>= 1) bl.push({ d: new THREE.WebGLRenderTarget(w, h, HF), u: new THREE.WebGLRenderTarget(w, h, HF), w, h });
  const mPre = pass('uniform sampler2D tex; uniform float thr; void main(){ vec3 c = min(texture2D(tex, vUv).rgb, vec3(60.0)); float l = max(c.r, max(c.g, c.b)); float k = clamp((l - thr) / max(thr * 0.5, 1e-3), 0.0, 1.0); gl_FragColor = vec4(c * k * k * (3.0 - 2.0 * k), 1.0); }', { tex: { value: accRT.texture }, thr: { value: R.ambangBloom } });
  const mDown = pass(`uniform sampler2D tex; uniform vec2 px;
    void main(){ vec3 a = texture2D(tex, vUv + px * vec2(-2, 2)).rgb, b = texture2D(tex, vUv + px * vec2(0, 2)).rgb, c = texture2D(tex, vUv + px * vec2(2, 2)).rgb,
      d = texture2D(tex, vUv + px * vec2(-2, 0)).rgb, e = texture2D(tex, vUv).rgb, f = texture2D(tex, vUv + px * vec2(2, 0)).rgb,
      g = texture2D(tex, vUv + px * vec2(-2, -2)).rgb, h = texture2D(tex, vUv + px * vec2(0, -2)).rgb, i = texture2D(tex, vUv + px * vec2(2, -2)).rgb,
      j = texture2D(tex, vUv + px * vec2(-1, 1)).rgb, k = texture2D(tex, vUv + px * vec2(1, 1)).rgb, l = texture2D(tex, vUv + px * vec2(-1, -1)).rgb, m = texture2D(tex, vUv + px * vec2(1, -1)).rgb;
      gl_FragColor = vec4(e * 0.125 + (a + c + g + i) * 0.03125 + (b + d + f + h) * 0.0625 + (j + k + l + m) * 0.125, 1.0); }`, { tex: { value: null }, px: { value: new THREE.Vector2() } });
  const mUp = pass(`uniform sampler2D tex, add; uniform vec2 px; uniform float r;
    void main(){ vec2 o = px * r; vec3 s = texture2D(tex, vUv).rgb * 4.0 + (texture2D(tex, vUv + vec2(o.x, 0)).rgb + texture2D(tex, vUv - vec2(o.x, 0)).rgb + texture2D(tex, vUv + vec2(0, o.y)).rgb + texture2D(tex, vUv - vec2(0, o.y)).rgb) * 2.0
      + texture2D(tex, vUv + o).rgb + texture2D(tex, vUv - o).rgb + texture2D(tex, vUv + vec2(o.x, -o.y)).rgb + texture2D(tex, vUv + vec2(-o.x, o.y)).rgb;
      gl_FragColor = vec4(s / 16.0 + texture2D(add, vUv).rgb, 1.0); }`, { tex: { value: null }, add: { value: null }, px: { value: new THREE.Vector2() }, r: { value: R.radiusBloom } });

  const ovCanvas = document.createElement('canvas'); ovCanvas.width = W; ovCanvas.height = H;
  const ovCtx = ovCanvas.getContext('2d');
  const ovTex = new THREE.CanvasTexture(ovCanvas);
  Object.assign(ovTex, { colorSpace: THREE.NoColorSpace, premultiplyAlpha: true, generateMipmaps: false, minFilter: THREE.LinearFilter });
  const mOut = pass(TONE + `
    uniform sampler2D tex, bloom; uniform float exposure, bloomK, vig, sat, con, lift, levels; uniform int tone;
    void main(){
      vec2 d = vUv - 0.5;
      vec3 c = texture2D(tex, vUv).rgb + texture2D(bloom, vUv).rgb * bloomK / levels;
      c = max(c * exposure, 0.0);
      c = tone == 0 ? tmFilmic(c) : tone == 1 ? tmNeutral(c) : tone == 2 ? tmAgx(c) : clamp(c, 0.0, 1.0);
      float l = dot(c, vec3(0.2126, 0.7152, 0.0722));
      c = mix(vec3(l), c, sat); c = (c - 0.5) * con + 0.5; c = c + lift * (1.0 - c);
      c *= 1.0 - vig * smoothstep(0.25, 0.85, length(d * vec2(1.0, 0.62)));
      c = clamp(c, 0.0, 1.0);
      c = mix(c * 12.92, 1.055 * pow(c, vec3(1.0 / 2.4)) - 0.055, step(0.0031308, c));
      gl_FragColor = vec4(c, 1.0);
    }`, { tex: { value: accRT.texture }, bloom: { value: null }, exposure: { value: 1 }, bloomK: { value: 0 }, vig: { value: 0 }, sat: { value: 1 }, con: { value: 1 }, lift: { value: 0 }, levels: { value: 1 }, tone: { value: { filmic: 0, neutral: 1, agx: 2, linear: 3 }[R.tone] ?? 2 } });
  const LD = { depthBuffer: false, minFilter: THREE.LinearFilter, magFilter: THREE.LinearFilter };
  const ldA = new THREE.WebGLRenderTarget(W, H, LD);
  const mFin = pass(`uniform sampler2D tex, ov; uniform float grain, seed, useOv;
    float h21(vec2 p){ p = fract(p * vec2(123.34, 456.21)); p += dot(p, p + 45.32); return fract(p.x * p.y); }
    void main(){ vec3 c = texture2D(tex, vUv).rgb; float l = dot(c, vec3(0.2126, 0.7152, 0.0722));
      float g = (h21(gl_FragCoord.xy + seed) + h21(gl_FragCoord.xy * 1.37 + seed * 1.7) - 1.0);
      c += g * grain * (0.55 + 0.45 * (1.0 - l));
      if (useOv > 0.5) { vec4 o = texture2D(ov, vUv); c = o.rgb + c * (1.0 - o.a); }
      gl_FragColor = vec4(c, 1.0); }`, { tex: { value: ldA.texture }, ov: { value: ovTex }, grain: { value: R.grain }, seed: { value: 0 }, useOv: { value: 0 } });

  let api = null;
  const kanan = new THREE.Vector3(), atas = new THREE.Vector3(), tmp = new THREE.Vector3(), tmp2 = new THREE.Vector3(), simpan = [];

  function subRender(t, i, n) {
    api.update(t, S);
    simpan.length = 0;
    // lampu berukuran: tiap sub-render memakai titik lain di permukaan lampu -> bayangan lembut asli
    S.lampuLembut.forEach((s, k) => {
      const l = s.lampu; simpan.push([l, l.position.clone()]);
      if (n === 1) return;
      const u = (halton(i + 1, 3) + k * 0.37) % 1, v = (halton(i + 1, 5) + k * 0.61) % 1, r = Math.sqrt(u) * s.radius, a = 2 * Math.PI * v;
      tmp.copy(l.position).sub(l.target ? l.target.position : tmp2.set(0, 0, 0)).normalize();
      kanan.set(0, 1, 0).cross(tmp); if (kanan.lengthSq() < 1e-6) kanan.set(1, 0, 0); kanan.normalize(); atas.crossVectors(tmp, kanan);
      l.position.addScaledVector(kanan, Math.cos(a) * r).addScaledVector(atas, Math.sin(a) * r);
    });
    // lampu langit: cahaya dari seluruh kubah yang terhalang benda -> oklusi ambien dan bayangan kontak yang fisikal
    S.lampuLangit.forEach((s, k) => {
      const u = (halton(i + 1, 2) + k * 0.31) % 1, v = (halton(i + 1, 3) + k * 0.53) % 1;
      const sinT = Math.sqrt(u) * s.sebaran, cosT = Math.sqrt(Math.max(0, 1 - sinT * sinT)), a = 2 * Math.PI * v, c = s.lampu.target.position;
      if (n === 1) s.lampu.position.set(c.x + 0.15 * s.jarak, c.y + s.jarak, c.z + 0.1 * s.jarak);
      else s.lampu.position.set(c.x + Math.cos(a) * sinT * s.jarak, c.y + cosT * s.jarak, c.z + Math.sin(a) * sinT * s.jarak);
    });
    // lensa: kamera bergeser di bukaan dan pandangan digeser supaya bidang fokus tetap -> depth of field asli
    camera.updateMatrixWorld(); camera.updateProjectionMatrix();
    const posKam = camera.position.clone(), e = camera.projectionMatrix.elements;
    if (n > 1) {
      const ap = camera.userData.bukaan || 0, fd = Math.max(0.05, camera.userData.fokus || 6);
      if (ap > 0) {
        const r = Math.sqrt(halton(i + 1, 2)) * ap, a = 2 * Math.PI * halton(i + 1, 3), dx = Math.cos(a) * r, dy = Math.sin(a) * r;
        kanan.setFromMatrixColumn(camera.matrixWorld, 0); atas.setFromMatrixColumn(camera.matrixWorld, 1);
        camera.position.addScaledVector(kanan, dx).addScaledVector(atas, dy); camera.updateMatrixWorld();
        e[8] -= (e[0] * dx) / fd; e[9] -= (e[5] * dy) / fd;
      }
      e[8] += ((halton(i + 1, 5) - 0.5) * 2) / W; e[9] += ((halton(i + 1, 7) - 0.5) * 2) / H;
      camera.projectionMatrixInverse.copy(camera.projectionMatrix).invert();
    }
    renderer.setRenderTarget(sceneRT); renderer.render(scene, camera);
    camera.position.copy(posKam); camera.updateMatrixWorld(); camera.updateProjectionMatrix();
    for (const [l, p] of simpan) l.position.copy(p);
  }

  S.seek = (t, sampel) => {
    const n = sampel || S.sampel;
    renderer.setRenderTarget(accRT); renderer.setClearColor(0x000000, 0); renderer.clear();
    mAcc.uniforms.w.value = 1 / n;
    for (let i = 0; i < n; i++) {
      // sub-frame tersebar di bukaan rana -> motion blur yang sama dengan kamera film 180 derajat
      const ts = n > 1 ? t + ((i + 0.5) / n - 0.5) * R.rana / R.fps : t;
      subRender(jepit(ts, 0, S.durasi), i, n);
      renderer.autoClear = false; gambar(mAcc, accRT); renderer.autoClear = true;
    }
    api.update(t, S); // kembalikan adegan ke waktu tepat frame (untuk label dan apa pun yang membacanya)
    let texBloom = null;
    if (R.bloom > 0) {
      mPre.uniforms.thr.value = R.ambangBloom; gambar(mPre, bl[0].d);
      for (let i = 1; i < bl.length; i++) { mDown.uniforms.tex.value = bl[i - 1].d.texture; mDown.uniforms.px.value.set(1 / bl[i - 1].w, 1 / bl[i - 1].h); gambar(mDown, bl[i].d); }
      let prev = bl[bl.length - 1].d;
      for (let i = bl.length - 2; i >= 0; i--) { mUp.uniforms.tex.value = prev.texture; mUp.uniforms.add.value = bl[i].d.texture; mUp.uniforms.px.value.set(1 / prev.width, 1 / prev.height); gambar(mUp, bl[i].u); prev = bl[i].u; }
      texBloom = prev.texture;
    }
    const o = mOut.uniforms;
    o.bloom.value = texBloom; o.bloomK.value = texBloom ? R.bloom : 0; o.levels.value = bl.length;
    o.exposure.value = R.eksposur; o.vig.value = R.vinyet; o.sat.value = R.saturasi; o.con.value = R.kontras; o.lift.value = R.angkat;
    gambar(mOut, ldA);
    const fu = mFin.uniforms;
    fu.grain.value = R.grain; fu.seed.value = (Math.round(t * R.fps) * 17.0) % 1000;
    if (api.overlay) { ovCtx.clearRect(0, 0, W, H); ovCtx.save(); api.overlay(ovCtx, t, W, H); ovCtx.restore(); ovTex.needsUpdate = true; fu.useOv.value = 1; } else fu.useOv.value = 0;
    gambar(mFin, null);
  };
  S.pasangApi = (a) => { api = typeof a === 'function' ? { update: a } : a; };
  return S;
}

// ---------------------------------------------------------------- lampu
// Lampu sorot berukuran: `lembut` = jari-jari permukaan lampu (makin besar makin lembut bayangannya).
export function lampuSorot(S, o = {}) {
  const l = new THREE.SpotLight(o.warna || '#ffffff', o.daya ?? 80, o.jarak || 0, o.sudut ?? 0.5, o.penumbra ?? 0.7, o.luruh ?? 2);
  l.position.set(...(o.pos || [3, 6, 4])); l.target.position.set(...(o.sasaran || [0, 0, 0]));
  l.castShadow = o.bayangan !== false; l.shadow.mapSize.setScalar(o.peta || 2048);
  l.shadow.bias = o.bias ?? -0.0003; l.shadow.normalBias = o.normalBias ?? 0.015;
  l.shadow.camera.near = o.dekat || 0.5; l.shadow.camera.far = o.jauh || 40;
  S.scene.add(l, l.target);
  if (o.lembut) S.lampuLembut.push({ lampu: l, radius: o.lembut });
  return l;
}
// Lampu arah (matahari/softbox jauh). `ukuran` = setengah lebar area berbayang.
export function lampuArah(S, o = {}) {
  const l = new THREE.DirectionalLight(o.warna || '#ffffff', o.daya ?? 2);
  l.position.set(...(o.pos || [5, 8, 5])); l.target.position.set(...(o.sasaran || [0, 0, 0]));
  const s = o.ukuran || 3, c = l.shadow.camera;
  l.castShadow = o.bayangan !== false; Object.assign(c, { left: -s, right: s, top: s, bottom: -s, near: 0.5, far: o.jauh || 40 });
  l.shadow.mapSize.setScalar(o.peta || 2048); l.shadow.bias = o.bias ?? -0.0003; l.shadow.normalBias = o.normalBias ?? 0.015;
  S.scene.add(l, l.target);
  if (o.lembut) S.lampuLembut.push({ lampu: l, radius: o.lembut });
  return l;
}
// Lampu langit dengan oklusi nyata: cahaya datang dari kubah dan terhalang benda (lipatan dan titik sentuh menggelap).
export function lampuLangit(S, o = {}) {
  const l = new THREE.DirectionalLight(o.warna || '#ffffff', o.daya ?? 1);
  const s = o.ukuran || 3, c = l.shadow.camera;
  l.castShadow = true; Object.assign(c, { left: -s, right: s, top: s, bottom: -s, near: 0.5, far: (o.jarak || 20) * 2 });
  l.shadow.mapSize.setScalar(o.peta || 1024); l.shadow.bias = o.bias ?? -0.0005; l.shadow.normalBias = o.normalBias ?? 0.02;
  l.target.position.set(...(o.pusat || [0, 0, 0]));
  S.scene.add(l, l.target);
  S.lampuLangit.push({ lampu: l, jarak: o.jarak || 20, sebaran: o.sebaran ?? 0.85 });
  return l;
}
// Lingkungan pantulan buatan kode (pengganti HDRI): gradasi langit + panel terang/gelap yang menghadap pusat.
// Logam hanya terlihat logam kalau lingkungannya punya garis terang DAN bidang gelap untuk dipantulkan.
export function lingkungan(S, o = {}) {
  const es = new THREE.Scene();
  es.add(new THREE.Mesh(new THREE.SphereGeometry(60, 48, 24), new THREE.ShaderMaterial({
    side: THREE.BackSide, depthWrite: false,
    uniforms: { top: { value: new THREE.Color(o.atas || '#d9d4cc') }, hor: { value: new THREE.Color(o.horizon || '#a49c90') }, bot: { value: new THREE.Color(o.bawah || '#3b3631') } },
    vertexShader: 'varying vec3 vD; void main(){ vD = normalize(position); gl_Position = projectionMatrix * modelViewMatrix * vec4(position,1.0); }',
    fragmentShader: 'varying vec3 vD; uniform vec3 top, hor, bot; void main(){ float y = normalize(vD).y; vec3 c = y > 0.0 ? mix(hor, top, pow(y, 0.6)) : mix(hor, bot, pow(-y, 0.5)); gl_FragColor = vec4(c, 1.0); }',
  })));
  for (const p of o.panel || []) {
    const c = new THREE.Color(p.warna || '#ffffff').multiplyScalar(p.daya ?? 5);
    const m = new THREE.Mesh(p.bulat ? new THREE.CircleGeometry(p.ukuran[0] / 2, 40) : new THREE.PlaneGeometry(p.ukuran[0], p.ukuran[1]), new THREE.MeshBasicMaterial({ color: c, side: THREE.DoubleSide }));
    m.position.set(...p.pos); m.lookAt(0, p.bidikY || 0, 0); es.add(m);
  }
  const pm = new THREE.PMREMGenerator(S.renderer);
  const rt = pm.fromScene(es, o.blur ?? 0.02, 0.1, 200);
  pm.dispose();
  S.scene.environment = rt.texture; S.scene.environmentIntensity = o.intensitas ?? 1;
  return rt.texture;
}
