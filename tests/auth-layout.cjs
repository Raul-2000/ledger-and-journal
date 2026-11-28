const fs=require('node:fs'),http=require('node:http'),os=require('node:os'),path=require('node:path'),cp=require('node:child_process'),assert=require('node:assert/strict');
const html=fs.readFileSync('cloud.html','utf8'),dir=fs.mkdtempSync(path.join(os.tmpdir(),'lj-auth-layout-'));
const delay=ms=>new Promise(r=>setTimeout(r,ms));
async function main(){
 const server=http.createServer((req,res)=>{res.writeHead(200,{'Content-Type':'text/html; charset=utf-8'});res.end(html)});
 await new Promise(r=>server.listen(0,'127.0.0.1',r));
 const url='http://127.0.0.1:'+server.address().port+'/cloud.html';
 const proc=cp.spawn(process.env.CHROME_BIN||'google-chrome',['--headless','--no-sandbox','--disable-gpu','--disable-background-networking','--no-first-run','--remote-debugging-port=0','--user-data-dir='+dir,'about:blank'],{stdio:'ignore'});
 let socket;
 try{
  let port;for(let i=0;i<250;i++){try{port=Number(fs.readFileSync(path.join(dir,'DevToolsActivePort'),'utf8').split('\n')[0]);if(port)break}catch{}await delay(100)}
  assert(port,'Chrome startup failed');
  const targets=await(await fetch('http://127.0.0.1:'+port+'/json/list')).json();const target=targets.find(x=>x.type==='page');assert(target);
  socket=new WebSocket(target.webSocketDebuggerUrl);await new Promise((ok,fail)=>{socket.addEventListener('open',ok,{once:true});socket.addEventListener('error',fail,{once:true})});
  let counter=0;const call=(method,params={})=>new Promise((ok,fail)=>{const id=++counter;const listener=e=>{const d=JSON.parse(e.data);if(d.id!==id)return;socket.removeEventListener('message',listener);d.error?fail(Error(d.error.message)):ok(d.result)};socket.addEventListener('message',listener);socket.send(JSON.stringify({id,method,params}))});
  const evaluate=async expression=>(await call('Runtime.evaluate',{expression,returnByValue:true})).result.value;
  const layout=()=>evaluate("(()=>{const $=id=>document.getElementById(id),rect=e=>{const r=e.getBoundingClientRect();return {x:r.x,y:r.y,w:r.width,h:r.height,right:r.right,bottom:r.bottom}},style=e=>getComputedStyle(e);const story=document.querySelector('.auth-story'),main=document.querySelector('.auth-main'),form=[...document.querySelectorAll('.auth-form')].find(f=>!f.hidden),input=form.querySelector('input');return {theme:document.documentElement.dataset.theme,story:rect(story),main:rect(main),heading:rect($('auth-title')),storyHeading:rect(story.querySelector('h1')),form:rect(form),field:rect(input),titleColor:style($('auth-title')).color,formBackground:style(form).backgroundColor,inputBackground:style(input).backgroundColor,inputColor:style(input).color,fieldColor:style(form.querySelector('.field')).color,tabsBackground:style($('cloud-auth-tabs')).backgroundColor,width:innerWidth,clientWidth:document.documentElement.clientWidth,height:innerHeight,scrollWidth:document.documentElement.scrollWidth,scrollHeight:document.documentElement.scrollHeight}})()");
  for(const [w,h,mode] of [[1366,615,'dark'],[1366,768,'light'],[1024,600,'dark'],[390,844,'dark'],[360,640,'light']]){
   await call('Emulation.setDeviceMetricsOverride',{width:w,height:h,deviceScaleFactor:1,mobile:false});
   await call('Emulation.setEmulatedMedia',{features:[{name:'prefers-color-scheme',value:mode}]});
   await call('Page.navigate',{url});let ready=false;for(let i=0;i<100;i++){ready=await evaluate("document.readyState==='complete'&&document.body?.dataset.auth==='yes'");if(ready)break;await delay(100)}assert(ready,'Auth UI not ready');
   const inspect=async view=>{
    const a=await layout();assert(a, 'No layout data');
    assert.equal(a.titleColor,'rgb(37, 55, 71)',JSON.stringify(a));
    assert.equal(a.inputBackground,'rgb(255, 255, 255)',JSON.stringify(a));
    assert.equal(a.inputColor,'rgb(37, 55, 71)',JSON.stringify(a));
    assert.equal(a.fieldColor,'rgb(40, 62, 80)',JSON.stringify(a));
    assert.equal(a.formBackground,'rgba(0, 0, 0, 0)',JSON.stringify(a));
    assert.equal(a.tabsBackground,'rgb(232, 238, 243)',JSON.stringify(a));
    assert(a.scrollWidth<=w+1,'Horizontal overflow '+JSON.stringify(a));
    assert(a.form.w>=Math.min(300,w-44)&&a.field.x>=a.main.x&&a.field.right<=a.main.right+1,'Form clipping '+JSON.stringify(a));
    if(w>650){assert(a.story.w>w*.45&&a.story.w<w*.55&&Math.abs(a.story.right-a.main.x)<=1,'Collapsed split panel '+JSON.stringify(a));assert(a.storyHeading.right<=a.story.right+1,'Heading overflow');}
    else assert(a.story.w===0&&Math.abs(a.main.w-a.clientWidth)<=1,'Mobile layout failed '+JSON.stringify(a));
    if(view==='login'&&w>=1024)assert(a.scrollHeight<=h+12,'Unexpected desktop login scrolling '+JSON.stringify(a));
    console.log(w+'x'+h+' '+mode+' '+view+' passed');
   };
   await inspect('login');await evaluate("document.getElementById('cloud-register').click();true");await inspect('signup');
   await evaluate("document.getElementById('cloud-signin-tab').click();document.getElementById('cloud-recover').click();true");await inspect('forgot');
  }
 }finally{socket?.close();proc.kill();server.close();await delay(300);fs.rmSync(dir,{recursive:true,force:true})}
}
main().catch(e=>{console.error(e);process.exitCode=1});
