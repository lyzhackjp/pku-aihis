/* 第十周页面组件（四）：第二批 D21｜候选，未经教师确认｜2026-11-17 */
(() => {
  'use strict';
  const { esc, register } = window.Deck;
  const W = window.W10, { L, Mat, Through, Lab, cardBox, answerCell, sourceBox, needPack, toSheet, sendBtn, marked } = W;
  const S = window.W10_STATIC;
  const fmt = (x, d = 3) => (x == null || Number.isNaN(x) ? '—' : String(Math.round(x * 10 ** d) / 10 ** d));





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
