import fs from 'node:fs'
import {route} from './public/router.mjs'

function identity(folder){
 const stat=fs.statSync(folder,{bigint:true})
 if(!stat.isDirectory()||fs.realpathSync(folder)!==folder)throw Error('Project folder changed.')
 return [stat.dev,stat.ino,stat.birthtimeNs].join('/')
}
export function planResume(chat,data,profiles,now=Date.now()){
 const {at,request,mode}=data||{}
 if(!Number.isSafeInteger(at)||at<=now)throw Error('Choose a future date and time.')
 if(!chat.cwd||typeof request!=='string'||!request.trim()||request.length>2000)throw Error('Enter a continuation request up to 2,000 characters.')
 if(!['auto','codex','claude'].includes(mode)&&!profiles.some(p=>'profile:'+p.id===mode))throw Error('Choose an account or Auto.')
 const allowed=profiles.filter(p=>['Connected','Snapshot','Limit reached'].includes(p.quota?.state)&&
  (mode==='auto'||mode===p.kind||mode==='profile:'+p.id)).map(p=>p.id)
 if(!allowed.length)throw Error('Connect an eligible account before scheduling.')
 return {at,request:request.trim(),mode,allowed,identity:identity(chat.cwd),turn:chat.messages.length}
}
export function duePlan(chat,profiles,now=Date.now()){
 const plan=chat.schedule
 if(!plan||now<plan.at)return
 if(now-plan.at>86400000)return {error:'Expired after 24 hours'}
 try{
  if(plan.turn!==chat.messages.length||plan.identity!==identity(chat.cwd))return {error:'Project or chat changed'}
 }catch{return {error:'Project unavailable'}}
 const available=profiles.filter(p=>{
  const q=p.quota
  return plan.allowed.includes(p.id)&&!q?.busy&&q?.state==='Connected'&&q.at<=now&&now-q.at<150000&&
   q.windows?.length&&q.windows.every(w=>w.left>0&&(!w.reset||w.reset>now))
 })
 const [agent]=route(available,plan.mode,now)
 if(!agent)return {wait:true}
 return {agent,allowed:available.map(p=>p.id)}
}
