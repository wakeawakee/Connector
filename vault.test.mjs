import {test} from 'node:test'
import assert from 'node:assert/strict'
import fs from 'node:fs'
import path from 'node:path'
import os from 'node:os'
import {randomUUID} from 'node:crypto'
import {vault} from './vault.mjs'
import {EventEmitter} from 'node:events'

test('encrypted migration, interrupted migration, rename, restart, deletion and tamper detection',t=>{
 const root=fs.mkdtempSync(path.join(os.tmpdir(),'connector-vault-'))
 t.after(()=>fs.rmSync(root,{recursive:true,force:true}))
const keys=new Map()
const entry=id=>({getPassword:()=>keys.get(id),setPassword:v=>keys.set(id,v)})
 const dir=path.join(root,'chats'),header=path.join(root,'chat-vault.json')
 fs.mkdirSync(dir)
 const profile=path.join(root,'profiles.json')
 fs.writeFileSync(profile,'untouched')
 const a={id:randomUUID(),title:'sensitive',cwd:'/private/project',messages:[{text:'नमस्ते'}],schedule:{request:'secret task',at:12}}
 const b={...a,id:randomUUID()}
 const file=x=>path.join(dir,x.id+'.json')
 for(const x of [a,b])fs.writeFileSync(file(x),JSON.stringify(x))
 const first=vault(root,entry)
 first.prepare()
 const chats=first.unlock()
 assert.deepEqual(chats.open(a.id),a)
 for(const x of [a,b])assert.doesNotMatch(fs.readFileSync(file(x),'utf8'),/sensitive|secret task|नमस्ते|private\/project/)
 const original=fs.readFileSync(file(a))
 const [keyId,key]=[...keys.entries()][0]
 keys.clear()
 assert.throws(()=>vault(root,entry).unlock())
 assert.equal(keys.size,0)
 keys.set(keyId,'0'.repeat(64))
 assert.throws(()=>vault(root,entry).unlock())
 keys.set(keyId,key)
 assert.deepEqual(fs.readFileSync(file(a)),original)
 fs.writeFileSync(file(b),JSON.stringify(b))
 assert.throws(()=>vault(root,entry).unlock())
 fs.writeFileSync(header,JSON.stringify({...JSON.parse(fs.readFileSync(header)),migrating:true}))
 const next=vault(root,entry).unlock()
 assert.deepEqual(next.open(b.id),b)
 next.save({...b,title:'renamed'})
 assert.equal(vault(root,entry).unlock().open(b.id).title,'renamed')
 fs.copyFileSync(file(a),file(b))
 assert.throws(()=>next.open(b.id))
 next.remove(b.id)
 assert(!fs.existsSync(file(b)))
 assert.deepEqual(next.open(a.id),a)
 const altered=JSON.parse(original)
 altered.body=(altered.body[0]==='A'?'B':'A')+altered.body.slice(1)
 fs.writeFileSync(file(a),JSON.stringify(altered))
 assert.throws(()=>next.open(a.id))
 assert.equal(fs.readFileSync(profile,'utf8'),'untouched')
})
test('locked browsers receive no broadcasts or delete access',()=>{
 const client=Object.assign(new EventEmitter(),{send(){},close(){this.emit('close')}})
 const ws=new EventEmitter()
 ws.clients=new Set([client])
 vault(os.tmpdir()).gate(ws,client,()=>assert.fail())
 assert.equal(ws.clients.size,0)
 client.emit('message',Buffer.from('{"op":"delete"}'))
 assert.equal(ws.clients.size,0)
})
test('unavailable or volatile key storage never replaces plaintext',t=>{
 const root=fs.mkdtempSync(path.join(os.tmpdir(),'vault-unavailable-'))
 t.after(()=>fs.rmSync(root,{recursive:true,force:true}))
 const id=randomUUID(),chat=JSON.stringify({id,messages:[{text:'keep'}]})
 fs.mkdirSync(path.join(root,'chats'))
 const file=path.join(root,'chats',id+'.json')
 fs.writeFileSync(file,chat)
 assert.throws(()=>vault(root,()=>({getPassword:()=>null,setPassword(){}})).unlock())
 assert.equal(fs.readFileSync(file,'utf8'),chat)
 assert(!fs.existsSync(path.join(root,'chat-vault.json')))
})
