import {executable} from './runtime.mjs'
import fs from 'node:fs'
import os from 'node:os'
import net from 'node:net'
import path from 'node:path'
import {execFileSync} from 'node:child_process'
import {fileURLToPath,pathToFileURL} from 'node:url'
import {createRequire} from 'node:module'

if(Number(process.versions.node.split('.')[0])<24)throw Error('Install Node.js 24 or newer with npm.')
if(!['darwin','linux','win32'].includes(process.platform))throw Error('Use macOS, Windows or Linux.')
const src=process.argv[2]==="--source"?path.resolve(process.argv[3]):fileURLToPath(new URL('.',import.meta.url))
const target=path.join(os.homedir(),'.connector-personal-app')
const manifest=JSON.parse(fs.readFileSync(path.join(src,'package.json'),'utf8'))
if(manifest.name!=='connector-personal'||!Array.isArray(manifest.files))throw Error('Use the extracted Personal package.')
const updating=fs.existsSync(target)
 async function checkIdle(){await new Promise((resolve,reject)=>{
  const probe=net.createServer()
  probe.once('error',()=>reject(Error('Port 4327 is busy. Finish active work and stop Personal with Ctrl+C before updating.')))
  probe.listen(4327,'127.0.0.1',()=>probe.close(resolve))
 })}
let oldVersion
if(updating){
 const stat=fs.lstatSync(target)
 if(!stat.isDirectory()||stat.isSymbolicLink()||(process.getuid&&stat.uid!==process.getuid()))throw Error('Invalid application directory. No files replaced.')
 const installed=JSON.parse(fs.readFileSync(path.join(target,'package.json'),'utf8'))
 if(installed.name!==manifest.name||!/^\d+\.\d+\.\d+$/.test(installed.version))throw Error('Unknown installation. No files replaced.')
 oldVersion=installed.version
 await checkIdle()
 if(oldVersion.localeCompare(manifest.version,'en',{numeric:true})>=0){
  console.log('Using installed Connector '+oldVersion)
  process.exit(0)
 }
}
const work=fs.mkdtempSync(path.join(os.homedir(),'.connector-install-'))
try{
 for(const name of [...manifest.files,'package.json','package-lock.json']){
  if(!/^(public\/)?[\w-]+\.(html|css|mjs|js|json|md)$/.test(name))throw Error('Unexpected package entry.')
  const from=path.join(src,name),to=path.join(work,name)
  if(!fs.lstatSync(from).isFile())throw Error('Expected a regular file.')
  fs.mkdirSync(path.dirname(to),{recursive:true,mode:0o700})
  fs.copyFileSync(from,to,fs.constants.COPYFILE_EXCL)
 }
 const npmArgs=['ci','--no-fund','--no-audit','--ignore-scripts']
 if(process.argv.includes('--offline'))npmArgs.push('--offline')
 console.log('Installing Codex, Claude Code and dashboard packages. This can take several minutes.')
 const npmCli=path.resolve(path.dirname(process.execPath),process.platform==='win32'?'node_modules/npm/bin/npm-cli.js':'../lib/node_modules/npm/bin/npm-cli.js')
 npmArgs.push('--include=optional')
 if(fs.existsSync(npmCli))execFileSync(process.execPath,[npmCli,...npmArgs],{cwd:work,stdio:'inherit'})
 else if(process.platform!=='win32')execFileSync('npm',npmArgs,{cwd:work,stdio:'inherit'})
 else throw Error('Use the PowerShell installer to get Node and npm.')
 for(const kind of ['codex','claude']){
  const exe=executable(kind,work)
  execFileSync(exe,['--version'],{cwd:work,timeout:30000,stdio:'inherit'})
 }
 const require=createRequire(path.join(work,'package.json'))
 require('ws')
 execFileSync(process.execPath,['-e',"require('node-pty')"],{cwd:work})
 let backup
 if(updating){
  await checkIdle()
  if(fs.lstatSync(target).isSymbolicLink()||JSON.parse(fs.readFileSync(path.join(target,'package.json'),'utf8')).version!==oldVersion)throw Error('Installation changed during update.')
  backup=work+'-previous'
  fs.renameSync(target,backup)
 }else if(fs.existsSync(target))throw Error('Destination already exists.')
 try{fs.renameSync(work,target)}catch(error){
  if(backup&&!fs.existsSync(target))fs.renameSync(backup,target)
  throw error
 }
 if(backup)console.log('Previous application kept at '+backup)
 if(!process.argv.includes('--start'))console.log('Installed locally. Use the local launch command in README to start Connector.')
 if(!process.argv.includes('--start'))console.log('Open http://127.0.0.1:4327 after starting the app.')
}finally{
 if(fs.existsSync(work))fs.rmSync(work,{recursive:true,force:true})
}

if(process.argv.includes('--start')){
 process.chdir(target)
 process.argv=[process.execPath,fs.realpathSync(path.join(target,'personal.mjs'))]
 await import(pathToFileURL(process.argv[1]).href)
}
