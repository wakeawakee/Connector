import {executable} from './runtime.mjs'
import fs from 'node:fs'
import os from 'node:os'
import path from 'node:path'
import {execFileSync} from 'node:child_process'
import {fileURLToPath,pathToFileURL} from 'node:url'
import {createRequire} from 'node:module'

if(Number(process.versions.node.split('.')[0])<24)throw Error('Install Node.js 24 or newer with npm.')
if(!['darwin','linux','win32'].includes(process.platform))throw Error('Use macOS, Windows or Linux.')
const src=fileURLToPath(new URL('.',import.meta.url))
const target=path.join(os.homedir(),'.connector-personal-app')
const manifest=JSON.parse(fs.readFileSync(path.join(src,'package.json'),'utf8'))
if(manifest.name!=='connector-personal'||!Array.isArray(manifest.files))throw Error('Use the extracted Personal package.')
if(fs.existsSync(target))throw Error('Already installed. Run node "$HOME/.connector-personal-app/personal.mjs". Existing installation was left intact.')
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
 if(fs.existsSync(target))throw Error('Destination already exists.')
 fs.renameSync(work,target)
 if(!process.argv.includes('--start'))console.log('Installed locally. Start with node "$HOME/.connector-personal-app/personal.mjs"')
 if(!process.argv.includes('--start'))console.log('Open http://127.0.0.1:4327 after starting the app.')
}finally{
 if(fs.existsSync(work))fs.rmSync(work,{recursive:true,force:true})
}

if(process.argv.includes('--start')){
 process.chdir(target)
 process.argv=[process.execPath,fs.realpathSync(path.join(target,'personal.mjs'))]
 await import(pathToFileURL(process.argv[1]).href)
}
