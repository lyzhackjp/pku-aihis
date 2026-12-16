# 检查、发布与恢复

2026-09-22实施版本。旧流程准备阶段已结束；本文件描述当前工程。

## 检查

`.github/workflows/check.yml`在PR及main更新时执行稳定作业`build-week03`：锁定Node与pnpm、冻结锁文件安装、数值测试、TypeScript检查、Stencil构建、全站组装及公开包检查。普通检查仅`contents: read`，不接收模型密钥。

浏览器验收另记实际浏览器、窗口尺寸与操作。课堂截图证明布局，算法测试证明受测数值行为，两者不能替代史料核读。最近记录见`docs/week03/handoff.md`及`docs/week03/model-update.md`。模型接入另有Python端点检查和浏览器API测试，付费API未提供账户时明确记为测试替身。

## 发布

`Publish classroom`只接受`workflow_dispatch`且分支必须为main。构建绑定触发时的`github.sha`，通过同一检查后上传`site/`，独立部署作业才获得`pages: write`与`id-token: write`。GitHub官方Actions按完整SHA固定；Pages来源设为Actions，github-pages环境仅允许main。

```sh
gh workflow run pages.yml --ref main
gh run list --workflow pages.yml --limit 3
```

`published-weeks.json`列出全体已发布周次。Stencil本身按`/pku-aihis/week03/`生成子目录，组装脚本把每周的入口、构建资源与assets放到`site/weekXX/`。仅上传这个白名单站点，不上传源码仓库、私人原件、全量OCR、未列入白名单的模型、私人教案或密钥。每次生成release-manifest.json，记录逐文件SHA-256。

GitHub Pages不能设置自定义隔离头；第三周使用限定本周作用域的service worker添加COOP/COEP，首次控制后刷新。它不提供离线缓存。Lucivy需要crossOriginIsolated=true。完整离线备用请使用本地HTTP服务，或本次打包的静态产物；模型权重与外部服务不在压缩包；本机启动器会连接已另行下载的模型目录。教师本机可离线重新编码文字和运行生成模型。

## 协作与恢复

日常修改经短期分支和PR。主线应要求实际成功过的`build-week03`检查，禁止强推/删除；助教尚未加入前不设置无人可履行的指定审阅人。新增协作者与通知由教师决定，AI独立检查不冒充教师或助教审批。

故障时先用本地已验证课堂包。在修复分支做最小修复或`git revert`，经过PR检查合入main，再手动发布全站；保留旧标签和历史，不移动主线标签或强推。发布记录注明提交、Actions运行、地址及不能离线使用的功能。

设计依据：[GitHub Flow](https://docs.github.com/en/get-started/using-github/github-flow)、[Pages自定义工作流](https://docs.github.com/en/pages/getting-started-with-github-pages/using-custom-workflows-with-github-pages)、[部署环境](https://docs.github.com/en/actions/how-tos/deploy/configure-and-manage-deployments/manage-environments)。

第四讲追加检查：CI与手动发布的构建阶段安装.NET SDK10，并安装、测试、检查和构建week04，再组装全部周次。预置资源按用户最新要求入库，构建不读取教师的本机数据库；OCR权重仍按固定URL和SHA准备。此变更只补齐构建流程，未触发发布。

## 2026-10-07 第四周正式化

全站构建保留第三周，同时加入助教版第四周与通用导入器。第四周只白名单发布四份原有PDF、对应原生SQLite及三份固定哈希的RapidOCR权重；`local-only`在复制前排除，ZIP一律不发布。Pages与PR检查均构建三套应用；第四周锁定.NET SDK 10.0.300，与NuGet锁文件的WebAssembly Pack 10.0.8相符。私人德教包由浏览器文件选择器在本机导入，不能复制到assets后发布。Agent仅在独立分支。

## 2026-10-14 第五周发布

教师确认修复版并授权week05合入main及发布。普通检查与手动Pages发布均安装、测试、检查并构建week05；先准备导入器依赖，构建第五周内嵌的相对路径导入器，再重建独立导入页，确保两个入口的子路径各自正确。published-weeks.json加入week05，保留week03、week04和material-importer。全站公开检查增加第五周25页对应、三份公开节录身份、内嵌导入器、WASM、论文图指纹与私人原件排除。部署绑定合并后的main提交；实际结果以GitHub Actions部署和线上回查记录为准。

## 2026-10-22 第六周发布

教师追加授权将当前week06分支推送、合入main并发布。PR与Pages工作流均增加week06的锁文件安装、单元测试、构建和产物检查；week06的check读取生成文件，因此在build之后运行。第五、六周先各自复制相对路径导入器，再重建独立导入页。发布清单保留第三至第五周与material-importer，新增week06。全站检查核对25实体页、D13别名、公开图指纹、实际保存回放、课前检查入口、内嵌导入器及无教师原件／ZIP／模型权重；源码和站点构建均不依赖教师本机文件。独立授课电脑的模型缓存、API权限和本机服务仍须课前检查。

## 2026-10-29 第七周发布

教师于2026-10-29授权在全面检查后将week07合入main并发布。第七周课件即无构建原型（经典脚本加 `live/` 下的ES模块），`apps/week07` 新增无依赖的pnpm包：`pnpm test` 核对30页三处页码、公开包不含CBDB、CBDB引注、输入法合成保护与密钥不落盘；`pnpm build` 做语法检查后复制原型并内嵌相对路径导入器到 `www/pku-aihis/week07/`；`pnpm run check` 读取构建产物，因此在build之后运行。PR与Pages工作流加入week07；published-weeks.json新增week07。全站检查核对30页与D13、D15别名、公开材料包无CBDB字段、仅一份LangExtract wheel、内嵌导入器，以及无本机材料包、模型权重与密钥。CBDB记录只由教师课堂导入，导入后显示“CBDB BJ 20260602，CC BY-NC-SA 4.0”引注。

## 2026-11-04 第八周发布

教师于2026-11-04授权在全面检查后将week08合入main并发布。第八周课件为无构建原型，`apps/week08` 为无依赖pnpm包：`pnpm test` 核对页码与公开包边界，`pnpm build` 复制原型、内嵌相对路径导入器到 `www/pku-aihis/week08/`，并写入 `data/site.js`（公开模式）；`pnpm run check` 在build之后运行。PR与Pages工作流加入week08，published-weeks.json新增week08。全站检查核对26页、公开材料包不含CBDB全表、梅颸日記、JBDB与Kanripo，站点内无本机材料包、截图、PDF或模型权重，site.js为公开模式。

底图：公开站点只用有审图号的天地图标准地图。浏览器端密钥由教师申请（域名白名单），发布时由仓库Secret `WEEK08_TIANDITU_TK` 给出，审图号与数据来源署名默认写在 assemble.mjs 中（公开信息，天地图地图页所示），也可由仓库Variables `WEEK08_TIANDITU_GS`、`WEEK08_TIANDITU_CREDIT` 覆盖，均不入Git源码；密钥会出现在发布的 site.js 中，这是浏览器端密钥的正常用法。未配置密钥时，公开站点不画任何底图。

## 2026-11-12 第九周发布

教师于2026-11-12授权将week9的演示合入main并发布。第九周课件为无构建原型，`apps/week09` 为无依赖pnpm包：`pnpm test` 含计算回归（越界率、谢林模型、纳什议价、折叠判别式、差分方程等）与发布测试（28页三处页码、公开包边界、密钥不落盘），`pnpm build` 复制原型并内嵌相对路径导入器到 `www/pku-aihis/week09/`，`pnpm run check` 在build之后运行。PR与Pages工作流加入week09，published-weeks.json新增week09。

公开站点只带公开本文字（梁启超《飲冰室合集》公开扫描本录文与维基文库本、井上哲次郎NDL公开本录文、《脱亜論》维基文库本）与书目；《章太炎全集》录文、DeepSeek与Kimi的课前运行记录、网页版记录、Neuronpedia截图都在教师本机材料包（`local-only/`，不入Git、不发布）。因此线上依赖课前记录的格子显示“待课前运行”，教师课上用顶栏“导入本机材料包”载入；现场调用的Key只存页面内存。全站检查核对28页、公开包不含章太炎全集录文与运行记录、内嵌导入器，以及站点内无本机材料包、截图、密钥文件或模型权重。

部署记录：PR #24 以squash合入main（35bc878），检查`build-week03`通过；`Publish classroom`运行43160739927（2026-11-12）build与deploy均成功。线上回查：首页列出第九周；`/pku-aihis/week09/` 28页逐页打开无脚本错误、无404，内嵌导入页可达；`week09/local-only/` 返回404；release-manifest.json列week03—week09，week09共257个文件。未在线上做真实模型调用。

## 2026-11-18 第十周发布

教师于2026-11-18授权在全面检查后将week10合入main并发布。第十周课件为无构建原型，`apps/week10` 为无依赖pnpm包（照第九周）：`pnpm test` 含计算回归（difflib 移植、LCS、引文核对、时间线解析、κ、FActScore 等）与发布测试（23页三处页码、公开包边界、页面源码无本机材料标记、密钥不落盘），`pnpm build` 做语法检查后复制原型并内嵌相对路径导入器到 `www/pku-aihis/week10/`，`pnpm run check` 在build之后运行。PR与Pages工作流加入week10，published-weeks.json新增week10。

公开站点只带公开文本：埃姆斯电报两本（GHDI）及程序对齐表、《教育勅語》成文，以及讲义带页码的短引。茅海建2002两节、稲田1971年表与第3—4页、井上毅草案（海後复原）与6月20日书翰七条的录文，DeepSeek与Kimi的课前运行记录（60次）、Gemini与ChatGPT网页版记录（8次），D03、D04的本课判定与Claude示范版，D20草案表（据麻尾2014付録整理），都在教师本机材料包（`local-only/`，不入Git、不发布）。因此线上依赖这些材料的格子显示"需导入本机材料包"或"待课前运行"，教师课上用顶栏"导入本机材料包"载入；现场调用的Key只存页面内存。全站检查核对23页、公开包不含上述录文标记与运行记录、内嵌导入器，以及站点内无本机材料包、密钥文件或模型权重。本机另以 `WEEK10_LOCAL_PACK` 做过逐片段比对（483个片段零命中；讲义已公开的两句短引除外）。

部署记录：PR #27 以squash合入main（c98b7b4），检查`build-week03`通过；`Publish classroom`运行44337616462（2026-11-18）build与deploy均成功。线上回查（教师Chrome）：首页列出第十周，第三至第九周仍可访问；`/pku-aihis/week10/` 23页逐页打开无脚本错误，模型接入模块载入，内嵌导入页可达；`week10/local-only/week10-pack.json` 返回404，公开包无运行记录；release-manifest.json列week03—week10，week10共248个文件。未在线上做真实模型调用，未导入本机材料包。

## 2026-12-09 第十三周发布

教师于2026-12-09授权在全面检查后将week13合入main并发布。第十三周课件为无构建原型（经典脚本），`apps/week13` 为无依赖pnpm包：`pnpm test` 核对24页三处页码（页表、index.html、data.js）、每页运行性质以五档词起头且即页面显示者、组件均已注册、页面脚本不向外网取东西、第三方许可文件在；`pnpm build` 复制原型到 `www/pku-aihis/week13/`，逐文件拒绝讲义源文件、脚本、压缩包、模型权重与本机痕迹。PR与Pages工作流加入week13，published-weeks.json新增week13。

第十三周只用公开数据：CODH くずし字字图（CC BY-SA 4.0）、四种SIL OFL字体印出的合成字形、维基文库本《宋史》传的统计与一段例子，以及本课运行记录中的数字与去除个人信息的事件表；没有教师未刊材料，故无本机材料包。站点内唯一的模型权重是D23补充页CNN Explainer本地副本自带的TinyVGG（MIT，poloclub/cnn-explainer gh-pages提交76879ce）；其依赖d3 5.16.0（BSD-3）与Bulma 0.8.0（MIT）各取一个文件，许可随附，TensorFlow.js固定为4.22.0（Apache-2.0）。D23须经HTTP打开，Pages上可用；其余各页file://亦可。全站检查核对24页、权重白名单与许可文件。

部署记录：PR #31 以squash合入main（a870d67），检查`build-week03`通过（含week13的`pnpm test`五项、`pnpm build`与全站公开检查）；`Publish classroom`运行48122296433（2026-12-09）build与deploy均成功。线上回查（云端Chrome无头浏览器）：首页列出第十三周，第十二周仍可访问；`/pku-aihis/week13/` 24页在1440与760宽下逐页打开，无脚本错误、无404、无外网请求；D23内嵌的CNN Explainer网络图正常显示；release-manifest.json列week03—week13，week13共84个文件。未在教师电脑与学生常用浏览器上做线上回查。

教师于2026-12-16授权在全面检查后将week14合入main并发布。第十四周课件为无构建原型（经典脚本），`apps/week14` 为无依赖pnpm包：`pnpm test` 核对29页三处页码（页表、index.html、data.js）、每页运行性质以四档词起头、每页都有渲染函数、公开数据含新增页所需字段且不含本机材料包栏目、页面脚本不向外网取东西；`pnpm build` 复制原型到 `www/pku-aihis/week14/`，逐文件拒绝本机材料包、原件影像、讲义源文件、脚本、Word 文件与本机痕迹。公开数据 `data/w14-public.js` 由论文工作区的公开导出生成，并经仓库外的受限内容检查（拦截词与受限文稿指纹）；教师草稿、演示论文正文、阅读笔记短引、评审与回应原文只在本机材料包。PR与Pages工作流加入week14，published-weeks.json新增week14。论文工作台（workbench 分支）不合入main。

部署记录：PR #33 以squash合入main（ad55d85），检查`build-week03`通过（含week14的`pnpm test`五项、`pnpm build`与全站公开检查）；`Publish classroom`运行49773381923（2026-12-16）build与deploy均成功。线上回查（云端 curl，校验证书）：首页列出第十四周，第三至第十三周仍可访问；`/pku-aihis/week14/` 有29个`<deck-slide>`；`week14/data/w14-pack.json` 与 `week14/local-only/` 返回404；release-manifest.json列week03—week14，week14共9个文件（index.html、data.js、w14-public.js、三份页面脚本与样式、deck 框架三份）。发布前在云端无头 Chrome 中逐页打开过同一批文件（D03X、D06T、D07R、D10W、D13S、D16 无控制台错误）；线上未在浏览器中逐页回查，未导入本机材料包，未在教师电脑上回查。
