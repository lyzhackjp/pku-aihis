# 整站构建、发布与恢复

候选，未经教师确认 · 2026-12-19

## 现行范围

[课堂目录](../README.md#课堂目录)列出第 3 至 14 周共 323 页和独立材料导入页。各周讲题与路由按网站首页，页序按各周 `page-map.json`。第十四周读取 `pages` 数组。第十二周的 D29 排在 D20 与 D21 之间。早期页数与当时的授权见[发布沿革](#发布沿革)。

## 本地预演

从仓库根开始，按 [check.yml](../.github/workflows/check.yml) 的 `working-directory` 依次执行安装、测试和构建命令。使用 [.node-version](../.node-version) 的 Node 24.19.0、pnpm 11.19.0、Python 3 和 .NET SDK 10.0.300。第四周首次构建要恢复 .NET 依赖并下载三份指定的 OCR 权重。导入器的依赖也供全站检查读取工作流 YAML。

| 位置 | 执行顺序 | 核对重点 |
|---|---|---|
| 第三至五周 | test → check → build | 第四周核四份 PDF、原生库、OCR 与许可。第五周前先安装材料导入器的依赖 |
| 第六至十周 | test → build → check | 产物检查在组装后运行。第八周未配置地图参数时不显示底图 |
| 第十一至十四周 | test → build | 周内脚本核页序和材料范围。第十一周包含相对路径导入器 |
| 独立导入器 | test → check → build | 最后按 `/pku-aihis/material-importer/` 重建，保留各周已复制的相对路径版本 |

周内检查通过后，按工作流执行其余 Python 检查。`check.yml` 另有论坛内容筛查与第三周语料打包核验。两份工作流最后均执行整站组装与公开检查。下列命令从仓库根运行，组站会重建 `site/`。

```sh
node scripts/release-catalog.mjs
node --test scripts/release-checks.test.mjs
node scripts/build-site.mjs && node scripts/check-public.mjs
```

1. [目录脚本](../scripts/release-catalog.mjs)与[发布白名单](../published-weeks.json)逐项核对。增改周次须同步应用、页表、目录、两份工作流和[各周公开检查](../scripts/check-public.mjs)。运行 `node scripts/release-catalog.mjs --write` 同步 README 表格。
2. [组站](../scripts/build-site.mjs)只取各周 `www/pku-aihis/weekNN/` 和独立导入器 `dist/`。构建目录内部的 `local-only`、`inputs`、`private` 和源映射不复制。第四周按名单另取原生库及四份 PDF。不能把教师包、未刊稿或凭据放进构建目录。
3. [整站复查](../scripts/release-checks.mjs)对照两份工作流的测试与构建次序、首页题名、子路径、周次、工具和各周检查覆盖。`site/release-manifest.json` 记录除自身外每份产物的路径、字节数与 SHA-256。复查时重读目录和文件，漏记、多记、重名、内容变化或符号链接均须处理。
4. 第十一周另比页表、主屏与页面数据。公开包只含教学材料、公开节录与许可范围内的样稿。本机条目保留元数据，回放为空。四份内嵌 Word 文件随整包校验。若有意更新公开包，先审查素材及新旧差异，再在 `checkPack` 处更新公开包散列。核对原型与站点的入口、二维码、两张 Word 示例图和脚本。内嵌导入器应与同次构建的第十周相同。该比对无法裁定新增材料的公开权限。
5. 实际浏览器另查首尾周、第十一周和独立导入器。预览时保留 `/pku-aihis/` 前缀。首页和清单核验不能代替课堂交互、双窗、网络与真机测试。

## 发布和恢复

[Course checks](../.github/workflows/check.yml) 在 PR 和主线更新时运行。作业名 `build-week03` 沿用早期命名，实际覆盖整站。[Publish classroom](../.github/workflows/pages.yml) 仅允许在 main 手动触发。构建取触发时的提交，检查成功后才上传 `site/`。只有部署作业取得 Pages 和身份令牌写入权限。第八周地图参数仅供发布构建使用。普通检查不需要模型密钥。

发布须有对应授权。按[贡献流程](../CONTRIBUTING.md)办理，保存提交、清单散列、运行链接、部署结果、回查范围和上一个可用版本。部署失败时，课堂先用已验过的本机版本。修复或还原变更应走独立分支与 PR，再复查整站。不得强推、挪动历史标签或只覆盖单周目录。

## 发布沿革

下文依原记录的日期保留当时的页数、权限、运行条件和实测范围。后续调整变更了部分数字。第十一、十二周和第十四周两次增页按主线提交与部署作业补记。历史授权限于当次操作。

### 2026-09-22 第三周起步

#### 当时的检查

`.github/workflows/check.yml`在PR及main更新时执行稳定作业`build-week03`：锁定Node与pnpm、冻结锁文件安装、数值测试、TypeScript检查、Stencil构建、全站组装及公开包检查。普通检查仅`contents: read`，不接收模型密钥。

浏览器验收另记实际浏览器、窗口尺寸与操作。课堂截图证明布局，算法测试证明受测数值行为，两者不能替代史料核读。最近记录见`docs/week03/handoff.md`及`docs/week03/model-update.md`。模型接入另有Python端点检查和浏览器API测试，付费API未提供账户时明确记为测试替身。

#### 当时的发布

`Publish classroom`只接受`workflow_dispatch`且分支必须为main。构建绑定触发时的`github.sha`，通过同一检查后上传`site/`，独立部署作业才获得`pages: write`与`id-token: write`。GitHub官方Actions按完整SHA固定；Pages来源设为Actions，github-pages环境仅允许main。

```sh
gh workflow run pages.yml --ref main
gh run list --workflow pages.yml --limit 3
```

`published-weeks.json`列出全体已发布周次。Stencil本身按`/pku-aihis/week03/`生成子目录，组装脚本把每周的入口、构建资源与assets放到`site/weekXX/`。仅上传这个白名单站点，不上传源码仓库、私人原件、全量OCR、未列入白名单的模型、私人教案或密钥。每次生成release-manifest.json，记录逐文件SHA-256。

GitHub Pages不能设置自定义隔离头；第三周使用限定本周作用域的service worker添加COOP/COEP，首次控制后刷新。它不提供离线缓存。Lucivy需要crossOriginIsolated=true。完整离线备用请使用本地HTTP服务，或本次打包的静态产物；模型权重与外部服务不在压缩包；本机启动器会连接已另行下载的模型目录。教师本机可离线重新编码文字和运行生成模型。

#### 当时的协作与恢复

日常修改经短期分支和PR。主线应要求实际成功过的`build-week03`检查，禁止强推/删除；助教尚未加入前不设置无人可履行的指定审阅人。新增协作者与通知由教师决定，AI独立检查不冒充教师或助教审批。

故障时先用本地已验证课堂包。在修复分支做最小修复或`git revert`，经过PR检查合入main，再手动发布全站；保留旧标签和历史，不移动主线标签或强推。发布记录注明提交、Actions运行、地址及不能离线使用的功能。

设计依据：[GitHub Flow](https://docs.github.com/en/get-started/using-github/github-flow)、[Pages自定义工作流](https://docs.github.com/en/pages/getting-started-with-github-pages/using-custom-workflows-with-github-pages)、[部署环境](https://docs.github.com/en/actions/how-tos/deploy/configure-and-manage-deployments/manage-environments)。

第四讲追加检查：CI与手动发布的构建阶段安装.NET SDK10，并安装、测试、检查和构建week04，再组装全部周次。预置资源按用户最新要求入库，构建不读取教师的本机数据库；OCR权重仍按固定URL和SHA准备。此变更只补齐构建流程，未触发发布。

### 2026-10-07 第四周正式化

全站构建保留第三周，同时加入助教版第四周与通用导入器。第四周只白名单发布四份原有PDF、对应原生SQLite及三份固定哈希的RapidOCR权重；`local-only`在复制前排除，ZIP一律不发布。Pages与PR检查均构建三套应用；第四周锁定.NET SDK 10.0.300，与NuGet锁文件的WebAssembly Pack 10.0.8相符。私人德教包由浏览器文件选择器在本机导入，不能复制到assets后发布。Agent仅在独立分支。

### 2026-10-14 第五周发布

教师确认修复版并授权week05合入main及发布。普通检查与手动Pages发布均安装、测试、检查并构建week05；先准备导入器依赖，构建第五周内嵌的相对路径导入器，再重建独立导入页，确保两个入口的子路径各自正确。published-weeks.json加入week05，保留week03、week04和material-importer。全站公开检查增加第五周25页对应、三份公开节录身份、内嵌导入器、WASM、论文图指纹与私人原件排除。部署绑定合并后的main提交；实际结果以GitHub Actions部署和线上回查记录为准。

### 2026-10-22 第六周发布

教师追加授权将当前week06分支推送、合入main并发布。PR与Pages工作流均增加week06的锁文件安装、单元测试、构建和产物检查；week06的check读取生成文件，因此在build之后运行。第五、六周先各自复制相对路径导入器，再重建独立导入页。发布清单保留第三至第五周与material-importer，新增week06。全站检查核对25实体页、D13别名、公开图指纹、实际保存回放、课前检查入口、内嵌导入器及无教师原件／ZIP／模型权重；源码和站点构建均不依赖教师本机文件。独立授课电脑的模型缓存、API权限和本机服务仍须课前检查。

### 2026-10-29 第七周发布

教师于2026-10-29授权在全面检查后将week07合入main并发布。第七周课件即无构建原型（经典脚本加 `live/` 下的ES模块），`apps/week07` 新增无依赖的pnpm包：`pnpm test` 核对30页三处页码、公开包不含CBDB、CBDB引注、输入法合成保护与密钥不落盘；`pnpm build` 做语法检查后复制原型并内嵌相对路径导入器到 `www/pku-aihis/week07/`；`pnpm run check` 读取构建产物，因此在build之后运行。PR与Pages工作流加入week07；published-weeks.json新增week07。全站检查核对30页与D13、D15别名、公开材料包无CBDB字段、仅一份LangExtract wheel、内嵌导入器，以及无本机材料包、模型权重与密钥。CBDB记录只由教师课堂导入，导入后显示“CBDB BJ 20260602，CC BY-NC-SA 4.0”引注。

### 2026-11-04 第八周发布

教师于2026-11-04授权在全面检查后将week08合入main并发布。第八周课件为无构建原型，`apps/week08` 为无依赖pnpm包：`pnpm test` 核对页码与公开包边界，`pnpm build` 复制原型、内嵌相对路径导入器到 `www/pku-aihis/week08/`，并写入 `data/site.js`（公开模式）；`pnpm run check` 在build之后运行。PR与Pages工作流加入week08，published-weeks.json新增week08。全站检查核对26页、公开材料包不含CBDB全表、梅颸日記、JBDB与Kanripo，站点内无本机材料包、截图、PDF或模型权重，site.js为公开模式。

底图：公开站点只用有审图号的天地图标准地图。浏览器端密钥由教师申请（域名白名单），发布时由仓库Secret `WEEK08_TIANDITU_TK` 给出，审图号与数据来源署名默认写在 assemble.mjs 中（公开信息，天地图地图页所示），也可由仓库Variables `WEEK08_TIANDITU_GS`、`WEEK08_TIANDITU_CREDIT` 覆盖，均不入Git源码；密钥会出现在发布的 site.js 中，这是浏览器端密钥的正常用法。未配置密钥时，公开站点不画任何底图。

### 2026-11-12 第九周发布

教师于2026-11-12授权将week9的演示合入main并发布。第九周课件为无构建原型，`apps/week09` 为无依赖pnpm包：`pnpm test` 含计算回归（越界率、谢林模型、纳什议价、折叠判别式、差分方程等）与发布测试（28页三处页码、公开包边界、密钥不落盘），`pnpm build` 复制原型并内嵌相对路径导入器到 `www/pku-aihis/week09/`，`pnpm run check` 在build之后运行。PR与Pages工作流加入week09，published-weeks.json新增week09。

公开站点只带公开本文字（梁启超《飲冰室合集》公开扫描本录文与维基文库本、井上哲次郎NDL公开本录文、《脱亜論》维基文库本）与书目；《章太炎全集》录文、DeepSeek与Kimi的课前运行记录、网页版记录、Neuronpedia截图都在教师本机材料包（`local-only/`，不入Git、不发布）。因此线上依赖课前记录的格子显示“待课前运行”，教师课上用顶栏“导入本机材料包”载入；现场调用的Key只存页面内存。全站检查核对28页、公开包不含章太炎全集录文与运行记录、内嵌导入器，以及站点内无本机材料包、截图、密钥文件或模型权重。

部署记录：PR #24 以squash合入main（35bc878），检查`build-week03`通过；`Publish classroom`运行43160739927（2026-11-12）build与deploy均成功。线上回查：首页列出第九周；`/pku-aihis/week09/` 28页逐页打开无脚本错误、无404，内嵌导入页可达；`week09/local-only/` 返回404；release-manifest.json列week03—week09，week09共257个文件。未在线上做真实模型调用。

### 2026-11-18 第十周发布

教师于2026-11-18授权在全面检查后将week10合入main并发布。第十周课件为无构建原型，`apps/week10` 为无依赖pnpm包（照第九周）：`pnpm test` 含计算回归（difflib 移植、LCS、引文核对、时间线解析、κ、FActScore 等）与发布测试（23页三处页码、公开包边界、页面源码无本机材料标记、密钥不落盘），`pnpm build` 做语法检查后复制原型并内嵌相对路径导入器到 `www/pku-aihis/week10/`，`pnpm run check` 在build之后运行。PR与Pages工作流加入week10，published-weeks.json新增week10。

公开站点只带公开文本：埃姆斯电报两本（GHDI）及程序对齐表、《教育勅語》成文，以及讲义带页码的短引。茅海建2002两节、稲田1971年表与第3—4页、井上毅草案（海後复原）与6月20日书翰七条的录文，DeepSeek与Kimi的课前运行记录（60次）、Gemini与ChatGPT网页版记录（8次），D03、D04的本课判定与Claude示范版，D20草案表（据麻尾2014付録整理），都在教师本机材料包（`local-only/`，不入Git、不发布）。因此线上依赖这些材料的格子显示"需导入本机材料包"或"待课前运行"，教师课上用顶栏"导入本机材料包"载入；现场调用的Key只存页面内存。全站检查核对23页、公开包不含上述录文标记与运行记录、内嵌导入器，以及站点内无本机材料包、密钥文件或模型权重。本机另以 `WEEK10_LOCAL_PACK` 做过逐片段比对（483个片段零命中；讲义已公开的两句短引除外）。

部署记录：PR #27 以squash合入main（c98b7b4），检查`build-week03`通过；`Publish classroom`运行44337616462（2026-11-18）build与deploy均成功。线上回查（教师Chrome）：首页列出第十周，第三至第九周仍可访问；`/pku-aihis/week10/` 23页逐页打开无脚本错误，模型接入模块载入，内嵌导入页可达；`week10/local-only/week10-pack.json` 返回404，公开包无运行记录；release-manifest.json列week03—week10，week10共248个文件。未在线上做真实模型调用，未导入本机材料包。

### 2026-11-26 第十一周发布

[PR #29](https://github.com/lyzhackjp/pku-aihis/pull/29) 合入主线 [2bebb33](https://github.com/lyzhackjp/pku-aihis/commit/2bebb3354c15dbe9da6dfc5a7f0fa912f6203490)。[Pages 45764412345](https://github.com/lyzhackjp/pku-aihis/actions/runs/45764412345) 构建、部署成功。首页新增“人工智能辅助论文写作”。D00 至 D22 共 23 页，当次上传清单中本周 260 件，含内嵌文献导入器 225 件。公开回放为零，课堂材料包留在本机。该次复核对照上传路径和入口文件，未在浏览器逐页回查。

当时两份工作流已构建第十一周。周内脚本核页序和公开包，整站脚本从第十周直接查到第十二周的缺项由本次候选补齐。上述旧部署未运行本次新增检查。

### 2026-12-03 第十二周发布

[PR #30](https://github.com/lyzhackjp/pku-aihis/pull/30) 合入主线 [221bb8e](https://github.com/lyzhackjp/pku-aihis/commit/221bb8e6dce024fe539bf81f926980003dc439bb)。[Pages 47024247585](https://github.com/lyzhackjp/pku-aihis/actions/runs/47024247585) 构建、部署成功。“从研究痛点到工具”共 28 页。当时本机公开版 47 件，28 页浏览器走查通过。站点包含开发回放与 D25 构造示例。第七、九周课堂记录只在本机导入。走查范围限当时本机公开版。

### 2026-12-09 第十三周发布

教师于2026-12-09授权在全面检查后将week13合入main并发布。第十三周课件为无构建原型（经典脚本），`apps/week13` 为无依赖pnpm包：`pnpm test` 核对24页三处页码（页表、index.html、data.js）、每页运行性质以五档词起头且即页面显示者、组件均已注册、页面脚本不向外网取东西、第三方许可文件在；`pnpm build` 复制原型到 `www/pku-aihis/week13/`，逐文件拒绝讲义源文件、脚本、压缩包、模型权重与本机痕迹。PR与Pages工作流加入week13，published-weeks.json新增week13。

第十三周只用公开数据：CODH くずし字字图（CC BY-SA 4.0）、四种SIL OFL字体印出的合成字形、维基文库本《宋史》传的统计与一段例子，以及本课运行记录中的数字与去除个人信息的事件表；没有教师未刊材料，故无本机材料包。站点内唯一的模型权重是D23补充页CNN Explainer本地副本自带的TinyVGG（MIT，poloclub/cnn-explainer gh-pages提交76879ce）；其依赖d3 5.16.0（BSD-3）与Bulma 0.8.0（MIT）各取一个文件，许可随附，TensorFlow.js固定为4.22.0（Apache-2.0）。D23须经HTTP打开，Pages上可用；其余各页file://亦可。全站检查核对24页、权重白名单与许可文件。

部署记录：PR #31 以squash合入main（a870d67），检查`build-week03`通过（含week13的`pnpm test`五项、`pnpm build`与全站公开检查）；`Publish classroom`运行48122296433（2026-12-09）build与deploy均成功。线上回查（云端Chrome无头浏览器）：首页列出第十三周，第十二周仍可访问；`/pku-aihis/week13/` 24页在1440与760宽下逐页打开，无脚本错误、无404、无外网请求；D23内嵌的CNN Explainer网络图正常显示；release-manifest.json列week03—week13，week13共84个文件。未在教师电脑与学生常用浏览器上做线上回查。

### 2026-12-16 第十四周首次发布（29 页）

教师于2026-12-16授权在全面检查后将week14合入main并发布。第十四周课件为无构建原型（经典脚本），`apps/week14` 为无依赖pnpm包：`pnpm test` 核对29页三处页码（页表、index.html、data.js）、每页运行性质以四档词起头、每页都有渲染函数、公开数据含新增页所需字段且不含本机材料包栏目、页面脚本不向外网取东西；`pnpm build` 复制原型到 `www/pku-aihis/week14/`，逐文件拒绝本机材料包、原件影像、讲义源文件、脚本、Word 文件与本机痕迹。公开数据 `data/w14-public.js` 由论文工作区的公开导出生成，并经仓库外的受限内容检查（拦截词与受限文稿指纹）；教师草稿、演示论文正文、阅读笔记短引、评审与回应原文只在本机材料包。PR与Pages工作流加入week14，published-weeks.json新增week14。论文工作台（workbench 分支）不合入main。

部署记录：PR #33 以squash合入main（ad55d85），检查`build-week03`通过（含week14的`pnpm test`五项、`pnpm build`与全站公开检查）；`Publish classroom`运行49773381923（2026-12-16）build与deploy均成功。线上回查（云端 curl，校验证书）：首页列出第十四周，第三至第十三周仍可访问；`/pku-aihis/week14/` 有29个`<deck-slide>`；`week14/data/w14-pack.json` 与 `week14/local-only/` 返回404；release-manifest.json列week03—week14，week14共9个文件（index.html、data.js、w14-public.js、三份页面脚本与样式、deck 框架三份）。发布前在云端无头 Chrome 中逐页打开过同一批文件（D03X、D06T、D07R、D10W、D13S、D16 无控制台错误）；线上未在浏览器中逐页回查，未导入本机材料包，未在教师电脑上回查。

### 2026-12-16 第十四周两次增页

| 版本 | 页表变化 | 部署依据 |
|---|---|---|
| [#35](https://github.com/lyzhackjp/pku-aihis/pull/35) · [1e6b5e0](https://github.com/lyzhackjp/pku-aihis/commit/1e6b5e01b7883a66e64da25a13c36ff04114d1ad) | 新增 D00 封面，原首屏改为 D00M，共 30 页 | [49794543604](https://github.com/lyzhackjp/pku-aihis/actions/runs/49794543604) 构建、部署成功 |
| [#37](https://github.com/lyzhackjp/pku-aihis/pull/37) · [9a32247](https://github.com/lyzhackjp/pku-aihis/commit/9a322477ec6b87924694ecb26df0f7d9bdf75838) | 加入 D10S 文风润色，公开统计，原段与终稿留在本机，共 31 页 | [49818343484](https://github.com/lyzhackjp/pku-aihis/actions/runs/49818343484) 构建、部署成功 |

上述运行记录只对应各自行内的主线版本。工作台仍独立保留。当前改版候选尚未部署。
