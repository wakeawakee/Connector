import fs from 'node:fs'
import path from 'node:path'
import {randomUUID} from 'node:crypto'
export function library(root){
 const dir=path.join(root,'chats')
 fs.mkdirSync(dir,{recursive:true,mode:0o700})
 const index=new Map()
 const file=id=>path.join(dir,id+'.json')
 const summary=({id,title,cwd,mode,updated,schedule,scheduleStatus})=>({id,title,cwd,mode,updated,resumeRequest:schedule?.request,at:schedule?.at,scheduleMode:schedule?.mode,scheduleStatus})
 for(const name of fs.readdirSync(dir)){
  if(!/^[0-9a-f-]{36}\.json$/.test(name))continue
  const chat=JSON.parse(fs.readFileSync(path.join(dir,name)))
  if(chat.id+'.json'===name)index.set(chat.id,summary(chat))
 }
 return {
  list:()=>[...index.values()].sort((a,b)=>b.updated-a.updated),
  open(id){
   if(!id)return {id:randomUUID(),messages:[]}
   if(!index.has(id))throw Error('Conversation unavailable.')
   return JSON.parse(fs.readFileSync(file(id)))
  },
  remove(id){
   if(typeof id!=='string'||!index.has(id))throw Error('Conversation unavailable.')
   fs.unlinkSync(file(id))
   index.delete(id)
  },
  save(chat){
   chat.updated=Date.now()
   const target=file(chat.id)
   fs.writeFileSync(target+'.tmp',JSON.stringify(chat),{mode:0o600})
   fs.renameSync(target+'.tmp',target)
   index.set(chat.id,summary(chat))
  }
 }
}
// Compact only the provider input. Keep complete messages in local history.
export function contextFor(chat){
 const messages=chat.messages.filter(m=>!m.failed)
 if(!messages.length)return ''
 const line=m=>m.name+': '+m.text
 const clip=(s,n)=>s.length<=n?s:s.slice(0,n-401)+' … '+s.slice(-398)
 const recent=[],earlier=[]
 let left=16000,full=false
 for(let i=messages.length-1;i>0;i--){
  const m=messages[i],text=line(m)
  if(!full&&text.length+1<=left){
   recent.unshift(text);left-=text.length+1
  }else if(!full&&left>800){
   recent.unshift(clip(text,left-1));full=true
  }else{
   full=true
   if(m.name==='You'&&earlier.length<6)earlier.unshift(clip(text,620))
  }
 }
 return [clip(line(messages[0]),4000),full?'[Compacted history. Earlier user requests may be incomplete or superseded.]':'',...earlier,...recent].filter(Boolean).join('\n')
}
