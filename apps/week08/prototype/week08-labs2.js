/* 第八周页面组件（二）：共用图操作。依赖 week08-labs.js 导出的 window.W8L。 */
(() => {
  'use strict';
  const W = window.W8;

  /* 讲义 @fig-toy 的点位（pt），按比例放大，保持与讲义图一致。 */
  const TOY_POS = { 甲: [30, 20], 乙: [30, 92], 丙: [90, 56], 丁: [150, 56], 戊: [210, 56], 己: [270, 20], 庚: [270, 92] };
  const toyP = (g) => g.nodes.map((n) => { const p = TOY_POS[n.id]; return p ? [40 + p[0] * 1.6, 30 + p[1] * 2.2] : [240, 120]; });

  /* 在材料上叠加使用者加删的边，得到“工作中的”无向图。 */
  function workGraph(m, edits) {
    const base = W.graph(m, { directed: false, allNodes: true }), key = (a, b) => JSON.stringify([a, b].map(String).sort());
    const set = new Map(base.edges.map((e) => [key(e.s, e.t), e]));
    for (const [a, b, op] of edits) { if (!base.index.has(String(a)) || !base.index.has(String(b))) continue; const k = key(a, b); if (op === 'add') set.set(k, { s: a, t: b, w: 1, recs: [{ type: '（本页添加）' }], added: true }); else set.delete(k); }
    return { nodes: base.nodes, index: base.index, directed: false, edges: [...set.values()], records: set.size };
  }

  window.W8L.workGraph = workGraph;
  window.W8L.toyP = toyP;
})();
