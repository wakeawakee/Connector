import test from 'node:test'
import assert from 'node:assert/strict'
import fs from 'node:fs'
import {pickFolder} from './folder-picker.mjs'
test('folder picker accepts an existing path, handles cancel and rejects non-folders',async()=>{
 for(const platform of ['win32','darwin','linux']){
  const folder=fs.realpathSync('.')
  assert.equal(await pickFolder(platform,async()=>({stdout:folder+'\r\n'})),folder)
  assert.equal(await pickFolder(platform,async()=>({stdout:''})),'')
  await assert.rejects(pickFolder(platform,async()=>({stdout:fs.realpathSync('package.json')})))
 }
})
