const assert=require('node:assert/strict');
const fs=require('node:fs'),cp=require('node:child_process'),os=require('node:os'),path=require('node:path'),crypto=require('node:crypto');
const page='https://raul-2000.github.io/ledger-and-journal/cloud.html';
const local=fs.readFileSync('cloud.html','utf8');
const config=local.match(/\}\)\("(https:\/\/[a-z0-9]+\.supabase\.co)","(sb_publishable_[A-Za-z0-9_-]+)"\);/);
assert(config,'Expected public Supabase configuration');
const [,api,key]=config;
const delay=ms=>new Promise(r=>setTimeout(r,ms));
async function check(){
 const response=await fetch(page,{redirect:'error',signal:AbortSignal.timeout(20000)});
 assert.equal(response.status,200,'Live page unavailable');
 const actual=await response.text();
 assert.equal(crypto.createHash('sha256').update(actual).digest('hex'),crypto.createHash('sha256').update(local).digest('hex'),'Live page differs from audited commit');
 console.log('Live HTTPS page matches audited source.');
 const headers={apikey:key};
 for(const table of ['ledgers','ledger_members','ledger_contents','direct_messages','ledger_messages','profiles','profile_details','profile_visibility','account_preferences','chat_identity_keys','contacts','hidden_direct_chats','ledger_access_requests','ledger_invites','ledger_audit']){
  const r=await fetch(api+'/rest/v1/'+table+'?select=*&limit=1',{headers,signal:AbortSignal.timeout(12000)});
  assert([401,403].includes(r.status)||(r.status===200&&(await r.json()).length===0),'Anonymous read was not denied for '+table+' (HTTP '+r.status+')');
 }
 console.log('Anonymous read denied or empty for all 15 application tables.');
 for(const [fn,body] of [['read_profile_card',{target:'00000000-0000-4000-8000-000000000001'}],['find_username',{handle:'auditnonexistent'}],['hidden_chat_peers',{}]]){
  const r=await fetch(api+'/rest/v1/rpc/'+fn,{method:'POST',headers:{...headers,'Content-Type':'application/json'},body:JSON.stringify(body),signal:AbortSignal.timeout(12000)});
  assert([401,403,404].includes(r.status),'Anonymous RPC not denied: '+fn+' (HTTP '+r.status+')');
 }
 console.log('Anonymous profile and conversation RPC access denied.');
 const dir=fs.mkdtempSync(path.join(os.tmpdir(),'lj-live-'));
 const proc=cp.spawn(process.env.CHROME_BIN||'google-chrome',['--headless','--no-sandbox','--disable-gpu','--no-first-run','--disable-extensions','--remote-debugging-port=0','--user-data-dir='+dir,page],{stdio:'ignore'});
 let socket;
 try{
  let port;for(let i=0;i<250;i++){try{port=Number(fs.readFileSync(path.join(dir,'DevToolsActivePort'),'utf8').split('\n')[0]);if(port)break}catch{}await delay(100)}
  assert(port,'Chrome did not start');
  let target;for(let i=0;i<150;i++){const items=await(await fetch('http://127.0.0.1:'+port+'/json/list')).json();target=items.find(t=>t.type==='page'&&t.url===page);if(target)break;await delay(100)}
  assert(target,'Live page did not load in browser');
  socket=new WebSocket(target.webSocketDebuggerUrl);await new Promise((resolve,reject)=>{socket.addEventListener('open',resolve,{once:true});socket.addEventListener('error',reject,{once:true})});
  let id=0;const call=(method,params)=>new Promise((resolve,reject)=>{const n=++id;const handler=e=>{const m=JSON.parse(e.data);if(m.id!==n)return;socket.removeEventListener('message',handler);m.error?reject(Error(m.error.message)):resolve(m.result)};socket.addEventListener('message',handler);socket.send(JSON.stringify({id:n,method,params}))});
  const evalValue=async expression=>(await call('Runtime.evaluate',{expression,returnByValue:true})).result.value;
  let state;for(let i=0;i<150;i++){state=await evalValue("({ready:document.readyState,secure:isSecureContext,account:document.getElementById('cloud-account')?.hidden,shell:document.querySelector('.shell')?.hidden,login:!!document.getElementById('cloud-login'),storage:localStorage.length+sessionStorage.length})");if(state?.ready==='complete'&&state.login)break;await delay(100)}
  assert(state?.secure&&state.account&&state.shell&&state.login&&state.storage===0,'Unexpected unauthenticated browser state');
  await evalValue("document.getElementById('cloud-register').click();true");
  assert(await evalValue("!document.getElementById('cloud-signup').hidden"),'Registration view did not open');
  await evalValue("document.getElementById('cloud-signin-tab').click();true");
  assert(await evalValue("!document.getElementById('cloud-login').hidden"),'Login view did not open');
  console.log('Live Chrome: secure context, account and records hidden, empty browser storage, register/login navigation passed.');
 }finally{socket?.close();proc.kill();await delay(300);fs.rmSync(dir,{recursive:true,force:true})}
}
check().catch(e=>{console.error(e.message);process.exitCode=1});
