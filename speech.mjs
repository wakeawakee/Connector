import fs from 'node:fs/promises'
import path from 'node:path'
import {createHash,randomUUID} from 'node:crypto'
import {execFile} from 'node:child_process'
import {fileURLToPath} from 'node:url'

const files={
 'tokens.txt':'1adce7866285e6a4aac6208b120d5b8e4302b7cae5f2ae541c343097773fd988',
 'model.int8.onnx':'66cfde4ce0b6da9e1a4352e58f0c968f87da23070cf229c81ae0d520cddad2a2'
}
const source='https://huggingface.co/csukuangfj/sherpa-onnx-nemo-ctc-en-conformer-small/resolve/808a1d9d688b060b008b4fb50817e0b1cb51e572/'
const digest=b=>createHash('sha256').update(b).digest('hex')
export async function prepare(dir){
 await fs.mkdir(dir,{recursive:true,mode:0o700})
 for(const [name,hash] of Object.entries(files)){
  const dest=path.join(dir,name)
  if(await fs.readFile(dest).then(b=>digest(b)===hash,()=>false))continue
  const res=await fetch(source+name,{signal:AbortSignal.timeout(150000)})
  if(!res.ok)throw Error('Download failed')
  const bytes=Buffer.from(await res.arrayBuffer())
  if(digest(bytes)!==hash)throw Error('Invalid speech model')
  const tmp=dest+'.'+randomUUID()
  await fs.writeFile(tmp,bytes,{mode:0o600,flag:'wx'})
  await fs.rename(tmp,dest)
 }
}
export function speechHandler(root){
 const dir=path.join(root,'voice-en-v1')
 let loading,working=false
 return async data=>{
  if(data!==null&&(working||typeof data!=='string'||data.length>960000))throw Error('Voice busy or recording too long. Try again.')
  const audio=data===null?null:Buffer.from(data,'base64')
  if(audio&&(audio.length<3200||audio.length%2))throw Error('No clear audio. Try again.')
  loading??=prepare(dir).catch(()=>{loading=null;throw Error('Voice download failed. Check access to huggingface.co and retry.')})
  await loading
  if(data===null)return ''
  if(working)throw Error('Voice busy. Try again.')
  working=true
  try{
   return await new Promise((resolve,reject)=>{
    const child=execFile(process.execPath,[fileURLToPath(import.meta.url),'decode',dir],{timeout:45000,windowsHide:true},(err,out)=>{
     if(err)reject(Error('Local speech engine unavailable. Check your Connector installation.'))
     else resolve(out.trim())
    })
    child.stdin.on('error',()=>{})
    child.stdin.end(audio)
   })
  }finally{working=false}
 }
}
if(process.argv[1]===fileURLToPath(import.meta.url)&&process.argv[2]==='decode'){
 const {default:s}=await import('sherpa-onnx-node')
 const dir=process.argv[3],chunks=[]
 for await(const chunk of process.stdin)chunks.push(chunk)
 const bytes=Buffer.concat(chunks)
 const samples=Float32Array.from(new Int16Array(bytes.buffer,bytes.byteOffset,bytes.length/2),v=>v/32768)
 const r=new s.OfflineRecognizer({modelConfig:{nemoCtc:{model:path.join(dir,'model.int8.onnx')},tokens:path.join(dir,'tokens.txt'),numThreads:2}})
 const stream=r.createStream()
 stream.acceptWaveform({samples,sampleRate:16000})
 r.decode(stream)
 process.stdout.write(r.getResult(stream).text)
}
