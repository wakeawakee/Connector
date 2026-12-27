import {checkpoint} from './recovery.mjs'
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
export async function run(p,home,cwd,prompt,review,signal,progress,images=[],activity=()=>{},approve=null){
 validateImages(images)
 const codex=p.kind==='codex'
 const args=codex?['exec','--json','--ephemeral','--skip-git-repo-check','--sandbox',review?'read-only':'workspace-write','-c','cli_auth_credentials_store="file"','-c','forced_login_method="chatgpt"','-']:
 ['-p','--output-format','stream-json','--verbose','--include-partial-messages','--restricted','--strict-mcp-config','--permission-mode',review?'default':'acceptEdits','--tools',review?'Read,Glob,Grep':'Read,Glob,Grep,Edit,Write']
 if(approve){
  if(codex||review||images.length)throw Error('Use a single Claude browser turn without attachments.')
  args.splice(args.indexOf('--permission-mode'),4,'--permission-mode','default','--tools','ToolSearch','--chrome','--permission-prompt-tool','stdio','--input-format','stream-json','--no-session-persistence')
 }
 if(!codex&&!approve)args.push('--no-chrome')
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
  const selections=new Set()
  let chromeReady=false,connectTimer
  const control=subtype=>{
   if(child.stdin.writable)child.stdin.write(JSON.stringify({type:'control_request',request_id:subtype,request:{subtype}})+'\n')
  }
  let result='',failed=false
  const record=checkpoint()
  function stop(){try{process.platform==='win32'?child.kill():process.kill(-child.pid,'SIGTERM')}catch{}}
  signal.addEventListener('abort',stop,{once:true})
  child.stdin.on('error',()=>{})
  child.on('error',()=>reject(Error('Unable to start '+p.name)))
  createInterface({input:child.stdout}).on('line',line=>{
   try{
    const e=JSON.parse(line)
    if(approve&&!chromeReady&&e.type==='control_response'){
     const response=e.response
     if(response.request_id==='initialize'){control('mcp_status');return}
     if(response.request_id!=='mcp_status')return
     const bridge=response.response?.mcpServers?.find(s=>s.name==='claude-in-chrome')
     if(bridge?.status!=='connected'||!bridge.tools?.length){
      setTimeout(()=>control('mcp_status'),500).unref();return
     }
     chromeReady=true;clearTimeout(connectTimer)
     activity('Claude in Chrome connected · Target unconfirmed')
     child.stdin.write(JSON.stringify({type:'user',message:{role:'user',content:prompt}})+'\n')
     return
    }
    if(approve&&e.type==='control_request'){
     const {subtype,tool_name:tool,input}=e.request||{}
     const allowed=subtype==='can_use_tool'&&typeof tool==='string'&&tool.startsWith('mcp__claude-in-chrome__')
     const reply=yes=>{
      if(child.stdin.writable&&!signal.aborted)child.stdin.write(JSON.stringify({type:'control_response',response:{subtype:'success',request_id:e.request_id,response:yes?{behavior:'allow',updatedInput:input}:{behavior:'deny',message:'Not approved. Stop.'}}})+'\n')
     }
     if(allowed)approve(tool,input,signal).then(reply,()=>reply(false))
     else reply(false)
     return
    }
    if(approve&&e.type==='result')child.stdin.end()
    if(approve&&e.type==='assistant'&&Array.isArray(e.message?.content)){
     for(const b of e.message.content)if(b.type==='tool_use'&&b.name==='mcp__claude-in-chrome__select_browser'&&typeof b.id==='string')selections.add(b.id)
    }
    if(approve&&e.type==='user'&&Array.isArray(e.message?.content)){
     for(const b of e.message.content)if(b.type==='tool_result'&&selections.delete(b.tool_use_id)){
      const target=selectedBrowser(b)
      activity(b.is_error?'Browser selection failed':target?'Extension reports '+target:'Browser selection returned · Target unconfirmed')
     }
    }
    if(!codex&&e.type==='stream_event'){
     const part=e.event
     if(part?.type==='content_block_delta'&&part.delta?.type==='text_delta'&&typeof part.delta.text==='string')progress(part.delta.text,true)
     return
    }
    record.observe(e)
    for(const label of activityLabels(e))activity(label)
    if(e.type==='turn.failed'||e.is_error||e.type==='assistant'&&e.error)failed=true
    const msg=eventText(p.kind,e)
    if(msg){result=msg;progress(msg)}
    else if(!codex&&e.type==='assistant'&&Array.isArray(e.message?.content)){
     const visible=e.message.content.filter(b=>b.type==='text').map(b=>b.text).join('\n')
     if(visible)progress(visible)
    }
   }catch{}
  })
  child.on('close',code=>{
   clearTimeout(connectTimer)
   signal.removeEventListener('abort',stop)
   if(approve&&!chromeReady&&!signal.aborted)return reject(Error('Chrome tools unavailable. Open the Claude terminal and check /chrome.'))
   if(signal.aborted)return reject(Error('Stopped. Check the project for partial changes.'))
   const interruption=record.interruption(p.name)
   if(interruption&&code!==null&&(code!==0||failed||!result))return reject(interruption)
   if(code||failed||!result)return reject(Error(p.name+' could not finish. Check sign-in, limits and permissions in its terminal. Changes may already exist.'))
   resolve(result)
  })
  if(approve){
   connectTimer=setTimeout(stop,20000)
   control('initialize')
  }else child.stdin.end(prompt)
 })
 }finally{if(dir)fs.rmSync(dir,{recursive:true,force:true})}
}

// Use a closed vocabulary. No raw CLI arguments, file paths, thinking or output.
export function activityLabels(event){
 const labels=[]
 if(event.type==='item.updated'&&event.item?.type==='todo_list')labels.push('Updating the task list')
 if(event.type==='item.started'&&event.item?.type==='collab_tool_call')labels.push('Coordinating agents')
 if(event.type==='item.completed'&&event.item?.type==='collab_tool_call')labels.push('Agent coordination finished')
 if(event.type==='system'&&event.subtype==='compact_boundary')labels.push('Context compacted')
 if(event.type==='system'&&event.subtype==='init')labels.push('Claude session ready')
 if(event.type==='thread.started')labels.push('Codex session ready')
 if(event.type==='turn.started')labels.push('Turn started')
 if(event.type==='turn.completed')labels.push('Turn complete')
 if(event.type==='item.started'||event.type==='item.completed'){
  const item=event.item,done=event.type==='item.completed'
  if(item?.type==='command_execution'){
   labels.push(!done?'Running a command':item.exit_code===0?'Command succeeded':item.exit_code==null?'Command ended':'Command returned an error')
  }else if(item?.type==='file_change'){
   labels.push(!done?'Editing files':item.status==='failed'?'File edit failed':'File edit finished')
  }else if(item?.type==='web_search')labels.push(done?'Search finished':'Searching the web')
  else if(item?.type==='mcp_tool_call')labels.push(done?'Tool call ended':'Calling a tool')
  else if(item?.type==='todo_list')labels.push('Updating the task list')
 }
 const tools=new Map([['Read','Reading a file'],['Glob','Finding files'],['Grep','Searching the project'],['Write','Writing a file'],['Edit','Editing a file'],['Bash','Running a command'],['WebSearch','Searching the web'],['TodoWrite','Updating the task list']])
 if(Array.isArray(event.message?.content))for(const block of event.message.content){
  if(event.type==='assistant'&&block.type==='tool_use')labels.push(browserAction(block.name)||tools.get(block.name)||'Calling a tool')
  if(event.type==='user'&&block.type==='tool_result')labels.push(block.is_error?'Tool reported an error':'Tool returned a result')
 }
 return labels
}

function browserAction(name){
 const prefix='mcp__claude-in-chrome__'
 if(typeof name!=='string'||!name.startsWith(prefix))return
 const action=name.slice(prefix.length)
 const label=new Map([['select_browser','Requesting browser selection'],['navigate','Requesting navigation'],['tabs_create_mcp','Requesting a new tab'],['tabs_context_mcp','Checking available tabs'],['read_page','Requesting page contents'],['get_page_text','Requesting page text'],['computer','Requesting browser interaction'],['find','Locating an element']])
 return 'Claude in Chrome · '+(label.get(action)||'Browser tool requested')
}

export function selectedBrowser(result){
 if(result.is_error)return null
 const metadata=result.structuredContent
 const name=metadata?.browserName??metadata?.browser?.name
 return ['Brave','Google Chrome','Chrome','Microsoft Edge','Edge','Chromium','Arc','Vivaldi','Opera'].includes(name)?name:null
}
