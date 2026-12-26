export function route(profiles,mode,now=Date.now()){
 const pinned=typeof mode==='string'&&mode.startsWith('profile:')
 if(!pinned&&!['auto','team','codex','claude'].includes(mode))return []
 const choices=[]
 for(const p of profiles){
  if(pinned&&mode!=='profile:'+p.id)continue
  const q=p.quota
  if(!['Connected','Snapshot','Awaiting response'].includes(q?.state))continue
  if(['codex','claude'].includes(mode)&&mode!==p.kind)continue
  const windows=(q.windows||[]).filter(w=>!w.reset||w.reset>now)
  if(windows.some(w=>w.left<=0))continue
  const score=q.state==='Connected'&&windows.length&&now>=q.at&&now-q.at<180000?Math.min(...windows.map(w=>w.left)):-1
  choices.push({p,score})
 }
 const ranked=choices.sort((a,b)=>b.score-a.score||a.p.prompts-b.p.prompts).map(c=>c.p)
 if(mode!=='team'||!ranked.length)return ranked.slice(0,1)
 const second=ranked.find(p=>p.kind!==ranked[0].kind)||ranked[1]
 return second?[ranked[0],second]:[]
}
