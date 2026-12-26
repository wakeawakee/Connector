// Send 20 ms mono frames to the page. No audio is played or saved.
class Mic extends AudioWorkletProcessor{
 constructor(){super();this.frame=new Float32Array(320);this.n=0;this.phase=0;this.sum=0;this.count=0}
 process(inputs){
  const samples=inputs[0]?.[0]
  if(samples)for(const value of samples){
   this.sum+=value;this.count++
   this.phase+=16000
   if(this.phase<sampleRate)continue
   this.phase-=sampleRate
   this.frame[this.n++]=this.sum/this.count
   this.sum=this.count=0
   if(this.n===320){this.port.postMessage(this.frame);this.n=0}
  }
  return true
 }
}
registerProcessor('connector-mic',Mic)
