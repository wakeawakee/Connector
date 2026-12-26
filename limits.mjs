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
// Only the verified subscription email may leave the account-status probe.
export function accountEmail(value){
 if(typeof value!=='string'||value.length>254||!(/^[^\s@<>\x00-\x1f\x7f]+@[^\s@<>\x00-\x1f\x7f]+$/u.test(value)))return undefined
 return value
}
export function checkCodex(home){
 let email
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
 email=accountEmail(result.account.email)
 call('account/rateLimits/read',3)
 }
 if(id===3)finish({email,windows:codexLimits(result),at:Date.now(),state:'Connected'})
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
 const email=accountEmail(auth.email)
 try{
  const args=['-p','/usage','--output-format','json','--restricted','--strict-mcp-config','--tools','','--no-session-persistence']
  const result=await promisify(execFile)(executable('claude'),args,{cwd:home,env:{...profileEnv('claude',home),TZ:'UTC'},timeout:15000})
  const windows=claudeUsage(JSON.parse(result.stdout))
  if(windows.length)return {email,state:'Connected',at:Date.now(),windows}
 }catch{ /* Some CLI versions only expose interactive status snapshots. */ }
 const file=path.join(home,'connector-limits.json')
 if(!fs.existsSync(file))return {email,state:'Awaiting response'}
 const {windows,at}=JSON.parse(fs.readFileSync(file))
 if(!Number.isFinite(at)||at>Date.now()||!Array.isArray(windows)||!windows.length||
  windows.some(w=>!Number.isFinite(w?.left)||w.left<0||w.left>100))return {email,state:'Awaiting response'}
 return {email,state:'Snapshot',windows,at}
}

export function claudeUsage(report,now=Date.now()){
 if(report?.num_turns!==0||report.is_error||typeof report.result!=='string')return []
 const windows=[]
 for(const [label,minutes] of [['Current session:',300],['Current week (all models):',10080]]){
  const line=report.result.split(/\r?\n/).find(s=>s.startsWith(label))
  const used=line?.slice(label.length).match(/^\s*(\d+(?:\.\d+)?)% used\b/i)
  if(!used)continue
  const w=windowInfo(minutes,Number(used[1]))
  if(!w)continue
  const reset=line.match(/resets ([A-Z][a-z]{2}) (\d{1,2})(?:, (\d{4}))? at (\d{1,2})(?::(\d{2}))?\s*(am|pm) \(UTC\)/i)
  if(reset){
   const [,month,day,yr,hr,min='0',ampm]=reset
   const index='Jan Feb Mar Apr May Jun Jul Aug Sep Oct Nov Dec'.split(' ').indexOf(month)
   const year=Number(yr||new Date(now).getUTCFullYear())
   const hour=Number(hr)%12+(ampm.toLowerCase()==='pm'?12:0)
   const date=y=>Date.UTC(y,index,Number(day),hour,Number(min))
   let ms=date(year)
   if(!yr&&ms<now-300*86400000)ms=date(year+1)
   if(index>=0&&hr>=1&&hr<=12&&min<60&&new Date(ms).getUTCDate()===Number(day)&&ms>now&&ms<=now+(minutes+2)*60000)w.reset=ms
  }
  windows.push(w)
 }
 return windows
}
