export function route(profiles,mode,now=Date.now()){
 const choices=[]
 for(const p of profiles){
  const q=p.quota
  if(!['Connected','Snapshot','Awaiting response'].includes(q?.state))continue
  if(['codex','claude'].includes(mode)&&mode!==p.kind)continue
  const windows=(q.windows||[]).filter(w=>!w.reset||w.reset>now)
  if(windows.some(w=>w.left<=0))continue
  const score=windows.length&&now-q.at<900000?Math.min(...windows.map(w=>w.left)):-1
  choices.push({p,score})
 }
 const ranked=choices.sort((a,b)=>b.score-a.score||a.p.prompts-b.p.prompts).map(c=>c.p)
 if(mode!=='team'||!ranked.length)return ranked.slice(0,1)
 const second=ranked.find(p=>p.kind!==ranked[0].kind)||ranked[1]
 return second?[ranked[0],second]:[]
}
