import {test} from 'node:test'
import assert from 'node:assert/strict'
import fs from 'node:fs'
import os from 'node:os'
import path from 'node:path'
import {library} from './sessions.mjs'
import vm from 'node:vm'
test('removing one scheduled conversation preserves the other chat and project',t=>{
 const home=fs.mkdtempSync(path.join(os.tmpdir(),'connector-chats-'))
 t.after(()=>fs.rmSync(home,{recursive:true,force:true}))
 const chats=library(home),a=chats.open(),b=chats.open()
 const file=path.join(home,'project.txt')
 fs.writeFileSync(file,'keep')
 chats.save({...a,cwd:home,schedule:{at:Date.now()+5000}})
 chats.save({...b,cwd:home,title:'keep'})
 assert.throws(()=>chats.remove('../project'))
 chats.remove(a.id)
 assert.throws(()=>chats.open(a.id))
 assert.deepEqual(library(home).list().map(c=>c.title),['keep'])
 assert.equal(fs.readFileSync(file,'utf8'),'keep')
})
test('local hands-free capture holds through a minute idle and a two-second pause',async()=>{
 const src=fs.readFileSync(new URL('./public/app.js',import.meta.url),'utf8')
 let node,closed=false
 const make=vm.runInNewContext(src.slice(src.indexOf('function localRecognizer('),src.indexOf('function voiceControls('))+';localRecognizer',{
  setTimeout,clearTimeout,btoa,requestSpeech:async()=>'',navigator:{mediaDevices:{getUserMedia:async()=>({getTracks:()=>[{stop(){closed=true}}]})}},
  AudioContext:class{audioWorklet={addModule(){}};resume(){}close(){return Promise.resolve()}createMediaStreamSource(){return {connect(){},disconnect(){}}}},
  AudioWorkletNode:class{port={};connect(){node=this}disconnect(){}}
 })
 const r=make(()=>{},()=>{},true)
 r.onend=()=>{}
 r.onerror=e=>assert.fail(JSON.stringify(e))
 await r.start()
 const frames=(n,v)=>{for(let i=0;i<n;i++)node.port.onmessage({data:new Float32Array(320).fill(v)})}
 frames(3000,0);frames(15,0.2);frames(100,0)
 assert.equal(closed,false)
 frames(15,0.2);frames(130,0)
 assert.equal(closed,true)
})
