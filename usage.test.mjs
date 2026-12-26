import test from 'node:test'
import assert from 'node:assert/strict'
import {claudeUsage} from './limits.mjs'
test('Claude status preserves UTC reset dates and skips model-specific limits',()=>{
 const now=Date.UTC(2026,11,26,9)
 const report={num_turns:0,result:'Current session: 35% used · resets Dec 26 at 1:20pm (UTC)\nCurrent week (all models): 21% used · resets Jan 2, 2027 at 3am (UTC)\nCurrent week (other): 42% used'}
 assert.deepEqual(claudeUsage(report,now),[{minutes:300,left:65,reset:Date.UTC(2026,11,26,13,20)},{minutes:10080,left:79,reset:Date.UTC(2027,0,2,3)}])
 assert.deepEqual(claudeUsage({...report,num_turns:1}),[])
 assert.deepEqual(claudeUsage({...report,is_error:true}),[])
 assert.deepEqual(claudeUsage({num_turns:0,result:'Current session: 150% used'}),[])
})

import {accountEmail} from './limits.mjs'
test('only an email-shaped string can appear as a profile identity',()=>{
 assert.equal(accountEmail('person+test@example.org'),'person+test@example.org')
 for(const x of [null,{},'', 'not an address','token','a@@b','user@example.org\nsecret','<tag>@example.org'])
  assert.equal(accountEmail(x),undefined)
})
