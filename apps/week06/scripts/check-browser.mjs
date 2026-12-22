// Candidate. Isolated browser + synthetic protocol fixtures; NEVER preclass model inference.
import {chromium} from 'playwright';import fs from 'node:fs/promises';import path from 'node:path';import assert from 'node:assert/strict';
const app=path.resolve(import.meta.dirname,'..'),repo=path.resolve(app,'../..'),out=process.env.WEEK06_VERIFY_DIR||repo+'/docs/week06/verification/round5';await fs.mkdir(out+'/screenshots',{recursive:true});
const base=process.env.WEEK06_URL||'http://127.0.0.1:8776/pku-aihis/week06/';const report={date:new Date().toISOString(),checks:[],pages:[],errors:[],fixture:'synthetic records explicitly injected by tests; no model inference',actualModelInference:false};
const browser=await chromium.launch({headless:true,executablePath:process.env.CHROME_PATH||'/Applications/Google Chrome.app/Contents/MacOS/Google Chrome'});report.browser=browser.version();
const context=await browser.newContext({viewport:{width:1440,height:900},acceptDownloads:true});await context.route('**/*',r=>r.request().url().startsWith(base.split('/pku-aihis')[0])?r.continue():r.fulfill({status:503,body:'Test fixture: external requests disabled'}));const page=await context.newPage();page.on('pageerror',e=>report.errors.push(e.message));
const active=()=>page.locator('deck-slide.current'),lab=()=>active().locator('week06-lab'),go=async id=>{await page.evaluate(id=>document.querySelector('deck-container').go(id),id);await page.locator(`deck-slide[slide-id="${id==='D13'?'D12':id}"].current`).waitFor();if(id!=='D25')await page.waitForFunction(()=>document.querySelector('deck-slide.current week06-lab')?.materialReady&&!document.querySelector('deck-slide.current week06-lab')?.activating&&document.querySelector('deck-slide.current week06-lab')?.innerText.length>40);else await page.locator('deck-slide.current [data-k="q"]').waitFor();};
const check=async(name,fn)=>{try{await fn();report.checks.push({name,result:'passed'});}catch(e){report.checks.push({name,result:'failed',detail:e.message,status:await page.locator('deck-slide.current .lab-status').textContent().catch(()=>null)});}console.log(report.checks.at(-1));};
const data=async()=>page.evaluate(async()=>{const s=await import('./assets/runtime/storage.js');await s.ready;return structuredClone(s.state);});
const idle=async()=>{await page.waitForFunction(async()=>{const l=document.querySelector('deck-slide.current week06-lab'),s=await import('./assets/runtime/storage.js');return !l?.busy&&!l?.activating&&!l?.rendering&&(!l||l.materialReady)&&s.pendingSaves===0;});await page.evaluate(()=>new Promise(r=>requestAnimationFrame(()=>requestAnimationFrame(r))));};
async function publicMaterial(){await page.evaluate(async()=>{const s=await import('./assets/runtime/storage.js');await s.ready;await (await import('./assets/runtime/services.js')).selectMaterial('shide_public');});}
async function fixture(){await publicMaterial();await page.evaluate(async()=>{const {state,save}=await import('./assets/runtime/storage.js'),{makeRecord}=await import('./assets/modules/ocr/record.mjs'),{meta}=await import('./assets/runtime/services.js');const regions=Array.from({length:4},(_,i)=>({id:'fixture-'+i,bbox:[585-i*80,230,50,700],class:i===3?'block_folio':'line_main',class_id:i===3?9:1,order:i,text:['人人時時','史德','盡其理','141'][i],det_score:.9-i*.1,det_score_source:'测试替身：检测分数',rec_score:.8,rec_score_source:'测试替身：识读分数',chars:[{text:'盡',prob:.8,source:'测试替身'}],recognition_trace:{positions:[{id:1,text:'盡',prob:.8,candidates:[{id:1,text:'盡',prob:.8},{id:2,text:'姦',prob:.1},{id:3,text:'德',prob:.04},{id:4,text:'徳',prob:.03},{id:0,text:'',prob:.03}],probes:{德:.04,徳:.03}},{id:0,text:'',prob:.9,candidates:[{id:0,text:'',prob:.9}]}],heatmap:{labels:['','盡'],values:[[.1,.9],[.8,.05]]},blank_id:0,input:{width:8,height:2,chw:Array(48).fill(.5)}}}));for(const n of['ndlocr-lite','pp-ocrv6','dots.ocr','florence-2'])state.records.push(makeRecord({fixture:true,probability:{width:2,height:2,data:[.1,.4,.8,.9]},crops:[{width:50,height:700}]},regions,meta(n,'教学构造','browser-test-fixture')));await save();});}
try{
 await page.goto(base);await page.waitForSelector('deck-container');await publicMaterial();
 await check('26 pages and independent preflight at desktop and narrow widths',async()=>{for(const size of[{width:1440,height:900},{width:390,height:844}]){await page.setViewportSize(size);for(let i=0;i<26;i++){const id='D'+String(i).padStart(2,'0');await go(id);await page.waitForTimeout(60);const info=await page.evaluate(()=>({overflow:document.documentElement.scrollWidth>innerWidth+1,renderError:document.querySelector('deck-slide.current')?.innerText.includes('页面状态错误'),labContent:document.querySelector('deck-slide.current week06-lab')?.innerText.length||0}));report.pages.push({id,...size,...info});await page.screenshot({path:`${out}/screenshots/r2-${size.width}-${id}.png`});}const p=await context.newPage();await p.setViewportSize(size);await p.goto(base+'preflight.html');await p.waitForSelector('[data-all]');assert.equal(await p.locator('#preflight-app tbody tr').count(),8);await p.waitForSelector('#env-check .env-group');await p.screenshot({path:`${out}/screenshots/r2-${size.width}-preflight.png`});report.pages.push({id:'preflight',...size,overflow:await p.evaluate(()=>document.documentElement.scrollWidth>innerWidth+1)});await p.close();}assert.ok(report.pages.every(x=>!x.overflow&&!x.renderError&&(['preflight','D25'].includes(x.id)||x.labContent>40)),JSON.stringify(report.pages.filter(x=>x.overflow||x.renderError)));});
 await page.setViewportSize({width:1440,height:900});await fixture();
 await check('D03 selection updates fields, crop and catalog',async()=>{
   await go('D03');
   await active().locator('select[data-op=pick]').selectOption('fixture-3');
   const detail=active().locator('.folio-detail');
   assert.match(await detail.innerText(),/block_folio.*ノンブル/);
   assert.ok((await detail.locator('.folio-cut').boundingBox()).height>=180);
   await detail.locator('[data-op=catalog]').click();
   assert.match(await active().innerText(),/17 类/);
   assert.match(await active().innerText(),/11 类/);
   await active().locator('[data-op=back]').click();
 });
 await check('D02 five cases lead to output without scrolling',async()=>{
   await go('D02');
   assert.equal(await active().locator('[data-op=case] option').count(),5);
   await active().locator('[data-op=case]').selectOption('2');
   await active().locator('[data-op=guess][data-val=定位]').click();
   await active().locator('[data-op=example]').click();
   assert.equal(await active().locator('[data-op=task][aria-pressed=true]').innerText(),'定位');
   assert.ok(await active().locator('.folio-cut').isVisible());
   assert.ok(await active().locator('.slide-body').evaluate(el=>el.scrollHeight<=el.clientHeight+1));
 });
 await check('D06 order: mouse drag and click-then-arrow keys move a line; no keyboard button',async()=>{await go('D06');assert.equal(await active().locator('summary',{hasText:'键盘操作'}).count(),0);const ids=()=>active().locator('[data-d06-item]').evaluateAll(n=>n.map(x=>x.dataset.d06Item));const a=await ids();await active().locator(`[data-d06-item="${a[2]}"]`).click();await idle();await page.keyboard.press('ArrowUp');await idle();const b=await ids();assert.equal(b[1],a[2]);assert.equal(await active().getAttribute('slide-id'),'D06');const src=await active().locator(`[data-d06-item="${b[0]}"]`).boundingBox(),dst=await active().locator(`[data-d06-item="${b[3]}"]`).boundingBox();await page.mouse.move(src.x+30,src.y+8);await page.mouse.down();await page.mouse.move(dst.x+30,dst.y+8,{steps:8});await page.mouse.up();await idle();const c=await ids();assert.notEqual(c[0],b[0]);});
 await check('D06 / D07 / D11 tabs preserve selected region and real trace displays',async()=>{await go('D06');const item=active().locator('[data-d06-item]').nth(1),id=await item.getAttribute('data-d06-item');
   await item.click(); await active().locator('[data-op=rdDots]').click();await idle();
   await active().locator('[data-op=rdRules]').click();await idle();
   assert.equal(await active().locator('[data-d06-item][aria-pressed=true]').getAttribute('data-d06-item'),id);
   await go('D07');assert.match(await active().innerText(),/删去所有的/);
   await active().locator('[data-edit=manualText]').fill('盡 － 盡');
   await active().locator('[data-edit=manualText]').press('Enter');assert.match(await active().innerText(),/盡盡/);
   await active().locator('[data-edit=manualText]').press('ArrowRight');assert.equal(await active().getAttribute('slide-id'),'D07');
   await active().locator('[data-op=rdCTC][data-val=实算]').click();await idle();
   await active().locator('[data-op=rdFrame][data-val="1"]').click();await idle();
   assert.match(await active().innerText(),/取最大概率/);
   await active().locator('[data-op=rdCTC][data-val=网络]').click();await idle();
   assert.match(await active().innerText(),/Softmax/);
   await go('D11');await active().locator('select[data-op=pick]').selectOption('fixture-2');
   await active().locator('[data-op=which][data-val=记录]').click();await active().locator('[data-op=metaTarget][data-val="dots.ocr"]').click();
   await active().locator('[data-op=which][data-val=对框]').click();await idle();
   assert.equal(await active().locator('select[data-op=pick]').inputValue(),'fixture-2');assert.equal(await active().locator('.rt-matches>div').count(),3);});
 await check('D15 eight public examples and severity persist',async()=>{
   await go('D15');assert.equal(await active().locator('.rt-marks button').count(),8);
   for(let i=0;i<8;i++){
     await active().locator('.rt-marks button').nth(i).click();await idle();
     assert.ok(await active().locator('.rt-shots .d15-shot').count()>=1);
     await active().locator('[data-op=rtSeverity][data-val="2"]').click();await idle();
     assert.equal((await data()).through.draft.severity[i],2);assert.equal((await data()).through.draft.interference[i],true);
     await page.screenshot({path:out+'/screenshots/D15-category-'+(i+1)+'.png'});
   }
 });
 await check('D16 twelve pixel transforms, marked original and editable registration',async()=>{
   await go('D16');
   const options=await active().locator('[data-op=effect] option').evaluateAll(xs=>xs.map(x=>x.value));
   assert.equal(options.length,12);
   for(const name of options){
     await active().locator('[data-op=effect]').selectOption(name);
     await active().locator('[data-overlay]').waitFor();
     assert.match(await active().locator('[data-pixels]').innerText(),/像素变色/);
     await active().locator('.co-effect').screenshot({path:out+'/screenshots/r2-D16-'+name+'.png'});
   }
   await active().getByRole('button',{name:'标记',exact:true}).click();
   await active().locator('.co-board').click();await idle();
   assert.equal((await data()).through.draft.damageMarks.length,1);
   await active().locator('[data-proof=markMemo]').fill('测试登记');
   await active().locator('[data-op=coMemo]').click();await idle();
   assert.equal((await data()).through.draft.damageMarks[0].note,'测试登记');
   await active().locator('[data-op=coRemove]').click();await idle();
   assert.equal((await data()).through.draft.damageMarks.length,0);
 });
 await check('D17 actual manual annotation and three reading order modes',async()=>{await go('D17');await active().locator('[data-op=proofTab][data-val="框注"]').click();await active().locator('[data-op=load]').click();await idle();const svg=active().locator('.co-board');const r=await svg.boundingBox();await page.mouse.move(r.x+r.width*.6,r.y+r.height*.2);await page.mouse.down();await page.mouse.move(r.x+r.width*.67,r.y+r.height*.8,{steps:5});await page.mouse.up();await idle();await page.waitForFunction(async()=>{const s=await import('./assets/runtime/storage.js');return s.state.records.at(-1)?.engine.name==='manual';});await active().locator('.co-board [data-region]').first().waitFor();assert.equal(await active().locator('.co-board [data-region]').count(),1);await active().locator('[data-op=proofTab][data-val="读序"]').click();for(const id of['inline','separate','body']){await active().locator(`[data-op="annotationOrder"][data-val="${id}"]`).click();await idle();assert.equal(await lab().evaluate(el=>el.v.annotationOrder),id);}});
 await check('D20 default F09, Unicode CER and failed import preserves old data; D21 per-edit candidates',async()=>{await publicMaterial();await go('D20');assert.ok((await active().innerText()).includes('N=115'));await active().locator('[data-op=proofTab][data-val="录入"]').click();
   const panel=active();
   await panel.locator('[data-proof=transcript]').fill('甲乙\n丙丁');
   await panel.locator('[data-op=rtPaste]').click();await idle();
   const before=(await data()).imports;
   await panel.locator('[data-op=rtFile]').setInputFiles({name:'bad.json',mimeType:'application/json',buffer:Buffer.from('{bad')});await idle();
   assert.deepEqual((await data()).imports,before);
   await panel.locator('[data-op=inputKind][data-val="参照"]').click();
   await panel.locator('[data-proof=refText]').fill('甲乙\n丙戊');
   await panel.locator('[data-op=rtPaste]').click();await idle();
   await panel.locator('[data-op=coSource][data-val="导入"]').click();
   assert.ok((await active().innerText()).includes('不能作为'));assert.equal(await active().locator('.metrics').count(),0);await go('D21');await active().locator('[data-op=postTab][data-val="拟改"]').click();const old=(await data()).imports;await active().locator('[data-op=clCandidate]').setInputFiles({name:'bad.json',mimeType:'application/json',buffer:Buffer.from('{bad')});await idle();assert.deepEqual((await data()).imports,old);await active().locator('[data-op=clCandidate]').setInputFiles({name:'candidate.txt',mimeType:'text/plain',buffer:Buffer.from('甲己\n庚丁')});await idle();const ds=active().locator('[data-op=clJudge]');await ds.first().waitFor();assert.equal(await ds.count(),2);
   await ds.first().click();await idle();await active().getByText('下一处',{exact:true}).click();await ds.last().click();await idle();
   const revised=await page.evaluate(async()=>{const {state}=await import('./assets/runtime/storage.js'),{corrections}=await import('./assets/runtime/closing-core.mjs');return corrections(state.imports.reading.record,state.through.draft.proposals.text);});assert.equal(revised.record.regions.map(x=>x.text).join('\n'),'甲己\n丙丁');assert.equal((await data()).imports.reading.lines[0].text,'甲乙');});
 await check('D22 six reference tiers and blocked machine draft',async()=>{
    await go('D22');await active().locator('[data-op=clTier]').click();
    assert.equal(await active().locator('[data-op=tier] option').count(),6);
    await active().locator('[data-op=tier]').selectOption('machine-unchecked');
    assert.ok((await active().innerText()).includes('不能作为CER'));assert.equal(await active().locator('.metrics').count(),0);
  });
  await check('model cache missing redirects to preflight without downloading',async()=>{
   await go('D11');await active().locator('[data-op=which][data-val=运行]').click();await idle();
   await active().locator('[data-op=rtRun]').click();await idle();
   assert.match(await active().locator('[role=status]').innerText(),/课前检查|未缓存/);
 });
 await check('shared checklist/conventions survive refresh and concepts return',async()=>{
   await go('D19');await active().locator('[data-op=proofTab][data-val="规范"]').click();
   await active().locator('[data-proof=ruleText]').fill('保留原字形，浏览器验收');
   await active().locator('[data-op=coRule]').click();await active().getByText('已保存第 1 条，已读回核对。').waitFor();await idle();await page.reload();await page.waitForSelector('deck-container');
   await go('D18');await active().locator('[data-op=proofTab][data-val="自查"]').click();
   assert.equal((await data()).through.draft.severity[2],2);
   await go('D19');assert.equal(await active().locator('[data-proof=ruleText]').inputValue(),'保留原字形，浏览器验收');
   await page.locator('[data-entry="concepts"]').click();await active().locator('[data-op=term]').selectOption('连接时序分类');
   await active().locator('a[href="#D07"]').waitFor();await active().locator('[data-op=back]').first().click();
   assert.equal(await active().locator('[data-proof=ruleText]').inputValue(),'保留原字形，浏览器验收');
 });
 await check('presenter bidirectional sync',async()=>{const promise=context.waitForEvent('page');await page.locator('[data-act="presenter"]').click();const presenter=await promise;await presenter.waitForSelector('deck-presenter');await go('D08');await presenter.waitForFunction(()=>document.querySelector('deck-presenter')?.id==='D08');await presenter.locator('[data-act="next"]').click();await page.waitForFunction(()=>document.querySelector('deck-slide.current')?.getAttribute('slide-id')==='D09');await presenter.close();});
 await check('exports and bad restore preserve complete through record',async()=>{await go('D24');const old=(await data()).through,downloads=[];page.on('download',d=>downloads.push(d));await active().locator('[data-op=clArchive]').click();await active().locator('[data-op=clExport]').click();await idle();await active().locator('[data-op=clMD]').click();await idle();await page.waitForTimeout(100);assert.equal(downloads.length,2);await active().locator('[data-op=clRestore]').setInputFiles({name:'bad.json',mimeType:'application/json',buffer:Buffer.from('{"version":"wrong"}')});await idle();assert.deepEqual((await data()).through,old);});
 await check('G1 four browser UI states via engine test route',async()=>{const ctx=await browser.newContext();await ctx.route('**/assets/ocr/engines.js',route=>route.fulfill({contentType:'text/javascript',body:`export async function preflight(id,action){const s=id.includes('deim')?'缓存缺失':id.includes('30')?'SHA不符':id.includes('50')?'会话失败':'热身成功';return {id,status:s,fixture:true,bytes:s==='缓存缺失'?0:123,sha256:'test-fixture',session:s==='热身成功'?{backend:'wasm',threads:1}:null,output:{text:'史德',contains:true},error:s==='会话失败'?'synthetic session failure':null};}export async function runNDLLine(){return {text:'才學識'};}` }));const p=await ctx.newPage();await p.goto(base+'preflight.html');await p.waitForSelector('[data-all]');for(const [id,act,text]of[['deim-s-1024x1024.onnx','inspect','缓存缺失'],['parseq-ndl-30.onnx','inspect','SHA不符'],['parseq-ndl-50.onnx','session','会话失败'],['parseq-ndl-100.onnx','warmup','热身成功']]){await p.locator(`[data-id="${id}"][data-action="${act}"]`).click();await p.locator(`[data-model="${id}"] td`).nth(1).locator('b').filter({hasText:text}).waitFor();}await ctx.close();});
}catch(e){report.errors.push(e.stack);}finally{await browser.close();await fs.writeFile(out+'/browser-round2.json',JSON.stringify(report,null,2)+'\n');console.log(JSON.stringify({checks:report.checks.length,failed:report.checks.filter(x=>x.result!=='passed'),pages:report.pages.length,errors:report.errors},null,2));if(report.errors.length||report.checks.some(x=>x.result!=='passed'))process.exitCode=1;}
