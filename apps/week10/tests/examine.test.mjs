// 候选，未经教师确认。仅用教学构造与公开件。
import test from 'node:test';
import assert from 'node:assert/strict';
import L from '../prototype/w10-lib.js';
const read=page_state=>L.importThrough(JSON.stringify({...L.emptyThrough(),page_state}));
for(const d of ['1900-02-29','1898-13','1898-09-31','1898-00-01','1898-9','待查','']){
  test('日期边界 '+d,()=>assert.equal(L.calendar(d),null));
}
test('整年、闰年、月末按范围算',()=>{
  assert.deepEqual(L.dateGap('2000-01-01','2000'),{lo:0,hi:365,label:'跨过阈值'});
  assert.equal(L.dateGap('2000-02-01','2000-02').hi,28);
  assert.equal(L.dateGap('1898','1904').label,'事后的叙述');
});
test('反序、阈值与缺失',()=>{
  assert.equal(L.dateGap('1898-09-20','1898-09-29',9).label,'当时的文本');
  assert.equal(L.dateGap('1898-09-20','1898-09-29',8).label,'事后的叙述');
  assert.equal(L.dateGap('1898-09-20','1898-09-19').label,'早于事件');
  assert.equal(L.dateGap('1898-09-20','').label,'待查');
});
for(const a of ['一月','二月','1月','2月']){
  test('月份不能误中 '+a,()=>assert.deepEqual(L.dateHits('十一月十二月11月12月',a),[]));
}
test('抽查列出所有相同月日',()=>assert.equal(L.dateHits('六月二十日甲，6月20日乙','6月20日').length,2));
test('同一步人和模型标注可逐一对应',()=>{
  const xs=L.parseTimeline('6月29日 甲寄出［材料：6月29日］\n6月30日 乙回复［推测］',{run_id:'case'});
  assert.deepEqual(xs.map(x=>[x.step_id,x.label,x.action]),[['case-s1','材料','甲寄出'],['case-s2','推测','乙回复']]);
});
test('同一简表行可配两步，缺失按行',()=>{
  const r=L.matchTimeline([{row:1,date_raw:'6月'},{row:2,date_raw:'8月'}],['6月1日','7月1日'].map(date_raw=>({base_row:1,date_raw})));
  assert.deepEqual(r.count,{相合:1,多出:0,缺失:1,日期不符:1});
});
for(const algorithm of ['difflib','lcs']){
  test(algorithm+' 归一改变结果，原始下标保留',()=>{
    const a='國人人',b='国人々',opts={unit:'char',algorithm};
    assert.equal(L.align(a,b,{...opts,normalize:['kyujitai','odoriji']}).stats.variants,0);
    const r=L.align(a,b,opts);
    for(const v of r.variants)if(v.a_span)assert.equal(a.slice(...v.a_span),v.a_text);
    assert.ok(r.stats.variants);
  });
}
const text='|编号|类别|\n|---|---|\n|V01|删|\n|V02|改|\n|V03|其他|';
const score=(t,ex=[])=>L.scoreVariants(t,['V01','V02','V03'],['删','改'],{V01:'删',V02:'删',V03:'改'},ex);
test('换示例只改变分母和计入的标注',()=>{
  const a=score(text),b=score(text,['V02']);
  assert.deepEqual(a.model,b.model);
  assert.equal(a.ag.N,2);assert.equal(a.ag.po,.5);
  assert.equal(b.ag.po,1);assert.equal(b.ag.kappa,null);
});
test('重复、未知、歧义和无记录都不计分',()=>{
  assert.equal(score(text+'\n|01|改|\n|V02|删改|').ag.N,0);
  assert.equal(score('').ag.po,null);
  assert.equal(score(text.replace('|V02|改|','|V02|删改|')).ag.N,1);
});
for(const [id,bad] of Object.entries({
 D05:[{thr:-1},{edits:{a:null}},{use:{x:[]}}],
 D06:[{cond:'D1B'},{tab:5},{rows:{paste:{x:'-1'}}},{paste:1}],
 D07:[{mine:{r:1}},{toyB:[]},{reveal:'false'}],
 D08:[{unit:'line'},{normalize:['none']},{a:'other'},{ta:123},{algorithm:'x'}],
 D09:[{ex:['V01','V01']},{mine:{V01:'别类'}},{ex:['V21']},{tab:4}]
}))bad.forEach((v,j)=>test(id+' 拒收损坏备份 '+j,()=>assert.equal(read({[id]:v}).ok,false)));
test('五页同时重载，不丢原有判断、样本和位置',()=>{
 const ps={D05:{thr:8,doc:3},D06:{paste:'6月1日 甲',rows:{paste:{'paste-s1':'4'}}},D07:{toyB:null,mine:{a:{b:'自知'}}},D08:{ta:'甲',tb:'乙',normalize:['width'],offsets:{variant:1}},D09:{mine:{V01:'改变语气'},ex:['V01']}};
 assert.deepEqual(read(ps).record.page_state,ps);
});
for(const when of ['1879年6月20日','1948年','明治二十四年6月20日','6月31日','6月30—20日']){
  test('日期不得误计相合 '+when,()=>{
    const [step]=L.parseTimeline(when+' 甲稿');
    const m=L.matchTimeline([{row:1,date_raw:'6月20日'}],[{...step,base_row:1}]);
    assert.equal(m.count.日期不符,1);
  });
}
test('出处另起一行也要遮住，不能冒作下一步',()=>{
  const rows=L.parseTimeline('7月23日 乙改稿\n［材料：7月23日］\n8月26日 丙\n追加说明［推测］');
  assert.deepEqual(rows.map(x=>[x.action,x.label]),[['乙改稿','材料'],['丙 追加说明','推测']]);
});
test('自填与自署均不带推定依据',()=>{
  const d={signed:'1898-09-29',signed_raw:'署九月',own:'1898-09-21',alt:[{date:'1904',basis:'推定的下限'}]};
  const own=L.writingChoice(d,'own');
  assert.equal(own.when,d.own);
  assert.equal(own.alt,null);
  assert.match(own.basis,/自填/);
  assert.equal(L.writingChoice(d,'signed').basis,d.signed_raw);
  assert.equal(L.writingChoice(d,'alt0').basis,d.alt[0].basis);
});
test('恢复时无自署回到约数，有自署回到自署，越界推测项不用',()=>{
  const d={signed:'',alt:[{date:'1890',basis:'约数'}]};
  assert.equal(L.writingChoice(d).use,'alt0');
  assert.equal(L.writingChoice(d,'alt20').when,'1890');
  assert.equal(L.writingChoice({...d,signed:'1870-07-13'}).use,'signed');
});
for(const [when,expected] of [['6月20','相合'],['6月21','日期不符'],['6月31','日期不符'],['6月0','日期不符'],['6月211','日期不符'],['六月二十一','日期不符'],['６月２１','日期不符'],['6月','相合'],['6月21—23','日期不符'],['6月23—21','日期不符'],['6月21前后','相合']]){
  test('第 4 行按实际日数或区间配行 '+when,()=>{
    const [step]=L.parseTimeline(when+' 甲稿');
    const m=L.matchTimeline([{row:4,date_raw:'6月20日'}],[{...step,base_row:4}]);
    assert.equal(m.rows[0].match,expected);
  });
}
test('查录文也保留日数，不能误报同月或同尾数月份',()=>{
  assert.deepEqual(L.monthDayForms('六月二十一'),['六月二十一日','6月21日']);
  assert.deepEqual(L.monthDayForms('6月31'),[]);
  assert.equal(L.checkLabelDate({label:'材料',date_raw:'6月21'},'六月二十日').status,'not-found');
  assert.equal(L.checkLabelDate({label:'材料',date_raw:'1月1'},'十一月一日').status,'not-found');
  assert.equal(L.checkLabelDate({label:'材料',date_raw:'6月21'},'六月二十一日').status,'found');
});
for(const [label,expected] of [
  ['6月21，第397页','not-found'],['6月21日，第397页','not-found'],
  ['6月20，第397页','found'],['年表 六月二十、原页397','found'],
  ['原书397页，６ 月 ２１','not-found'],['6月31，第397页','no-date'],
  ['6月廿一，第397页','no-date'],['第397页','no-date'],['6月中下旬','found']
]){
  test('出处定位保留日期精度 '+label,()=>{
    const source='六月二十日甲呈甲稿。';
    const result=L.checkLabelDate({label:'材料',label_date:label,date_raw:'6月20日'},source);
    assert.equal(result.status,expected);
    const hits=L.dateHits(source,label);
    assert.equal(hits.length,expected==='found'?1:0);
    if(hits.length)assert.equal(source.slice(0,hits[0][1]),label==='6月中下旬'?'六月':'六月二十日');
  });
}
