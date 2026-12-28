import {launchLink} from './vault.mjs'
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
if(process.argv[1]&&fs.realpathSync(process.argv[1])===fileURLToPath(import.meta.url)){
 const running=await fetch('http://127.0.0.1:4327/',{redirect:'error',signal:AbortSignal.timeout(1200)}).then(async r=>r.ok&&(await r.text())===fs.readFileSync(new URL('./public/index.html',import.meta.url),'utf8')).catch(()=>false)
 if(running){console.log('Connector is running. Keep this link private. '+launchLink(personalSettings(os.homedir()).CONNECTOR_HOME,'http://127.0.0.1:4327'));process.exit(0)}
 await (await import('./update.mjs')).onLaunch()
 if(path.dirname(fileURLToPath(import.meta.url))===path.join(os.homedir(),'.connector-personal-app'))(await import('./launcher.mjs')).registerCommand()
 Object.assign(process.env,personalSettings(os.homedir()))
 delete process.env.CONNECTOR_PAGES_ORIGIN
 process.env.PATH=[path.dirname(process.execPath),process.env.PATH].join(path.delimiter)
 await import('./server.mjs')
}
