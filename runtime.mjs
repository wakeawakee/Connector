import path from 'node:path'
import fs from 'node:fs'
import {fileURLToPath} from 'node:url'

export function executable(kind,base=fileURLToPath(new URL('.',import.meta.url))){
 const platform=process.platform+'-'+process.arch
 const modules=path.join(base,'node_modules')
 const suffix=process.platform==='win32'?'.exe':''
 const triple=(process.arch==='arm64'?'aarch64':'x86_64')+'-'+({darwin:'apple-darwin',win32:'pc-windows-msvc',linux:'unknown-linux-musl'})[process.platform]
 const file=kind==='codex'
  ?path.join(modules,'@openai','codex-'+platform,'vendor',triple,'bin','codex'+suffix)
  :path.join(modules,'@anthropic-ai','claude-code-'+platform,'claude'+suffix)
 if(!fs.existsSync(file))throw Error('Missing '+kind+' for '+platform+'. Check npm connectivity and retry installation.')
 return file
}
