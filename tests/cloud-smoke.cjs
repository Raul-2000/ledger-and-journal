const fs = require('node:fs');
const vm = require('node:vm');
const crypto = require('node:crypto');
const assert = require('node:assert/strict');
const cp = require('node:child_process');
const os = require('node:os');
const path = require('node:path');
const http = require('node:http');
const src = fs.readFileSync('cloud.html', 'utf8');
const scripts = Array.from(src.matchAll(/<script>([\s\S]*?)<\/script>/g),m=>m[1]);
assert.equal(scripts.length,3);
for(const script of scripts){new vm.Script(script);assert(src.includes("'sha256-"+crypto.createHash('sha256').update(script).digest('base64')+"'"));}
assert(!/sb_secret_/.test(src));assert(src.includes('lj-cloud-session-v1:'));assert(src.includes('lj-cloud-device-keys-v1'));
const offline=fs.readFileSync('index.html','utf8');assert(offline.includes('href="https://raul-2000.github.io/ledger-and-journal/cloud.html"'));assert(offline.includes("connect-src 'none'"));
console.log('JavaScript syntax, CSP and session storage checks passed.');
const pre=String.raw`
window.testCalls=[];window.testReloading=sessionStorage.getItem('lj-smoke-reload')==='yes';
window.testRows=[];window.testDirect=[];window.testProfile=null;window.testDetails=null;window.testPrefs=null;window.testContacts=[];window.testPrivacy=[];window.testDeletion=[];window.testHiddenChats=[];window.testPosts=[];window.testLikes=[];window.testComments=[];window.testMedia=new Map();window.testPostSeq=0;
window.testLedger='10000000-0000-4000-8000-000000000101';
window.testOwner='10000000-0000-4000-8000-000000000102';
window.testViewer='10000000-0000-4000-8000-000000000103';window.testStranger='10000000-0000-4000-8000-000000000177';
window.testMessage='10000000-0000-4000-8000-000000000104';
window.testContent={version:2,records:[],notes:[]};
window.testRevision=1;window.testConflict=false;window.testShare=null;window.testIdentity=null;window.testPeerPair=null;
window.fetch=async (url,o={})=>{
 const u=new URL(url);let p=u.pathname, method=o.method||'GET',body=typeof o.body==='string'?JSON.parse(o.body):o.body;
 window.testCalls.push({p,method,body});
 const res=(v,status=200)=>new Response(v===null?null:JSON.stringify(v),{status,headers:{'Content-Type':'application/json'}});
 if(p==='/auth/v1/recover'){window.testRecoveryRequest={body,redirect:u.searchParams.get('redirect_to')};return res(null,204)}
 if(p==='/auth/v1/verify'){window.testVerified=body;return res({access_token:'test-recovery-token'})}
 if(p==='/auth/v1/user'){if(o.headers.Authorization!=='Bearer test-recovery-token')return res({error_code:'bad_jwt'},401);if(method==='PUT')window.testNewPassword=body.password;return res({id:window.testOwner,email:'test@example.invalid'})}
 if(p==='/auth/v1/token')return res({access_token:'test-token',refresh_token:'test-refresh',expires_in:3600,user:{id:window.testOwner,email:'test@example.invalid'}});
 if(p==='/auth/v1/logout')return res(null,204);
 if(p==='/rest/v1/chat_identity_keys'){
  if(method==='POST'){window.testIdentity={user_id:window.testOwner,...body};return res([window.testIdentity],201)}
  return res(window.testIdentity?[window.testIdentity]:[]);
 }
 if(p==='/rest/v1/rpc/chat_peer_key'){
  if(!window.testPeerPair)window.testPeerPair=await crypto.subtle.generateKey({name:'ECDH',namedCurve:'P-256'},true,['deriveBits']);
  let j=await crypto.subtle.exportKey('jwk',window.testPeerPair.publicKey);return res({kty:j.kty,crv:j.crv,x:j.x,y:j.y});
 }
 if(p.startsWith('/storage/v1/object/')){
  const path=p.replace('/storage/v1/object/authenticated/','').replace('/storage/v1/object/','');
  if(path.startsWith('post-media/')){
   if(method==='POST'){window.testMedia.set(path,body);return res({Key:path},201)}
   if(method==='GET'){const v=window.testMedia.get(path);return v?new Response(v):res(null,404)}
  }
  if(path==='post-media'&&method==='DELETE'){for(const prefix of body.prefixes)window.testMedia.delete('post-media/'+prefix);return res([])}
 }
 if(p==='/rest/v1/social_posts'){
  const id=u.searchParams.get('id')?.slice(3);
  if(method==='POST'){const item={...body,id:'10000000-0000-4000-8000-'+String(200+ ++window.testPostSeq).padStart(12,'0'),author_id:window.testOwner,published:false,created_at:new Date(Date.now()+window.testPostSeq*1000).toISOString()};window.testPosts.unshift(item);return res([item],201)}
  if(method==='PATCH'){const row=window.testPosts.find(x=>x.id===id);if(!row)return res([]);Object.assign(row,body);return res([row])}
  if(method==='DELETE'){const row=window.testPosts.find(x=>x.id===id);window.testPosts=window.testPosts.filter(x=>x.id!==id);return res(row?[row]:[])}
  return res(window.testPosts.filter(x=>(!id||x.id===id)&&(!u.searchParams.has('author_id')||x.author_id===window.testOwner)&&(!u.searchParams.has('published')||x.published)).slice(Number(u.searchParams.get('offset')||0),Number(u.searchParams.get('offset')||0)+Number(u.searchParams.get('limit')||100)));
 }
 if(p==='/rest/v1/rpc/post_author_cards')return res(window.testPosts.filter(x=>body.targets.includes(x.id)).map(x=>x.author_id===window.testStranger?{user_id:x.author_id,username:'publicauthor',display_name:'Public Author',avatar:null}:{user_id:x.author_id,username:'testaccount',display_name:'Test Account'}));
 if(p==='/rest/v1/rpc/social_post_counts')return res(body.targets.map(id=>({post_id:id,likes:window.testLikes.filter(x=>x===id).length,comments:window.testComments.filter(x=>x.post_id===id).length,liked:window.testLikes.includes(id)})));
 if(p==='/rest/v1/social_likes'){if(method==='POST')window.testLikes.push(body.post_id);if(method==='DELETE')window.testLikes=window.testLikes.filter(x=>x!==u.searchParams.get('post_id').slice(3));return res([])}
 if(p==='/rest/v1/social_comments'){if(method==='POST'){window.testComments.push({...body,id:'10000000-0000-4000-8000-000000000390',author_id:window.testOwner,created_at:new Date().toISOString()});return res([])}return res(window.testComments.filter(x=>x.post_id===u.searchParams.get('post_id').slice(3)))}
 if(p==='/rest/v1/rpc/post_comment_names')return res([{user_id:window.testOwner,display_name:'Test Account'}]);
 if(p==='/rest/v1/rpc/can_share_post')return res(true);
 if(p==='/rest/v1/profile_visibility')return res(window.testPrivacy);
 if(p==='/rest/v1/rpc/save_profile_privacy'){window.testPrivacy=body.rules;return res(body.rules.length);}
 if(p==='/rest/v1/rpc/read_profile_card'&&body.target===window.testStranger)return new Response('null',{status:200,headers:{'Content-Type':'application/json'}});
 if(p==='/rest/v1/rpc/read_profile_card')return res({user_id:window.testViewer,username:'testfriend',display_name:'Test Friend',designation:'Test Engineer',bio:'Contact bio'});
 if(p==='/rest/v1/rpc/read_contact_cards')return res([{user_id:window.testViewer,designation:'Test Engineer',bio:'Contact bio'}]);
 if(p==='/rest/v1/rpc/manage_chat_message'){
  const list=body.kind==='direct'?window.testDirect:window.testRows;const n=list.findIndex(m=>m.id===body.message_id);
  if(n<0)return res(0);if(body.everyone)list.splice(n,1);else list[n].hiddenForMe=true;
  window.testDeletion.push(body);return res(1);
 }
 if(p==='/rest/v1/rpc/hidden_chat_peers')return res(window.testHiddenChats.filter(peer=>!window.testDirect.some(m=>!m.hiddenForMe&&m.body.startsWith('lj-e2ee-v2.')&&(m.sender_id===peer||m.recipient_id===peer))).map(peer_id=>({peer_id})));
 if(p==='/rest/v1/hidden_direct_chats'&&method==='DELETE'){window.testHiddenChats=[];return res([]);}
 if(p==='/rest/v1/rpc/delete_direct_chat'){window.testHiddenChats=[body.peer];let n=0;for(const m of window.testDirect)if(!m.hiddenForMe){m.hiddenForMe=true;n++}return res(n);}
 if(p==='/rest/v1/rpc/clear_chat_history'){
  const list=body.kind==='direct'?window.testDirect:window.testRows;let n=0;for(const m of list)if(!m.hiddenForMe){m.hiddenForMe=true;n++;}
  window.testDeletion.push(body);return res(n);
 }
 if(p==='/rest/v1/profile_details'){
  if(method==='POST'||method==='PATCH'){window.testDetails={...window.testDetails,user_id:window.testOwner,...body};return res([window.testDetails]);}
  if(u.searchParams.get('user_id')?.startsWith('in.'))return res([{user_id:window.testViewer,designation:'Test Engineer',bio:'Contact bio'}]);
  return res(window.testDetails?[window.testDetails]:[]);
 }
 if(p==='/rest/v1/account_preferences'){
  if(method==='POST'||method==='PATCH'){window.testPrefs={user_id:window.testOwner,theme:'system',background:'none',background_image:null,date_of_birth:null,...window.testPrefs,...body};return res([window.testPrefs]);}
  return res(window.testPrefs?[window.testPrefs]:[]);
 }
 if(p==='/rest/v1/profiles'){
  if(method==='POST'||method==='PATCH'){window.testProfile={user_id:window.testOwner,...body};return res([window.testProfile]);}
  if(u.searchParams.get('user_id')?.startsWith('in.'))return res([{user_id:window.testViewer,username:'testfriend',display_name:'Test Friend'}]);
  return res(window.testProfile?[window.testProfile]:[]);
 }
 if(p==='/rest/v1/rpc/find_username')return res([{user_id:window.testViewer,username:'testfriend',display_name:'Test Friend'}]);
 if(p==='/rest/v1/contacts'){
  if(method==='POST')window.testContacts.push({id:body.recipient_id===window.testStranger?'10000000-0000-4000-8000-000000000178':'10000000-0000-4000-8000-000000000105',sender_id:window.testOwner,recipient_id:body.recipient_id,status:'pending'});
  if(u.searchParams.has('or')&&u.searchParams.get('or').includes(window.testStranger))return res(window.testContacts.filter(x=>x.recipient_id===window.testStranger));
  return res(window.testContacts);
 }
 if(p==='/rest/v1/rpc/share_ledger_with_contact'){
  window.testShare=body;const id='10000000-0000-4000-8000-000000000198';
  window.testDirect.push({id,sender_id:window.testOwner,recipient_id:body.target_contact,body:body.encrypted_message,attachment_name:null,created_at:'2026-11-28T10:03:00Z'});
  return res(id);
 }
 if(p==='/rest/v1/direct_messages'){
  if(method==='POST'){window.testDirect.push({...body,id:window.testMessage,sender_id:window.testOwner,created_at:'2026-11-28T10:00:00Z'});return res(window.testDirect,201)}
  return res(window.testDirect.filter(m=>!m.hiddenForMe));
 }
 if(p==='/rest/v1/ledgers')return res([{id:window.testLedger,name:'Test ledger',owner_id:window.testOwner}]);
 if(p==='/rest/v1/ledger_members')return res([{ledger_id:window.testLedger,user_id:window.testViewer,access_level:'viewer'}]);
 if(p==='/rest/v1/ledger_contents'){
  if(method==='PATCH'){if(window.testConflict)return res([]);window.testContent=body.content;window.testRevision=body.revision;}
  return res([{content:window.testContent,revision:window.testRevision}]);
 }
 if(p==='/rest/v1/ledger_messages'){
  if(method==='POST'){window.testRows.push({...body,id:window.testMessage,sender_id:window.testOwner,created_at:'2026-11-28T10:00:00Z'});return res(window.testRows,201)}
  return res(window.testRows.filter(m=>!m.hiddenForMe));
 }
 if(p.startsWith('/rest/v1/'))return res([]);
 throw Error('Unexpected mocked API call: '+p);
};
window.confirm=()=>true;
`;
const post=String.raw`
(async()=>{
 const $=id=>document.getElementById(id), check=(v,m)=>{if(!v)throw Error(m)}, wait=async(fn)=>{for(let i=0;i<300;i++){if(fn())return;await new Promise(r=>setTimeout(r,30))}throw Error('Timeout: '+$('cloud-status').textContent)};
 try{
  if(window.testReloading){
   check(!!localStorage.getItem('lj-cloud-session-v1:dwclnbxglwtmzxvllboq'),'Session token absent immediately after reload');
   try{await wait(()=>!$('cloud-account').hidden&&$('cloud-status').textContent.includes('workspace is ready'))}catch(e){throw Error('Restore diagnostics: '+JSON.stringify({saved:!!localStorage.getItem('lj-cloud-session-v1:dwclnbxglwtmzxvllboq'),auth:document.body.dataset.auth,feedback:$('auth-feedback').textContent,calls:window.testCalls.map(c=>c.p),url:location.pathname+location.search+location.hash}))}
   check(window.testCalls.some(c=>c.p==='/auth/v1/token'&&c.body.refresh_token==='test-refresh'),'No refresh-token restoration');
   check(!window.testCalls.some(c=>c.p==='/auth/v1/token'&&c.body.password),'Password sent during reload');
   const stored=JSON.parse(localStorage.getItem('lj-cloud-session-v1:dwclnbxglwtmzxvllboq'));
   check(stored.uid===window.testOwner&&!stored.password&&!!stored.refresh,'Incorrect stored session');
   const saved=await new Promise((resolve,reject)=>{const r=indexedDB.open('lj-cloud-device-keys-v1',1);r.onerror=()=>reject(r.error);r.onsuccess=()=>{const db=r.result,tx=db.transaction('keys','readonly'),q=tx.objectStore('keys').get(stored.sid);q.onsuccess=()=>resolve(q.result);tx.oncomplete=()=>db.close()}});
   check(saved?.key instanceof CryptoKey&&!saved.key.extractable&&saved.uid===stored.uid,'Persistent device chat key missing');
   window.testMobileReady=true;await wait(()=>window.testMobileDone);
   await new Promise(r=>setTimeout(r,150));
   $('app-menu-logout').click();await wait(()=>$('cloud-account').hidden);
   check(!localStorage.getItem('lj-cloud-session-v1:dwclnbxglwtmzxvllboq'),'Signout left refresh token');
   sessionStorage.removeItem('lj-smoke-reload');document.body.setAttribute('data-smoke','PASS');return;
  }
  check(document.querySelector('.shell').hidden,'Ledger visible before authentication');
  await wait(()=>$('cloud-reset-form').hidden===false);
  check(!$('auth-shell').hidden&&$('cloud-account').hidden&&!location.hash&&!location.search,'Recovery screen or URL cleanup failed');
  if(window.testVerified)check(window.testVerified.type==='recovery'&&window.testVerified.token_hash==='test-hash','Token hash verification incorrect');
  $('cloud-new-password').value='NewPassword123!';$('cloud-new-confirm').value='WrongPassword123!';$('cloud-reset-form').dispatchEvent(new Event('submit',{cancelable:true}));
  await wait(()=>$('auth-feedback').textContent.includes('Passwords do not match'));check(!window.testNewPassword,'Mismatched password accepted');
  $('cloud-new-confirm').value='NewPassword123!';$('cloud-reset-form').dispatchEvent(new Event('submit',{cancelable:true}));await wait(()=>$('auth-feedback').textContent.includes('Password changed successfully'));
  check(window.testNewPassword==='NewPassword123!'&&!$('cloud-login').hidden&&$('cloud-account').hidden,'Recovery update or sign-in return failed');
  $('cloud-recover').click();check(!$('cloud-forgot-form').hidden,'Forgot password form not available');
  $('cloud-recover-email').value='test@example.invalid';$('cloud-forgot-form').dispatchEvent(new Event('submit',{cancelable:true}));await wait(()=>$('auth-feedback').textContent.includes('reset link has been requested'));
  check(window.testRecoveryRequest.body.email==='test@example.invalid'&&window.testRecoveryRequest.redirect==='https://raul-2000.github.io/ledger-and-journal/cloud.html','Reset request or redirect failed');
  $('cloud-recover-back').click();check(!$('cloud-login').hidden,'Back to sign in failed');
  const toggle=document.querySelector('[data-password=cloud-password]');toggle.click();check($('cloud-password').type==='text','Show password failed');toggle.click();check($('cloud-password').type==='password','Hide password failed');
  $('cloud-email').value='test@example.invalid';$('cloud-password').value='TestPassword123!';
  $('cloud-login').dispatchEvent(new Event('submit',{cancelable:true}));
  await wait(()=>$('cloud-status').textContent.includes('workspace is ready'));
  check($('app-username').value===''&&$('app-username').placeholder==='Enter username','New account username not blank');
  check(!document.querySelector('.top #period-top')&&!document.querySelector('.top #app-sync-state'),'Ledger details remain in global header');
  $('app-recent').querySelector('button').click();
  await wait(()=>$('cloud-peer').options.length===2&&$('cloud-messages').textContent.includes('No messages'));
  check(!document.querySelector('.shell').hidden,'Ledger not visible');
  document.querySelector('[data-ledger-tab=payments]').click();$('add').click();$('f-month').value='2026-11';$('f-day').value='28';$('f-payee').value='Synthetic test';$('f-method').value='Cash';$('f-amount').value='100';$('payment-form').dispatchEvent(new Event('submit',{cancelable:true}));
  check(!$('cloud-save').disabled,'Payment not marked dirty');
  await wait(()=>window.testRevision===2&&$('app-sync-state').dataset.state==='saved');
  check(window.testContent.records[0].amount===100,'Payment not automatically saved');
  $('app-home-link').click();check(!$('page-home').hidden,'Brand does not navigate home');
  $('app-current-ledger').click();await wait(()=>!$('page-workspace').hidden);
  window.testConflict=true;document.querySelector('[data-ledger-tab=payments]').click();$('add').click();$('f-month').value='2026-11';$('f-day').value='29';$('f-payee').value='Conflict test';$('f-method').value='Cash';$('f-amount').value='25';$('payment-form').dispatchEvent(new Event('submit',{cancelable:true}));
  await wait(()=>$('app-sync-state').dataset.state==='error');
  check(window.testRevision===2&&!$('cloud-save').disabled&&$('ledger').textContent.includes('Conflict test'),'Conflict did not preserve local changes');
  window.testConflict=false;$('cloud-save').click();await wait(()=>window.testRevision===3&&$('app-sync-state').dataset.state==='saved');
  check(window.testContent.records.length===2,'Retry did not save preserved records');
  document.querySelector('[data-ledger-tab=chat]').click();$('cloud-peer').value=window.testViewer;$('cloud-generate-key').click();$('cloud-message').value='private synthetic text';$('cloud-message').dispatchEvent(new KeyboardEvent('keydown',{key:'Enter',bubbles:true,cancelable:true}));
  await wait(()=>window.testRows.length===1&&$('cloud-messages').textContent.includes('private synthetic text'));
  check(window.testRows[0].body.startsWith('lj-e2ee-v1.'),'Encrypted envelope missing');
  check(!JSON.stringify(window.testRows).includes('private synthetic text'),'Plaintext uploaded');
  check(!JSON.stringify(window.testCalls).includes($('cloud-key').value),'Conversation key uploaded');
  $('cloud-key').value='0'.repeat(64);$('cloud-inbox').click();
  await wait(()=>$('cloud-messages').textContent.includes('Encrypted message'));
  check(!$('cloud-messages').textContent.includes('private synthetic text'),'Wrong key revealed message');
  $('app-menu-profile').click();check(!$('page-settings').hidden,'Settings not visible');
  const canvas=document.createElement('canvas');canvas.width=80;canvas.height=60;const ctx=canvas.getContext('2d');ctx.fillStyle='#46765a';ctx.fillRect(0,0,80,60);const photo=await new Promise(r=>canvas.toBlob(r,'image/png'));
  function upload(id){const dt=new DataTransfer();dt.items.add(new File([photo],'test.png',{type:'image/png'}));$(id).files=dt.files;$(id).dispatchEvent(new Event('change',{bubbles:true}));}
  $('app-display-name').value='Test Account';$('app-username').value='testaccount';$('app-discoverable').checked=true;
  $('app-bio').value='Test biography';$('app-designation').value='Engineer';$('app-dob').value='2000-01-01';upload('app-avatar-file');
  await wait(()=>$('app-profile-photo').querySelector('img'));await new Promise(r=>setTimeout(r,100));
  $('app-profile-form').dispatchEvent(new Event('submit',{cancelable:true}));
  await wait(()=>$('app-account-name').textContent==='Test Account');
  check(window.testDetails.bio==='Test biography'&&window.testDetails.designation==='Engineer'&&window.testDetails.avatar.startsWith('data:image/jpeg;base64,'),'Profile details not saved');
  check(window.testPrefs.date_of_birth==='2000-01-01'&&!('date_of_birth' in window.testDetails),'DOB not private');
  check($('app-avatar').querySelector('img'),'Saved photo not displayed');
  $('app-menu-appearance').click();check(!$('setting-appearance').hidden,'Appearance not visible');
  $('app-theme').value='dark';$('app-theme').dispatchEvent(new Event('change'));
  $('app-wallpaper').value='forest';$('app-wallpaper').dispatchEvent(new Event('change'));
  check(document.documentElement.dataset.theme==='dark'&&document.body.dataset.wallpaper==='yes','Dark forest preview failed');
  $('app-wallpaper').value='custom';$('app-wallpaper').dispatchEvent(new Event('change'));upload('app-background-file');
  await wait(()=>document.body.style.getPropertyValue('--wallpaper').includes('data:image/jpeg'));await new Promise(r=>setTimeout(r,100));
  $('app-appearance-form').dispatchEvent(new Event('submit',{cancelable:true}));
  await wait(()=>$('cloud-status').textContent.includes('Appearance saved'));
  check(window.testPrefs.theme==='dark'&&window.testPrefs.background==='custom'&&window.testPrefs.background_image.startsWith('data:image/jpeg;base64,'),'Appearance not saved');
  
  document.querySelector('[data-page=people]').click();await new Promise(r=>setTimeout(r,200));check(!$('page-people').hidden,'People page not visible');
  $('app-search-handle').value='testf';$('app-user-search').dispatchEvent(new Event('submit',{cancelable:true}));await wait(()=>$('app-search-results').textContent.includes('Test Friend'));
  [...$('app-search-results').querySelectorAll('button')].find(b=>b.textContent==='Add contact').click();await wait(()=>$('cloud-status').textContent.includes('Friend request sent'));
  window.testContacts[0].status='accepted';$('app-contacts-refresh').click();await wait(()=>$('app-contacts').textContent.includes('Test Friend'));await new Promise(r=>setTimeout(r,100));
  const profileButton=[...$('app-contacts').querySelectorAll('button')].find(b=>b.textContent==='Profile');profileButton.click();await wait(()=>$('contact-profile-dialog').open);check($('contact-profile-details').textContent.includes('Test Engineer'),'Contact profile missing');$('contact-profile-close').click();await new Promise(r=>setTimeout(r,100));
  $('app-menu-settings').click();document.querySelector('[data-setting=privacy]').click();
  const dob=document.querySelector('[data-privacy-field=date_of_birth]');check(dob.value==='me','DOB not private by default');dob.value='selected';dob.dispatchEvent(new Event('change'));
  dob.closest('.privacy-row').querySelector('input[type=checkbox]').checked=true;
  document.querySelector('[data-privacy-field=profile]').value='everyone';document.querySelector('[data-privacy-field=bio]').value='me';
  $('privacy-form').dispatchEvent(new Event('submit',{cancelable:true}));await wait(()=>$('cloud-status').textContent.includes('Privacy settings saved'));
  check(window.testPrivacy.length===8&&window.testPrivacy.find(r=>r.field==='date_of_birth').selected_contacts.includes(window.testViewer),'Selected-contact privacy not saved');
  document.querySelector('[data-page=people]').click();await new Promise(r=>setTimeout(r,250));
  $('app-contacts').querySelector('button').click();await wait(()=>$('dm-crypto-status').dataset.state==='ready');await new Promise(r=>setTimeout(r,100));
  $('dm-text').value='direct secret';
  const shift=new KeyboardEvent('keydown',{key:'Enter',shiftKey:true,bubbles:true,cancelable:true});$('dm-text').dispatchEvent(shift);
  check(!shift.defaultPrevented&&window.testDirect.length===0,'Shift+Enter unexpectedly sends');
  const enter=new KeyboardEvent('keydown',{key:'Enter',bubbles:true,cancelable:true});$('dm-text').dispatchEvent(enter);
  check(enter.defaultPrevented,'Enter not intercepted');
  await wait(()=>window.testDirect.length===1&&$('dm-history').textContent.includes('direct secret'));
  check(!JSON.stringify(window.testDirect).includes('direct secret'),'Direct message plaintext leak');
  check($('cloud-status').hidden&&!$('cloud-status').textContent.includes('Encrypted message sent'),'Routine message status still displayed');
  
  check(window.testDirect[0].body.startsWith('lj-e2ee-v2.'),'Wrong automatic envelope version');
  check(window.testIdentity&&!window.testIdentity.public_key.d&&window.testIdentity.wrapped_key,'Missing wrapped identity');
  const enc=new TextEncoder(), dec=new TextDecoder(),subtle=crypto.subtle;
  const b64=b=>btoa(String.fromCharCode(...new Uint8Array(b))).replace(/\+/g,'-').replace(/\//g,'_').replace(/=+$/,'');
  const un=s=>Uint8Array.from(atob(s.replace(/-/g,'+').replace(/_/g,'/')+'='.repeat((4-s.length%4)%4)),c=>c.charCodeAt(0));
  const context='direct:'+ [window.testOwner,window.testViewer].sort().join(':');
  const remote=await subtle.importKey('jwk',window.testIdentity.public_key,{name:'ECDH',namedCurve:'P-256'},false,[]);
  const bits=await subtle.deriveBits({name:'ECDH',public:remote},window.testPeerPair.privateKey,256);
  const base=await subtle.importKey('raw',bits,'HKDF',false,['deriveKey']);
  const peerKey=await subtle.deriveKey({name:'HKDF',hash:'SHA-256',salt:enc.encode('Ledger & Journal direct chat v2'),info:enc.encode(context)},base,{name:'AES-GCM',length:256},false,['encrypt','decrypt']);
  const aad2=(a,b)=>enc.encode(JSON.stringify(['ledger-journal-e2ee-v2',context,a,b,'message','']));
  const [,iv,cipher]=window.testDirect[0].body.split('.');
  const received=JSON.parse(dec.decode(await subtle.decrypt({name:'AES-GCM',iv:un(iv),additionalData:aad2(window.testOwner,window.testViewer)},peerKey,un(cipher))));
  check(received.body==='direct secret','Independent recipient cannot decrypt');
  const riv=crypto.getRandomValues(new Uint8Array(12));
  const reply=await subtle.encrypt({name:'AES-GCM',iv:riv,additionalData:aad2(window.testViewer,window.testOwner)},peerKey,enc.encode(JSON.stringify({body:'reply from independent peer',file:null,invite:null})));
  window.testDirect.push({id:'10000000-0000-4000-8000-000000000109',sender_id:window.testViewer,recipient_id:window.testOwner,body:'lj-e2ee-v2.'+b64(riv)+'.'+b64(reply),attachment_name:null,created_at:'2026-11-28T10:01:00Z'});
  $('app-message-refresh').click();await wait(()=>$('dm-history').textContent.includes('reply from independent peer'));
  window.testDirect.push({id:'10000000-0000-4000-8000-000000000199',sender_id:window.testViewer,recipient_id:window.testOwner,body:'lj-e2ee-v1.AAAAAAAAAAAAAAAA.AAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAA',attachment_name:null,created_at:'2026-11-28T10:02:00Z'});
  $('app-message-refresh').click();await new Promise(r=>setTimeout(r,400));await wait(()=>$('dm-crypto-status').dataset.state==='ready');
  check($('dm-history').querySelectorAll('.chat-bubble').length===2,'Old manual-key message appeared');
  check(!$('dm-key')&&!$('dm-legacy'),'Legacy controls still present');
  Object.defineProperty(navigator,'onLine',{configurable:true,value:false});
  $('dm-text').value='unsent offline draft';$('dm-text').dispatchEvent(new KeyboardEvent('keydown',{key:'Enter',bubbles:true,cancelable:true}));
  await new Promise(r=>setTimeout(r,100));
  check(window.testDirect.length===3&&$('dm-text').value==='unsent offline draft','Offline Enter sent or cleared draft');
  delete navigator.onLine; $('dm-text').value='';
  $('dm-request-ledger').click();check($('dm-text').value.includes('share the ledger'),'Request text not added');$('dm-text').value='';
  $('dm-ledger').value=window.testLedger;$('dm-permission').value='editor';$('dm-share').click();
  await wait(()=>window.testShare&&$('dm-history').textContent.includes('Editor access'));
  check(window.testShare.target_ledger===window.testLedger&&window.testShare.target_contact===window.testViewer&&window.testShare.permission==='editor','Share RPC arguments incorrect');
  const [,siv,scipher]=window.testShare.encrypted_message.split('.');
  const sharePayload=JSON.parse(dec.decode(await subtle.decrypt({name:'AES-GCM',iv:un(siv),additionalData:aad2(window.testOwner,window.testViewer)},peerKey,un(scipher))));
  check(sharePayload.share.ledgerId===window.testLedger&&sharePayload.share.role==='editor','Recipient cannot decrypt share card');
  await new Promise(r=>setTimeout(r,250));
  $('dm-history').querySelector('.shared-ledger-card button').click();
  await wait(()=>!$('page-workspace').hidden);
  await new Promise(r=>setTimeout(r,250));
  window.testContent.records[0].amount=4321;window.testRevision=4;
  await wait(()=>$('app-sync-state').textContent.includes('revision 4')&&$('ledger').textContent.includes('4,321'));
  check(window.testContent.records.length===2,'Remote refresh modified ledger rows');
  
  
  document.querySelector('[data-page=messages]').click();await wait(()=>!$('page-messages').hidden);await new Promise(r=>setTimeout(r,250));
  let incoming=[...$('dm-history').querySelectorAll('.chat-bubble')].find(b=>b.textContent.includes('reply from independent peer'));
  check(incoming&&!incoming.textContent.includes('Delete for everyone'),'Recipient got unsend control');
  const incomingMenu=incoming.querySelector('details.chat-options');
  check(incomingMenu&&!incomingMenu.open&&getComputedStyle(incomingMenu.querySelector('.chat-option-list')).display==='none','Deletion options visible by default');
  incomingMenu.querySelector('summary').click();check(incomingMenu.open,'Message menu did not open');
  await new Promise(r=>setTimeout(r,4300));check(incomingMenu.isConnected&&incomingMenu.open,'Polling closed message menu');
  [...incoming.querySelectorAll('button')].find(b=>b.textContent==='Delete for me').click();await wait(()=>!$('dm-history').textContent.includes('reply from independent peer'));
  check(window.testDirect.some(m=>m.hiddenForMe&&m.sender_id===window.testViewer),'Private deletion not saved');
  let outgoing=[...$('dm-history').querySelectorAll('.chat-bubble')].find(b=>b.textContent.includes('direct secret'));
  const outgoingMenu=outgoing.querySelector('details.chat-options');outgoingMenu.querySelector('summary').click();check(outgoingMenu.open,'Outgoing menu did not open');
  document.dispatchEvent(new KeyboardEvent('keydown',{key:'Escape',bubbles:true,cancelable:true}));check(!outgoingMenu.open,'Escape did not close menu');
  outgoingMenu.querySelector('summary').click();
  [...outgoing.querySelectorAll('button')].find(b=>b.textContent==='Delete for everyone').click();await wait(()=>!$('dm-history').textContent.includes('direct secret'));
  check(window.testDeletion.some(m=>m.everyone===true),'Unsend RPC missing');
  const chatMenu=$('dm-clear-chat').closest('details');check(chatMenu&&!chatMenu.open,'Chat menu not collapsed');chatMenu.querySelector('summary').click();check(chatMenu.open,'Chat menu not opened');$('dm-clear-chat').click();await wait(()=>$('dm-history').textContent.includes('No messages yet'));
  check(window.testDirect.every(m=>m.hiddenForMe),'Clear history failed');
  chatMenu.querySelector('summary').click();$('dm-delete-chat').click();await wait(()=>$('dm-thread').hidden);check(!$('dm-contacts').querySelector('.conversation-btn'),'Deleted conversation still listed');check(window.testContacts.length===1&&window.testContent.records.length===2,'Clear removed unrelated data');
  document.querySelector('[data-page=posts]').click();await wait(()=>$('feed-list').textContent.includes('No posts yet'));await new Promise(r=>setTimeout(r,100));
  check(!document.body.innerText.includes('Development preview:')&&!document.body.innerText.includes('Keep sensitive records offline until production review.'),'Preview warnings remain');
  $('post-create').click();$('post-caption').value='First post';$('post-form').dispatchEvent(new Event('submit',{cancelable:true}));await wait(()=>$('feed-list').textContent.includes('First post')&&!$('post-compose-dialog').open);await new Promise(r=>setTimeout(r,100));
  $('post-create').click();$('post-caption').value='Photo post';
  const mediaData=new DataTransfer();mediaData.items.add(new File([photo],'post.png',{type:'image/png'}));$('post-file').files=mediaData.files;
  $('post-form').dispatchEvent(new Event('submit',{cancelable:true}));await wait(()=>$('feed-list').textContent.includes('Photo post')&&!$('post-compose-dialog').open);await new Promise(r=>setTimeout(r,100));
  let postCard=$('feed-list').querySelector('.social-post');check(postCard.textContent.includes('Photo post')&&window.testMedia.size===1,'Media upload or timeline order failed');
  postCard.scrollIntoView();await wait(()=>postCard.querySelector('.post-media-preview img'));await new Promise(r=>setTimeout(r,100));
  check(!postCard.textContent.includes('View photo')&&postCard.querySelector('.post-options button')?.textContent==='Download photo'&&!postCard.querySelector('.post-attachment button'),'Download placement or automatic preview failed');
  check(postCard.querySelector('.post-media-preview img').src.startsWith('blob:'),'Media not rendered privately');
  const mediaUrl=postCard.querySelector('img[src^="blob:"]').src,mediaGets=window.testCalls.filter(c=>c.method==='GET'&&c.p.includes('/post-media/')).length;
  document.querySelector('[data-page=home]').click();await wait(()=>!$('page-home').hidden);await new Promise(r=>setTimeout(r,150));
  document.querySelector('[data-page=posts]').click();await wait(()=>!$('page-posts').hidden);await new Promise(r=>setTimeout(r,250));
  check($('feed-list').querySelector('.post-media-preview img')?.src===mediaUrl,'Image DOM discarded on navigation');
  check(window.testCalls.filter(c=>c.method==='GET'&&c.p.includes('/post-media/')).length===mediaGets,'Post photo downloaded again');
  [...postCard.querySelectorAll('button')].find(b=>b.textContent.includes('Like')).click();await wait(()=>postCard.textContent.includes('1 likes'));await new Promise(r=>setTimeout(r,100));
  [...postCard.querySelectorAll('button')].find(b=>b.textContent==='Comment').click();await wait(()=>$('post-comments-dialog').open);await new Promise(r=>setTimeout(r,100));
  $('post-comment-text').value='Test comment';$('post-comment-form').dispatchEvent(new Event('submit',{cancelable:true}));await wait(()=>$('post-comment-list').textContent.includes('Test comment')&&postCard.textContent.includes('1 comments'));await new Promise(r=>setTimeout(r,100));$('post-comments-close').click();
  [...postCard.querySelectorAll('button')].find(b=>b.textContent==='Share').click();$('post-share-contact').value=window.testViewer;$('post-share-form').dispatchEvent(new Event('submit',{cancelable:true}));await wait(()=>$('cloud-status').textContent.includes('Post sent'));await new Promise(r=>setTimeout(r,100));
  const postMessage=window.testDirect.at(-1),[,piv,pcipher]=postMessage.body.split('.');
  const postPayload=JSON.parse(dec.decode(await subtle.decrypt({name:'AES-GCM',iv:un(piv),additionalData:aad2(window.testOwner,window.testViewer)},peerKey,un(pcipher))));
  check(postPayload.post.id===window.testPosts[0].id&&!postPayload.body.includes('Photo post'),'Post reference not encrypted');
  document.querySelector('[data-page=me]').click();await wait(()=>$('me-list').textContent.includes('Photo post'));await new Promise(r=>setTimeout(r,100));
  $('me-create').click();$('post-caption').value='Private note';$('post-audience').value='me';$('post-form').dispatchEvent(new Event('submit',{cancelable:true}));await wait(()=>$('me-list').textContent.includes('Private note'));await new Promise(r=>setTimeout(r,100));
  check($('me-list').querySelector('.social-post').textContent.includes('Only me'),'Private timeline audience not displayed');
  const privateCard=$('me-list').querySelector('.social-post');privateCard.querySelector('summary').click();[...privateCard.querySelectorAll('button')].find(b=>b.textContent==='Delete post').click();await wait(()=>!$('me-list').textContent.includes('Private note'));await new Promise(r=>setTimeout(r,100));
  document.querySelector('[data-page=people]').click();await new Promise(r=>setTimeout(r,250));$('app-contacts').querySelector('button').click();await wait(()=>$('dm-history').textContent.includes('Shared post'));await new Promise(r=>setTimeout(r,100));
  [...$('dm-history').querySelectorAll('button')].find(b=>b.textContent==='Open post').click();await wait(()=>$('post-view-dialog').open&&$('post-view-content').textContent.includes('Photo post'));await new Promise(r=>setTimeout(r,100));$('post-view-close').click();
  document.querySelector('[data-page=posts]').click();await wait(()=>$('feed-list').textContent.includes('Photo post'));await new Promise(r=>setTimeout(r,150));
  $('post-create').click();$('post-caption').value='Everyone update';$('post-audience').value='everyone';$('post-form').dispatchEvent(new Event('submit',{cancelable:true}));await wait(()=>$('feed-list').textContent.includes('Everyone update'));await new Promise(r=>setTimeout(r,150));
  check(window.testPosts[0].audience==='everyone','Everyone post not saved');
  window.testPosts.unshift({id:'10000000-0000-4000-8000-000000000179',author_id:window.testStranger,caption:'Public author update',audience:'everyone',published:true,attachment_name:null,attachment_type:null,attachment_size:0,created_at:new Date(Date.now()+10000).toISOString()});
  $('post-refresh').click();await wait(()=>$('feed-list').textContent.includes('Public author update'));await new Promise(r=>setTimeout(r,150));
  const publicCard=$('feed-list').querySelector('.social-post');check(publicCard.textContent.includes('Public Author')&&publicCard.textContent.includes('@publicauthor'),'Noncontact author identity missing');
  publicCard.querySelector('summary').click();[...publicCard.querySelectorAll('button')].find(b=>b.textContent==='View profile').click();
  await wait(()=>$('contact-profile-dialog').open);await new Promise(r=>setTimeout(r,150));check($('contact-profile-details').textContent.includes('This profile is private.'),'Private profile disclosure');
  [...$('contact-profile-details').querySelectorAll('button')].find(b=>b.textContent==='Add contact').click();await wait(()=>$('cloud-status').textContent.includes('Friend request sent'));await new Promise(r=>setTimeout(r,150));
  check(window.testContacts.some(c=>c.recipient_id===window.testStranger&&c.status==='pending'),'Public post friend request failed');
  $('app-menu-logout').click();await wait(()=>$('cloud-account').hidden);
  check(!localStorage.getItem('lj-cloud-session-v1:dwclnbxglwtmzxvllboq'),'Logout retained browser session');
  check(!$('feed-list').textContent&&!$('me-list').textContent&&!$('post-view-content').textContent,'Logout retained social data');
  check(document.querySelector('.shell').hidden,'Ledger visible after logout');
  check(!$('dm-history').textContent&&!$('cloud-key').value&&!$('cloud-messages').textContent&&!$('ledger').textContent.includes('Synthetic test'),'Logout left private content');
  check(!$('app-username').value,'Logout left username');
  check(!$('app-avatar').querySelector('img')&&!$('app-bio').value&&!$('app-dob').value&&document.body.dataset.wallpaper==='no','Logout left profile/appearance data');
  $('cloud-email').value='test@example.invalid';$('cloud-password').value='TestPassword123!';$('cloud-login').dispatchEvent(new Event('submit',{cancelable:true}));await wait(()=>$('cloud-status').textContent.includes('workspace is ready')&&!$('cloud-account').hidden);
  check(document.documentElement.dataset.theme==='dark'&&document.body.dataset.wallpaper==='yes'&&$('app-avatar').querySelector('img')&&$('app-dob').value==='2000-01-01','Saved account preferences did not reload');
  check(!!localStorage.getItem('lj-cloud-session-v1:dwclnbxglwtmzxvllboq'),'Session missing before reload');
  sessionStorage.setItem('lj-smoke-reload','yes');location.reload();
 }catch(e){document.body.setAttribute('data-smoke','FAIL');document.body.setAttribute('data-error',e.stack||e.message);console.error(e)}
})();
`;
const hash=x=>"'sha256-"+crypto.createHash('sha256').update(x).digest('base64')+"'";
let html=src.replace(/script-src ([^;]+);/,(_,v)=>'script-src '+v+' '+hash(pre)+' '+hash(post)+';');
html=html.replace('<script>','<script>'+pre+'</script><script>').replace('</body>','<script>'+post+'</script></body>');
const dir=fs.mkdtempSync(path.join(os.tmpdir(),'ledger-smoke-'));
const page=path.join(dir,'test.html');
fs.writeFileSync(page,html);
async function browserTest(){
 const server=http.createServer((req,res)=>{res.writeHead(200,{'Content-Type':'text/html; charset=utf-8'});res.end(html)});await new Promise(r=>server.listen(0,'127.0.0.1',r));
 const pageUrl='http://127.0.0.1:'+server.address().port+'/test.html'+(process.argv.includes('--token-hash')?'?type=recovery&token_hash=test-hash':'#type=recovery&access_token=test-recovery-token');
 const chrome=process.env.CHROME_BIN||'google-chrome',profile=path.join(dir,'chrome');
 const proc=cp.spawn(chrome,['--headless','--no-sandbox','--disable-gpu','--disable-background-networking','--disable-extensions','--no-first-run','--remote-debugging-port=0','--user-data-dir='+profile,pageUrl],{stdio:'ignore'});
 let socket;
 const delay=ms=>new Promise(r=>setTimeout(r,ms));
 try{
  let port;for(let i=0;i<250;i++){try{port=Number(fs.readFileSync(path.join(profile,'DevToolsActivePort'),'utf8').split('\n')[0]);if(port)break}catch(e){}await delay(100)}
  assert(port,'Chrome debug port unavailable');
  let target;for(let i=0;i<100;i++){const targets=await(await fetch('http://127.0.0.1:'+port+'/json/list')).json();target=targets.find(t=>t.type==='page'&&t.url.startsWith('http://127.0.0.1:'));if(target)break;await delay(100)}
  assert(target,'Browser test page not found');
  socket=new WebSocket(target.webSocketDebuggerUrl);await new Promise((resolve,reject)=>{socket.addEventListener('open',resolve,{once:true});socket.addEventListener('error',reject,{once:true})});
  let counter=0;const call=(method,params)=>new Promise((resolve,reject)=>{let id=++counter;const listener=e=>{let d=JSON.parse(e.data);if(d.id!==id)return;socket.removeEventListener('message',listener);d.error?reject(Error(d.error.message)):resolve(d.result)};socket.addEventListener('message',listener);socket.send(JSON.stringify({id,method,params}))});
  let state,mobileChecked=false;for(let i=0;i<900;i++){const r=await call('Runtime.evaluate',{expression:"({result:document.body?.getAttribute('data-smoke'),error:document.body?.getAttribute('data-error'),status:document.getElementById('cloud-status')?.textContent,chat:document.getElementById('dm-crypto-status')?.textContent,mobileReady:window.testMobileReady})",returnByValue:true});state=r.result.value;if(state?.result)break;
   if(state?.mobileReady&&!mobileChecked){mobileChecked=true;
    const evaluate=async expression=>(await call('Runtime.evaluate',{expression,returnByValue:true})).result.value;
    await call('Emulation.setDeviceMetricsOverride',{width:1366,height:768,deviceScaleFactor:1,mobile:false});
    await evaluate("document.querySelector('.app-nav [data-page=posts]').click();true");
    for(let n=0;n<50;n++){if(await evaluate("!document.getElementById('page-posts').hidden"))break;await delay(100)}
    assert(await evaluate("!document.getElementById('page-posts').hidden"),'Posts page did not open');
    const savedTheme=await evaluate("document.documentElement.dataset.theme");
    const savedWallpaper=await evaluate("document.body.dataset.wallpaper");
    for(const theme of ['dark','light'])for(const wallpaper of ['yes','no']){
     const style=await evaluate("(()=>{document.documentElement.dataset.theme="+JSON.stringify(theme)+";document.body.dataset.wallpaper="+JSON.stringify(wallpaper)+";const aside=document.querySelector('.feed-side'),panel=aside.querySelector('.panel'),a=getComputedStyle(aside),b=getComputedStyle(panel),ar=aside.getBoundingClientRect(),br=panel.getBoundingClientRect();return {background:a.backgroundColor,padding:a.padding,border:a.borderRightWidth,display:a.display,width:ar.width,panelWidth:br.width,top:ar.top,panelTop:br.top,height:ar.height,panelHeight:br.height,panelBackground:b.backgroundColor}})()");
     assert(style.display!=='none'&&style.width>0&&style.background==='rgba(0, 0, 0, 0)'&&style.padding==='0px'&&style.border==='0px'&&Math.abs(style.width-style.panelWidth)<1&&Math.abs(style.top-style.panelTop)<1&&Math.abs(style.height-style.panelHeight)<1,'Feed sidebar leaked base aside styling '+theme+' '+wallpaper+' '+JSON.stringify(style));
     if(theme==='dark')assert(style.panelBackground!=='rgb(255, 255, 255)','Dark panel is white');
    }
    await evaluate("document.documentElement.dataset.theme="+JSON.stringify(savedTheme)+";document.body.dataset.wallpaper="+JSON.stringify(savedWallpaper)+";true");
    await call('Emulation.setDeviceMetricsOverride',{width:390,height:844,deviceScaleFactor:1,mobile:false});
    assert(await evaluate("getComputedStyle(document.querySelector('.feed-side')).display==='none'&&document.documentElement.scrollWidth<=390"),'Mobile feed sidebar or overflow regression');
    console.log('Posts sidebar theme geometry passed (dark/light, wallpaper on/off, mobile).');
    const a=await evaluate("(()=>{const n=document.querySelector('.mobile-bottom');return {visible:getComputedStyle(n).display==='grid',buttons:n.querySelectorAll('button').length,bottom:n.getBoundingClientRect().bottom,width:innerWidth,scrollWidth:document.documentElement.scrollWidth,sidebar:getComputedStyle(document.querySelector('.app-nav')).display}})()");
    assert(a.visible&&a.buttons===5&&Math.abs(a.bottom-844)<2&&a.scrollWidth<=390&&a.sidebar==='none','Mobile bottom navigation failed '+JSON.stringify(a));
    await evaluate("document.getElementById('mobile-more').click();true");
    assert.equal(await evaluate("getComputedStyle(document.querySelector('.app-nav')).display"),'grid');
    await evaluate("document.querySelector('.mobile-bottom [data-page=ledgers]').click();true");await delay(250);
    assert(await evaluate("!document.getElementById('page-ledgers').hidden&&document.body.dataset.mobileMenu==='closed'&&document.documentElement.scrollWidth<=390"),'Mobile ledger navigation failed');
    await evaluate("window.testMobileDone=true");
    console.log('390px signed-in mobile navigation passed.');
   }
   await delay(100)}
  assert.equal(state?.result,'PASS',JSON.stringify(state));
  console.log('Browser smoke: password recovery, empty recovery response, password visibility, automatic media, download menu and previous collaboration passed.');
 }finally{socket?.close();proc.kill();server.close();await delay(300);fs.rmSync(dir,{recursive:true,force:true})}
}
browserTest().catch(e=>{console.error(e);process.exitCode=1});
