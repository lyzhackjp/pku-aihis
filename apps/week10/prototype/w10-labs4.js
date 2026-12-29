/* 第十周页面组件（四）：第二批 D13、D21｜候选，未经教师确认｜2026-11-17 */
(() => {
  'use strict';
  const { esc, register } = window.Deck;
  const W = window.W10, { L, Mat, Through, Lab, cardBox, answerCell, sourceBox, needPack, toSheet, sendBtn, marked } = W;
  const S = window.W10_STATIC;
  const fmt = (x, d = 3) => (x == null || Number.isNaN(x) ? '—' : String(Math.round(x * 10 ** d) / 10 ** d));



  /* ================= D13 论证缺口 ================= */
  const DEBATE = [
    { guo: '张一麐记袁世凯"寓海淀旅店"时与谭嗣同夜谈；袁在京有海淀、法华寺两处寓所，所以谭走后袁或赶到靠近颐和园的海淀（第 34—35 页）', liu: '袁七月三十日、八月初一日住海淀，初二至初四日住城内法华寺，"各方面史料参证"；张一麐所记"可以肯定是误记"（第 48 页）', ref: '前提', note: '这条材料是否可靠' },
    { guo: '袁在京遍访权贵，要找能引见或传讯者不难；亲随回忆谭走后袁"匆匆去某亲王处"，当指庆王奕劻（第 35 页）', liu: '慈禧归政后，她那里只有亲贵可以"递牌请起"；庚子年的函电显示袁与奕劻的关系尚不到可以托庇的地步（第 48—49 页）', ref: '推理', note: '所需的制度条件是否存在' },
    { guo: '袁的自述对初四日"不著一字"，是有所掩饰（第 33 页）', liu: '初四日袁在筹划次日请训与回津向荣禄告密的说辞（第 49 页；作者自称"我以为"）', ref: '推理', note: '双方都从空白推论；刘的替代解释同样没有直接证据', silent: true },
    { guo: '袁事后受护理直隶总督等"非常礼遇"，若非早已告密难以解释（第 35—36 页）', liu: '车站迎接是官场惯例；短期护理直督合乎制度；以后的升迁各有原因（第 53 页）', ref: '推理', note: '同一现象另有解释' },
  ];
  class Debate extends Lab {
    defaults() { return { mine: {}, reveal: false, struck: [] }; }
    render() {
      const s = this.s, done = DEBATE.filter((_, i) => s.mine[i]).length, same = DEBATE.filter((d, i) => s.mine[i] === d.ref).length;
      const prem = ['P1 袁初四日夜到了海淀', 'P2 在京能找到传讯者（庆王）', 'P3 自述对初四日的沉默是掩饰', 'P4 事后礼遇须以早已告密来解释'];
      this.out(`<table class="items"><tr><th>#</th><th>郭卫东 2002：前提与推论</th><th>刘路生 2005：反驳</th><th>反驳落在哪里（学生选）</th>${s.reveal ? '<th>本课判定</th>' : ''}<th></th></tr>
        ${DEBATE.map((d, i) => `<tr class="${d.silent ? 'w10-key' : ''}"><td>${i + 1}</td><td>${esc(d.guo)}</td><td>${esc(d.liu)}</td><td>${['前提', '推理'].map((v) => `<label class="nowrap"><input type="radio" name="d13-${i}" data-m="${i}" value="${v}" ${s.mine[i] === v ? 'checked' : ''}>反驳${v}</label>`).join(' ')}</td>${s.reveal ? `<td class="${s.mine[i] && s.mine[i] !== d.ref ? 'nil' : ''}">${d.ref}：${esc(d.note)}</td>` : ''}<td>${s.mine[i] ? sendBtn(String(i)) : ''}</td></tr>`).join('')}</table>
        <p class="w10-sum">已选 ${done}／4　<label><input type="checkbox" data-o="reveal" ${s.reveal ? 'checked' : ''}> 显示本课判定</label>${s.reveal ? `　一致 ${same}／${done}` : ''}　<span class="sub">第三行：从一段记载的沉默推出"有所掩饰"，和从同一段沉默推出"在潜心运筹"，是同一种推法。本课判定为 Claude 据两文所拟，教师 2026-11-18 同意按建议；概括为本课所作；页码为《清史研究》原刊页（讲义 @fig-debate）。</span></p>
        <div class="w9-two"><section class="w9-col"><header><b>两位作者的自我限定</b></header><p>郭卫东：初四日告密并引发政变"是笔者的分析所得"，是"一种供大家考问的见解"（第 38 页）。</p><p>刘路生：为徐世昌的行踪提出一种推想之后，随即声明"这只是悬揣，没有事实根据"（第 50 页）。</p></section>
          <section class="w9-col"><header><b>删去自我限定之后</b> <span class="w9-badge teaching-construct">教学构造</span></header><p>"郭卫东证明了袁世凯于初四日在北京告密，并引发了政变。"</p><p class="sub">这一句是本课为说明而写的，不是任何模型的输出：自我限定正是 1.2 说的模型摘要最容易删去的东西。</p></section></div>
        <details><summary>进阶：郭文的四个前提，刘文的反驳打掉了哪几个</summary><p class="sub">点选被反驳到站不住的前提（你的判断）；页面显示郭文结论还剩几个前提支撑（实际计算）。</p>${prem.map((p, i) => `<label class="w10-prem ${s.struck.includes(i) ? 'struck' : ''}"><input type="checkbox" data-st="${i}" ${s.struck.includes(i) ? 'checked' : ''}> ${esc(p)}</label>`).join('')}<p class="w10-sum">结论"袁于初四日在北京告密，是慈禧提前回宫发动政变的最直接原因"还剩 <b>${4 - s.struck.length}</b>／4 个前提支撑。<span class="sub">刘文另有两点（徐世昌初四日告密之说无据；接受告密的是荣禄而非奕劻）页码待补（扩充部分乙三）。茅海建对郭文的评语："提出疑问，长于分析，但在材料上未有进展"（第 4 期第 206—207 页）。</span></p></details>
        <details><summary>进阶：请模型列缺口（案例 C-15），结果只是候选清单</summary><p>Liang 等 2024（当时的 GPT-4，3,096 篇《自然》系列与 1,709 篇 ICLR 论文）：模型意见有三成到四成与至少一位审稿人重合，与两位审稿人互相重合的比例差不多；对象是理工科与医学论文。提示模板（可复制，现场调用时自行使用）：</p><pre class="srcbox">下面是一篇史学论文的论证部分。请列出其中推理有跳步、或反证没有处理的地方，每条写出所涉原文的页码与一句原文。如果你认为没有明显的缺口，就说没有。</pre><p class="sub">你问它"有什么缺口"，它总能说出几条，哪怕文章并没有（第二周的谄媚）。每一条回原文确认后，送入阅读对照单，判定"模型新见"并勾"已回原文确认"才计入。</p></details>`);
    }
    sheetRow(i) { const d = DEBATE[+i]; return { from_page: 'D13', point: d.guo, model_says: null, my_reading: `刘文反驳：${d.liu}；我判为反驳${this.s.mine[+i]}`, verdict: null }; }
    onChange(e) { const t = e.target; if (t.dataset.o) return this.set({ reveal: t.checked }); if (t.dataset.m) { this.set({ mine: { ...this.s.mine, [t.dataset.m]: t.value } }); Through.get().arguments = DEBATE.map((d, i) => ({ row_id: 'D13-' + i, claim: d.guo, rebuttal_type: this.s.mine[i] || null })); Through.save(); } if (t.dataset.st) { const st = new Set(this.s.struck); t.checked ? st.add(+t.dataset.st) : st.delete(+t.dataset.st); this.set({ struck: [...st] }); } }
  }
  register('debate-lab', Debate);

  /* ================= D21 材料包与工具 ================= */
  class Tools extends Lab {
    get noShell() { return false; }
    render() {
      this.out(`<p>本讲的材料清单、导入与接入办法在顶栏 <button class="small" data-x="info">材料说明</button>。</p>
        <div class="w9-two"><section class="w9-col"><header><b>CollateX（多本对齐）</b></header><p>开源，Java 版与 Python 版。Python 版：<code>pip install collatex python-Levenshtein</code>；<code>Collation()</code> 加入见证本，<code>collate(c)</code> 打印对齐表，<code>output="tei"</code> 输出平行分段 TEI。</p>
          <table class="items"><tr><th>程序</th><th>甲</th><th>相同</th><th>异文</th></tr><tr><td>Python difflib（本页 D10 现场计算）</td><td>238</td><td>46</td><td>20</td></tr><tr><td>CollateX 2.3（Python 版，编辑图对齐）</td><td>235</td><td>45</td><td>20</td></tr></table>
          <p class="sub">CollateX 一行据扩充部分丙一（2026-11-16 在云端工作区实际运行）；输出文件当时没有存档，这里只给数字。乙本均为 113 个单位。中日文须先自己切成字或词，再以 JSON 传入。</p></section>
        <section class="w9-col"><header><b>Rdgai（异文分类）</b></header><ol><li>在 TEI 文件头定义类别（<code>interpGrp</code>；D10 的 TEI 导出已带四类）</li><li><code>rdgai gui</code>：手工给一部分异文归类</li><li><code>rdgai validate … --proportion 0.5 --examples 20</code>：一半作示例、一半作答案，出准确率与混淆矩阵报告</li><li>报告满意后 <code>rdgai classify</code> 给其余异文分类</li></ol><p class="sub">据 README（提交 b6607ee）；本课未安装运行。调用商业模型接口，需要 Key，能否接 DeepSeek、Kimi 待查。</p></section></div>
        <div class="w9-two"><section class="w9-col"><header><b>只依据上传文件作答的工具：要记的条件（扩充部分丙二）</b></header><ul><li>工具名与版本（或使用日期）；背后的模型</li><li>上传了哪些文件：题名、版本、来源；扫描本还是有文字层的 PDF</li><li>是否允许联网或使用工具自己的知识</li><li>提问全文、回答全文；回答中的引文是否经工具核实</li></ul><p class="sub">这些条目在 D15 导入时填进声明栏。扫描本没有文字层、知网文字层有错时，引文核对会大量"核不上"：先做 OCR 或换可靠的版本（第六周）。llm-for-zotero：从 Releases 下载 .xpi，Zotero 的 Add-ons 里安装，在设置中填模型提供方（据 README，未安装）。</p></section>
        <section class="w9-col"><header><b>可练习的数据与评测（扩充部分丁二）</b></header><table class="items"><tr><th>名称</th><th>内容</th><th>位置</th></tr>
          <tr><td>NoCha</td><td>1,001 对真假主张，67 部小说；排行榜 2025-07-18 后未更新</td><td>novelchallenge.github.io</td></tr><tr><td>FABLES</td><td>26 部小说的模型摘要与 3,158 条人工标注</td><td>github.com/mungg/FABLES（许可未读）</td></tr><tr><td>LLM-AggreFact</td><td>MiniCheck 汇集的 11 个有据核查数据集</td><td>MiniCheck 仓库</td></tr><tr><td>WikiContradict</td><td>253 例维基百科条目内的真实矛盾</td><td>ibm.biz/wikicontradict（未核）</td></tr><tr><td>HistBench</td><td>414 道历史推理题，29 种语言</td><td>huggingface.co/datasets/jiahaoq/HistBench</td></tr><tr><td>GHDI</td><td>德国史史料德英对照，含埃姆斯电报两本</td><td>germanhistorydocs.org</td></tr></table><p class="sub">这些评测几乎都是英文材料；中日文史学文献上的小测试，可仿照 NoCha 的最小对与 FActScore 的计分自己出题。</p></section></div>`);
    }
    onClick(e) { if (e.target.dataset.x === 'info') document.querySelector('[data-open-info]')?.click(); }
  }
  register('tools-lab', Tools);
})();
