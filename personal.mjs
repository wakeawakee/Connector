// Launch only on the account holder's own trusted computer.
import os from 'node:os'
import path from 'node:path'
import fs from 'node:fs'
import {fileURLToPath} from 'node:url'
export function personalSettings(home){
 const root=path.join(home,'.connector-personal')
 if(fs.existsSync(root)){
  const stat=fs.lstatSync(root)
  if(!stat.isDirectory()||stat.isSymbolicLink()||
     (process.getuid&&(stat.uid!==process.getuid()||(stat.mode&0o077)!==0)))
   throw Error('Connector requires a private directory owned by the current user.')
 }
 return {CONNECTOR_SHARE:'0',CONNECTOR_PORT:'4327',CONNECTOR_HOME:root}
}
if(process.argv[1]&&path.resolve(process.argv[1])===fileURLToPath(import.meta.url)){
 Object.assign(process.env,personalSettings(os.homedir()))
 delete process.env.CONNECTOR_PAGES_ORIGIN
 process.env.PATH=[process.env.PATH,path.join(os.homedir(),'.local/bin'),'/Applications/ChatGPT.app/Contents/Resources/codex-cli/CodexCLI.app/Contents/MacOS'].join(path.delimiter)
 await import('./server.mjs')
}
