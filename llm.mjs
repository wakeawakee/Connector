// Only fixed destinations. Never pass workspace credentials or follow redirects.
const hosts=new Map([
 ['local','http://127.0.0.1:11434'],
 ['pollinations','https://text.pollinations.ai/openai/v1'],
 ['free','https://openrouter.ai/api/v1'],
 ['nvidia','https://integrate.api.nvidia.com/v1'],
 ['deepseek','https://api.deepseek.com'],
 ['ollama','https://ollama.com']
])
export function llmSession(send,request=fetch){
 let active
 return async data=>{
  if(data?.stop){active?.abort();return}
  if(active)return
  const controller=active=new AbortController()
  const timer=setTimeout(()=>controller.abort(),180000)
  let reason='Connection failed. Check the provider and try again.'
  try{
   const {provider,key,model,messages}=data
   const local=provider==='local',native=local||provider==='ollama',base=hosts.get(provider)
   const anonymous=provider==='pollinations'
   if(!base||!local&&data.confirmed!==true)throw Error()
   if(anonymous){
    if(!messages){send({models:['auto']});return}
    if(model!=='auto')throw Error()
   }else if(!local&&(typeof key!=='string'||!key.trim()||key.length>4096))throw Error()
   async function call(route,body){
    const res=await request(base+route,{redirect:'error',signal:controller.signal,
     headers:{'Content-Type':'application/json',...(local||anonymous)?{}:{Authorization:'Bearer '+key.trim()}},
     ...(body?{method:'POST',body:JSON.stringify(body)}:{})})
    if(!res.ok){reason='Provider returned HTTP '+res.status+'. Check model access, quota and credentials.';throw Error()}
    return res
   }
   if(!messages||local){
    const catalog=await (await call(native?'/api/tags':'/models')).json()
    const ids=(native?catalog.models.filter(m=>!local||!m.remote_host&&!m.remote_model&&m.size>0).map(m=>m.name):catalog.data.map(m=>m.id))
     .filter(id=>typeof id==='string'&&id.length<=180&&(!local||!/(?:-|:)cloud\b/i.test(id))&&(provider!=='free'||id.endsWith(':free')||id==='openrouter/free'))
    if(!messages){send({models:ids.sort().slice(0,2000)});return}
    if(!ids.includes(model)){reason='Select an installed local model.';throw Error()}
    const info=await (await call('/api/show',{model})).json()
    if(info.remote_host||info.remote_model||!info.model_info){reason='Cannot verify a local model.';throw Error()}
   }
   if(typeof model!=='string'||!model.trim()||model.length>180||provider==='free'&&model!=='openrouter/free'&&!model.endsWith(':free')||
    !Array.isArray(messages)||!messages.length||messages.length>24||messages.some(m=>!['user','assistant'].includes(m?.role)||typeof m.content!=='string')||JSON.stringify(messages).length>100000){
    reason='Check the model or start a shorter chat.';throw Error()
   }
   const res=await call(native?'/api/chat':'/chat/completions',{model:anonymous?'openai':model,stream:true,messages:messages.map(({role,content})=>({role,content}))})
   let buffer='',size=0,reported=false
   const decoder=new TextDecoder()
   for await(const bytes of res.body){
    buffer+=decoder.decode(bytes,{stream:true})
    if(buffer.length>1048576)throw Error()
    const lines=buffer.split('\n')
    buffer=lines.pop()
    for(let line of lines){
     line=line.trim()
     if(!line||!native&&!line.startsWith('data:'))continue
     if(!native)line=line.slice(5).trim()
     const end=line==='[DONE]',e=end?{}:JSON.parse(line)
     if(e.error)throw Error()
     if(anonymous&&!reported&&typeof e.model==='string'&&/^[a-z0-9._:/-]{1,160}$/i.test(e.model)){
      reported=true
      send({reportedModel:e.model})
     }
     const text=native?e.message?.content:e.choices?.[0]?.delta?.content
     if(typeof text==='string'&&text){
      size+=text.length
      if(size>120000)throw Error()
      send({text})
     }
     if(end||native&&e.done){if(!size){reason='No visible text returned.';throw Error()}return}
    }
   }
   reason='Stream interrupted. The answer may be incomplete.'
   throw Error()
  }catch{send({error:controller.signal.aborted?'Stopped or timed out.':reason})}
  finally{clearTimeout(timer);active=null;send({done:true})}
 }
}
