import fs from 'node:fs'
import path from 'node:path'
import {randomBytes,scryptSync,createCipheriv,createDecipheriv} from 'node:crypto'
import {library,atomic} from './sessions.mjs'

export function vault(root){
 const header=path.join(root,'chat-vault.json')
 const setup=path.join(root,'chat-setup.txt')
 let chats,code,next=0
 function prepare(){
  if(fs.existsSync(header))return
  code=randomBytes(16).toString('hex')
  atomic(setup,code+'\n')
  console.log('Open this private file for your one-time Connector setup code: '+setup)
 }
 function unlock(password,entry){
  const fresh=!fs.existsSync(header)
  if(fresh&&(!code||entry!==code))throw Error('Setup code required')
  if(typeof password!=='string'||password.length<16||password.length>512)throw Error('Invalid passphrase length')
  const info=fresh?{version:1,salt:randomBytes(32).toString('hex'),migrating:true}:JSON.parse(fs.readFileSync(header))
  if(info.version!==1||!/^[a-f0-9]{64}$/.test(info.salt))throw Error('Invalid vault')
  const key=scryptSync(password,Buffer.from(info.salt,'hex'),32,{N:131072,r:8,p:1,maxmem:192*1024*1024})
  function seal(id,text){
   const iv=randomBytes(12),cipher=createCipheriv('aes-256-gcm',key,iv)
   cipher.setAAD(Buffer.from('Connector/v1/'+id))
   const data=Buffer.concat([cipher.update(text,'utf8'),cipher.final()])
   return {vault:1,body:Buffer.concat([iv,cipher.getAuthTag(),data]).toString('base64')}
  }
  function read(id,record){
   if(record.vault!==1)throw Error('Expected encrypted chat')
   const bytes=Buffer.from(record.body,'base64')
   const cipher=createDecipheriv('aes-256-gcm',key,bytes.subarray(0,12))
   cipher.setAAD(Buffer.from('Connector/v1/'+id))
   cipher.setAuthTag(bytes.subarray(12,28))
   return Buffer.concat([cipher.update(bytes.subarray(28)),cipher.final()]).toString()
  }
  if(fresh){
   info.check=seal('check','Connector')
   if(fs.existsSync(path.join(root,'chats'))){
    for(const name of fs.readdirSync(path.join(root,'chats'))){
     if(!/^[a-f0-9-]{36}\.json$/.test(name))continue
     const file=path.join(root,'chats',name)
     if(!fs.lstatSync(file).isFile()||JSON.parse(fs.readFileSync(file)).vault)throw Error('Restore the vault header')
    }
   }
   atomic(header,JSON.stringify(info))
  }
  if(read('check',info.check)!=='Connector')throw Error('Locked')
  if(code){fs.rmSync(setup,{force:true});code=null}
  if(chats)return chats
  const opened=library(root,{seal,read,migrate:info.migrating===true})
  if(info.migrating){
   info.migrating=false
   atomic(header,JSON.stringify(info))
  }
  return chats=opened
 }
 function gate(ws,c,ready){
  // Never include an unauthenticated connection in broadcasts.
  ws.clients.delete(c)
  const timer=setTimeout(()=>c.terminate(),600000)
  c.once('close',()=>clearTimeout(timer))
  const send=error=>c.send(JSON.stringify({vault:true,setup:!fs.existsSync(header),error}))
  send()
  function attempt(raw){
   if(raw.length>4096||ws.clients.size)return c.close()
   if(Date.now()<next)return send('Wait a moment and try again.')
   try{
    const m=JSON.parse(raw)
    if(m.op!=='unlock')return c.close()
    ready(unlock(m.password,m.code))
   }catch{
    next=Date.now()+1500
    return send('Could not unlock. Check your details and vault files. Existing data has not been reset.')
   }
   clearTimeout(timer)
   c.off('message',attempt)
   ws.clients.add(c)
   c.send(JSON.stringify({unlocked:true}))
   ws.emit('connection',c)
  }
  c.on('message',attempt)
 }
 return {prepare,unlock,gate}
}
