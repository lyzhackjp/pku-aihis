# 第十周 · 人工智能辅助文献阅读

候选，未经教师确认。当前[课堂入口](https://lyzhackjp.github.io/pku-aihis/week10/)共 [23 页](../../docs/week10/page-map.json)，已列入整站构建。见[发布沿革](../../docs/ci-and-release.md#发布沿革)。

## 现状：三批完成（2026-11-18）

- 23 页全部实现（D00—D22）。第一批 14 页（11-16）；第二批 D02、D05、D09、D13、D21（11-17）；第三批 D17 LCS 小例表、D18 TEI 校勘记、D19 最小对计分、D20 逐稿与初稿之争（11-18，课后进阶）。D20 的草案表缺，须据原书整理后导入。
- 顶栏：材料说明、导入本机材料包、导入表格（第十周十一类）、文献导入（通用导入页）、课前运行（批量运行、续跑、导出，不含 Key）、模型接入。网页版回答在 D01、D14 等回答格"录入网页版回答"。
- 课前记录（只在本机）：接口两家 60 次（11-17）；网页版两家 8 次（11-18，教师运行、Claude 录入，录入待核）。
- 打开：双击 `scripts/start_week10.command`（127.0.0.1:8780，自动载入 `local-only/week10-pack.json`）。直接打开 HTML 时只能回放，现场调用不可用。
- 重新生成：`python3 docs/week10/plan-src/make_page_map.py docs/week10/page-map.json`；`python3 apps/week10/scripts/build_packs.py <第十周文件夹> [<运行记录目录>]`；`node apps/week10/scripts/assemble-prototype.mjs [<课程技能 assemble-prototype.mjs>]`。
- 测试与发布构建：`pnpm test`（53 项，含 release.test.mjs）；`pnpm build`（组装 `www/pku-aihis/week10/`，内嵌导入页；本机无 pnpm 时可 `WEEK10_SKIP_IMPORTER=1 node scripts/assemble.mjs`）；`pnpm run check`（可设 `WEEK10_LOCAL_PACK=local-only/week10-pack.json` 做本机片段比对）。浏览器验收记录：`docs/week10/verification/`（20261116-batch1、20261117-preclass-batch2、20261118-web-batch3）。
- 课前运行面板的失败续跑测试可用 `scripts/mock_api.py`（本机模拟接口，只回固定文字）；2026-11-16 的验收改用页面内替换的模拟接口，没有发出真实请求。
- 样式与外壳：`deck-core.js`、`deck.css`、`week09-base.css`、`w09.css` 原样复制第九周（类名 w9-* 照用），第十周补充在 `w10.css`；模型接入 `live/vendor/` 原样复制。

## 材料边界

- 公开（`tests/fixtures/`）：埃姆斯电报两本德文（GHDI）、程序对齐表（由 `第十周/demo/材料/埃姆斯_对齐表.md` 转出）、勅語成文（讲义附录，已对原本影像）、讲义 @fig-chain 十行（本课摘编）。
- 本机（`local-only/`，不入 Git、不发布）：茅海建 2002 两节、稲田录文两份、课前运行记录。中島徳蔵材料与本周无关，不进入任何文件。
- Key 只在页面内存；记录、导出、浏览器存储中都没有 Key。

## 初版记录

以下按开发时点保存。当前发布范围见页首。

候选，未经教师确认。2026-11-16。分支 `week10`（自 `origin/main` a1afb92 拉出），2026-11-18 教师授权合入 main 并发布（见 docs/ci-and-release.md）。
