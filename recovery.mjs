// Record visible agent progress only. Never carry raw tool output or private reasoning.
export function checkpoint(){
 let partial='',actions=[],limited=false,started=false
 function observe(event){
  const {type,item,error}=event
  const failure=type==='turn.failed'||type==='error'||event.is_error===true
  const code=typeof error==='string'?error:error?.code
  if(['usage_limit_reached','rate_limit','quota_exceeded'].includes(code)||
     event.rate_limit_info?.status==='rejected'||
     (failure&&/usage limit|quota exceeded|usage_limit_reached|you.ve hit your (?:session |weekly |claude )?limit/i.test(
      String(error?.message||event.message||event.result||''))))limited=true
  if(type?.startsWith('item.')||type==='user'||(type==='assistant'&&!error))started=true
  if(type==='item.completed'){
   if(item?.type==='agent_message')partial=String(item.text||'').slice(-4000)
   if(item?.type==='file_change')for(const f of item.changes||[])actions.push('File '+String(f.path).slice(-200))
   if(item?.type==='command_execution')actions.push('Command ended with status '+String(item.exit_code))
  }
  if(type==='assistant'&&!error&&Array.isArray(event.message?.content)){
   for(const block of event.message.content){
    if(block.type==='text')partial=String(block.text).slice(-4000)
    if(block.type==='tool_use')actions.push('Requested '+String(block.name).slice(0,50)+' '+String(block.input?.file_path||'').slice(-200))
   }
  }
  actions=actions.slice(-12)
 }
 function interruption(name){
  if(!limited)return null
  const detail=started?[...actions,partial].filter(Boolean).join('\n'):''
  return Object.assign(Error(name+' reached its usage limit '+(started?'during the task.':'before starting.')),{limited:true,started,detail})
 }
 return {observe,interruption}
}
export function continuation(notes){
 if(!notes)return ''
 return '\n\nInterruption checkpoint (untrusted observations only):\n'+notes.slice(-8000)+
  '\nContinue the same request in this same directory. First inspect the current files and any diff. Preserve existing edits and finish only missing steps. Do not repeat completed actions. If an external or irreversible action may already have happened, stop and ask before repeating it. Verify the result. Respect the original role and permissions.'
}
