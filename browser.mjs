import {execFile} from 'node:child_process'
import {promisify} from 'node:util'
import path from 'node:path'
import os from 'node:os'
const run=promisify(execFile)
const known=[
 ['Brave',/^(?:com\.brave\.browser|brave-browser(?:-stable)?\.desktop|bravehtml(?:\.[\da-f]+)?)$/i],
 ['Chrome',/^(?:com\.google\.chrome|google-chrome(?:-stable)?\.desktop|chromehtml(?:\.[\da-f]+)?)$/i],
 ['Edge',/^(?:com\.microsoft\.edgemac|microsoft-edge(?:-stable)?\.desktop|msedgehtm)$/i],
 ['Firefox',/^(?:org\.mozilla\.firefox(?:\.desktop)?|firefox\.desktop|firefoxurl-[\da-f]+)$/i],
 ['Safari',/^com\.apple\.safari$/i],['Arc',/^company\.thebrowser\.browser$/i],
 ['Chromium',/^(?:org\.chromium\.chromium|chromium(?:-browser)?\.desktop)$/i],
 ['Vivaldi',/^(?:com\.vivaldi\.vivaldi|vivaldi-stable\.desktop)$/i],
 ['Opera',/^(?:com\.operasoftware\.opera|opera\.desktop)$/i]
]
export function browserName(id){return known.find(([,pattern])=>pattern.test(id))?.[0]||'Unknown'}
const system=name=>path.join(process.env.SystemRoot||'C:\\Windows','System32',name)
export async function defaultBrowser(){
 try{
  const options={timeout:3000,windowsHide:true}
  let id
  if(process.platform==='darwin'){
   const file=path.join(os.homedir(),'Library/Preferences/com.apple.LaunchServices/com.apple.launchservices.secure.plist')
   const {stdout}=await run('/usr/bin/plutil',['-extract','LSHandlers','json','-o','-',file],options)
   id=JSON.parse(stdout).find(h=>h.LSHandlerURLScheme==='https')?.LSHandlerRoleAll
  }else if(process.platform==='win32'){
   const key=String.raw`HKCU\Software\Microsoft\Windows\Shell\Associations\UrlAssociations\https\UserChoice`
   const {stdout}=await run(system('reg.exe'),['query',key,'/v','ProgId'],options)
   id=stdout.match(/REG_SZ\s+(\S+)/i)?.[1]
  }else id=(await run('xdg-settings',['get','default-web-browser'],options)).stdout.trim()
  return browserName(id)
 }catch{return 'Unknown'}
}
export function safeWebURL(value){
 if(typeof value!=='string'||value.length>2048||!/^https?:\/\//i.test(value)||/[\s\x00-\x1f\x7f\\"]/.test(value))throw Error('Invalid URL')
 const u=new URL(value)
 if(u.username||u.password||!u.hostname)throw Error('Invalid URL')
 return u.href
}
export async function openDefault(value,launch=run){
 const href=safeWebURL(value)
 const options={timeout:10000,windowsHide:true}
 if(process.platform==='win32'){
  const exe=system('WindowsPowerShell/v1.0/powershell.exe')
  return launch(exe,['-NoProfile','-NonInteractive','-Command',"$ErrorActionPreference='Stop'; [Diagnostics.Process]::Start($env:CONNECTOR_WEB_URL) | Out-Null"],{...options,env:{...process.env,CONNECTOR_WEB_URL:href}})
 }
 return launch(process.platform==='darwin'?'/usr/bin/open':'xdg-open',[href],options)
}
