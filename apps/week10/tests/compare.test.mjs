// 候选，未经教师确认。只用教学构造。
import test from 'node:test';
import assert from 'node:assert/strict';
import L from '../prototype/w10-lib.js';
const src='〔原刊第198页〕黄彰某〔原刊第199页〕黄\n彰健〔原刊第201页〕丁';
test('核页要区分姓名前两字、全串和缺页',()=>{
  assert.deepEqual(L.citedPages('原刊第198—201页','黄彰健（1970）',src).map(x=>x.state),['仅前两字','姓名串命中','不在节录','未见姓名串']);
});
test('书页与空格均不借邻格的原刊页',()=>{
  for(const cell of ['第198页','原书第198页',''])assert.deepEqual(L.citedPages(cell,'黄彰健',src),[]);
});
test('倒序和过大区间留人工复查，重复页只列一次',()=>{
  const a=L.citedPages('原刊第199-198页、原刊第198至999页、原刊第199页 原刊第199页','黄彰健',src);
  assert.equal(a.length,3);assert.equal(a.filter(x=>x.text).length,1);
});
test('没有原刊节录不判引错',()=>assert.equal(L.citedPages('原刊第198页','甲','')[0].state,'未载入节录'));
test('给表、直接列和无表',()=>{
  assert.equal(L.checkGrid('甲乙'),null);
  assert.equal(L.checkGrid('|学者|学者|\n|乙|甲|'),null);
  assert.equal(L.checkGrid('|学者|主张|\n|乙|甲|丙|'),null);
  assert.equal(L.checkGrid('｜学者｜主张｜\n｜---｜---｜\n｜乙｜甲｜').rows[0].主张,'甲');
});
test('九家合列姓名按一家计',()=>{
 const roster=[{scholar:'甲某、乙某',aliases:['甲某','乙某']}];
 assert.equal(L.namedViews('乙某',roster).length,1);
 assert.equal(L.namedViews('甲某 乙某',roster).length,1);
});
test('手动修订名单保留检索与空并集区别',()=>{
 const roster=[{name:'甲某',aliases:['甲']},{name:'乙某',aliases:['乙']}];
 assert.deepEqual(L.rosterNames('甲',roster,{甲某:false,乙某:true}),['乙某']);
 assert.deepEqual(L.pairwiseJaccard([[],[],['甲某']]).pairs,[null,0,0]);
 assert.equal(L.pairwiseJaccard([[],[]]).mean,null);
});
test('效果句归一条件无序，字母和词不能互借',()=>{
 assert.equal(L.effectKey('word',['case','punct']),L.effectKey('word',['punct','case']));
 assert.notEqual(L.effectKey('char'),L.effectKey('word'));
 assert.notEqual(L.effectKey('word',['punct']),L.effectKey('word'));
});
const restore=page_state=>L.importThrough(JSON.stringify({...L.emptyThrough(),page_state}));
for(const [p,bad] of Object.entries({
 D10:[null,{effects:[null]},{effects:[{text:42,variant_id:'V01'}]},{unit:'sentence'},{normalize:['other']},{cond:'D4A'},{tab:4}],
 D11:[{mine:{甲:'不一定'}},{reveal:1},{offsets:{person:-1}}],
 D12:[{mine:[1,2]},{checks:{abc:null}},{checks:{abc:{x:'误'}}},{votes:[]},{omissions:{r:null}},{samples:1}],
 D13:[{struck:[2,2]},{struck:[4]},{mine:{0:'结论'}},{reveal:'1'}],
 D14:[{edit:{a:{x:0}}},{cond:'C02A'},{judge:{a:{x:'冲突'}}},{example:'是'},{toy:{n:null}},{tab:5}]
}))for(const o of bad)test(p+' 拒绝异常 '+JSON.stringify(o),()=>assert.equal(restore({[p]:o}).ok,false));
test('旧版分栏、效果句与判定可重载',()=>{
 assert.ok(restore({D10:{effects:[{text:'例句',variant_id:'V10'}]},D11:{mine:{甲:'未定'}},D12:{mine:'1,2',checks:{r:{'0|1':'一致'}}},D13:{struck:[1]},D14:{judge:{r:{甲:'对不上'}}}}).ok);
});
