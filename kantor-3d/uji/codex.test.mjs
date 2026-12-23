import test from 'node:test'
import assert from 'node:assert/strict'
import fs from 'node:fs'
import path from 'node:path'
import os from 'node:os'
import http from 'node:http'
import { alasanGagal, argumenCodex, jalankanGiliranCodex } from '../../tools/giliran-codex.mjs'
import { mulaiJembatan } from '../../tools/jembatan-agy.mjs'
import { daftarModel } from '../server.mjs'
const cwd=import.meta.dirname
const thread='01234567-89ab-cdef-0123-456789abcdef'
test('Codex · pilihan Team, mesin, usaha dan ID sesi',()=>{
  const roster=JSON.parse(fs.readFileSync(path.join(cwd,'../../tools/karyawan.json')))
  const staff=roster.filter(k=>k.mesin==='codex')
  assert.deepEqual(staff.map(k=>k.id),['pak-asep','joko'])
  for (const k of staff){
    assert.ok(daftarModel().some(m=>m.nilai===k.modelCodex))
    const a=argumenCodex({model:k.modelCodex,usaha:k.usahaCodex,conversationId:thread})
    assert.ok(a.includes('--approve-for-me')&&a.includes('windows.sandbox="unelevated"')&&a.includes(k.modelCodex))
    assert.deepEqual(a.slice(-3),['resume',thread,'-'])
    assert.ok(!a.some(v=>v.includes('dangerously')))
  }
  assert.throws(()=>argumenCodex({model:'gpt-test',conversationId:'--last'}))
})
test('Codex · sesi baru dan resume menetapkan ulang daftar izin tulis lokal yang sama',()=>{
  const key='sandbox_workspace_write.writable_roots='
  const expected=[path.resolve(process.env.KANTOR_DIR || path.join(os.homedir(),'.kantor-ricko')),'D:\\Unlayer'].filter(p=>fs.existsSync(p))
  for(const conversationId of ['',thread]){
    const args=argumenCodex({model:'gpt-6.2-sol',conversationId})
    const i=args.findIndex(v=>v.startsWith(key))
    assert.ok(i>0 && (!conversationId || i<args.indexOf('resume')))
    assert.equal(args[i-1],'-c')
    assert.deepEqual(JSON.parse(args[i].slice(key.length)),expected)
    // repo tidak boleh bisa ditulis, termasuk lewat --add-dir
    assert.ok(!args.includes('--add-dir') && !expected.includes(path.resolve(cwd,'../..')))
  }
})
test('Codex · jembatan, interkom, JSONL, kegagalan dan sesi terpisah',async t=>{
  const dir=fs.mkdtempSync(path.join(os.tmpdir(),'kantor-codex-'))
  const bin=path.join(dir,'fake.mjs')
  // Discord tiruan + home sementara: laporan gagal tidak boleh sampai ke server Discord asli.
  const terkirim=[]
  const srv=http.createServer((req,res)=>{let s='';req.on('data',d=>{s+=d});req.on('end',()=>{terkirim.push(JSON.parse(s).content);res.end('{"id":"1"}')})})
  await new Promise(r=>srv.listen(0,'127.0.0.1',r));t.after(()=>srv.close())
  const bot=path.join(dir,'.claude','channels','kantor-ricko','joko');fs.mkdirSync(bot,{recursive:true})
  fs.writeFileSync(path.join(bot,'.env'),'DISCORD_BOT_TOKEN=token-uji-palsu')
  const env={KANTOR_DIR:dir,KANTOR_TANPA_DISCORD:'1',KANTOR_CODEX_BIN:bin,USERPROFILE:dir,HOME:dir,KANTOR_DISCORD_API:`http://127.0.0.1:${srv.address().port}`}
  for(const [key,value] of Object.entries(env)){
    const old=process.env[key];process.env[key]=value
    t.after(()=>{if(old===undefined)delete process.env[key];else process.env[key]=old})
  }
  const sessions=path.join(dir,'sesi-agy');fs.mkdirSync(sessions)
  fs.writeFileSync(path.join(sessions,'joko.json'),JSON.stringify({conversationId:'old-agy'}))
  fs.writeFileSync(bin,`
    import fs from 'node:fs'
    let input='';for await(const chunk of process.stdin)input+=chunk
    const emit=x=>console.log(JSON.stringify(x))
    emit({type:'thread.started',thread_id:'${thread}'})
    emit({type:'item.completed',item:{type:'agent_message',text:'hasil'}})
    if(input.includes('gagal'))emit({type:'turn.failed',error:{message:'Your workspace is out of credits. RAHASIA'}})
    else emit({type:'turn.completed'})
    fs.appendFileSync(process.env.KANTOR_DIR+'/argv',JSON.stringify(process.argv.slice(2))+'\\n')
  `)
  const run=prompt=>jalankanGiliranCodex({cwd,model:'gpt-6.2-sol',prompt})
  assert.equal((await run('baik')).jawaban,'hasil')
  await assert.rejects(run('gagal'),{message:'kredit atau kuota Codex habis'})
  assert.match(alasanGagal('Please log in again',1),/login/)
  assert.match(alasanGagal('RAHASIA',7),/^giliran Codex tidak selesai \(kode 7\)$/)
  const j=await mulaiJembatan({id:'joko'})
  try{
    for(let i=0;i<2;i++)j.masukkanTugas({sumber:'interkom',prompt:'uji lokal',ringkas:'tes'})
    const read=()=>JSON.parse(fs.readFileSync(path.join(sessions,'joko.codex.json')))
    const calls=()=>fs.readFileSync(dir+'/argv','utf8').trim().split('\n').map(v=>JSON.parse(v))
    for(let n=0;n<100 && (calls().length<4||read().status!=='idle');n++)await new Promise(r=>setTimeout(r,60))
    assert.equal(read().mesin,'codex');assert.equal(read().conversationId,thread)
    assert.ok(!calls()[2].includes('resume'));assert.ok(calls()[3].includes(thread))
    assert.ok(!calls()[2].includes('uji lokal'))
    // dua tugas interkom gagal beruntun: dilaporkan sekali, tanpa teks mentah Codex
    for(let i=0;i<2;i++)j.masukkanTugas({sumber:'interkom',prompt:'gagal',ringkas:'interkom dari Ayu'})
    for(let n=0;n<100 && (calls().length<6||read().status!=='idle');n++)await new Promise(r=>setTimeout(r,60))
    assert.equal(terkirim.length,1)
    assert.match(terkirim[0],/kredit atau kuota Codex habis.*interkom dari Ayu/)
    assert.ok(!terkirim[0].includes('RAHASIA'))
  }finally{j.tutup()}
})
