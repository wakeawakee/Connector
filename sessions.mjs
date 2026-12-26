import fs from 'node:fs'
import path from 'node:path'
import {randomUUID} from 'node:crypto'
export function library(root){
 const dir=path.join(root,'chats')
 fs.mkdirSync(dir,{recursive:true,mode:0o700})
 const index=new Map()
 const file=id=>path.join(dir,id+'.json')
 const summary=({id,title,cwd,mode,updated})=>({id,title,cwd,mode,updated})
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
  save(chat){
   chat.updated=Date.now()
   const target=file(chat.id)
   fs.writeFileSync(target+'.tmp',JSON.stringify(chat),{mode:0o600})
   fs.renameSync(target+'.tmp',target)
   index.set(chat.id,summary(chat))
  }
 }
}
export function contextFor(chat){
 const lines=chat.messages.filter(m=>!m.failed).map(m=>m.name+': '+m.text)
 if(!lines.length)return ''
 return [lines[0].slice(0,4000),lines.slice(1).join('\n').slice(-20000)].join('\n')
}
