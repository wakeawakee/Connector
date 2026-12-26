import test,{mock} from 'node:test'
import assert from 'node:assert/strict'
import fs from 'node:fs'
import os from 'node:os'
import path from 'node:path'
import {EventEmitter} from 'node:events'
import {setImmediate as tick} from 'node:timers/promises'
import {route} from './public/router.mjs'
import {contextFor} from './sessions.mjs'

test('compaction keeps first and recent user requests without changing history',()=>{
 const chat={messages:[{name:'You',text:'keep original goal'}]}
 for(let i=0;i<50;i++)chat.messages.push({name:'You',text:'request '+i},{name:'Agent',text:'a'.repeat(6000)})
 chat.messages.push({name:'Connector',text:'secret error',failed:true})
 const result=contextFor(chat)
 assert.match(result,/original goal/)
 assert.match(result,/request 49/)
 assert.doesNotMatch(result,/secret error/)
 assert.ok(result.length<=24000)
 assert.equal(chat.messages.length,102)
})

test('four pinned profiles share a conversation and project, review stays read-only',async t=>{
 const root=fs.realpathSync(fs.mkdtempSync(path.join(os.tmpdir(),'connector-session-')))
 const data=path.join(root,'.connector-personal'),folder=path.join(root,'project')
 fs.mkdirSync(data)
 const home=process.platform==='win32'?'USERPROFILE':'HOME'
 const original=process.env[home]
 process.env[home]=root
 t.after(()=>{process.env[home]=original;fs.rmSync(root,{recursive:true,force:true})})
 assert.equal(os.homedir(),root)
 const profiles=['codex','codex','claude','claude'].map((kind,i)=>({name:kind+i,kind,id:String(i),prompts:0}))
 fs.writeFileSync(path.join(data,'profiles.json'),JSON.stringify(profiles))
 let bus,limited=false
 const events=[],calls=[]
 mock.module('node:http',{exports:{default:{createServer:()=>Object.assign(new EventEmitter(),{listen(){}})}}})
 mock.module('ws',{exports:{WebSocketServer:class extends EventEmitter{constructor(){super();bus=this;this.clients=new Set()}}}})
 mock.module('node-pty',{exports:{default:{}}})
 const quota=async()=>({state:'Connected',windows:[{left:50}],at:Date.now()})
 mock.module('./limits.mjs',{exports:{profileEnv(){},checkCodex:quota,checkClaude:quota}})
 mock.module('./chat.mjs',{exports:{validateImages(){},async run(p,_,cwd,prompt,review){
  calls.push({id:p.id,cwd,prompt,review})
  if(limited===true||limited===p.id)throw Object.assign(Error('Limit'),{limited:true,started:true,detail:'partial work before limit'})
  return 'answer-'+p.id
 }}})
 await import('./server.mjs')
 const client=Object.assign(new EventEmitter(),{readyState:1,send:s=>events.push(JSON.parse(s))})
 bus.clients.add(client);bus.emit('connection',client);await tick()
 function send(m){client.emit('message',JSON.stringify(m))}
 const ask=(id,verify=false)=>send({op:'build',mode:'profile:'+id,ids:id,folder,data:'test-'+id,verify})
 for(const p of profiles){ask(p.id,p.id==='3');await tick()}
 assert.deepEqual(calls.map(c=>c.id),['0','1','2','3','3'])
 assert.deepEqual(calls.map(c=>c.review),[false,false,false,false,true])
 assert.ok(calls.every(c=>c.cwd===folder))
 assert.match(calls[3].prompt,/answer-0[\s\S]*answer-1[\s\S]*answer-2/)
 assert.match(calls[4].prompt,/answer-3/)
 const starts=events.filter(e=>e.chat==='start')
 assert.equal(new Set(starts.map(e=>e.session)).size,1)
 send({op:'resume',id:starts[0].session})
 assert.equal(events.at(-1).conversation.mode,'profile:3')
 limited=true;ask('0');await tick()
 assert.equal(calls.length,6)
 assert.ok(events.some(e=>e.chat==='failed'))
 // Profile 0 is blocked. The least-used remaining profile should run first.
 const before=calls.length
 const available=events.filter(e=>e.profiles).at(-1).profiles
 const first=route(available,'auto')[0]
 limited=first.id
 send({op:'build',mode:'auto',ids:first.id,folder,data:'continue here'})
 await tick()
 assert.equal(calls.length,before+2)
 assert.match(calls.at(-1).prompt,/partial work before limit/)
 assert.match(calls.at(-1).prompt,/continue here/)
 assert.notEqual(calls.at(-1).id,first.id)
 assert.notEqual(calls.at(-1).id,'0')
 assert.equal(calls.at(-1).cwd,folder)
 assert.match(calls.at(-1).prompt,/answer-3/)
 assert.equal(events.filter(e=>e.chat==='start').at(-1).session,starts[0].session)
 assert.equal(events.filter(e=>e.chat==='answer').at(-1).text,'answer-'+calls.at(-1).id)
 assert.deepEqual(route(profiles.map(p=>({...p,quota:{state:'Connected',windows:[{left:p.id==='2'?0:70}]}})),'profile:2'),[])
})
