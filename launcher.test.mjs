import test from 'node:test'
import assert from 'node:assert/strict'
import fs from 'node:fs'
import os from 'node:os'
import path from 'node:path'
import {execFileSync} from 'node:child_process'
import {installCommand} from './launcher.mjs'
test('command survives repeated launches without replacing unrelated commands',()=>{
 const home=fs.mkdtempSync(path.join(os.tmpdir(),'connector test '))
 try{
  const {target,dir}=installCommand(home,'linux',{})
  assert(installCommand(home,'darwin',{PATH:dir}).available)
  const bin=path.join(home,'.connector-node-v24.24.0/bin')
  fs.mkdirSync(bin,{recursive:true})
  fs.writeFileSync(path.join(bin,'node'),'#!/bin/sh\necho "$1"\n',{mode:0o700})
  if(process.platform!=='win32')for(let i=0;i<2;i++)assert.equal(execFileSync(target,[],{env:{HOME:home},encoding:'utf8'}).trim(),path.join(home,'.connector-personal-app/personal.mjs'))
  fs.writeFileSync(target,'custom')
  assert.throws(()=>installCommand(home,'linux',{}))
  assert.equal(fs.readFileSync(target,'utf8'),'custom')
  assert.match(fs.readFileSync(installCommand(home,'win32',{}).target,'utf8'),/USERPROFILE.*personal.mjs/)
 }finally{fs.rmSync(home,{recursive:true,force:true})}
})
