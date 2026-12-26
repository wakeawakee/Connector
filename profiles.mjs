// Operate only on existing profiles. Authentication is interactive in the official CLI.
import fs from 'node:fs'
import os from 'node:os'
import path from 'node:path'
import {fileURLToPath} from 'node:url'
import {spawnSync} from 'node:child_process'
import {createInterface} from 'node:readline/promises'
import {profileEnv} from './limits.mjs'

export function profileCommand(root,p,login=false){
 if(!['codex','claude'].includes(p.kind)||!/^\w{8}-(?:[a-f0-9]{4}-){3}[a-f0-9]{12}$/i.test(p.id))throw Error('Invalid profile')
 const cwd=path.join(root,p.id)
 if(fs.realpathSync(cwd)!==cwd||!fs.statSync(cwd).isDirectory())throw Error('Expected an existing private profile directory.')
 const env=profileEnv(p.kind,cwd)
 env.PATH=[env.PATH,path.join(os.homedir(),'.local/bin'),'/Applications/ChatGPT.app/Contents/Resources/codex-cli/CodexCLI.app/Contents/MacOS'].join(path.delimiter)
 const args=p.kind==='codex'?['-c','cli_auth_credentials_store="file"','login',...(login?[]:['status'])]:
 ['auth',...(login?['login','--claudeai']:['status','--json'])]
 return {exe:p.kind,args,cwd,env}
}
async function main(){
 const [op='status',name]=process.argv.slice(2)
 const root=path.join(os.homedir(),'.connector-personal')
 const registry=path.join(root,'profiles.json')
 if(!fs.existsSync(registry))throw Error('Add a profile under Usage first.')
 const profiles=JSON.parse(fs.readFileSync(registry,'utf8'))
 function execute(p,login=false){
  const {exe,args,cwd,env}=profileCommand(root,p,login)
  const result=spawnSync(exe,args,{cwd,env,stdio:login?'inherit':'ignore',timeout:login?0:15000})
  if(result.error||result.signal)throw Error('Check the CLI installation and try again.')
  return result.status
 }
 function status(p){
  const code=execute(p)
  console.log(p.name,code===0?'CLI signed in. Confirm subscription in Usage.':code===1?'No confirmed CLI login.':'Status unavailable.')
  return code
 }
 if(op==='status'){for(const p of profiles)status(p);return}
 const matches=profiles.filter(p=>p.name===name)
 if(op!=='login'||matches.length!==1)throw Error('Use status or login "Codex 1" with an existing name.')
 if(!process.stdin.isTTY||!process.stdout.isTTY)throw Error('Use your own interactive terminal.')
 const p=matches[0]
 if(status(p)!==1)return
 const rl=createInterface({input:process.stdin,output:process.stdout})
 const answer=await rl.question('Start official sign-in for '+p.name+' on this computer? Type yes to continue: ')
 rl.close()
 if(answer!=='yes')return
 if(execute(p,true)!==0)throw Error('Provider login did not complete.')
 if(status(p)!==0)throw Error('Login not verified. Check the selected profile.')
 console.log('Return to Usage and refresh. Keep any provider codes private.')
}
if(process.argv[1]&&path.resolve(process.argv[1])===fileURLToPath(import.meta.url))main().catch(e=>{console.error(e.message);process.exitCode=1})
