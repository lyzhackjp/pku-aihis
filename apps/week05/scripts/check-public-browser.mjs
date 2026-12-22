// Pages deployment checks: no teacher originals or local model route.
import {chromium} from 'playwright';
import fs from 'node:fs/promises';
import assert from 'node:assert/strict';
const base=process.env.WEEK05_PUBLIC_URL || 'http://127.0.0.1:8780/pku-aihis/';
const report=new URL('../artifacts-revision/public-browser.json',import.meta.url);
const configuredProxy=process.env.HTTPS_PROXY || process.env.https_proxy;
const proxyURL=configuredProxy ? new URL(configuredProxy) : null;
const proxy=proxyURL ? {server:proxyURL.origin,bypass:'127.0.0.1,localhost,[::1]',...(proxyURL.username ? {username:decodeURIComponent(proxyURL.username),password:decodeURIComponent(proxyURL.password)} : {})} : undefined;
const browser=await chromium.launch({executablePath:process.env.CHROME_PATH || '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome',headless:true,proxy});
const checks=[],errors=[];
const check=async(name,fn)=>{try{const detail=await fn();checks.push({name,passed:true,detail});}catch(e){checks.push({name,passed:false,error:e.message});}console.log(JSON.stringify(checks.at(-1)));};
try {
 const context=await browser.newContext({viewport:{width:1440,height:900},acceptDownloads:true});const page=await context.newPage();page.on('pageerror',e=>errors.push(e.message));
 await check('published home retains week03, week04, week05 and importer',async()=>{await page.goto(base);for(const p of ['week03/','week04/','week05/','material-importer/']){assert.equal(await page.locator('a[href="'+p+'"]').count(),1);const r=await page.request.get(new URL(p,base).href);assert.equal(r.status(),200);}});
 await page.goto(new URL('week05/',base).href);await page.waitForFunction(()=>document.querySelector('opening-lab[page-id=D24]')?.service);
 await check('all 24 pages render from the published subpath',async()=>{const ids=await page.evaluate(()=>window.DECK_DATA.pages.map(p=>p.id));assert.equal(ids.length,24);for(const id of ids){await page.evaluate(id=>document.querySelector('deck-container').go(id),id);assert.ok(await page.locator('deck-slide[slide-id='+id+']').innerText());}assert(!(await page.locator('courseware-status').innerText()).includes('未经教师确认'));});
 await check('three original readers explain missing local PDF and link public reference',async()=>{
   const l=page.locator('opening-lab[page-id=D16]');await page.evaluate(()=>document.querySelector('deck-container').go('D16'));
   for(const source of ['shide','acton','ogai']){
     const key=JSON.stringify([null,source]);
     await l.locator('[data-op=source]').selectOption(key);
     await l.locator('[data-op=cite]').selectOption(JSON.stringify([key,{shide:'S1',acton:'A2',ogai:'M1'}[source]]));
     await l.locator('[data-op=cited]').click();
     const dialog=page.locator('dialog[open]');
     await dialog.getByText('未找到所用 PDF',{exact:false}).waitFor();
     assert.equal(await dialog.locator('iframe').count(),0);
     assert.ok(/^https:/.test(await dialog.getByRole('link',{name:'公开参照 ↗'}).getAttribute('href')));
     assert.ok((await dialog.innerText()).includes('版本须另核'));
     await dialog.locator('[data-op=close]').click();
   }
 });
 await check('D24 has no preloaded private project on public site',async()=>{await page.evaluate(()=>document.querySelector('deck-container').go('D24'));assert.ok((await page.locator('opening-lab[page-id=D24]').innerText()).includes('教学构造'));});
 await check('embedded importer opens and returns a synthetic public test project',async()=>{const pending=context.waitForEvent('page');await page.locator('[data-act=importer]').click();const importer=await pending;await importer.waitForLoadState();const project={schema:'pku-history-project/v1',id:'public-deploy-check',title:'公开站点协议测试',revision:1,sources:[{id:'public-test-source',title:'检查专用合成史料',author:'合成测试',kind:'史料',attachments:[]}],segments:[{id:'public-test-segment',sourceId:'public-test-source',text:'史德與心術。仅作站点导入协议检查，不是真实史料。',locator:'合成测试'}],tasks:[],notes:[],links:[],claims:[],events:[]};await importer.locator('input[type=file]').first().setInputFiles({name:'project.json',mimeType:'application/json',buffer:Buffer.from(JSON.stringify(project))});await importer.getByRole('button',{name:'送回已经连接的课件',exact:true}).click();await importer.getByText('课件已接收；返回课件查看材料、阅读队列和笔记。',{exact:true}).waitFor();await page.waitForFunction(async()=>(await window.W5ServicesReady).corpus.records().some(r=>r.id==='public-test-segment'));await importer.close();});
 if(process.env.WEEK05_REMOTE_EMBEDDING==='1') await check('cold public embedding downloads pinned MiniLM and performs real WASM inference',async()=>{await page.evaluate(()=>document.querySelector('deck-container').go('D06'));const l=page.locator('opening-lab[page-id=D06]');await l.locator('[data-do=encode]').click();const progress=setInterval(()=>l.evaluate(x=>x.iq.msg).then(message=>console.log(JSON.stringify({modelProgress:message}))).catch(()=>{}),15000);try{await page.waitForFunction(()=>!document.querySelector('opening-lab[page-id=D06]').iq.busy,null,{timeout:Number(process.env.WEEK05_EMBED_TIMEOUT_MS || 900000)});}finally{clearInterval(progress);}const actual=await l.evaluate(x=>({message:x.iq.msg,dimensions:x.iq.live?.[0]?.length,count:x.iq.live?.length}));assert.equal(actual.dimensions,384,JSON.stringify(actual));assert.ok(actual.count>0);return actual;});
 await check('no page script errors',async()=>assert.deepEqual(errors,[]));
} finally {await browser.close();}
await fs.mkdir(new URL('../artifacts-revision/',import.meta.url),{recursive:true});await fs.writeFile(report,JSON.stringify({date:'2026-10-14',url:base,checks,errors},null,2));
if(checks.some(c=>!c.passed))process.exitCode=1;
