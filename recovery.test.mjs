import test from 'node:test'
import assert from 'node:assert/strict'
import {checkpoint,continuation} from './recovery.mjs'
test('Codex interrupted after a file edit passes visible progress, never command output',()=>{
 const rec=checkpoint()
 rec.observe({type:'item.completed',item:{type:'command_execution',aggregated_output:'hidden',exit_code:0}})
 rec.observe({type:'item.completed',item:{type:'file_change',changes:[{path:'index.js'}]}})
 rec.observe({type:'item.completed',item:{type:'agent_message',text:'step 1 done'}})
 rec.observe({type:'turn.failed',error:{message:'usage limit reached'}})
 const e=rec.interruption('Codex')
 assert.ok(e.started&&e.limited)
 assert.match(continuation(e.detail),/index.js[\s\S]+step 1 done/)
 assert.doesNotMatch(e.detail,/hidden/)
})
test('Claude interruption excludes thinking and tool results',()=>{
 const rec=checkpoint()
 rec.observe({type:'assistant',message:{content:[{type:'thinking',text:'hidden'},{type:'text',text:'added a test'},{type:'tool_use',name:'Edit',input:{file_path:'test.js',new_string:'hidden'}}]}})
 rec.observe({type:'user',message:{content:'hidden'}})
 rec.observe({type:'assistant',error:'rate_limit'})
 const e=rec.interruption('Claude')
 assert.ok(e.started&&e.limited)
 assert.match(e.detail,/test.js/)
 assert.doesNotMatch(e.detail,/hidden/)
})
test('ordinary content and non-quota failures never request another profile',()=>{
 const rec=checkpoint()
 rec.observe({type:'assistant',message:{content:[{type:'text',text:'usage limit reached'}]}})
 rec.observe({type:'turn.failed',error:{message:'network unavailable'}})
 assert.equal(rec.interruption('Codex'),null)
 assert.equal(continuation(''),'')
 assert.ok(continuation('a'.repeat(100000)).length<9000)
})
