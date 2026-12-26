import test from 'node:test'
import assert from 'node:assert/strict'
import fs from 'node:fs'
import os from 'node:os'
import path from 'node:path'
import {update} from './update.mjs'
test('Personal only stages newer passing builds from the same repository',async t=>{
 const home=fs.mkdtempSync(path.join(os.tmpdir(),'connector-update-'))
 t.after(()=>fs.rmSync(home,{recursive:true,force:true}))
 const app=path.join(home,'app')
 fs.mkdirSync(app)
 const pkg=JSON.parse(fs.readFileSync(new URL('./package.json',import.meta.url)))
 fs.writeFileSync(path.join(app,'package.json'),JSON.stringify({...pkg,version:'1.0.0'}))
 const job={event:'push',head_branch:'main',head_repository:{full_name:'wakeawakee/Connector'},head_sha:'a'.repeat(40),conclusion:'failure'}
 let runs=0
 const request=async url=>{
  if(url.startsWith('https://api.github.com/'))return Response.json({workflow_runs:[job]})
  assert.ok(url.startsWith('https://raw.githubusercontent.com/wakeawakee/Connector/'+job.head_sha+'/'))
  return url.endsWith('/package.json')?Response.json(pkg):new Response('fixture')
 }
 const run=(_,args)=>{runs++;assert.ok(fs.existsSync(path.join(args[2],'public/index.html')))}
 assert.equal(await update(app,request,run),false)
 job.conclusion='success'
 assert.equal(await update(app,request,run),true)
 pkg.version='0.9.9'
 assert.equal(await update(app,request,run),false)
 pkg.version='2.0.0'
 pkg.files.push('../outside.js')
 await assert.rejects(update(app,request,run),/Invalid package/)
 await assert.rejects(update(app,async()=>{throw Error('offline')},run),/offline/)
 assert.equal(runs,1)
 assert.deepEqual(fs.readdirSync(home),['app'])
})
