import {executable} from './runtime.mjs'
import {classifyClaude,classifyCodex} from './signin.mjs'
import {spawn,execFile} from 'node:child_process'
import {createInterface} from 'node:readline'
import fs from 'node:fs'
import path from 'node:path'
import {promisify} from 'node:util'
export function profileEnv(kind,home){
 const env={...process.env,TERM:'xterm-256color',COLORTERM:'truecolor'}
 for(const k of Object.keys(env))if(/^(CONNECTOR|CLOUDFLARE|TUNNEL_|CODEX|CLAUDE|OPENAI|ANTHROPIC|npm_|NODE_OPTIONS)/i.test(k))delete env[k]
 env[kind==='codex'?'CODEX_HOME':'CLAUDE_CONFIG_DIR']=home
 return env
}
export function windowInfo(minutes,used,reset){
 if(!Number.isFinite(used)||used<0||used>100)return null
 return {minutes,left:Math.round((100-used)*10)/10,reset:Number.isFinite(reset)?reset*1000:null}
}
export function codexLimits(result){
 const r=result.rateLimitsByLimitId?.codex||result.rateLimits
 return [r?.primary,r?.secondary].filter(Boolean).map(w=>windowInfo(w.windowDurationMins,w.usedPercent,w.resetsAt)).filter(Boolean)
}
export function claudeLimits(r){
 return [['five_hour',300],['seven_day',10080],['spend_limit',0]].map(([key,min])=>windowInfo(min,r?.[key]?.used_percentage,r?.[key]?.resets_at)).filter(Boolean)
}
export function checkCodex(home){
 return new Promise((resolve,reject)=>{
 const child=spawn(executable('codex'),['-c','cli_auth_credentials_store="file"','app-server','--forced-login-method','chatgpt'],{env:profileEnv('codex',home),cwd:home,stdio:['pipe','pipe','ignore']})
 const finish=value=>{clearTimeout(timer);child.kill();value?resolve(value):reject(Error('Unavailable'))}
 const timer=setTimeout(()=>finish(),18000)
 child.on('error',()=>finish());child.on('exit',()=>finish());child.stdin.on('error',()=>finish())
 const call=(method,id,params)=>child.stdin.write(JSON.stringify({method,id,params})+'\n')
 createInterface({input:child.stdout}).on('line',line=>{
 try{
 const {id,result,error}=JSON.parse(line)
 if(error)return finish()
 if(id===1){call('initialized');call('account/read',2,{refreshToken:false})}
 if(id===2){
 const state=classifyCodex(result.account)
 if(state!=='Connected')return finish({state})
 call('account/rateLimits/read',3)
 }
 if(id===3)finish({windows:codexLimits(result),at:Date.now(),state:'Connected'})
 }catch{finish()}
 })
 call('initialize',1,{clientInfo:{name:'connector',title:'Connector',version:'1.0'}})
 })
}
export async function checkClaude(home){
 const {stdout}=await promisify(execFile)(executable('claude'),['auth','status','--json'],{cwd:home,env:profileEnv('claude',home),timeout:12000}).catch(e=>{if(e.stdout)return e;throw e})
 const auth=JSON.parse(stdout)
 const state=classifyClaude(auth)
 if(state!=='Awaiting response')return {state}
 const file=path.join(home,'connector-limits.json')
 if(!fs.existsSync(file))return {state:'Awaiting response'}
 const {windows,at}=JSON.parse(fs.readFileSync(file))
 return {state:'Snapshot',windows,at}
}
