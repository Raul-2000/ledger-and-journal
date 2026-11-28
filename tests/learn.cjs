const fs=require('node:fs'),vm=require('node:vm'),assert=require('node:assert/strict');
const html=fs.readFileSync('learn.html','utf8'),js=fs.readFileSync('learn.js','utf8'),cloud=fs.readFileSync('cloud.html','utf8'),edge=fs.readFileSync('supabase/functions/finance-ai/index.ts','utf8');
new vm.Script(js);new vm.Script(edge);
assert(html.includes("connect-src 'none'")&&html.includes('cloud.html#ai'));
assert.equal([...html.matchAll(/<article id=/g)].length,8);
assert(!/LanguageModel|localStorage|sessionStorage|indexedDB|\bfetch\s*\(/.test(js));
assert(cloud.includes('/functions/v1/finance-ai')&&cloud.includes('id="page-ai"'));
assert(!/AIza[0-9A-Za-z_-]{35}/.test(cloud+html+js+edge));
function node(){return {value:'',hidden:false,textContent:'',dataset:{},handlers:{},addEventListener(n,f){this.handlers[n]=f;}}}
const nodes=new Map(),get=id=>{if(!nodes.has(id))nodes.set(id,node());return nodes.get(id)};
get('article-category').value='all';
const articles=['Budgeting','Investing'].map(category=>({...node(),dataset:{category},textContent:category}));
vm.runInNewContext(js,{document:{getElementById:get,querySelectorAll(){return articles}}});
get('article-category').value='Investing';get('article-category').handlers.change();assert(articles[0].hidden&&!articles[1].hidden);assert.equal(get('article-count').textContent,'1 article');
get('article-search').value='unknown';get('article-search').handlers.input();assert(!get('no-articles').hidden);
(async()=>{
 let handler,configured=false,quota=true,verified=true,calls=[];
 const env={SUPABASE_URL:'https://example.invalid',SUPABASE_ANON_KEY:'mock-anon',SUPABASE_SERVICE_ROLE_KEY:'mock-admin'};
 const fetch=async(url,options)=>{
  calls.push({url,options});
  if(url.endsWith('/auth/v1/user'))return new Response(JSON.stringify({id:'00000000-0000-4000-8000-000000000001',email_confirmed_at:verified?'2026-01-01':null}),{status:200});
  if(url.endsWith('/rpc/reserve_finance_ai'))return new Response(JSON.stringify(quota));
  assert(url.startsWith('https://generativelanguage.googleapis.com/'));
  assert.equal(options.headers['x-goog-api-key'],'mock-gemini');
  assert.equal(JSON.parse(options.body).contents[0].parts[0].text,'Explain saving');
  return new Response(JSON.stringify({candidates:[{content:{parts:[{text:'hidden thought',thought:true},{text:'Save regularly.'}]}}]}));
 };
 vm.runInNewContext(edge,{Deno:{serve(fn){handler=fn},env:{get(k){return k==='GEMINI_API_KEY'?(configured?'mock-gemini':undefined):env[k]}}},fetch,Response,TextDecoder,AbortSignal,JSON});
 const request=(body={question:'Explain saving'},token='Bearer fake-token-01234567890123456789',origin='https://raul-2000.github.io')=>new Request('https://example.invalid/finance-ai',{method:'POST',headers:{authorization:token,origin,'content-type':'application/json'},body:JSON.stringify(body)});
 assert.equal((await handler(request({},''))).status,401);assert.equal((await handler(request({},'Bearer fake-token-01234567890123456789','https://wrong.invalid'))).status,403);
 assert.equal((await handler(request())).status,503);assert(!calls.some(x=>x.url.includes('/rpc/')));
 configured=true;verified=false;assert.equal((await handler(request())).status,403);verified=true;
 assert.equal((await handler(request({question:'Explain saving',records:[]}))).status,400);
 quota=false;assert.equal((await handler(request())).status,429);assert(!calls.some(x=>x.url.includes('googleapis')));
 quota=true;const res=await handler(request());assert.equal(res.status,200);assert.equal((await res.json()).answer,'Save regularly.');
 console.log('Learning filters and authenticated Gemini proxy mock checks passed.');
})().catch(e=>{console.error(e);process.exitCode=1});
