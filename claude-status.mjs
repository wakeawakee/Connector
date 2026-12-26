import fs from 'node:fs'
import path from 'node:path'
import {claudeLimits} from './limits.mjs'
let raw=''
for await(const chunk of process.stdin)raw+=chunk
const windows=claudeLimits(JSON.parse(raw).rate_limits)
if(windows.length){
 const file=path.join(process.env.CLAUDE_CONFIG_DIR,'connector-limits.json')
 const tmp=file+'.'+process.pid
 fs.writeFileSync(tmp,JSON.stringify({at:Date.now(),windows}),{mode:0o600,flag:'wx'})
 fs.renameSync(tmp,file)
 console.log(windows.map(w=>(w.minutes===300?'5h':w.minutes?'7d':'Spend')+' '+w.left+'% left').join('  ·  '))
}
