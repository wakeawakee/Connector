import test from 'node:test'
import assert from 'node:assert/strict'
import {activityLabels} from './chat.mjs'
test('activity uses fixed labels and excludes tool details and reasoning',()=>{
 assert.deepEqual(activityLabels({type:'item.started',item:{type:'command_execution',command:'private'}}),['Running a command'])
 assert.deepEqual(activityLabels({type:'item.completed',item:{type:'command_execution',exit_code:0,aggregated_output:'private'}}),['Command succeeded'])
 assert.deepEqual(activityLabels({type:'item.completed',item:{type:'reasoning',text:'private'}}),[])
 assert.deepEqual(activityLabels({type:'assistant',message:{content:[{type:'thinking',thinking:'private'},{type:'tool_use',name:'Read',input:{file_path:'private'}},{type:'tool_use',name:'private'}]}}),['Reading a file','Calling a tool'])
 assert.deepEqual(activityLabels({type:'user',message:{content:[{type:'tool_result',is_error:true,content:'private'}]}}),['Tool reported an error'])
})
