import test from 'node:test'
import assert from 'node:assert/strict'
import {llmSession} from './llm.mjs'
const messages=[{role:'user',content:'test'}]
test('local catalog, device-only guard and streamed text',async()=>{
 const events=[]
 let remote=false
 const run=llmSession(e=>events.push(e),async(url,opts)=>{
  assert.equal(opts.redirect,'error')
  assert.equal(opts.headers.Authorization,undefined)
  assert(url.startsWith('http://127.0.0.1:11434/api/'))
  if(url.endsWith('/tags'))return Response.json({models:[{name:'a',size:1},{name:'b:cloud',size:2}]})
  if(url.endsWith('/show'))return Response.json({model_info:{},remote_host:remote?'elsewhere':undefined})
  return new Response('{"message":{"content":"one","thinking":"hidden"}}\n{"message":{"content":"two"},"done":true}\n')
 })
 const data={provider:'local',model:'a',key:'ignored'}
 await run(data);assert.deepEqual(events[0].models,['a'])
 await run({...data,messages})
 assert.deepEqual(events.slice(-3),[{text:'one'},{text:'two'},{done:true}])
 remote=true;await run({...data,messages});assert(events.at(-2).error)
})
test('cloud requires confirmation, fixed hosts, free filter, no thought or key echoes',async()=>{
 const events=[]
 let calls=0
 const run=llmSession(e=>events.push(e),async(url,opts)=>{
  calls++
  assert.equal(opts.redirect,'error')
  assert.equal(opts.headers.Authorization,'Bearer dummy')
  assert(url.startsWith('https://openrouter.ai/api/v1/'))
  if(url.endsWith('/models'))return Response.json({data:[{id:'paid'},{id:'a:free'}]})
  return new Response('data: {"choices":[{"delta":{"content":"visible","reasoning":"hidden"}}]}\n\ndata: [DONE]\n\n')
 })
 const data={provider:'free',model:'a:free',key:'dummy',confirmed:true}
 await run({...data,provider:'http://invalid'})
 await run({...data,confirmed:false})
 await run({...data,model:'paid',messages})
 assert.equal(calls,0)
 await run(data);assert.deepEqual(events.at(-2).models,['a:free'])
 await run({...data,messages});assert.deepEqual(events.slice(-2),[{text:'visible'},{done:true}])
 assert.doesNotMatch(JSON.stringify(events),/hidden|dummy/)
})
test('anonymous cloud requires consent and never forwards credentials',async()=>{
 const events=[]
 let calls=0
 const run=llmSession(e=>events.push(e),async(url,opts)=>{
  calls++
  assert.equal(url,'https://text.pollinations.ai/openai/v1/chat/completions')
  assert(!JSON.stringify(opts).includes('private-key'))
  return new Response('data: {"model":"test/actual","choices":[{"delta":{"content":"OK"}}]}\n\ndata: [DONE]\n\n')
 })
 const data={provider:'pollinations',model:'auto',key:'private-key',messages}
 await run(data);assert.equal(calls,0)
 await run({...data,confirmed:true})
 assert.deepEqual(events.slice(-3),[{reportedModel:'test/actual'},{text:'OK'},{done:true}])
})
