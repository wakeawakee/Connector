// Credential-free state machine. Never persist CLI authentication output.
export function classifyClaude(auth){
 if(auth?.loggedIn===false)return 'Sign in'
 if(auth?.loggedIn!==true)return 'Check failed'
 if(auth.authMethod!=='claude.ai')return 'Check login method'
 return 'Awaiting response'
}
export function classifyCodex(account){
 if(account===null)return 'Sign in'
 if(!account?.type)return 'Check failed'
 return account.type==='chatgpt'?'Connected':'Check login method'
}
export function verified(state){
 return ['Connected','Snapshot','Awaiting response'].includes(state)
}
// A quota probe started before OAuth returned may complete afterwards.
// Only a fresh post-login probe can settle verification.
export function loginTracker(){
 let active=null
 const generations=new Map()
 const outcomes=new Map()
 const epoch=id=>generations.get(id)||0
 function invalidate(id){generations.set(id,epoch(id)+1)}
 return {
  epoch,
  active:id=>active===id,
  begin(id){
   if(active!==null)throw Error('Finish the current sign-in first.')
   active=id;invalidate(id);outcomes.set(id,'Waiting for provider')
  },
  finish(id,code){
   if(active!==id)return
   active=null;invalidate(id)
   outcomes.set(id,code===0?'Verifying subscription':'Login did not complete')
  },
  accept(id,version,state){
   if(active===id||epoch(id)!==version)return false
   if(outcomes.has(id)){
    if(verified(state))outcomes.delete(id)
    else if(state==='Sign in')outcomes.set(id,'Profile still signed out. Retry here and finish the browser callback.')
    else outcomes.set(id,'Unable to verify subscription. Refresh before retrying.')
   }
   return true
  },
  message:id=>outcomes.get(id)
 }
}
