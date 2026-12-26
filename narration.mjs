import fs from 'node:fs/promises'
import path from 'node:path'
import {createHash,randomUUID} from 'node:crypto'
import {fork} from 'node:child_process'
import {fileURLToPath} from 'node:url'

const files={
 'config.json':'df34b4f930b23447cd4dc410fabfb42eb3f24e803e6c3f97d618fb359380a36f',
 'tokenizer.json':'77a02c8e164413299b4b4c403b14f8e0e1c1b727db4d46a09d6327b861060a34',
 'tokenizer_config.json':'be1cb066d6ef6b074b3f15e6a6dd21ac88ff3cdaedf325f0aaed686c70f75d20',
 'onnx/model_quantized.onnx':'fbae9257e1e05ffc727e951ef9b9c98418e6d79f1c9b6b13bd59f5c9028a1478'
}
const base='https://huggingface.co/onnx-community/Kokoro-82M-v1.0-ONNX/resolve/1939ad2a8e416c0acfeecc08a694d14ef25f2231/'
async function prepare(dir){
 await fs.mkdir(path.join(dir,'onnx'),{recursive:true,mode:0o700})
 for(const [name,hash] of Object.entries(files)){
  const dest=path.join(dir,name)
  const valid=b=>createHash('sha256').update(b).digest('hex')===hash
  if(await fs.readFile(dest).then(valid,()=>false))continue
  const res=await fetch(base+name,{signal:AbortSignal.timeout(150000)})
  if(!res.ok)throw Error('Download failed')
  const bytes=Buffer.from(await res.arrayBuffer())
  if(!valid(bytes))throw Error('Invalid model')
  const tmp=dest+'.'+randomUUID()
  await fs.writeFile(tmp,bytes,{mode:0o600,flag:'wx'})
  await fs.rename(tmp,dest)
 }
}
const file=fileURLToPath(import.meta.url)
export function narrator(root){
 let worker,busy=false,idle
 return async(text,voice)=>{
  if(busy||typeof text!=='string'||!text.trim()||text.length>200||!['af_heart','am_michael','bf_emma'].includes(voice))throw Error('Voice unavailable')
  busy=true;clearTimeout(idle)
  try{
   if(!worker?.connected){
    const dir=path.join(root,'kokoro-v1')
    await prepare(dir)
    worker=fork(file,['render',dir],{execArgv:[],stdio:['ignore','ignore','ignore','ipc'],windowsHide:true})
   }
   const child=worker
   return await new Promise((resolve,reject)=>{
    const timer=setTimeout(fail,45000)
    function cleanup(){clearTimeout(timer);child.off('message',done);child.off('exit',fail);child.off('error',fail)}
    function fail(){cleanup();worker=null;child.kill();reject(Error('Local playback failed'))}
    function done(audio){if(!audio)return fail();cleanup();resolve(audio)}
    child.once('message',done);child.once('exit',fail);child.once('error',fail)
    child.send({text,voice},err=>{if(err&&worker===child)fail()})
   })
  }finally{
   busy=false
   idle=setTimeout(()=>{worker?.kill();worker=null},120000).unref()
  }
 }
}
if(process.argv[2]==='render'&&process.send&&process.argv[1]===file){
 let engine
 process.on('disconnect',()=>process.exit())
 process.on('message',async({text,voice})=>{
  try{
   const {KokoroTTS}=await import('kokoro-js')
   engine??=await KokoroTTS.from_pretrained(process.argv[3],{dtype:'q8',device:'cpu'})
   const audio=await engine.generate(text,{voice,speed:1})
   process.send(Buffer.from(audio.toWav()).toString('base64'))
  }catch{process.send(null)}
 })
}
