// 候选，未经教师确认。只用公开卡片和教学构造。
import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {voices,relations,incoming,tally,sameVolume,editions,plan,conditions,previewText,ledger,notebookSteps} from '../src/lib/notebook.ts';
import {SEED_CARDS,CARD_SOURCES,cardMarkdown,noteUri,isExactEvidence} from '../src/lib/card-box.ts';
import {MARKDOWN_TEMPLATES} from '../src/lib/markdown-templates.ts';
import {groups,terms} from '../src/lib/opening.ts';
import {addressProblem} from '../src/lib/records.ts';
import {linksIn,cutText} from '../src/lib/reading.ts';
import {isResearchNoteKey} from '../src/lib/browser-notes.ts';
const read=f=>JSON.parse(readFileSync(f,'utf8'));
const data=read('src/assets/data/pages.json'),aux=read('src/assets/data/page-enrichment.json');
for(let i=20;i<25;i++)test('D'+i+' 页题、任务、讲者备注和首讲回链',()=>{
 const page=data[i];
 assert.deepEqual(page,read('../../docs/week04/page-map.json')[i]);
 assert.equal(aux[i].task,page.student_operation);
 assert.equal(aux[i].observe,page.observable_output);
 assert.equal(page.lesson_evidence,aux[i].evidence);
 assert.ok(readFileSync('src/index.html','utf8').includes('notes="'+page.notes+'"'));
 assert.ok(groups[i].every(t=>terms[t]&&read('src/assets/data/glossary.json').categories.flatMap(c=>c.terms).some(g=>g.term===t&&data.some(d=>d.id===g.first_slide))));
 if(i!==21)assert.ok(notebookSteps[page.id].length>=3);
});
test('四种成分与没有调用模型的情形',()=>{
 assert.deepEqual(voices.map(r=>r[0]),['原话','释义','推断','机器候选']);assert.match(voices[3][1],/未调用/);
});
test('六张预置卡与六处段落地址一一对应',()=>{
 assert.equal(SEED_CARDS.length,6);assert.equal(new Set(SEED_CARDS.map(c=>noteUri(c.id))).size,6);
 SEED_CARDS.forEach((c,i)=>{
  assert.ok(c.citations[0].reason.trim());assert.equal(c.citations[0].uri,CARD_SOURCES[i].uri);
  assert.ok(cardMarkdown(c).includes(noteUri(c.id)));assert.ok(isExactEvidence(c.citations[0].uri));
 });
});
test('相同页级地址不足以作为段落，拒绝双 rev',()=>{
 const u=CARD_SOURCES[4].uri;
 assert.ok(!isExactEvidence(u.split('&')[0]));assert.ok(addressProblem(u+'&rev=x'));assert.ok(!addressProblem(u));
});
test('第 04 卡指向 03，索引入口不充当理由',()=>{
 assert.ok(SEED_CARDS[3].body.includes(noteUri(SEED_CARDS[2].id)));
 assert.equal(relations.length,3);assert.match(relations[2][2],/尚未/);
});
test('同一说法从提及改成明确引用',()=>{
 const row={from:'乙',to:'',mention:'甲'};
 assert.deepEqual(incoming([row],'甲'),{linked:[],mentioned:['乙']});
 assert.deepEqual(incoming([{...row,to:'甲'}],'甲'),{linked:['乙'],mentioned:[]});
});
test('同段转述、异段和出处缺失分开计',()=>{
 const a=CARD_SOURCES[2].uri,b=CARD_SOURCES[3].uri;
 assert.deepEqual(tally([a,a,'']),{notes:3,locations:1,missing:1});assert.equal(tally([a,b]).locations,2);
});
test('题名规范为同值，副本与版次仍不同',()=>{
 assert.deepEqual(sameVolume(editions[0],editions[1]),{title:true,edition:true,copy:false});
 assert.deepEqual(sameVolume(editions[0],editions[2]),{title:true,edition:false,copy:false});
 assert.equal(editions[0][0],'地方 史料选编');
});
test('缺版次不判定同版，空责任者不计人',()=>{
 assert.ok(!sameVolume(['甲','乙',''],['甲','乙','']).edition);
 assert.deepEqual(conditions({creators_json:'[{}]'},0),['0 人','0 份','未填']);
});
test('判定需理由，保留原值与增订说明',()=>{
 assert.throws(()=>plan(2,'同版',' '),/依据/);
 const result=plan(2,'分版','查版本页');
 for(const t of ['地方 史料选编','增订版','查版本页','分版'])assert.ok(result.includes(t));
});
test('独立草稿保留完整地址，读者按编号回查',()=>{
 const a=CARD_SOURCES[0].uri,b=CARD_SOURCES[2].uri;
 const text=[a,b,a].join('\n');assert.equal(previewText(text),'出处 1\n出处 2\n出处 1');
 assert.deepEqual(linksIn(cutText(text).join('')),[a,b]);
});
test('四份模板独立保存，卡片不写进轮次',()=>{
 assert.ok(isResearchNoteKey('week04-cardbox-v1'));
 for(const id of ['D20','D22','D23','D24']){
   assert.ok(MARKDOWN_TEMPLATES[id].text.includes('{{uri}}'));assert.ok(isResearchNoteKey('week04-markdown-'+id));
 }
 assert.deepEqual(data.slice(20,25).filter(p=>ledger(p.id)).map(p=>p.id),['D20','D23']);
});
test('阅读卡片时先处理完整内部链接，下载仍有原地址',async()=>{
 const {cardText}=await import('../src/lib/notebook.ts');
 for(const i of [1,3]){
  const card=SEED_CARDS[i];
  assert.ok(!cardText(card.body).includes('patchouli://'));
  assert.match(cardText(card.body),/《.+》/);
  assert.ok(cardMarkdown(card).includes(noteUri(SEED_CARDS[i-1].id)));
 }
});
test('草稿预览按原顺序编号，带标题的链接读得出两端',()=>{
 const a=CARD_SOURCES[2].uri,b=CARD_SOURCES[3].uri;
 assert.equal(previewText('[甲]('+a+') 与 [乙]('+b+')'),'甲〔出处 1〕 与 乙〔出处 2〕');
});
test('D21 建卡主按钮在卡片正文外，悬停与键盘聚焦均保留高对比文字',()=>{
  const css=readFileSync('src/global/notebook.css','utf8');
  const rule=css.split('}').find(r=>r.includes('.op-D21')&&r.includes('button.op-source:is(:hover,:focus-visible)'));
  assert.ok(rule&&!rule.split('{')[0].split('*/').at(-1).includes('.id-stack'));
  const declarations=rule.split('{').pop();
  const luminance=hex=>{
    const channels=hex.length===3?[...hex].map(c=>c+c):hex.match(/../g);
    return channels.reduce((sum,c,i)=>{
      const v=parseInt(c,16)/255;
      return sum+[.2126,.7152,.0722][i]*(v<=.04045?v/12.92:((v+.055)/1.055)**2.4);
    },0);
  };
  const fg=luminance(declarations.match(/(?:^|;)\s*color:\s*#([a-f0-9]+)/i)[1]);
  const bg=luminance(declarations.match(/(?:^|;)\s*background:\s*#([a-f0-9]+)/i)[1]);
  assert.ok((fg+.05)/(bg+.05)>=4.5);
});
import {previewRows,previewSource} from '../src/lib/notebook.ts';
const makePanels=text=>previewRows(text,linksIn(text),cutText);
const citation=i=>'['+CARD_SOURCES[i].label+']('+CARD_SOURCES[i].uri+')';
test('D23 两条摘记分别带回原页，表格分隔符不单列',()=>{
 const text='## 技术采用的条件（教学转述）\n| 摘记 | 原页 | 待核 |\n|---|---|---|\n| 甲 · 地方经验 | '+citation(2)+' | 依据是否独立？ |\n| 乙 · 环境条件 | '+citation(3)+' | 依据是否独立？ |';
 const panels=makePanels(text);
 assert.deepEqual(panels.map(r=>r.source),[-1,-1,0,1]);
 for(const i of [2,3,2]){
   const row=panels[i];
   assert.ok(row.body.includes(i===2?'第151页〔出处 1〕':'第122页〔出处 2〕'));
   assert.equal(linksIn(text)[previewSource(row.source,-1,2)],CARD_SOURCES[i].uri);
   assert.ok(row.body.endsWith('依据是否独立？'));
 }
 assert.equal(previewSource(panels[3].source,0,2),0);
 assert.equal(previewSource(panels[3].source,-1,2),1);
});
test('D23 同源可复用，标号按全文。多处或无出处不能误选',()=>{
 const panels=makePanels([citation(4),'| 甲 | '+citation(2)+' |','| 乙 | '+citation(2)+' |',citation(2)+' 与 '+citation(3),'文字里手写出处 2'].join('\r\n'));
 assert.deepEqual(panels.map(r=>r.source),[0,1,1,-1,-1]);
 assert.ok(panels[2].body.includes('出处 2'));
 assert.equal(previewSource(-1,-1,3),-1);
 assert.equal(previewSource(-1,2,3),2);
});
test('D23 长行跨段仍按同一出处定位，空表不出现孤立竖线',()=>{
 const panels=makePanels('| '+ '甲'.repeat(120)+' | '+citation(3)+' |');
 assert.ok(panels.length>1&&panels.every(r=>r.source===0&&r.body.trim()!=='|'));
 assert.deepEqual(makePanels('\n| --- | --- |\n\n')[0],{body:'空白段',source:-1,offset:0});
});
