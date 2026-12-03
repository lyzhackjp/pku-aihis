# 第十二周 从研究痛点到工具：演示（第一步交付）

候选，未经教师确认｜Claude（lesson-agent，lesson-demo），2026-12-02

依据：课程材料文件夹 `第十二周/demo/演示开发方案.md`（2026-12-02 修订稿）；`讲义_修订候选_20261128.typ`（11-29 稿）；`讲义附录_扩充部分.typ`（11-29 稿，19 节）；`案例整理.typ`（C-01—C-17）。本步只交设计、词表、检查脚本与测试，不写页面。

| 文件 | 内容 |
|---|---|
| `page-map.json` | 页表，27 页（D23 并入 D03、D26 并入 D08，保留别名）；每页的运行性质（五档）、优先级与批次、所需录制、演示锚点、相对方案的改动。由 `plan-src/make_page_map.py` 生成 |
| `出入表.md` | 方案逐页要点、扩充部分演示接口、案例卡演示建议之间的出入与处理 |
| `terms.json` | 词表：讲义"本节用词"153 条与甲〇 64 行整理成 168 条（A 级 33 条、44 个原子；B 级 111；产品名 24），附同词异义与演示锚点。由 `apps/week12/scripts/build-terms.mjs` 生成，勿手改 |
| `terms-manual.json` | 手工补的部分：A 级原子、同词异义的义项编号、产品名、概念页的词 |
| `schemas/w12-structures.schema.json` | 回放、标注轨、智能体会话、提交与差异、依赖树、服务清单、截图集、说明草稿、词条的结构 |
| `examples/` | 各结构的小例子；依赖树与服务清单据真实文件，其余为手写的教学构造。`plan-src/validate_examples.py` 校验全部通过，三个反例被拒 |
| `module-interfaces.md` | 新模块的接口说明与固定例子 |
| `iiif-candidates.md`、`.json` | IIIF 图像候选：中国史、世界史、日本史各一 |
| `b-line/` | B 线：需求两句、词语出场表、六个检查点的录制脚本、示例仓库提案（含 `.gitignore` 与 GitHub Actions 草案） |

检查与测试（在 `apps/week12`）：

```
node --test tests/*.test.mjs                  # 词表、首次看见、去除个人信息；新模块的固定例子在第一批实现前标 TODO
node scripts/check-first-seen.mjs             # A 级词缺锚点即失败
node scripts/scan-privacy.mjs <文件或文件夹>   # 回放入库前必跑
W12_LECTURE=… W12_EXT=… node --test tests/terms.test.mjs   # 加上三处一致的逐字比对（讲义与扩充部分在课程材料文件夹）
```

课前环境方案在课程材料文件夹 `第十二周/课前环境方案.md`（不进本仓库）。
