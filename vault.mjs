import fs from 'node:fs'
import path from 'node:path'
import {randomBytes,scryptSync,createCipheriv,createDecipheriv} from 'node:crypto'
import {library,atomic} from './sessions.mjs'

import {createRequire} from 'node:module'

function systemEntry(id){
 const {Entry}=createRequire(import.meta.url)('@napi-rs/keyring')
 return new Entry('Connector.ChatVault',id,{linux:{store:'secret-service'}})
}

export function launchLink(root,url){
 const token=fs.readFileSync(path.join(root,'launch-token'),'utf8').trim()
 if(!/^[a-f0-9]{64}$/.test(token))throw Error('Restart Connector to refresh the private link.')
 return url+'/#'+token
}

export function vault(root,entry=systemEntry){
 const header=path.join(root,'chat-vault.json')
 let chats,token,next=0
 function prepare(){
  token=randomBytes(32).toString('hex')
  atomic(path.join(root,'launch-token'),token+'\n')
 }
 function legacy(){
  return fs.existsSync(header)&&JSON.parse(fs.readFileSync(header)).version===1
 }
 function unlock(password){
  if(chats)return chats
  const fresh=!fs.existsSync(header)
  const info=fresh?{version:2,salt:randomBytes(32).toString('hex'),migrating:true}:JSON.parse(fs.readFileSync(header))
  if(![1,2].includes(info.version)||!/^[a-f0-9]{64}$/.test(info.salt))throw Error('Invalid vault')
  const old=info.version===1
  const store=entry(info.salt)
  let key
  if(old){
   if(typeof password!=='string'||password.length<16||password.length>512)throw Error('Legacy passphrase required')
   key=scryptSync(password,Buffer.from(info.salt,'hex'),32,{N:131072,r:8,p:1,maxmem:192*1024*1024})
  }else if(fresh)key=randomBytes(32)
  else{
   const saved=store.getPassword()
   if(typeof saved!=='string'||!/^[a-f0-9]{64}$/.test(saved))throw Error('Key unavailable')
   key=Buffer.from(saved,'hex')
  }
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
  }
  if(read('check',info.check)!=='Connector')throw Error('Locked')
  if(fresh||old){
   store.setPassword(key.toString('hex'))
   if(entry(info.salt).getPassword()!==key.toString('hex'))throw Error('Key storage verification failed')
   info.version=2
   atomic(header,JSON.stringify(info))
   fs.rmSync(path.join(root,'chat-setup.txt'),{force:true})
  }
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
  const send=(error,convert=false)=>c.send(JSON.stringify({vault:true,error,convert}))
  send()
  function attempt(raw){
   if(raw.length>4096||ws.clients.size)return c.close()
   if(Date.now()<next)return send('Wait a moment and try again.')
   try{
    const m=JSON.parse(raw)
    if(m.op!=='unlock')return c.close()
    if(!token||m.token!==token)return send('Run connector and open the private link in your terminal.')
    if(!chats&&legacy()&&!m.password)return send(null,true)
    ready(unlock(m.password))
   }catch{
    next=Date.now()+1500
    return send('Could not open chats. Check your system key store or previous passphrase and restart Connector. Keep your vault files intact.')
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
