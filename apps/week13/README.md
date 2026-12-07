# 第十三周演示原型：定制属于你自己的机器学习模型

候选，未经教师确认｜Claude（lesson-demo）｜2026-12-07｜分支 `week13`，未合并、未发布。

## 打开

直接用浏览器打开 `apps/week13/prototype/index.html`（file:// 可用，不联网）。方向键翻页，Esc 看全部页面，P 看备注。每页左上角可切换"基本／进阶"。

## 页面（页表 `docs/week13/page-map.json`，共 20 页，已做 9 页）

| 页 | 讲义 | 演示 | 运行性质 | 来源记录 |
|---|---|---|---|---|
| D01 | 导入、2.3 | ④ 两个分数 | 保存结果回放 | B7、B9、B6b |
| D03 | 1.2 | ① 四个模型零样本识读同一页 | 保存结果回放 | B3、B5 |
| D06 | 2.2 | ② NDL 转换脚本走一遍 | 保存结果回放 | D23（云端） |
| D07 | 2.3 | ⑧ 浏览器里训练：两种划分 | 浏览器实时 | 对照 B7、B9；计时见 B10 |
| D08 | 2.4 | ③ PARSeq 数据增强 | 保存结果回放 | D23（云端） |
| D12 | 3.4、4.1 | ⑧ 浏览器里训练：四种适配 | 浏览器实时 | 对照 B7b、B9 |
| D13 | 4.2 | ⑤ 微调前后（王珪传抽取、くずし字识读） | 保存结果回放 | B2、B4、B6a—c |
| D17 | 5.1—5.3 | ⑦ 部署链与 Netron | 保存结果回放＋当场计算 | B8、Netron 截图 |
| D19 | — | 概念表 | 静态 | 概念讲解表.typ |

其余 11 页是占位页。⑥（Codex 代劳，C-06）、⑨（网页界面微调，C-07）等教师在场时再做。贯穿页（D20）尚未开发。

## 重新生成

```bash
# 仓库根目录；W 为课程材料里的"第十三周"目录，S 为课程技能的 scripts 目录
python3 apps/week13/scripts/build-data.py "$W"          # 从运行记录生成 data/*.js 与 assets/netron/*.jpg
node apps/week13/scripts/assemble-prototype.mjs "$S" "$W"  # 概念表转换＋生成 index.html
node "$S/check-page-map.mjs" docs/week13/page-map.json "$W/讲义.typ" docs/week13/glossary.json
```

- 页面上的数字都取自 `data/w13-data.js`。这份文件由 `build-data.py` 从 `第十三周/runs/records/` 读出，页面代码里不手写结果。
- `deck-core.js`、`deck.css`、`week09-base.css`、`w09.css` 照第十二周原样复制。
- `vendor/tf-4.22.0.min.js` 是 TensorFlow.js 4.22.0（Apache-2.0），只在 D07、D12 页按需载入。

## ⑧ 的实现

- **主路线**：TF.js WebGL。网络用核心运算写成，这样 LoRA 才能只训练 A、B 两个矩阵。
- **后备**：没有 WebGL 时，改用纯 JavaScript，放在 Blob 后台线程里训练；反向传播经过 Float64 梯度检验。
- **默认轮数**：

  | | WebGL | 纯 JS |
  |---|---|---|
  | 两种划分（D07） | 15 | 5 |
  | 基础模型（D12） | 25 | 8 |
  | 适配（D12） | 60 | 30 |

- **学习率**：都是 0.001，与 B7b 相同。
- **划分**：做法与 `runs/_lib/codh_small_cnn.py` 相同，但随机数发生器不同，所以数值不会与 PyTorch 逐位相同。

## 已测（2026-12-07，云端 Chrome 无头，WebGL 为 SwiftShader 软件模拟）

- 9 个已做页面逐页、逐步打开，没有页面错误。截图检查过排版。
- D07、D12 两页，WebGL 与纯 JS 各跑完一次（测试时把轮数调小）。WebGL 每轮约 21 秒（软件模拟），纯 JS 约 14 秒。
- 教师 Mac 上的浏览器计时见 B10：WebGL 每轮 1.84 秒，纯 JS 7.2 秒。

## 未测

- 窄屏、触屏、双屏投影。
- 在教师 Mac 的 Chrome 里，按默认轮数完整跑一遍 D07、D12。
- Safari、Firefox。
