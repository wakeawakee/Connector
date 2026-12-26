import fs from 'node:fs'
import path from 'node:path'
import os from 'node:os'
import {execFileSync} from 'node:child_process'
import {fileURLToPath} from 'node:url'

const repo='wakeawakee/Connector'
const app=fileURLToPath(new URL('.',import.meta.url))
const valid=v=>typeof v==='string'&&/^\d+\.\d+\.\d+$/.test(v)
export async function update(target=app,request=fetch,run=execFileSync){
 const installed=JSON.parse(fs.readFileSync(path.join(target,'package.json'),'utf8'))
 if(installed.name!=='connector-personal'||!valid(installed.version))return false
 const get=async(url,timeout=5000)=>{
  const response=await request(url,{signal:AbortSignal.timeout(timeout),redirect:'error'})
  if(!response.ok)throw Error('Download unavailable')
  return response
 }
 const api='https://api.github.com/repos/'+repo+'/actions/workflows/install.yml/runs?branch=main&event=push&status=success&per_page=1'
 const job=(await (await get(api)).json()).workflow_runs[0]
 if(!job||job.conclusion!=='success'||job.head_branch!=='main'||job.event!=='push'||
    job.head_repository?.full_name!==repo||!(/^[a-f0-9]{40}$/.test(job.head_sha)))return false
 const base='https://raw.githubusercontent.com/'+repo+'/'+job.head_sha+'/'
 const pkg=await (await get(base+'package.json')).json()
 if(pkg.name!==installed.name||!valid(pkg.version)||installed.version.localeCompare(pkg.version,'en',{numeric:true})>=0)return false
 const files=[...pkg.files,'package-lock.json']
 if(!files.every(f=>typeof f==='string'&&/^(public\/)?[\w-]+\.(html|css|mjs|js|json|md)$/.test(f))||
    !['personal.mjs','server.mjs','runtime.mjs','install.mjs','update.mjs','public/index.html'].every(f=>files.includes(f)))throw Error('Invalid package')
 console.log('Updating Connector Personal to '+pkg.version+' from '+job.head_sha.slice(0,9))
 const dir=fs.mkdtempSync(path.join(path.dirname(path.resolve(target)),'.connector-download-'))
 try{
  fs.writeFileSync(path.join(dir,'package.json'),JSON.stringify(pkg))
  fs.mkdirSync(path.join(dir,'public'))
  for(let n=0;n<files.length;n+=5){
   const group=files.slice(n,n+5)
   const data=await Promise.all(group.map(async f=>Buffer.from(await (await get(base+f,20000)).arrayBuffer())))
   group.forEach((f,i)=>fs.writeFileSync(path.join(dir,f),data[i],{flag:'wx'}))
  }
  run(process.execPath,[path.join(target,'install.mjs'),'--source',dir],{cwd:dir,stdio:'inherit'})
  return true
 }finally{fs.rmSync(dir,{recursive:true,force:true})}
}
export async function onLaunch(){
 if(process.env.CONNECTOR_AUTO_UPDATE==='0'||process.argv.includes('--no-update')||
   path.resolve(app)!==path.join(os.homedir(),'.connector-personal-app'))return false
 try{return await update()}catch{
  console.warn('Update unavailable. Starting the installed Connector version.')
  return false
 }
}
