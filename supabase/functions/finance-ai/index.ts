// Server-side only. Never expose GEMINI_API_KEY or service role to the browser.
const origin='https://raul-2000.github.io';
const headers={'Access-Control-Allow-Origin':origin,'Access-Control-Allow-Headers':'authorization, apikey, content-type','Access-Control-Allow-Methods':'POST, OPTIONS','Vary':'Origin','Cache-Control':'no-store','Content-Type':'application/json; charset=utf-8','X-Content-Type-Options':'nosniff'};
const reply=(status,body)=>new Response(JSON.stringify(body),{status,headers});
const system='You are a financial education tutor for Ledger & Journal. Explain general money concepts in plain language; use fictional INR examples, state assumptions and distinguish facts from estimates. Do not request personal information or provide personalized investment, tax or legal advice, specific buy/sell recommendations, guaranteed returns, invented citations or claims of live prices. Encourage qualified professional advice for consequential decisions. Answer in the language of the question when possible. Keep the answer concise.';
async function smallBody(req){
 const reader=req.body?.getReader();if(!reader)throw Error('Missing body');
 const dec=new TextDecoder('utf-8',{fatal:true});let bytes=0,text='';
 try{while(true){const {done,value}=await reader.read();if(done)break;bytes+=value.byteLength;if(bytes>12000)throw Error('Too large');text+=dec.decode(value,{stream:true});}return JSON.parse(text+dec.decode());}
 finally{await reader.cancel().catch(()=>{});reader.releaseLock();}
}
Deno.serve(async req=>{
 if(req.headers.get('origin')&&req.headers.get('origin')!==origin)return reply(403,{error:'Origin not allowed.'});
 if(req.method==='OPTIONS')return new Response(null,{status:204,headers});
 if(req.method!=='POST')return reply(405,{error:'Use POST.'});
 const authorization=req.headers.get('authorization')||'';
 if(!/^Bearer [A-Za-z0-9_.-]{20,4096}$/.test(authorization))return reply(401,{error:'Sign in to use AI.'});
 const url=Deno.env.get('SUPABASE_URL'),anon=Deno.env.get('SUPABASE_ANON_KEY'),admin=Deno.env.get('SUPABASE_SERVICE_ROLE_KEY');
 if(!url||!anon||!admin)return reply(503,{error:'AI service configuration incomplete.'});
 try{
  const auth=await fetch(url+'/auth/v1/user',{headers:{apikey:anon,authorization},signal:AbortSignal.timeout(10000)});
  if(!auth.ok)return reply(401,{error:'Sign in again to use AI.'});
  const user=await auth.json();
  if(user.is_anonymous||!user.email_confirmed_at||typeof user.id!=='string'||!(/^[0-9a-f-]{36}$/i.test(user.id)))return reply(403,{error:'A verified email account is required.'});
  const key=Deno.env.get('GEMINI_API_KEY');
  if(!key)return reply(503,{error:'Gemini is not configured yet. The website administrator must add the API key.'});
  let body;try{body=await smallBody(req);}catch{return reply(400,{error:'Invalid or oversized request.'});}
  if(!body||typeof body.question!=='string'||Object.keys(body).length!==1||!body.question.trim()||body.question.length>2000)return reply(400,{error:'Enter a question of 1–2,000 characters.'});
  const question=body.question.trim();
  const quota=await fetch(url+'/rest/v1/rpc/reserve_finance_ai',{method:'POST',headers:{apikey:admin,Authorization:'Bearer '+admin,'Content-Type':'application/json'},body:JSON.stringify({p_user:user.id}),signal:AbortSignal.timeout(10000)});
  if(!quota.ok)return reply(503,{error:'Usage limit service unavailable. Try later.'});
  if(await quota.json()!==true)return reply(429,{error:'AI usage limit reached. Try later or tomorrow.'});
  const model=Deno.env.get('GEMINI_MODEL')||'gemini-3.5-flash-lite';
  if(!/^gemini-[a-z0-9.-]{1,60}$/.test(model))return reply(503,{error:'AI model configuration is invalid.'});
  const response=await fetch('https://generativelanguage.googleapis.com/v1beta/models/'+model+':generateContent',{method:'POST',headers:{'Content-Type':'application/json','x-goog-api-key':key},body:JSON.stringify({systemInstruction:{parts:[{text:system}]},contents:[{role:'user',parts:[{text:question}]}],generationConfig:{maxOutputTokens:1024,temperature:0.4}}),signal:AbortSignal.timeout(45000)});
  if(!response.ok){if(response.status===429)return reply(429,{error:'Gemini quota reached. Try later.'});if([400,401,403,404].includes(response.status))return reply(503,{error:'Gemini API key or model is unavailable. Contact the administrator.'});return reply(502,{error:'Gemini is temporarily unavailable.'});}
  const data=await response.json();
  const answer=data.candidates?.[0]?.content?.parts?.filter(p=>typeof p.text==='string'&&!p.thought).map(p=>p.text).join('\n').trim();
  if(!answer)return reply(422,{error:'Gemini returned no usable answer. Rephrase your question.'});
  return reply(200,{answer:answer.slice(0,12000)});
 }catch{return reply(503,{error:'AI is temporarily unavailable. Try again later.'});}
});
