import test from 'node:test'
import assert from 'node:assert/strict'
import fs from 'node:fs'
import os from 'node:os'
import path from 'node:path'
import {reporting} from './activity.mjs'
test('explicit opt-in, restart, UTC day and opt-out',async t=>{
 const root=fs.mkdtempSync(path.join(os.tmpdir(),'activity-'))
 t.after(()=>fs.rmSync(root,{recursive:true,force:true}))
 const events=[]
 const load=()=>reporting(root,e=>events.push(e))
 const file=path.join(root,'activity-preference.json')
 fs.writeFileSync(file,'null')
 const app=load()
 await app.report()
 assert.deepEqual(events,[])
 await Promise.all([app.set(true),app.report()])
 await load().report()
 assert.deepEqual(events,['install','active'])
 fs.writeFileSync(file,JSON.stringify({enabled:true,reported:true,last:'2000-01-01'}))
 await load().report()
 await load().set(false)
 assert.equal(load().enabled(),false)
 await load().report()
 await load().set(true)
 assert.deepEqual(events,['install','active','active'])
})
