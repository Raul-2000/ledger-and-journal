const fs = require('node:fs');
const vm = require('node:vm');
const crypto = require('node:crypto');
const assert = require('node:assert/strict');
const cp = require('node:child_process');
const os = require('node:os');
const path = require('node:path');
const src = fs.readFileSync('cloud.html', 'utf8');
const scripts = Array.from(src.matchAll(/<script>([\s\S]*?)<\/script>/g),m=>m[1]);
assert.equal(scripts.length,3);
for(const script of scripts){new vm.Script(script);assert(src.includes("'sha256-"+crypto.createHash('sha256').update(script).digest('base64')+"'"));}
assert(!/localStorage\.|sessionStorage\.|sb_secret_/.test(src));
console.log('JavaScript syntax, CSP and memory-only checks passed.');
const pre=String.raw`
window.testCalls=[];
window.testRows=[];
window.testLedger='10000000-0000-4000-8000-000000000101';
window.testOwner='10000000-0000-4000-8000-000000000102';
window.testViewer='10000000-0000-4000-8000-000000000103';
window.testMessage='10000000-0000-4000-8000-000000000104';
window.testContent={version:2,records:[],notes:[]};
window.testRevision=1;
window.fetch=async (url,o={})=>{
 const u=new URL(url);let p=u.pathname, method=o.method||'GET',body=typeof o.body==='string'?JSON.parse(o.body):o.body;
 window.testCalls.push({p,method,body});
 const res=(v,status=200)=>new Response(v===null?null:JSON.stringify(v),{status,headers:{'Content-Type':'application/json'}});
 if(p==='/auth/v1/token')return res({access_token:'test-token',refresh_token:'test-refresh',expires_in:3600,user:{id:window.testOwner,email:'test@example.invalid'}});
 if(p==='/auth/v1/logout')return res(null,204);
 if(p==='/rest/v1/ledgers')return res([{id:window.testLedger,name:'Test ledger',owner_id:window.testOwner}]);
 if(p==='/rest/v1/ledger_members')return res([{ledger_id:window.testLedger,user_id:window.testViewer,access_level:'viewer'}]);
 if(p==='/rest/v1/ledger_contents'){
  if(method==='PATCH'){window.testContent=body.content;window.testRevision=body.revision;}
  return res([{content:window.testContent,revision:window.testRevision}]);
 }
 if(p==='/rest/v1/ledger_messages'){
  if(method==='POST'){window.testRows.push({...body,id:window.testMessage,sender_id:window.testOwner,created_at:'2026-11-28T10:00:00Z'});return res(window.testRows,201)}
  return res(window.testRows);
 }
 if(p.startsWith('/rest/v1/'))return res([]);
 throw Error('Unexpected mocked API call: '+p);
};
window.confirm=()=>true;
`;
const post=String.raw`
(async()=>{
 const $=id=>document.getElementById(id), check=(v,m)=>{if(!v)throw Error(m)}, wait=async(fn)=>{for(let i=0;i<100;i++){if(fn())return;await new Promise(r=>setTimeout(r,30))}throw Error('Timeout: '+$('cloud-status').textContent)};
 try{
  check(document.querySelector('.shell').hidden,'Ledger visible before authentication');
  $('cloud-email').value='test@example.invalid';$('cloud-password').value='TestPassword123!';
  $('cloud-login').dispatchEvent(new Event('submit',{cancelable:true}));
  await wait(()=>$('cloud-ledger-list').options.length===2);
  $('cloud-ledger-list').value=window.testLedger;$('cloud-open').click();
  await wait(()=>$('cloud-peer').options.length===2);
  check(!document.querySelector('.shell').hidden,'Ledger not visible');
  $('add').click();$('f-month').value='2026-11';$('f-day').value='28';$('f-payee').value='Synthetic test';$('f-method').value='Cash';$('f-amount').value='100';$('payment-form').dispatchEvent(new Event('submit',{cancelable:true}));
  check(!$('cloud-save').disabled,'Payment not marked dirty');
  $('cloud-save').click();await wait(()=>window.testRevision===2&&$('cloud-save').disabled);
  check(window.testContent.records[0].amount===100,'Payment not saved');
  $('cloud-peer').value=window.testViewer;$('cloud-generate-key').click();$('cloud-message').value='private synthetic text';$('cloud-send').click();
  await wait(()=>window.testRows.length===1&&$('cloud-messages').textContent.includes('private synthetic text'));
  check(window.testRows[0].body.startsWith('lj-e2ee-v1.'),'Encrypted envelope missing');
  check(!JSON.stringify(window.testRows).includes('private synthetic text'),'Plaintext uploaded');
  check(!JSON.stringify(window.testCalls).includes($('cloud-key').value),'Conversation key uploaded');
  $('cloud-key').value='0'.repeat(64);$('cloud-inbox').click();
  await wait(()=>$('cloud-messages').textContent.includes('Encrypted message'));
  check(!$('cloud-messages').textContent.includes('private synthetic text'),'Wrong key revealed message');
  $('cloud-logout').click();await wait(()=>$('cloud-account').hidden);
  check(document.querySelector('.shell').hidden,'Ledger visible after logout');
  check(!$('cloud-key').value&&!$('cloud-messages').textContent&&!$('ledger').textContent.includes('Synthetic test'),'Logout left private content');
  document.body.setAttribute('data-smoke','PASS');
 }catch(e){document.body.setAttribute('data-smoke','FAIL');document.body.setAttribute('data-error',e.message);console.error(e)}
})();
`;
const hash=x=>"'sha256-"+crypto.createHash('sha256').update(x).digest('base64')+"'";
let html=src.replace(/script-src ([^;]+);/,(_,v)=>'script-src '+v+' '+hash(pre)+' '+hash(post)+';');
html=html.replace('<script>','<script>'+pre+'</script><script>').replace('</body>','<script>'+post+'</script></body>');
const dir=fs.mkdtempSync(path.join(os.tmpdir(),'ledger-smoke-'));
const page=path.join(dir,'test.html');
fs.writeFileSync(page,html);
try{
 const chrome=process.env.CHROME_BIN||'google-chrome';
 const dom=cp.execFileSync(chrome,['--headless','--no-sandbox','--disable-gpu','--disable-background-networking','--disable-extensions','--no-first-run','--user-data-dir='+path.join(dir,'chrome'),'--virtual-time-budget=15000','--dump-dom','file://'+page],{encoding:'utf8',timeout:60000,maxBuffer:8*1024*1024,stdio:['ignore','pipe','pipe']});
 assert(dom.includes('data-smoke="PASS"'),dom.match(/data-error="([^"]*)"/)?.[1]||'Browser smoke test did not complete');
 console.log('Browser smoke: mocked authentication, payment save, encrypted messaging, wrong-key rejection and logout passed.');
}finally{fs.rmSync(dir,{recursive:true,force:true})}
