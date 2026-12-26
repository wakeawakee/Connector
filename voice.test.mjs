import test from 'node:test'
import assert from 'node:assert/strict'
import fs from 'node:fs'
import vm from 'node:vm'
import {speechHandler} from './speech.mjs'

test('microphone outputs 20ms mono frames at common device rates',()=>{
 for(const sampleRate of [16000,44100,48000]){
  let Mic
  vm.runInNewContext(fs.readFileSync(new URL('public/mic.js',import.meta.url),'utf8'),{
   sampleRate,AudioWorkletProcessor:class{},registerProcessor(name,ctor){Mic=ctor}
  })
  const mic=new Mic()
  let frames=0
  mic.port={postMessage(samples){assert.equal(samples.length,320);assert.equal(samples[0],0.5);frames++}}
  for(let n=0;n<sampleRate;n+=128)mic.process([[new Float32Array(Math.min(128,sampleRate-n)).fill(0.5)]])
  assert.equal(frames,50)
 }
})
test('invalid audio is rejected before model preparation',async()=>{
 const speech=speechHandler('unused')
 for(const input of [undefined,{},'X'.repeat(960001),'AAA='])await assert.rejects(speech(input),/recording|clear audio/)
})
