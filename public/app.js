import {route} from './router.mjs'
const $=id=>document.getElementById(id)
function theme(value){
 document.documentElement.dataset.theme=value
 $('theme').textContent=value==='black'?'☀ White':'☾ Black'
 localStorage.setItem('theme',value)
}
theme(localStorage.getItem('theme')||'black')
$('theme').onclick=()=>theme(document.documentElement.dataset.theme==='black'?'light':'black')
const socket=new WebSocket('ws://'+location.host+'/session')
let profiles=[],id,adding=false,timer
const terms=new Map(),drafts=new Map()
const current=()=>profiles.find(p=>p.id===id)
const post=(op,extra={})=>socket.send(JSON.stringify({op,id,...extra}))
function notice(s){$('notice').hidden=false;$('notice').textContent=s;clearTimeout(timer);timer=setTimeout(()=>$('notice').hidden=true,8000)}
socket.onopen=()=>$('status').textContent='●  Local server online'
socket.onclose=()=>{$('status').textContent='Disconnected';notice('Close other Connector tabs, check the server and reload.');clearTimeout(timer)}
function select(next,create=false){
 drafts.set(id,$('prompt').value);id=next;adding=create
 $('prompt').value=drafts.get(id)||''
 $('folder').value=current()?.folder||''
 render()
}
function fit(){
 const a=terms.get(id)
 if(!a||a.box.hidden)return
 a.fit.fit()
 post('resize',{cols:a.term.cols,rows:a.term.rows})
}
new ResizeObserver(fit).observe($('terms'))
let workspace=true,sessions=[],session,initialSync=true
function render(){
 const p=current(),live=p?.active
 $('accounts').replaceChildren(...profiles.map(a=>{
 const b=document.createElement('button')
 profileStyle(b,a)
 b.className=a.id===id?'selected':''
 b.textContent=(a.active?'●  ':'○  ')+a.name
 const stats=document.createElement('small')
 stats.textContent=a.sessions+' sessions · '+a.prompts+' prompts'
 b.append(stats);b.onclick=()=>select(a.id);return b
 }))
 const inChat=!p&&!adding&&workspace
 $('heading').textContent=p?.name||(adding?'Add account':inChat?(sessions.find(s=>s.id===session)?.title||'Workspace'):'Usage')
 $('workspace').hidden=!inChat
 $('work').className=inChat?'selected':''
 if(inChat){
  if(!$('project').value&&!$('project').matches(':focus'))$('project').value=localStorage.getItem('project')||profiles[0]?.folder||''
  routing()
 }
 $('home').className=!p&&!adding&&!workspace?'selected':''
 $('dashboard').hidden=!!p||adding||workspace
 $('local').hidden=!!live
 dashboard()
 $('intro').hidden=!adding
 $('setup').hidden=!p||live
 $('title').textContent='Open '+p?.name
 for(const k of ['composer','actions','path'])$(k).hidden=!live
 if(live&&terms.get(id)?.login){
  $('composer').hidden=true;$('model').hidden=$('usage').hidden=true
  $('path').textContent='Finish sign-in on the provider website. Check that you chose the correct account.'
 }else{
  $('model').hidden=$('usage').hidden=false
  $('path').textContent=p?.folder||''
 }
 for(const [key,a] of terms)a.box.hidden=key!==id||!live
 if(live)fit()
}
socket.onmessage=e=>{
 const m=JSON.parse(e.data)
 if(m.login){
  terms.get(m.id)?.term.dispose();terms.get(m.id)?.box.remove();terms.delete(m.id)
  $('home').click()
  notice(m.exitCode?'Sign-in ended. Checking profile status…':'Waiting for the provider to confirm this profile…')
  return
 }
 if(m.sessions){
  sessions=m.sessions
  if(m.conversation){
   const last=localStorage.getItem('activeChat')
   if(initialSync&&last&&sessions.some(s=>s.id===last)){
    initialSync=false;post('resume',{id:last});return
   }
   initialSync=false;restore(m.conversation)
  }
  listSessions()
  return
 }
 if(m.chat)return onChat(m)
 if(m.error)return notice(m.error)
 if(m.profiles){
 const added=adding&&m.profiles.length>profiles.length
 profiles=m.profiles
 if(added){workspace=false;select(null);return notice('Profile added. Choose Sign in on its card.')}
 render()
 }
 if(m.output)terms.get(m.id)?.term.write(m.output)
 if('exitCode'in m&&m.exitCode)notice('Terminal exited with code '+m.exitCode)
}
$('add').onclick=$('new').onclick=()=>select(null,true)
$('home').onclick=$('manage').onclick=$('back').onclick=()=>{workspace=false;select(null)}
$('work').onclick=()=>{workspace=true;select(null);scrollChat()}
document.querySelectorAll('[data-kind]').forEach(b=>b.onclick=()=>post('add',{kind:b.dataset.kind}))
$('start').onclick=()=>openTerminal(false)
function openTerminal(login){
 const old=terms.get(id);old?.term.dispose();old?.box.remove()
 const box=document.createElement('div');$('terms').append(box)
 const term=new Terminal({fontSize:14,fontFamily:'Menlo, monospace',cursorBlink:true,theme:{background:'#101215',foreground:'#eff2f5'},scrollback:6000})
 const fit=new FitAddon.FitAddon()
 term.loadAddon(fit);term.open(box)
 const key=id
 term.onData(data=>post('key',{id:key,data}))
 terms.set(id,{term,fit,box,login})
 post(login?'login':'start',{folder:$('folder').value,cols:90,rows:25})
 term.focus()
}
$('stop').onclick=()=>{if(confirm('End this terminal session?'))post('stop')}
function issue(data){post('prompt',{data});terms.get(id).term.focus()}
$('model').onclick=()=>issue('/model')
$('usage').onclick=()=>issue(current().kind==='codex'?'/status':'/usage')
$('send').onclick=()=>{if($('prompt').value.trim()){issue($('prompt').value);$('prompt').value=''}}
$('prompt').onkeydown=e=>{if(e.key==='Enter'&&!e.shiftKey&&!e.isComposing){e.preventDefault();$('send').click()}}
function el(tag,text,cls){
 const node=document.createElement(tag)
 node.textContent=text
 if(cls)node.className=cls
 return node
}
function date(ms){return new Date(ms).toLocaleString(undefined,{month:'short',day:'numeric',hour:'numeric',minute:'2-digit'})}
function capacityTone(left){return left<=15?'critical':left<=35?'warning':'ready'}
function profileStyle(node,a){
 node.dataset.provider=a.kind
 const q=a.quota||{}
 node.dataset.state=q.busy?'checking':({'Connected':'ready','Snapshot':'ready','Check failed':'critical','Limit reached':'critical','Awaiting response':'warning','Check login method':'warning'})[q.state]||'neutral'
}
function quotaRow(w){
 const row=el('div','','window')
 const expired=w.reset&&w.reset<=Date.now()
 row.dataset.state=expired?'neutral':capacityTone(w.left)
 const label=w.minutes===10080?'Weekly':w.minutes===300?'5 hours':w.minutes===0?'Spend limit':w.minutes?w.minutes+' min':'Limit'
 const line=el('div','','row')
 line.append(el('span',label),el('b',expired?'Update needed':w.left+'% left'))
 const bar=el('div','','track'),fill=el('div','',w.left<=15?'low':'')
 fill.style.width=(expired?0:w.left)+'%'
 bar.append(fill)
 row.append(line,bar,el('small',w.reset?(expired?'Reset passed · ':'Resets ')+date(w.reset):'Reset time unavailable'))
 return row
}
function loginRequired(a){return ['Sign in','Check login method'].includes(a.quota?.state)}
function dashboard(){
 if($('dashboard').hidden)return

 const sums=[['Signed in',profiles.filter(p=>['Connected','Snapshot','Awaiting response'].includes(p.quota?.state)).length+' / '+profiles.length],['Open terminals',profiles.filter(a=>a.active).length],['Prompts sent',profiles.reduce((n,a)=>n+a.prompts,0)]]
 $('summary').replaceChildren(...sums.map(([title,n])=>{
 const box=el('div','');box.append(el('small',title),el('b',n));return box
 }))
 $('refresh').textContent=profiles.some(a=>a.quota?.busy)?'Checking…':'↻　Refresh'
 $('cards').replaceChildren(...profiles.map(a=>{
 const q=a.quota||{},card=el('article',''),top=el('div','','identity')
 const info=el('div','')
 info.append(el('b',a.name),el('small',a.kind==='codex'?'OpenAI':'Anthropic'))
 top.append(el('i',a.kind==='codex'?'❯_':'✳',a.kind),info,el('span',q.busy?'Checking…':q.state||'Unchecked','badge'))
 profileStyle(card,a)
 card.append(top)
 if(a.loginMessage)card.append(el('small',a.loginMessage))
 if(q.windows?.length){
 card.append(...q.windows.map(quotaRow),el('small','Last reading · '+date(q.at)))
 }else{
 const blank=el('div','','blank')
 const login=['Sign in','Check login method'].includes(q.state)
 blank.append(el('b',login?'Connect your subscription':'No reading yet'),el('p',login?(a.kind==='codex'?'Continue with ChatGPT in your browser.':'Continue with your Claude subscription.'):q.state==='Check failed'?'Refresh to retry, or check usage in the terminal.':a.kind==='claude'?'Claude reports limits after a response on supported plans.':'Check your subscription in the terminal.'))
 card.append(blank)
 }
 const bottom=el('div','','row bottom'),btn=el('button',a.active?'Resume →':['Sign in','Check login method'].includes(q.state)?'Sign in →':'Use account →','primary')
 btn.onclick=()=>{
  select(a.id)
  if(!a.active&&loginRequired(a))openTerminal(true)
 }
 btn.disabled=!a.active&&loginRequired(a)&&profiles.some(p=>p.quota?.state==='Signing in')
 bottom.append(el('small',a.prompts+' prompts'),btn)
 card.append(bottom)
 return card
 }))
 if(!profiles.length)$('cards').append(el('article','Add your first Codex or Claude account to get started.'))
}
$('refresh').onclick=()=>{post('refresh');dashboard()}
setInterval(()=>{dashboard();if(!$('workspace').hidden)routing()},30000)
let busy=false,reply
function balances(){
 const now=Date.now()
 $('balances').replaceChildren(...profiles.map(a=>{
  const q=a.quota||{}
  const rows=(q.windows||[]).map(w=>{
   const label=w.minutes===300?'5h':w.minutes===10080?'7d':w.minutes===0?'Spend':w.minutes?w.minutes+'m':'Limit'
   return label+' '+(w.reset&&w.reset<=now?'expired':w.left+'% left')
  })
  const status=q.state==='Check failed'?'Check failed':rows.join(' · ')||(q.state==='Sign in'?'Sign in':q.state==='Limit reached'?'Limit reached':q.busy?'Checking…':'No quota data')
  const b=el('button','')
  profileStyle(b,a)
  b.dataset.profile=a.id
  b.append(el('b',a.name),el('small',q.state==='Awaiting response'?'Signed in · Usage pending':status))
  const live=(q.windows||[]).filter(w=>!w.reset||w.reset>now)
  if(live.length){
   const meter=el('span','','capacity')
   const left=Math.min(...live.map(w=>w.left))
   meter.dataset.state=capacityTone(left)
   meter.style.setProperty('--left',left+'%')
   b.append(meter)
  }
  b.title=(q.at?'Last reading '+date(q.at)+' · ':'')+'Open account usage and reset times'
  b.onclick=()=>$('home').click()
  return b
 }))
}
function routing(){
 balances()
 if(busy)return
 const team=route(profiles,$('mode').value)
 for(const b of $('balances').children){
  const rank=team.findIndex(a=>a.id===b.dataset.profile)
  if(rank>=0)b.dataset.role=rank?'Reviewer':'Builder'
 }
 $('build').disabled=!team.length
 $('route').textContent=team.map(p=>p.name).join(' → ')||($('mode').value==='team'?'Two available accounts needed':'No available account')
 $('hint').textContent=team.length?(team.length===2?'Builder → read-only reviewer':'Builder · can edit this folder'):'Open Usage to connect a subscription.'
 return team
}
$('mode').onchange=routing
function bubble(name,text,cls=''){
 const box=el('div','',cls),body=el('div',text)
 box.append(el('b',name),body)
 $('welcome').hidden=$('starters').hidden=true
 $('thread').hidden=false
 $('thread').append(box)
 scrollChat()
 return body
}
function pending(value){
 busy=value;listSessions()
 for(const k of ['mode','clear','message'])$(k).disabled=value
 $('build').textContent=value?'Stop':'Send ↑'
 if(value)$('hint').textContent='Task running…'
 else routing()
}
function onChat(m){
 if(m.chat==='rejected'){pending(false);notice(m.text)}
 if(m.chat==='start'){
  session=m.session;localStorage.setItem('activeChat',session);localStorage.setItem('project',m.cwd)
  $('change').textContent='New project';listSessions();render()
  $('project').value=m.cwd;$('project').disabled=true
  bubble('You',m.data,'mine');$('message').value=''
 }
 if(m.chat==='agent'){
  $('route').textContent=m.name+' · '+m.role
  reply=bubble(m.name+' · '+m.role,'Starting…')
 }
 if(['progress','answer','failed'].includes(m.chat)&&reply){
  reply.textContent=m.text
  scrollChat()
 }
 if(m.chat==='done'){pending(false);post('refresh');$('message').focus()}
}
function scrollChat(){requestAnimationFrame(()=>{$('conversation').scrollTop=$('conversation').scrollHeight})}
function listSessions(){
 $('recent').replaceChildren(...sessions.map(s=>{
  const btn=el('button',s.title,s.id===session?'selected':'')
  btn.title=s.cwd;btn.disabled=busy
  btn.onclick=()=>post('resume',{id:s.id})
  return btn
 }))
 if(!sessions.length)$('recent').append(el('small','No chats yet'))
 const dirs=new Set(sessions.map(s=>s.cwd))
 $('folders').replaceChildren(...[...dirs].map(folder=>new Option(folder,folder)))
}
let changing=false
function restore(chat){
 session=chat.id
 if(chat.cwd)localStorage.setItem('activeChat',session)
 else localStorage.removeItem('activeChat')
 $('thread').replaceChildren();$('thread').hidden=true
 $('welcome').hidden=$('starters').hidden=false
 $('message').value=''
 $('project').disabled=!!chat.cwd
 $('project').value=chat.cwd||localStorage.getItem('project')||profiles[0]?.folder||''
 $('change').textContent=chat.cwd?'New project':'Change'
 if(chat.mode)$('mode').value=chat.mode
 for(const m of chat.messages)bubble(m.name,m.text,m.name==='You'?'mine':'')
 $('work').click()
 if(changing){changing=false;$('project').focus();$('project').select()}
}
$('clear').onclick=()=>post('clear')
$('change').onclick=()=>{
 if(busy)return
 if($('project').disabled){changing=true;post('clear')}
 else{$('project').focus();$('project').select()}
}
$('project').onchange=()=>{if($('project').value.trim())localStorage.setItem('project',$('project').value.trim())}
const starters=['Build a responsive website for ','Explore this repository and explain the architecture and how to run it.','Find and fix this bug: ']
document.querySelectorAll('#starters button').forEach((btn,i)=>btn.onclick=()=>{$('message').value=starters[i];$('message').focus()})
$('build').onclick=()=>{
 if(busy)return post('cancel')
 const team=routing()
 if(!team.length||!$('message').value.trim())return
 if(!/^(~?\/|[A-Za-z]:[\\/])/.test($('project').value.trim())){
  notice('Paste an absolute folder path, such as ~/Projects/my-app.')
  $('project').focus()
  return
 }
 post('build',{mode:$('mode').value,ids:team.map(p=>p.id).join(),folder:$('project').value.trim(),data:$('message').value})
 pending(true)
}
$('message').onkeydown=e=>{
 if(e.key==='Enter'&&!e.shiftKey&&!e.isComposing){e.preventDefault();$('build').click()}
}
