import test from 'node:test'
import assert from 'node:assert/strict'
import fs from 'node:fs'
import {planResume,duePlan} from './scheduler.mjs'

test('resume waits for fresh quota and protects the saved project and profile selection',()=>{
 const chat={cwd:fs.realpathSync('.'),messages:[]}
 const p={id:'A',kind:'claude',quota:{state:'Connected',at:1000,windows:[{left:0}]}}
 const args={at:1000,request:'resume',mode:'auto'}
 assert.throws(()=>planResume(chat,args,[p],1000))
 chat.schedule=planResume(chat,args,[p],1)
 assert.equal(duePlan(chat,[p],999),undefined)
 assert.ok(duePlan(chat,[p],1000).wait)
 p.quota.windows[0].left=70
 assert.ok(duePlan(chat,[{...p,id:'B'}],1000).wait)
 assert.ok(duePlan(chat,[p],160000).wait)
 assert.equal(duePlan(chat,[p],1000).agent.id,'A')
 assert.ok(duePlan(chat,[p],90000000).error)
 chat.messages.push({})
 assert.ok(duePlan(chat,[p],1000).error)
 chat.messages.pop()
 chat.cwd=fs.realpathSync('public')
 assert.ok(duePlan(chat,[p],1000).error)
})
