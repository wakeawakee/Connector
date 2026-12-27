import fs from 'node:fs'
import path from 'node:path'
import os from 'node:os'
import {execFileSync} from 'node:child_process'

export function installCommand(home=os.homedir(),platform=process.platform,env=process.env){
 const win=platform==='win32'
 const dir=win?path.join(home,'.connector-bin'):path.join(home,'.local','bin')
 const target=path.join(dir,win?'connector.cmd':'connector')
 const body=win?'@echo off\r\n"%USERPROFILE%\\.connector-node-v24.24.0\\node.exe" "%USERPROFILE%\\.connector-personal-app\\personal.mjs" %*\r\n':
  '#!/bin/sh\nexec "$HOME/.connector-node-v24.24.0/bin/node" "$HOME/.connector-personal-app/personal.mjs" "$@"\n'
 fs.mkdirSync(dir,{recursive:true,mode:0o700})
 const stat=fs.lstatSync(dir)
 if(!stat.isDirectory()||(process.getuid&&(stat.uid!==process.getuid()||stat.mode&0o022)))throw Error('Unsafe command directory')
 try{fs.writeFileSync(target,body,{flag:'wx',mode:0o755})}
 catch(e){
  if(e.code!=='EEXIST'||!fs.lstatSync(target).isFile()||fs.readFileSync(target,'utf8')!==body)throw Error('Existing connector command preserved')
 }
 const available=(env.PATH||'').split(win?';':':').some(p=>p===dir)
 return {dir,target,available}
}

export function registerCommand(){
 if(!fs.existsSync(path.join(os.homedir(),'.connector-node-v24.24.0',process.platform==='win32'?'node.exe':'bin/node')))return
 try{
  const {dir,target,available}=installCommand()
  if(!available){
   if(!process.argv.includes('--register-command')){
    console.log('Run the local launch command with --register-command once to add '+dir+' to your user PATH.')
    return
   }
   if(process.platform==='win32'){
    execFileSync('powershell.exe',['-NoProfile','-NonInteractive','-Command',`
     $ErrorActionPreference='Stop'
     $p=[Environment]::GetEnvironmentVariable('Path','User')
     $d=Join-Path $HOME '.connector-bin'
     if (($p -split ';') -notcontains $d) {
       [Environment]::SetEnvironmentVariable('Path',((([string]$p).TrimEnd(';')+';'+$d).TrimStart(';')),'User')
     }`])
   }else{
    const shell=path.basename(process.env.SHELL||'sh')
    const names={zsh:['.zshrc'],bash:['.bashrc',fs.existsSync(path.join(os.homedir(),'.bash_profile'))?'.bash_profile':'.profile'],sh:['.profile'],fish:['.config/fish/config.fish']}[shell]
    if(!Array.isArray(names))throw Error('Unsupported shell')
    const line=shell==='fish'?'fish_add_path --append "$HOME/.local/bin"':'case ":$PATH:" in *":$HOME/.local/bin:"*) ;; *) export PATH="$PATH:$HOME/.local/bin" ;; esac'
    for(const name of names){
     const file=path.join(os.homedir(),name)
     fs.mkdirSync(path.dirname(file),{recursive:true,mode:0o700})
     const stat=fs.lstatSync(file,{throwIfNoEntry:false})
     if(stat&&(!stat.isFile()||stat.uid!==process.getuid()||stat.mode&0o022))throw Error('Check shell configuration')
     if(!stat||!fs.readFileSync(file,'utf8').includes(line))fs.appendFileSync(file,'\n# Connector local launcher\n'+line+'\n',{mode:0o600})
    }
   }
  }
  console.log('Next time, open a new terminal and type connector. Launcher: '+target)
 }catch{console.warn('Could not register connector. Use the full local launch command in README.')}
}
