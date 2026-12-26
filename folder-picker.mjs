import {execFile} from 'node:child_process'
import {promisify} from 'node:util'
import fs from 'node:fs'
import path from 'node:path'

let picking=false
export async function pickFolder(platform=process.platform,run=promisify(execFile)){
 if(picking)throw Error('A folder chooser is already open.')
 picking=true
 try{
  const [exe,...args]=platform==='darwin'
   ?['/usr/bin/osascript','-e','POSIX path of (choose folder with prompt "Select a trusted Connector project")']
   :platform==='win32'
    ?['powershell.exe','-NoProfile','-STA','-Command',"[Console]::OutputEncoding=[System.Text.Encoding]::UTF8; Add-Type -AssemblyName System.Windows.Forms; $d=New-Object System.Windows.Forms.FolderBrowserDialog; if($d.ShowDialog() -eq 'OK'){[Console]::WriteLine($d.SelectedPath)}"]
    :fs.existsSync('/usr/bin/zenity')?['/usr/bin/zenity','--file-selection','--directory']:['/usr/bin/kdialog','--getexistingdirectory']
  const {stdout}=await run(exe,args,{timeout:120000,windowsHide:true})
  const folder=stdout.replace(/\r?\n$/,'')
  if(!folder)return ''
  if(!path.isAbsolute(folder)||/[\r\n]/.test(folder)||!fs.statSync(folder).isDirectory())throw Error()
  return fs.realpathSync(folder)
 }catch(e){
  if(e.code===1&&!e.killed)return ''
  throw Error('Folder picker unavailable. Paste the full path instead.')
 }finally{picking=false}
}
