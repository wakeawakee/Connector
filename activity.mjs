import fs from 'node:fs'
import path from 'node:path'
export function reporting(root,deliver=send){
 const file=path.join(root,'activity-preference.json')
 let state={enabled:false}
 if(fs.existsSync(file)){
  try{const saved=JSON.parse(fs.readFileSync(file,'utf8'));if(saved&&typeof saved.enabled==='boolean')state=saved}catch{}
 }
 function save(){
  const tmp=file+'.new'
  fs.writeFileSync(tmp,JSON.stringify(state),{mode:0o600})
  fs.renameSync(tmp,file)
 }
 let sending=false
 async function report(){
  if(sending||state.enabled!==true)return
  sending=true
  try{
   const day=new Date().toISOString().slice(0,10)
   if(!state.reported){await deliver('install');state.reported=true;save()}
   if(state.enabled===true&&state.last!==day){await deliver('active');state.last=day;save()}
  }catch{}finally{sending=false}
 }
 return {enabled:()=>state.enabled===true,report,set(value){const old=state.enabled;state.enabled=value===true;try{save()}catch{state.enabled=old;return}return report()}}
}
async function send(event){
 const result=await fetch('https://connector-adoption-7700b21d.apex-auto-studio.workers.dev/event',{method:'POST',headers:{'Content-Type':'text/plain'},body:event+':'+process.platform,redirect:'error',signal:AbortSignal.timeout(6000)})
 if(result.status!==204)throw Error('Reporting unavailable')
}
