/* 第十三周 D18、D20 共用数据。候选，未经教师确认。 */
(() => {
  'use strict';
  const {D,pct,store}=window.W13;
  const TKEY = 'through';
  const TDEF = { task: '', input: '', output: '', candidates: '', zeroshot: '', source: '', norm: '', tail: '', noise: '', unit: '', unitWhy: '', layer: '', verifiable: '', tool: '', where: '', unpublished: '', deploy: '', retest: '', claim: '', checks: '' };

  let pending;
  const T = {
    get(){
      const r=pending||store.get(TKEY,{});
      return {...TDEF,...Object.fromEntries(Object.entries(r||{}).filter(([k,v])=>Object.hasOwn(TDEF,k)&&typeof v==='string'))};
    },
    set(patch){
      const r={...T.get(),...patch};
      if(!T.save(r))pending=r;
      return r;
    },
    save(r){
      store.set(TKEY,r);
      const got=store.get(TKEY,null);
      if(!got||Object.keys(TDEF).some(k=>got[k]!==r[k]))return false;
      pending=null;
      return true;
    },
    get temporary(){return !!pending;}
  };
  window.W13.through=T;
  const CARD7 = [['base', '基座模型与版本'], ['data', '训练数据的来源与许可'], ['norm', '标签所依据的录文规范'], ['split', '数据怎样划分'], ['result', '测试集上的成绩（按类别分列）'], ['errors', '已知会出错的情形'], ['logs', '训练配置与日志存在哪里']];
  function exampleCard() { // 据讲义结语示例与 C-04 运行记录（4B＋LoRA）
    const r = (D.c04?.runs || []); const z = r.find((x) => x.label === '4B 零样本'), f = r.find((x) => x.label === '4B＋LoRA');
    return { base: 'Qwen3-4B-Instruct-2507（Hugging Face 提交 cdbee75）；MLX-LM 0.32.2，LoRA 秩 8，最后 16 层', data: '《宋史》卷 310—330 传记 138 篇（维基文库公开本，原文公有领域，页面整理 CC BY-SA 4.0）',
      norm: '本人所定的抽取规范 v0.2（13 个字段，每项附依据原句与判断类型）', split: '按卷划分：训练 102 篇、验证 17 篇、测试 19 篇；同卷传记只进一份',
      result: `测试集 23 段 11 个单值字段严格正确率：零样本 ${pct(z?.macro_strict)} → LoRA ${pct(f?.macro_strict)}；宰執任命 F1（宽松）${z?.zaizhi?.zaizhi_lenient?.f1?.toFixed(2)} → ${f?.zaizhi?.zaizhi_lenient?.f1?.toFixed(2)}`,
      errors: '"初任"常录多或录少；量化到 Q4_K_M 后 23 段里 4 段 JSON 不合法（演示⑦）', logs: 'runs/records/B4_c04_train_20261206-1110/（配置、日志、逐条预测）' };
  }
  function cardFrom(R) {
    return { base: R.candidates, data: R.source || '', norm: R.norm, split: R.unit ? `${R.unit}${R.unitWhy ? '；' + R.unitWhy : ''}` : '', result: R.retest, errors: [R.tail && '长尾类别：' + R.tail, R.deploy && '部署后：' + R.deploy].filter(Boolean).join('；'), logs: R.tool ? `${R.tool}；${R.where || ''}` : '' };
  }
  const cardMd = (c, title) => `# ${title}\n\n` + CARD7.map(([k, l]) => `- **${l}**：${c[k] || '（未填）'}`).join('\n') + '\n';
  const QUESTION = '什么时候值得为自己的材料训练一个模型，又怎样知道它学会了？';
  const WRONG = '"我从材料里随机抽一成做验证，模型得了 92 分，所以它学会了我的材料。"';
  const STAGES = [
    { id: 'task', name: '任务与候选', page: 'D04', q: '那件事是什么任务？先拿谁零样本试？', keys: ['task', 'input', 'output', 'candidates', 'zeroshot'] },
    { id: 'data', name: '标签与长尾', page: 'D05', q: '材料从哪来、许可是什么？标签按什么规范写？哪些类别是长尾？怎样抽查？', keys: ['source', 'norm', 'tail', 'noise'] },
    { id: 'split', name: '划分', page: 'D07', q: '按什么单位分训练、验证、测试？', keys: ['unit', 'unitWhy'] },
    { id: 'layer', name: '训练哪一层', page: 'D09', q: '要不要训练？动哪一层？结果能不能程序判对错？', keys: ['layer', 'verifiable'] },
    { id: 'tool', name: '工具与地点', page: 'D15', q: '用什么工具，在哪里训练？材料能不能离开本机？', keys: ['tool', 'where', 'unpublished'] },
    { id: 'test', name: '测试与部署', page: 'D17', q: '测试集上怎样考？转换、量化以后再考了吗？', keys: ['retest', 'deploy'] },
    { id: 'claim', name: '有限论断', page: 'D18', q: '你能说它"学会了"什么，到什么程度？', keys: ['claim', 'checks'] }];
  const UNITS = ['按书', '按作者或写工', '按卷宗或卷', '按行或按条随机'];
  const SELF = ['测试集里的书（作者、卷）一份也没进过训练', '成绩按类别分列，单列了长尾', '零样本的成绩也写了', '转换或量化以后又考了一次', '未刊材料没有离开本机', '训练配置与日志存好了'];
  const TLBL = { task: '任务', input: '输入', output: '输出', candidates: '候选模型', zeroshot: '零样本试的结果', source: '材料来源与许可', norm: '标签规范', tail: '长尾类别', noise: '抽查办法', unit: '划分单位', unitWhy: '为什么这样分', layer: '训练哪一层', verifiable: '能否由程序判对错', tool: '工具', where: '在哪里训练', unpublished: '含未刊材料', deploy: '转换、量化以后', retest: '测试集上怎样考', claim: '有限论断', checks: '自查' };
  function throughMd(R) {
    const L = [`# 我的模型使用说明（第十三周贯穿记录）`, '', `问题：${QUESTION}`, `待检查的回答：${WRONG}`, ''];
    STAGES.forEach((st, i) => { L.push(`## ${i + 1} ${st.name}（${st.page}）`, `${st.q}`, ''); st.keys.forEach((k) => L.push(`- ${TLBL[k] || k}：${R[k] || '（未填）'}`)); L.push(''); });
    L.push(`导出：${((t) => `${t.getFullYear()}-${String(t.getMonth() + 1).padStart(2, '0')}-${String(t.getDate()).padStart(2, '0')} ${String(t.getHours()).padStart(2, '0')}:${String(t.getMinutes()).padStart(2, '0')}`)(new Date())}（本机时间）`, '', '```json', JSON.stringify({ week: 13, through: R }), '```', '');
    return L.join('\n');
  }
  const picks={
    input:['文本','图像','表格'],output:['标签','文本','向量','框'],unit:UNITS,
    layer:['不训练（提示、检索、限定格式）','LoRA 有监督微调','继续预训练','偏好或强化学习','从零预训练'],
    verifiable:['能，写得出评分程序','部分能','不能'],unpublished:['是','否'],where:['本机','学校或实验室服务器','云端租用']
  };
  function readRecord(txt){
    const src=txt.trim().replace(/\r\n/g,'\n');
    const md=src.startsWith('# 我的模型使用说明');
    const block=src.match(/\n```json\n([^\n]+)\n```$/);
    const o=JSON.parse(md&&block?block[1]:src),r=o?.through;
    if(o?.week!==13||!r||Array.isArray(r)||typeof r!=='object'||Object.keys(r).length!==Object.keys(TDEF).length)
      throw Error('记录结构不全');
    for(const k of Object.keys(TDEF)){
      const v=r[k];
      if(!Object.hasOwn(r,k)||typeof v!=='string'||(v&&picks[k]&&!picks[k].includes(v)))throw Error('字段错误');
    }
    const checks=r.checks?r.checks.split('|'):[];
    if(checks.some(x=>!SELF.includes(x))||new Set(checks).size!==checks.length||!Object.values(r).some(x=>x.trim()))throw Error('记录内容无效');
    return {...TDEF,...r};
  }
  window.W13.records={CARD7,exampleCard,cardFrom,cardMd,QUESTION,WRONG,STAGES,UNITS,SELF,TLBL,picks,throughMd,readRecord,TDEF};
})();
