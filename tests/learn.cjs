const fs=require('node:fs'),vm=require('node:vm'),assert=require('node:assert/strict');
const html=fs.readFileSync('learn.html','utf8'),js=fs.readFileSync('learn.js','utf8');
new vm.Script(js);
assert(html.includes("connect-src 'none'"));
assert(html.includes('src="learn.js"'));
assert.equal([...html.matchAll(/<article id=/g)].length,8);
assert(!/localStorage|sessionStorage|indexedDB|\bfetch\s*\(|innerHTML|sb_publishable_|sb_secret_/.test(js));
assert(fs.readFileSync('cloud.html','utf8').includes('href="./learn.html"'));
function node(){return {value:'',hidden:false,disabled:false,textContent:'',dataset:{},handlers:{},addEventListener(n,f){this.handlers[n]=f;},focus(){}}}
async function simulate(supported){
 const nodes=new Map();const get=id=>{if(!nodes.has(id))nodes.set(id,node());return nodes.get(id)};
 get('article-category').value='all';
 const articles=['Budgeting','Investing'].map(category=>({...node(),dataset:{category},textContent:category}));
 let sent=null,destroyed=0,copied='';
 const model={async prompt(q){sent=q;return '<script>plain text response</script>';},destroy(){destroyed++;}};
 const ctx={document:{getElementById:get,querySelectorAll(s){return s==='.article'?articles:[]}},navigator:{clipboard:{async writeText(s){copied=s}}},window:{addEventListener(){}},AbortController,LanguageModel:supported?{async availability(){return 'available'},async create(){return model}}:undefined};
 vm.createContext(ctx);vm.runInContext(js,ctx);await new Promise(r=>setImmediate(r));
 get('article-category').value='Investing';get('article-category').handlers.change();
 assert(articles[0].hidden&&!articles[1].hidden);
 assert.equal(get('article-count').textContent,'1 article');
 get('article-search').value='unknown';get('article-search').handlers.input();assert(!get('no-articles').hidden);
 get('ai-question').value='Explain compound interest';
 await get('ai-copy').handlers.click();assert(copied.includes('Explain compound interest'));
 if(supported){assert(!get('ai-ask').disabled);await get('ai-ask').handlers.click();assert.equal(sent,'Explain compound interest');assert.equal(get('ai-result').textContent,'<script>plain text response</script>');assert.equal(destroyed,1);assert(!get('ai-result').hidden);}
 else{assert(get('ai-availability').textContent.includes('not available'));assert.equal(sent,null)}
 get('ai-clear').handlers.click();assert.equal(get('ai-question').value,'');assert(get('ai-result').hidden);
}
(async()=>{await simulate(false);await simulate(true);console.log('Learning centre filters, unsupported-browser fallback, mock local AI, safe text output and clear passed.')})().catch(e=>{console.error(e);process.exitCode=1});
