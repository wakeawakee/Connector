import test from 'node:test'
import assert from 'node:assert/strict'
import {browserName,openDefault,safeWebURL} from './browser.mjs'
import {activityLabels,selectedBrowser} from './chat.mjs'
test('default handlers use known labels and never expose arbitrary identifiers',()=>{
 for(const [id,expected] of [['com.brave.Browser','Brave'],['MSEdgeHTM','Edge'],['google-chrome.desktop','Chrome'],['Unrecognized','Unknown']])assert.equal(browserName(id),expected)
})
test('web destinations are validated and passed as data, never shell commands',async()=>{
 for(const x of ['file:///etc','javascript:alert(1)','https://name:password@example.org','https://example.org\n','--help','data:text/html,hi'])assert.throws(()=>safeWebURL(x))
 const url='https://example.org/?x=1&y=2'
 let calls=0
 await openDefault(url,(_,args,opts)=>{calls++;assert.ok(!opts.shell);assert.equal(opts.env?.CONNECTOR_WEB_URL||args.at(-1),url)})
 assert.equal(calls,1)
})
test('browser status does not infer success or trust page content',()=>{
 const event={type:'assistant',message:{content:[{type:'tool_use',name:'mcp__claude-in-chrome__navigate',input:{url:'secret'}}]}}
 assert.deepEqual(activityLabels(event),['Claude in Chrome · Requesting navigation'])
 assert.equal(selectedBrowser({content:'Brave'}),null)
 assert.equal(selectedBrowser({structuredContent:{browserName:'Brave'}}),'Brave')
 assert.equal(selectedBrowser({is_error:true,structuredContent:{browserName:'Brave'}}),null)
})
