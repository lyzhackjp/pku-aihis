# 论文工作台 v1（候选）

一篇历史论文从问题到投稿包的人机协同编排：十站、门、三份记录、四个核心职能（另有按需的反方 `wb-devil`）、可热插拔的插件。为北京大学《人工智能赋能历史研究与写作》第十四讲而做；依据该讲的《论文工作台编排设计》第十节“v1”。

状态：候选，未经教师确认。只用 Python 标准库（3.10 及以上），不需要安装任何依赖。

## 构成

| 部分 | 位置 | 说明 |
|---|---|---|
| 指挥说明 | `AGENTS.md` | 十站、门、记录规则；三家宿主共用 |
| 核心职能 | `.agents/skills/wb-*/SKILL.md`＋`roles/*.toml` | 检索、读证、框架、审稿人甲与乙；清单声明站、读写授权与副作用 |
| 插件 | `plugins/<id>/plugin.toml` | 与职能同一清单格式；用时启用、用完停用。课程插件：`course.dh-text`（第八讲文本挖掘）、`course.dh-network`（质问—答辩网络与时序）、`course.text-reuse`（文本复用）、`course.collate`（版本对校）、`course.ocr-check`（画像核对与四层记录）、`course.tei`（TEI 编码）、`course.lit-read`（既有研究阅读笔记与综述矩阵）、`course.cross-check`（转引核对）、`course.style-check`（文风自查）、`course.journal-docx`（按刊物体例导出 Word）；只写清单的 `course.persona`（第九讲人物模拟，用来验证写证据表被拒绝）。共用的异体对照表在 `plugins/_shared/normalize/` |
| 宿主核心 | `wb/` | 修订库、只追加的运行记录（哈希链）、流程卡与门（待核链按条目比对，`verify` 全链复查）、授权核对、配置检查、五个动作（查找、读取、引用、写回、发送）；语料抽象 `wb/corpus.py`；谄媚自检 `wb/sycophancy.py`（`wb syco`） |
| 通用适配 | `wb/adapters/openai_compat.py` | OpenAI 兼容接口（Kimi 开放平台、DeepSeek 等）；不用工具调用，宿主读出授权材料一次交给模型 |
| MCP 外壳 | `wb/mcp_server.py` | 同一套动作经 stdio MCP 交给 Codex、Claude Code、Gemini CLI |
| 宿主入口模板 | `hosts/templates/` | `wb init` 装进论文文件夹 |
| 工具 | `wb/tools/` | 国会会议录检索 API、帝国议会会议录（含画像 PDF）、既有研究检索 `wb lit`（NDL、J-STAGE、CiNii Research；查询清单须经作者核准）、citecheck 命令行 |
| 检查 | `scripts/` | 受限内容拦截、workbench 洁净检查、设置 Key |

## 用法

```bash
export PYTHONPATH=<本仓库>
python3 -m wb init <论文文件夹> --title "题目"   # 建工作区并装入三家宿主的入口与配置
python3 -m wb -w <论文文件夹> check-hosts         # 三家宿主静态检查
python3 -m wb -w <论文文件夹> check-config        # 模型分配与插件清单检查
python3 -m wb -w <论文文件夹> gate S1             # 门检查
python3 -m wb -w <论文文件夹> run wb-search --station S1 --task 任务.md --input stations/S0/问题卡.md --output stations/S1/查询候选.md
python3 -m wb -w <论文文件夹> plugin enable course.dh-text
python3 -m wb -w <论文文件夹> verify              # 哈希链、修订与 Key 检查
python3 -m wb -w <论文文件夹> export usage        # 使用说明草稿（只收作者标为关键环节的行）
```

Key：用 `scripts/set_keys.sh <密钥文件>` 在自己的终端输入（不回显），运行前设 `WB_SECRETS_FILE=<密钥文件>`。Key 只进进程环境变量，写任何文件前都会脱敏；`wb verify` 会检查记录中是否出现 Key。

## 宿主适配

| 宿主 | 入口 | 职能 | MCP |
|---|---|---|---|
| Codex | `AGENTS.md` | `.agents/skills/` | `.codex/config.toml` `[mcp_servers.workbench]` |
| Gemini CLI | `.gemini/settings.json` `context.fileName = ["AGENTS.md"]` | `.agents/skills/`（`.gemini/skills/` 的别名，待复核） | 同一文件 `mcpServers` |
| Claude Code | `CLAUDE.md`（`@AGENTS.md`） | `.claude/skills/`（由 `wb init --force` 同步复制） | `.mcp.json`；`.claude/settings.json` 禁止直接改记录 |
| 通用 | 宿主把 AGENTS.md 与职能 SKILL.md 拼成系统提示 | 同左 | 无，直接调 `wb.actions` |

本阶段（2026-12）三家只做静态检查；实际运行走通用适配。

## 与 Patchouli 的对应

访问经宿主；地址带修订号（`wb://路径?rev=n`）；原件（`sources/`）只读、写回有白名单；清单声明授权与副作用（字段与 `patchouli-plugin.toml` 同名者保持一致）；日志由宿主写。v2 计划迁到 Patchouli 社区插件形态。

## 通用件（2026-12-16，候选）

插件不认具体材料：一手材料由 `workbench.toml` 的 `[corpus]` 一节给出字段映射（`path`、`id`、`text`、`date`、`who`、`role`、`url`、`lang`、`normalize`），见 `wb/corpus.py`；各插件的路径与参数在 `[plugin_cfg.<插件>]` 中。异体与繁简对照表在 `plugins/_shared/normalize/`，只用于归并候选，不改原文。

| 站 | 插件 | 做什么 | 对应讲 |
|---|---|---|---|
| S2 | course.cross-check | 既有研究中转述一手材料的话，拆成原子主张，回语料检候选原文，判断支持关系，依据句逐字核对，A 端裁决 | 十 |
| S3 | course.tei | 识读记录写成 `choice`（orig/reg、sic/corr，resp、cert），对校写成 `listWit`/`app`，人名写成 `standOff/listPerson`；检查格式与悬空引用（不做模式校验） | 七、十 |
| S4 | course.text-reuse | 切句、字（词）n 元组、杰卡德与编辑相似度、措辞家族；按标注样本算各阈值的精确率 | 八 |
| S6 | course.style-check | 以作者稿为基线逐段比较可数文风现象（规则档案 zh、ja、en，可自加），生成文风账本候选；只作自查 | 十一 |

谄媚自检是核心机制（`wb/sycophancy.py`，`wb syco scan|merge`）：`[sycophancy]` 登记裁决文件；采纳率达阈值的须由反方（`wb-devil`，与原裁决不同模型）逐条反驳、原裁决方重裁。`verify` 对缺复核的裁决文件，以及按运行记录查出的“反方与原裁决同模型”“重裁不是原裁决方”给出警告；`check-config` 对裁决方与被裁决方同模型给出警告。

## 已知局限

- MCP 调用方在参数中自报身份；绕过 MCP 的直接改动靠 `wb verify` 事后查出，不能事前阻止。
- 帝国议会会议录检索系统是否提供检索 API 尚未核实；自动取得默认关闭。
- citecheck 只作命令行调用，不用其本机模型判定。
