// Memuat /adegan/adegan.js, membangun panggung, lalu menyediakan window.renderAt(i) untuk render.mjs.
// Parameter URL: w = lebar piksel, s = sampel per frame, f = frame awal, ui=1 = penggeser + putar untuk pratinjau,
// aman=1 = tampilkan zona aman platform (atas 14%, bawah 22%) untuk memeriksa tata letak label.
import { buatPanggung } from './panggung.js';
import { FPS } from './waktu.js';

const q = new URLSearchParams(location.search);
function infoGpu(r) {
  const gl = r.getContext(), ext = gl.getExtension('WEBGL_debug_renderer_info');
  return ext ? gl.getParameter(ext.UNMASKED_RENDERER_WEBGL) : gl.getParameter(gl.RENDERER);
}
try {
  const adegan = (await import('/adegan/adegan.js')).default;
  await Promise.all(['800 40px "Inter Unlayer"', '600 40px "Inter Unlayer"'].map((f) => document.fonts.load(f)));
  const lebar = Number(q.get('w')) || 540, sampel = Number(q.get('s')) || 2, fps = adegan.fps || FPS;
  const S = buatPanggung(document.querySelector('canvas'), { lebar, sampel, durasi: adegan.durasi, render: adegan.render });
  S.fps = fps; S.zonaAman = q.get('aman') === '1';
  // timing narasi: audio/timing.json di folder episode (hasil suara.mjs), cadangan timing.json di folder adegan
  let timing = null;
  for (const url of ['/episode/audio/timing.json', '/adegan/timing.json']) {
    const r = await fetch(url).catch(() => null);
    if (r && r.ok) { timing = await r.json(); break; }
  }
  const api = await adegan.bangun(S, { timing });
  S.pasangApi(api);
  const frames = Math.round(adegan.durasi * fps);
  window.periksa = async () => (await import('./periksa.js')).periksa(S, typeof api === 'function' ? { update: api } : api, { frames, fps, timing });
  window.renderAt = (i, n) => S.seek(Math.min(frames - 1, Math.max(0, i)) / fps, n);
  window.info = { frames, fps, durasi: adegan.durasi, judul: adegan.judul || '', gpu: infoGpu(S.renderer) };
  if (q.get('ui') === '1') pasangUi(frames, fps);
  else window.renderAt(Number(q.get('f')) || 0);
  window.ready = true;
} catch (e) {
  window.failure = String((e && e.stack) || e);
  console.error(e);
  document.body.insertAdjacentHTML('beforeend', `<pre style="color:#f88;padding:1em">${window.failure}</pre>`);
}

// Pratinjau di Chrome biasa: penggeser waktu dan tombol putar (1 sampel per frame supaya lancar).
function pasangUi(frames, fps) {
  document.body.insertAdjacentHTML('beforeend', `<div id="ui"><button id="putar">Putar</button><input id="geser" type="range" min="0" max="${frames - 1}" value="0"><span id="jam"></span></div>`);
  const geser = document.querySelector('#geser'), jam = document.querySelector('#jam'), putar = document.querySelector('#putar');
  const tampil = (i, n) => { window.renderAt(i, n); geser.value = i; jam.textContent = `frame ${i} · ${(i / fps).toFixed(2)} dtk`; };
  let jalan = false, mulai = 0, awal = 0;
  const detak = () => { if (!jalan) return; const i = awal + Math.floor(((performance.now() - mulai) / 1000) * fps); if (i >= frames) { jalan = false; putar.textContent = 'Putar'; return; } tampil(i, 1); requestAnimationFrame(detak); };
  putar.onclick = () => { jalan = !jalan; putar.textContent = jalan ? 'Jeda' : 'Putar'; if (jalan) { awal = Number(geser.value) >= frames - 1 ? 0 : Number(geser.value); mulai = performance.now(); detak(); } else tampil(Number(geser.value)); };
  geser.oninput = () => { jalan = false; putar.textContent = 'Putar'; tampil(Number(geser.value)); };
  tampil(Number(q.get('f')) || 0);
}
