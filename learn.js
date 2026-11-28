'use strict';
(() => {
 const $ = id => document.getElementById(id);
 const search=$('article-search'),category=$('article-category'),articles=[...document.querySelectorAll('.article')];
 function filter(){
  const terms=search.value.trim().toLowerCase().split(/\s+/).filter(Boolean);
  let count=0;
  for(const a of articles){const body=a.textContent.toLowerCase();a.hidden=(category.value!=='all'&&category.value!==a.dataset.category)||!terms.every(t=>body.includes(t));if(!a.hidden)count++;}
  $('article-count').textContent=count+' article'+(count===1?'':'s');$('no-articles').hidden=count!==0;
 }
 search.addEventListener('input',filter);category.addEventListener('change',filter);
 const q=$('ai-question'),ask=$('ai-ask'),stop=$('ai-stop'),result=$('ai-result'),status=$('ai-status'),availability=$('ai-availability');
 const instructions='You are a financial education tutor, not a financial adviser. Explain concepts in plain English. Use hypothetical examples and state assumptions. Do not give personalized investment, legal or tax advice, recommend specific securities, promise returns, invent citations or claim current market information. Do not request personal information. For high-stakes decisions suggest consulting a qualified professional. Keep your answer concise.';
 let ready=false,controller=null,session=null,runId=0;
 const options={expectedInputs:[{type:'text',languages:['en']}],expectedOutputs:[{type:'text',languages:['en']}]};
 function setBusy(b){ask.disabled=b||!ready;stop.hidden=!b;q.readOnly=b;}
 async function check(){
  if(!globalThis.LanguageModel||typeof globalThis.LanguageModel.availability!=='function'){availability.textContent='On-device AI is not available in this browser. Use the external assistant links below.';return;}
  try{
   const state=await globalThis.LanguageModel.availability(options);
   ready=['available','downloadable','downloading'].includes(state);
   availability.textContent=state==='available'?'On-device model ready.':ready?'Available on this device. First use may download a large model; use Wi-Fi.':'This device does not meet the model requirements. Use an external assistant.';
   setBusy(false);
  }catch{availability.textContent='Could not check on-device AI. External assistants remain available.';}
 }
 function cancel(){runId++;controller?.abort();try{session?.destroy();}catch{}controller=null;session=null;setBusy(false);}
 async function generate(){
  if(controller||!ready)return;
  const question=q.value.trim();if(!question){status.textContent='Enter a financial education question.';q.focus();return;}
  if(question.length>2000){status.textContent='Keep your question within 2,000 characters.';return;}
  const id=++runId,own=new AbortController();controller=own;setBusy(true);result.hidden=true;result.textContent='';status.textContent='Preparing the on-device model…';
  let model;
  try{
   model=await globalThis.LanguageModel.create({...options,initialPrompts:[{role:'system',content:instructions}],signal:own.signal,monitor(m){m.addEventListener('downloadprogress',e=>{if(id===runId)status.textContent='Downloading model: '+Math.round(e.loaded*100)+'%';});}});
   if(id!==runId){model.destroy();return;}
   session=model;status.textContent='Thinking on your device…';
   const answer=await model.prompt(question,{signal:own.signal});
   if(id!==runId)return;
   result.textContent=String(answer);result.hidden=false;status.textContent='Generated on your device. Verify important information.';
  }catch(e){if(id===runId)status.textContent=own.signal.aborted?'Stopped.':'On-device AI could not answer. Try a shorter English question or use an external assistant.';}
  finally{try{model?.destroy();}catch{}if(id===runId){session=null;controller=null;setBusy(false);}}
 }
 ask.addEventListener('click',generate);
 stop.addEventListener('click',()=>{cancel();status.textContent='Stopped.';});
 $('ai-clear').addEventListener('click',()=>{cancel();q.value='';result.textContent='';result.hidden=true;status.textContent='';});
 for(const b of document.querySelectorAll('[data-question]'))b.addEventListener('click',()=>{if(!controller){q.value=b.dataset.question;q.focus();}});
 $('ai-copy').addEventListener('click',async()=>{
  const text=instructions+'\n\nQuestion: '+(q.value.trim()||'Explain the basics of budgeting with a fictional INR example.');
  try{await navigator.clipboard.writeText(text);status.textContent='Study prompt copied. Paste it into an external assistant only if it contains no private information.';}
  catch{status.textContent='Clipboard unavailable. Select and copy your question manually.';}
 });
 window.addEventListener('pagehide',()=>{cancel();q.value='';result.textContent='';result.hidden=true;status.textContent='';});
 check();
})();
