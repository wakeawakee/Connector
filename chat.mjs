import fs from 'node:fs'
import path from 'node:path'
import os from 'node:os'
export function validateImages(images=[]){
 if(!Array.isArray(images)||images.length>5)throw Error('Invalid attachments.')
 let total=0
 for(const img of images){
  if(!img||typeof img.data!=='string'||!['image/png','image/jpeg'].includes(img.type))throw Error('Expected a PNG or JPEG image.')
  total+=img.data.length
  if(total>640000)throw Error('Images exceed 480 KB.')
  const bytes=Buffer.from(img.data,'base64')
  if(bytes.toString('base64')!==img.data||!bytes.toString('hex',0,8).startsWith(img.type==='image/png'?'89504e470d0a1a0a':'ffd8ff'))throw Error('Invalid image format.')
 }
 return images
}
import {executable} from './runtime.mjs'
import {spawn} from 'node:child_process'
import {createInterface} from 'node:readline'
import {profileEnv} from './limits.mjs'
export function eventText(kind,event){
 if(kind==='codex'){
  if(event.type==='item.completed'&&event.item.type==='agent_message')return event.item.text
 }else if(event.type==='result'&&!event.is_error)return event.result
}
export async function run(p,home,cwd,prompt,review,signal,progress,images=[]){
 validateImages(images)
 const codex=p.kind==='codex'
 const args=codex?['exec','--json','--ephemeral','--skip-git-repo-check','--sandbox',review?'read-only':'workspace-write','-c','cli_auth_credentials_store="file"','-c','forced_login_method="chatgpt"','-']:
 ['-p','--output-format','stream-json','--verbose','--restricted','--strict-mcp-config','--permission-mode',review?'default':'acceptEdits','--tools',review?'Read,Glob,Grep':'Read,Glob,Grep,Edit,Write']
 let dir
 try{
 if(images.length&&codex){
  dir=fs.mkdtempSync(path.join(os.tmpdir(),'connector-image-'))
  images.forEach((img,i)=>{
   const file=path.join(dir,i+(img.type==='image/png'?'.png':'.jpg'))
   fs.writeFileSync(file,Buffer.from(img.data,'base64'),{mode:0o600,flag:'wx'})
   args.splice(-1,0,'--image',file)
  })
 }else if(images.length){
  args.push('--input-format','stream-json')
  prompt=JSON.stringify({type:'user',message:{role:'user',content:[...images.map(img=>({type:'image',source:{type:'base64',media_type:img.type,data:img.data}})),{type:'text',text:prompt}]}})+'\n'
 }
 return await new Promise((resolve,reject)=>{
  const child=spawn(executable(p.kind),args,{cwd,env:profileEnv(p.kind,home),stdio:['pipe','pipe','ignore'],detached:process.platform!=='win32'})
  let result='',failed=false,limited=false,work=false
  function stop(){try{process.platform==='win32'?child.kill():process.kill(-child.pid,'SIGTERM')}catch{}}
  signal.addEventListener('abort',stop,{once:true})
  child.stdin.on('error',()=>{})
  child.on('error',()=>reject(Error('Unable to start '+p.name)))
  createInterface({input:child.stdout}).on('line',line=>{
   try{
    const e=JSON.parse(line)
    if(e.type?.startsWith('item.')||e.type==='user'||(e.type==='assistant'&&!e.error))work=true
    if(e.type==='turn.failed'||e.is_error)failed=true
    if(e.error==='rate_limit'||e.rate_limit_info?.status==='rejected'||(e.type==='turn.failed'&&/usage limit|quota exceeded|usage_limit_reached/i.test(e.error?.message)))limited=true
    const msg=eventText(p.kind,e)
    if(msg){result=msg;progress(msg)}
    else if(e.type==='item.started'||e.type==='assistant')progress(review?'Reviewing files…':'Working in your project…')
   }catch{}
  })
  child.on('close',code=>{
   signal.removeEventListener('abort',stop)
   if(signal.aborted)return reject(Error('Stopped. Check the project for partial changes.'))
   if(limited&&!work&&!result)return reject(Object.assign(Error(p.name+' reached its usage limit before starting.'),{limited:true}))
   if(code||failed||!result)return reject(Error(p.name+' could not finish. Check sign-in, limits and permissions in its terminal. Changes may already exist.'))
   resolve(result)
  })
  child.stdin.end(prompt)
 })
 }finally{if(dir)fs.rmSync(dir,{recursive:true,force:true})}
}
