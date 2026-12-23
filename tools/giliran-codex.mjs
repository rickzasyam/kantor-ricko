// Satu proses Codex per giliran. Prompt masuk melalui stdin, terpisah dari argumen terminal.
import { spawn } from 'node:child_process'
import { existsSync } from 'node:fs'
import path from 'node:path'
import os from 'node:os'
import { createInterface } from 'node:readline'

export function argumenCodex({ model, usaha = 'medium', conversationId = '' }) {
  if (!/^gpt-[a-z0-9.-]+$/i.test(model) || !['low','medium','high','xhigh'].includes(usaha)) throw Error('Konfigurasi Codex tidak valid')
  const kantor = process.env.KANTOR_DIR || path.join(os.homedir(),'.kantor-ricko')
  // Repo sengaja tidak ada di daftar: karyawan tidak boleh mengubah alat kantor.
  const roots = [path.resolve(kantor), 'D:\\Unlayer'].filter(dir=>existsSync(dir))
  const args = ['exec',
    // Yang di luar batas (menulis ke Drive, render lewat Chrome) diperiksa peninjau otomatis Codex, seperti mode auto Claude.
    '--approve-for-me',
    '--json','--model',model,'-c','model_reasoning_effort="'+usaha+'"',
    // Mode "elevated" memakai akun Windows lain yang tidak bisa melihat Google Drive (G:), bahkan untuk membaca.
    '-c','windows.sandbox="unelevated"',
    // Ditetapkan tiap giliran karena sesi yang dilanjutkan menyimpan daftar lama.
    '-c','sandbox_workspace_write.writable_roots='+JSON.stringify(roots)]
  if (conversationId) {
    if (!/^[\da-f]{8}-(?:[\da-f]{4}-){3}[\da-f]{12}$/i.test(conversationId)) throw Error('ID sesi Codex tidak valid')
    args.push('resume',conversationId)
  }
  return [...args,'-']
}

/** Terjemahkan galat Codex jadi alasan yang aman dikirim ke Discord (teks mentahnya tidak pernah diteruskan). */
export function alasanGagal(teks, kode) {
  if (/credit|quota|usage limit|rate limit/i.test(teks)) return 'kredit atau kuota Codex habis'
  if (/log ?in|unauthorized|\b401\b|authenticat/i.test(teks)) return 'login Codex kedaluwarsa'
  return `giliran Codex tidak selesai (kode ${kode})`
}

export function jalankanGiliranCodex(opts) {
  const {cwd,prompt,onChild=()=>{},onStatus=()=>{}} = opts
  const bin = process.env.KANTOR_CODEX_BIN || 'codex'
  const js = /\.m?js$/i.test(bin)
  const args = argumenCodex(opts)
  return new Promise((resolve,reject)=>{
    const child = spawn(js ? process.execPath : bin, js ? [bin,...args] : args,
      { cwd, windowsHide:true, stdio:['pipe','pipe','pipe'] })
    onChild(child)
    let thread='', jawaban='', lengkap=false, gagal=false, galat=''
    const lines = createInterface({input: child.stdout,crlfDelay:Infinity})
    lines.on('line',line=>{
      let ev
      try { ev=JSON.parse(line) } catch { return }
      if (ev?.type==='thread.started') thread=ev.thread_id
      if (ev?.type==='turn.started') onStatus('Thinking')
      if (ev?.type==='item.started') onStatus(({command_execution:'Running command',file_change:'Editing files',web_search:'Researching'})[ev.item?.type] || 'Working')
      if (ev?.type==='item.completed' && ev.item?.type==='agent_message' && typeof ev.item.text==='string') jawaban=ev.item.text
      if (ev?.type==='turn.completed') lengkap=true
      if (ev?.type==='error') galat+=' '+(ev.message??'')
      if (ev?.type==='turn.failed') { gagal=true; galat+=' '+(ev.error?.message??'') }
    })
    // stderr, keluaran perintah, dan langkah antara tidak pernah diteruskan ke Discord.
    child.stderr.resume()
    child.stdin.on('error',()=>{gagal=true})
    child.on('error',()=>{onChild(null);reject(Error('Codex CLI tidak bisa dijalankan'))})
    child.on('close',code=>{
      onChild(null)
      if (code!==0 || gagal || !lengkap || !thread || (opts.conversationId && thread!==opts.conversationId)) {
        reject(Error(alasanGagal(galat,code)))
        return
      }
      resolve({conversationId:thread,jawaban:jawaban.trim(),konteks:null,status:'SUCCESS'})
    })
    child.stdin.end(prompt,'utf8')
  })
}
