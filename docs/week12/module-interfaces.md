# 第十二周新模块：接口说明

候选，未经教师确认｜Claude（lesson-agent，lesson-demo），2026-12-02｜第一步

数据、算法、视图分开：算法放 `apps/week12/lib/<模块>.mjs`（纯函数，Node 与浏览器共用，无依赖），视图在第一批另写。固定例子在 `apps/week12/tests/modules.test.mjs`，先写好，模块未实现时标 TODO；第一批实现后去掉 TODO，全部必须通过。数据结构见 `schemas/w12-structures.schema.json`，例子见 `examples/`。

随机数一律用带种子的生成器（mulberry32），课上同一种子可复现。

## 第一批（P0）

| 模块 | 主要函数 | 固定例子 |
|---|---|---|
| `tile-grid` | `tiles(W,H,t,variant)` → `[x,y,w,h][]`；`countFormula(W,H,t)`；`gen(seed,n)` → `{W,H,t}[]`（含边界组）；`check(variant, prop, {seed,n})` → `{passed, failing, shrunk, sides:{lhs,rhs}, steps[]}`；`fromInfo(info, scale)` → `{cols, rows, count, edgeW, edgeH, tileUrl(c,r)}` | W=5、H=3、t=2 得 6 块、面积 15；正确写法一千组全过；边缘宽写死为 t 缩小到 W=1、H=1、t=2，两边 2 与 1；史密森尼候选图 9×6＝54 块 |
| `hook-sim` | `evaluate(commands, rules)` → `{cmd, decision: allow／block／ask, rule, bypass}[]`；`PRESET_RM_REGEX` | 子串拦 `rm -rf output/`、放过 `rm -r -f output/` 并标绕过；正则两条都拦；`ls`、`git status` 放行；坏正则抛错 |
| `mini-fuzz` | `parseInfo(text)` → `{ok, width, height, tileWidth, …}` 或 `{ok:false, error:'format'}`，预置缺陷处抛错；`mutate(text, rng)`；`run(seedText, {seed,n})` → `{counts:{ok,format,crash}, crashes:[{input, error}]}` | 合法输入宽高正确；截断、非 JSON、缺字段报格式错误；一千次内至少一次崩溃且可重现 |
| `dep-tree` | `parseCargoToml`、`parseCargoLock`、`buildTree(lock, root, toml)`、`parseCargoTree`（R-02 对照）、`parseUvTree` | 直接 19、开发 3、锁文件 386；reqwest 0.13.4 下 29 个 |
| `cast-player` | `open(cast)`（待录制时返回 `pending` 与"待课前录制"标签）；`seek(cast, checkpoint)`；`visibleAt(cast, t)`；`search(cast, q)`；`annotate(cast, track, terms)` | 见测试 |
| `term-layer` | `senseFor(terms, pageMap, pageId, atom)` → `{shown, folded[]}`；`floatFor(terms, atom, section)` → `{short, long, kind, category}` | 分支、仓库、推送、运行时、覆盖按页显示当前义；接口只有一义 |
| `declaration-code` | `draft(input, {include})` → `{text, hints[]}`；`exportDraft(input)` | 附件默认空；取消测试后句子消失并提示；带 apiKey 拒绝 |
| `diff-view` | `parseUnifiedDiff(text)` → 文件、块、行（增／删／上下文） | 第一批以 R-05 选定的 dezoomify-rs 提交写固定例子（R-05 可在干净环境中由本线程完成） |

几处约定：

- **tile-grid 的缩小**用贪心法：依次试着把 W、H、t 减半、减一，仍失败就保留。它给出的最简反例与 Hypothesis 不一定相同；扩充部分甲三的缩小动画（W=93847、H=2、t=512 → W=513、H=1、t=512）照扩充部分写作预存回放，课前用 Hypothesis 实际跑出后替换（待核实丙表 C-06）。
- **cast-player 的词语卡**只在某个词第一次在输出中体现时亮出（例如 `pyproject.toml` 在 `ls` 时已亮过，`ls -a` 时不再亮）。
- **term-layer 的浮注**只读 `terms.json`；页面里不另写释义。同词异义的当前义取自页表该页 `term_anchors` 的 `sense`。
- **declaration-code** 的句式照讲义结语的示例；示例内容为教学构造，录制后换成 B 线的真实会话摘要、`git log` 与测试结果。

## 第二批（P1）

`agent-session`（读 `agentSession` 结构，逐步显示模型写了什么、执行了什么、看到了什么，标权限状态）、`service-map`（读 `serviceList`；"关掉"一个服务时沿 `depends_on` 反向标出失效的服务与功能；依赖边显示依据）、`flaky-matrix`、`log-filter`、`pack-decide`。固定例子在第二批开始前补进测试：`service-map` 用 `examples/services.escriptorium.example.json`，关掉 redis 应标出直接依赖它的 web、channelserver、五个 celery、flower 共 8 个服务，连带依赖 web 的 nginx 共 9 个（nginx 一条为推断待核，页面照标）。

## 第三批（P2）

`regex-timer`、`mutant-lab`、`pdb-sim`。

## 已实现（第一步）

| 文件 | 作用 | 测试 |
|---|---|---|
| `lib/terms-core.mjs`、`scripts/build-terms.mjs` | 由讲义、甲〇、`terms-manual.json`、页表生成 `terms.json`；三处一致逐字比对 | `tests/terms.test.mjs` |
| `scripts/check-first-seen.mjs` | A 级词与已用义项缺锚点即失败 | 同上（故意删去"钩子"的锚点、删去"分支"程序义的锚点，都报错） |
| `lib/privacy-scan.mjs`、`scripts/scan-privacy.mjs` | 回放入库前查用户名、主目录路径、主机名、邮箱、Key、令牌 | `tests/privacy.test.mjs`（放入测试用户名与 `sk-` 字符串，报错并给行号） |
