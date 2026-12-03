# 生成 docs/week12/page-map.json｜候选，未经教师确认｜Claude（lesson-agent，lesson-demo），2026-12-02，第一步
# 依据：第十二周/demo/演示开发方案.md（2026-12-02 修订稿）第三、四节；讲义附录_扩充部分.typ 各节"演示接口"；
#       案例整理.typ 各卡"学生可做""演示建议"；讲义_修订候选_20261128.typ 附录"课堂调度表"。
# 方案与扩充部分有出入时以扩充部分为准，改动写进各页 changes；汇总见 docs/week12/出入表.md。
# 运行：python3 docs/week12/plan-src/make_page_map.py > docs/week12/page-map.json
import json, sys

# 运行性质五档（教师 2026-12-02）：实际计算、实际运行、预存回放、教学构造、静态。
# mode 一栏另写课程旧六档的对应字样，供 history-demo-courseware 的 check-page-map.mjs 识别：
LEGACY = {"实际计算": "浏览器实时", "实际运行": "本地方案", "预存回放": "保存结果回放",
          "教学构造": "教学构造", "静态": "静态内容"}

def A(atom, where, source, status="planned", sense=None):
    """看见锚点。status：ready＝数据已在仓库或页面内计算可得；planned＝待课前录制（source 为 R-编号）。"""
    d = {"atom": atom, "where": where, "source": source, "status": status}
    if sense: d["sense"] = sense
    return d

P = []
def page(**k):
    nat = k.pop("nature")
    k["nature"] = [{"tier": t, "what": w} for t, w in nat]
    k["mode"] = "｜".join(f"{t}（{w}）" for t, w in nat) + "　〔课程旧档：" + "／".join(dict.fromkeys(LEGACY[t] for t, _ in nat)) + "〕"
    k.setdefault("status", "planned")
    k.setdefault("theme", "light")
    for f in ["aliases", "concepts", "extension", "cases", "changes", "missing", "term_anchors", "recordings"]:
        k.setdefault(f, [])
    k["footer"] = f'{k["id"]} · ' + "／".join(dict.fromkeys(t for t, _ in nat)) + f'；{k["lesson_evidence"].split("；")[0]}'
    P.append(k)

# ---------------- 第一部分：课上用的页 ----------------
page(id="D00", section="全讲", slot="—", minutes=0, anchor="导入；@fig-levels", layout="hero",
  title="五个阶段的地图",
  question="一个工具从被找到到交到别人手里，要经过哪几步？三个规模不同的项目在每一步上各做了什么？",
  transition="本讲按规划、设计、开发、测试、部署五个阶段走一遍。",
  student_operation="点选一个阶段，三列（dezoomify-rs、引文核对器、eScriptorium）同时展开这一阶段的做法与出处；顶栏开关“词语层”。进阶：为导入时写下的那件事填第四列。",
  observable_output="三列在同一阶段的差异并排显示；每格附仓库文件路径或讲义节号；第四列填完后与前三列对齐。",
  lesson_evidence="扩充部分乙〇（演示接口）；讲义导入与 1.2；案例 C-01、C-02、C-07、C-17",
  layers={"basic": "五阶段地图与乙〇对照表；运行性质图例；词语层开关。", "advanced": "第四列（学生自己的工具）；可切换加入 AI Historian（C-17）一列。"},
  nature=[("静态", "对照表与图例"), ("教学构造", "引文核对器一列")],
  priority="P0", batch=1, extension=["乙〇", "甲〇"], cases=["C-01", "C-02", "C-07", "C-17"],
  changes=["方案 D00 只写封面与图例；扩充部分乙〇的对照表与 C-01 演示建议“生命周期总览页”在方案中没有落页，按扩充部分放在本页。"],
  term_anchors=[A("技术栈", "乙〇对照表“设计”一行", "页面数据（乙〇表）", "ready")],
  notes={"purpose": "让学生先有一张全讲的地图，知道每一节在哪一步。", "guide": "只点两三个阶段示意，不逐格讲。", "mechanism": "对照表照扩充部分乙〇录入，每格出处照录。"})

page(id="D01", section="导入", slot="0—5", minutes=5, anchor="导入", layout="workbench",
  title="分片图像是什么",
  question="一张在网页上可以无限放大的图，在服务器上是怎样存放的？",
  transition="先看本讲要做的那件小事：把网页上一张分片图像完整地存下来。",
  student_operation="改宽、高、小块边长或缩放级别，块数与边缘不满一块的小块随之变化；点一个小块，显示它的网址。",
  observable_output="网格与块数 N＝⌈W/t⌉·⌈H/t⌉；边缘小块标出实际宽高；点小块显示按 IIIF 地址模板拼出的网址。",
  lesson_evidence="讲义导入；扩充部分乙二（tile-grid 小例）；案例 C-01；IIIF 图像的 info.json（候选见 docs/week12/iiif-candidates.md）",
  layers={"basic": "预置一张公有领域 IIIF 图的 info.json：网格与块数实际计算；小块网址。", "advanced": "读入任意 info.json；切换缩放级别（scaleFactors）。"},
  nature=[("实际计算", "网格、块数、小块网址"), ("静态", "预置 info.json 的元数据")],
  priority="P0", batch=1, extension=["乙二"], cases=["C-01"],
  changes=["方案写“左边是浏览器里缩放浏览的样子”；离线时没有图像本身，左栏改为“联网时加载缩略图，断网时显示网格与说明”。教师 12-02 准许随课件存一张缩小预览（CC0），断网时显示预览与网格。"],
  decided="主图：史密森尼《龚氏家族肖像与文书》（教师 12-02 定）；NDL 伊能图、斯坦福世界地图作对照。",
  term_anchors=[A("接口", "小块网址按 IIIF 地址模板拼出：图像服务约定的交接方式", "页面内计算", "ready", sense="交接方式"),
                A("JSON", "info.json 原文与解析出的宽、高、小块边长并排", "页面内计算", "ready"),
                A("服务器", "点一个小块：一次请求，服务器回一块", "页面内计算（联网时）", "ready")],
  concepts=["分片图像", "IIIF"],
  notes={"purpose": "把“分片”变成看得见的网格，为 4.4 的属性测试埋下两条性质。", "guide": "先用 W=5、H=3、t=2 手算 6 块，再换真实图像。", "mechanism": "tile-grid 与 D13 共用同一函数。"})

page(id="D02", section="1.1", slot="5—13", minutes=8, anchor="复用现有工具与资源（8分钟）", layout="flow4",
  title="先搜索，再试跑",
  question="想做一个工具之前，怎样确认已经有人做过、能不能直接用？",
  transition="这件事是否已经有人做过？先搜索，再试跑。",
  steps=["搜索", "读仓库首页", "下载发布版", "第一次运行"],
  student_operation="跟着回放逐步暂停；在 GitHub 首页截图上点 README、最近一次提交、Issues、许可证四处。",
  observable_output="少写参数时的报错与用法提示；完整运行得到整图；词语卡依次亮出。",
  lesson_evidence="讲义 1.1；案例 C-01；R-01 回放（待录）",
  layers={"basic": "R-01 回放与 GitHub 截图。", "advanced": "macOS 首次运行被系统拦下的截图与说明。"},
  nature=[("预存回放", "R-01（干净环境）"), ("实际运行", "现场开关，默认关闭")],
  decided="主图改为京都大学附属図書館藏《日本国備図》（教师 12-02 23:18 确认可达；dezoomify-rs 下载成功）；史密森尼候选图的失败回放保留作对照。GitHub 网页截图交云电脑录，macOS 拦截截图待教师 Mac。",
  live_switch={"default": "off", "fallback": "R-01 同一步的回放"},
  priority="P1", batch=2, cases=["C-01"], recordings=["R-01"], missing=["R-01"],
  term_anchors=[A("终端", "回放第一屏：打开终端", "R-01"), A("命令行", "输入第一条命令", "R-01"),
                A("仓库", "GitHub 首页", "R-01 截图", sense="git"), A("提交", "首页“最近一次提交”", "R-01 截图"),
                A("可执行文件", "Releases 下载的文件", "R-01"), A("发布", "Releases 页", "R-01 截图")],
  notes={"purpose": "复用之前先试跑。", "guide": "现场开关默认关闭；网络与时间允许才现场跑最后一步。", "mechanism": "回放注明录制日期、dezoomify-rs 版本、操作系统。"})

page(id="D03", section="1.2—1.3", slot="13—25", minutes=12, anchor="软件复杂度会带来什么困难（8分钟）；只做单体应用（4分钟）；@fig-levels；@fig-incidents", layout="workbench",
  title="依赖、层次与复杂度",
  question="一个工具从“一过性程序”长成“产品”“系统”，多出来的困难在哪里？",
  transition="复用的同时也接手了别人的依赖。",
  student_operation="展开依赖树；在服务拓扑上“关掉”一个服务；点事故表一格看“触发—潜伏—放大—暴露—缺的防线”。进阶：拖动正则耗时的输入长度。",
  observable_output="直接依赖 19 个（另有开发依赖 3 个，分开显示），锁文件 386 个包；关掉 redis 后失效的服务与功能；事故表“缺的防线”一行汇成几类测试；进阶层耗时曲线在某个长度后陡升。",
  lesson_evidence="讲义 1.2 @fig-levels、@fig-incidents，1.3；扩充部分甲一；案例 C-02—C-06；dezoomify-rs 562e87e 的 Cargo.toml、Cargo.lock；eScriptorium docker-compose.yml 与 variables.env_example",
  layers={"basic": "依赖树、三个层次、四次事故。", "advanced": "regex-timer（Cloudflare 2019 正则的简化版）；可切换加入 Replit 事件（C-08）。"},
  nature=[("实际计算", "依赖树（读 Cargo.lock）、服务拓扑、正则耗时"), ("静态", "事故表")],
  priority="P0", batch=1, extension=["甲一"], cases=["C-02", "C-03", "C-04", "C-05", "C-06", "C-08"], aliases=["D23"],
  changes=["D23（事故复盘）并入本页进阶层：扩充部分甲一的基础层（事故表）与进阶层（正则耗时）本来就在同一节。",
           "依赖树：方案写读 cargo tree 输出（R-02）；dezoomify-rs 的 Cargo.lock 已含每个包的依赖，页面直接读锁文件即可画树，R-02 改为对照用。cargo tree 默认连同 3 个开发依赖一起列出，页面把“直接依赖 19”与“开发依赖 3”分开。",
           "服务拓扑：eScriptorium 的 docker-compose.yml（04e77e5，2026-11-30）没有 depends_on；服务之间的依赖要从 variables.env_example（REDIS_HOST=redis、SQL_HOST=db）与 flower 的 broker 地址读出。服务清单增加 depends_basis 一栏，写明每条依赖据哪一行。"],
  recordings=["R-02（对照，可选）"],
  term_anchors=[A("依赖", "依赖树的每一条边", "页面读 Cargo.lock", "ready", sense="库"),
                A("库", "依赖树上 reqwest 一类节点", "页面读 Cargo.lock", "ready"),
                A("锁文件", "树的数据来自 Cargo.lock", "页面读 Cargo.lock", "ready"),
                A("服务", "拓扑图上每个方框", "eScriptorium docker-compose.yml", "ready"),
                A("服务器", "nginx 一框", "eScriptorium docker-compose.yml", "ready"),
                A("容器", "拓扑图方框的类别标签", "eScriptorium docker-compose.yml", "ready"),
                A("部署", "eScriptorium 用 Docker 一起启动全部服务", "eScriptorium docker-compose.yml", "ready"),
                A("推送", "Cloudflare 2025 一列“推到全球”", "事故表（甲一）", "ready", sense="下发"),
                A("运行时", "事故表“运行时崩溃”格", "事故表（甲一）", "ready", sense="运行的时候"),
                A("正则表达式", "进阶层 regex-timer", "页面内计算", "ready"),
                A("脚本", "三个层次左栏：一过性程序", "页面数据", "ready")],
  concepts=["依赖", "代码复用", "一过性程序", "本质困难", "偶然困难", "单体应用"],
  notes={"purpose": "把“引入一个依赖，就同时引入了它的依赖”变成看得见的树。", "guide": "先只展开直接依赖，再全部展开；关掉 redis 一次即可。", "mechanism": "依赖树读 Cargo.lock 的 [[package]] 与 dependencies；服务依赖据环境变量文件，不是 compose 里的声明。"})

page(id="D04", section="2.1—2.2", slot="25—39", minutes=14, anchor="理解用户和用户需求（6分钟）；技术栈选择（8分钟）；@fig-stack", layout="flow4",
  title="受众与技术栈",
  question="同一件事做给谁用，决定了做成什么形态、用什么语言和工具？",
  transition="复杂度定下以后，再问这个工具给谁用。",
  steps=["受众", "交付形态", "技术栈筛选", "兜底原则"],
  student_operation="选受众，看对应的交付形态卡；在技术栈表里勾“命令行工具”“要跨平台分发”“希望智能体少犯错”，相应行高亮。",
  observable_output="四类受众各配一个形态截图；技术栈表按勾选高亮；产品名悬停只显示类别。",
  lesson_evidence="讲义 2.1、2.2 @fig-stack；R-03 截图（待录）",
  layers={"basic": "受众卡与技术栈筛选。", "advanced": "dezoomify 三代（网页、命令行、新版网页）的对照。"},
  nature=[("静态", "受众卡、截图"), ("实际计算", "技术栈筛选")],
  priority="P1", batch=2, recordings=["R-03"], missing=["R-03"],
  changes=["方案在本页引扩充部分乙〇；乙〇的对照表已放在 D00，本页不再重复。"],
  term_anchors=[A("框架", "技术栈表“做界面的框架”一列", "页面数据（讲义图 3）", "ready"),
                A("生态", "技术栈表“生态”一列", "页面数据（讲义图 3）", "ready"),
                A("技术栈", "筛选表本身", "页面数据（讲义图 3）", "ready"),
                A("上线", "新版 dezoomify 网页截图", "R-03")],
  concepts=["受众", "技术栈", "静态类型"],
  notes={"purpose": "先定受众，再定技术栈。", "guide": "筛选只示范一组勾选。", "mechanism": "表格照讲义图 3 录入。"})

page(id="D05", section="2.3", slot="39—45", minutes=6, anchor="需求文档与提示词（6分钟）", layout="flow4",
  title="一两句提示与 AGENTS.md（B 线检查点①）",
  question="把需求交给编程智能体时，该写多少？",
  transition="需求想清楚以后，才轮到把它写下来交给模型。",
  steps=["两句需求", "AGENTS.md", "智能体先问什么", "写一句自己的话"],
  student_operation="读左边的两句需求与右边的 AGENTS.md；看检查点①回放里智能体先问了什么；在纸上为自己的事写一句话。",
  observable_output="AGENTS.md 每条要求逐条标出；plan 模式下会话头部显示只读，智能体只列计划、不改文件。",
  lesson_evidence="讲义 2.3；dezoomify-rs AGENTS.md（562e87e）；R-10 检查点①（待录）",
  layers={"basic": "两句需求、AGENTS.md、检查点①。", "advanced": "prd-generator 的六个阶段（链接）。"},
  nature=[("静态", "两句需求与 AGENTS.md"), ("预存回放", "R-10 检查点①")],
  priority="P1", batch=2, recordings=["R-10 ①"], missing=["R-10 ①"],
  changes=["方案在本页引扩充部分乙五；乙五讲第九周机制卡到程序，与 2.3 无关，归 D25。"],
  term_anchors=[A("文件后缀", "点开 AGENTS.md：一个 .md 纯文本文件", "dezoomify-rs AGENTS.md", "ready")],
  concepts=["产品需求文档"],
  notes={"purpose": "简单工具一两句即可。", "guide": "两句需求的原文待教师确认（见 docs/week12/b-line/需求两句.md）。", "mechanism": "AGENTS.md 照 562e87e 原文显示（英文），旁注中文。"})

page(id="D06", section="3.1", slot="45—50", minutes=5, anchor="开发环境（5分钟）", layout="flow4",
  title="环境：一个项目自己的那套东西（B 线检查点②）",
  question="为什么“在我电脑上能跑”不够？一个项目自己的环境里有什么？",
  transition="动手写之前，先给项目配一个自己的环境。",
  steps=["uv init", "uv add", "uv sync", "打开 uv.lock"],
  student_operation="跟着回放看 ls 与 ls -a 的前后对照；包名核验：五个包名中找出两个编造的。",
  observable_output="pyproject.toml、uv.lock、.venv 依次出现；锁文件里精确的版本号；.env 只显示文件名并打码，.gitignore 里写着它。",
  lesson_evidence="讲义 3.1；案例 C-12；R-10 检查点②、R-04（待录）",
  layers={"basic": "检查点②回放；A 线 Cargo.lock 开头几行对照。", "advanced": "包名核验（预存查询结果）。"},
  nature=[("预存回放", "R-10 ②、R-04"), ("实际计算", "包名核验（预存数据）"), ("教学构造", "两个编造的包名")],
  priority="P1", batch=2, cases=["C-12"], recordings=["R-10 ②", "R-04"], missing=["R-10 ②", "R-04"],
  term_anchors=[A("环境", "uv sync 后 ls -a 列出 .venv 的那一行", "R-10 ②"),
                A("隐藏文件", "ls 与 ls -a 前后对照", "R-10 ②"),
                A("路径", "提示符里的当前文件夹", "R-10 ②"),
                A("依赖", "uv add 的输出", "R-10 ②", sense="库"),
                A("锁文件", "uv.lock 打开的那一刻", "R-10 ②"),
                A("TOML", "pyproject.toml 与 Cargo.toml", "dezoomify-rs Cargo.toml", "ready"),
                A("构建", "cargo build --locked 报“锁文件需要更新”", "R-04"),
                A("仓库", "PyPI 查询页截图", "包名核验预存数据", "planned", sense="软件包仓库")],
  concepts=["锁文件"],
  notes={"purpose": "让“环境”“锁文件”在屏幕上出现一次。", "guide": "回放到 .venv 出现时暂停。", "mechanism": ".env 内容在录制时就不写真值；回放里只出现文件名。"})

page(id="D07", section="3.2", slot="50—62", minutes=12, anchor="git 与 GitHub（12分钟）", layout="workbench",
  title="git：提交、差异、分支、PR、持续集成",
  question="代码怎样留下每一步的记录，又怎样交给别人检查？",
  transition="环境配好，接下来让每一步改动都留下记录。",
  student_operation="看教师现场 git init—add—commit—log；读一段 diff（讲义 3.2 课堂操作）；在 PR 与持续集成截图上找红灯与绿灯。进阶：Learn Git Branching 中文关卡（丙一）。",
  observable_output="现场：.git 出现、提交号出现在 git log 第一列；diff-view 显示 B 线第一版代码的提交；CI 页面三台虚拟机、一个红灯、修好后的绿灯。",
  lesson_evidence="讲义 3.2；扩充部分丙一；dezoomify-rs CI.yml（562e87e）；R-10 ③④⑥、R-05、R-11（待录）",
  layers={"basic": "现场 git、diff-view、PR 与 CI 截图。", "advanced": "Learn Git Branching 链接与二维码；丙一逐步操作。"},
  nature=[("实际运行", "现场 git 命令"), ("预存回放", "R-11 兜底、R-10 截图"), ("实际计算", "diff-view 渲染"), ("静态", "dezoomify-rs CI.yml")],
  live_switch={"default": "on", "fallback": "R-11"},
  priority="P0", batch=1, extension=["丙一"], recordings=["R-05", "R-10 ③④⑥", "R-11"], missing=["R-05", "R-10 ③④⑥", "R-11"],
  changes=["扩充部分丙一的基础层是“嵌入 Learn Git Branching 中文关卡”；它是外部网站，断网不可用，讲义 3.2 的课堂操作是“读一段 diff”。本页按讲义把 diff 放基础层，Learn Git Branching 以链接与二维码放进阶层。教师 12-02 定：不嵌入，教师上课时在线演示该网站。"],
  term_anchors=[A("git", "现场 git init", "现场；兜底 R-11", "planned"),
                A("仓库", ".git 隐藏文件夹出现", "现场；兜底 R-11", "planned", sense="git"),
                A("提交", "git log --oneline 第一列", "现场；兜底 R-11", "planned"),
                A("分支", "git switch -c 后编辑器里文件变了", "R-10 ⑥", sense="git"),
                A("推送", "git push 后刷新网页，提交列表多一行", "R-10 ③", sense="git"),
                A("合并", "package 分支的 PR 合并", "R-10 ⑥"),
                A("拉取请求", "PR 页", "R-10 ⑥ 截图"),
                A("持续集成", "dezoomify-rs CI.yml 的三系统矩阵", "dezoomify-rs CI.yml", "ready"),
                A("YAML", "CI.yml 逐行注释", "dezoomify-rs CI.yml", "ready"),
                A("终端", "教师现场打开终端", "现场；兜底 R-11", "planned"),
                A("命令行", "pwd、ls", "现场；兜底 R-11", "planned"),
                A("路径", "pwd 的输出", "现场；兜底 R-11", "planned"),
                A("文件后缀", "ls -a 列出 .git", "现场；兜底 R-11", "planned"),
                A("隐藏文件", "ls -a 列出 .git", "现场；兜底 R-11", "planned")],
  concepts=["版本控制", "提交", "分支", "拉取请求", "持续集成"],
  notes={"purpose": "现场比回放更有说服力的几步就现场做。", "guide": "空文件夹在教师机器上提前建好，路径不含用户名。", "mechanism": "现场失败一键切 R-11。"})

page(id="D08", section="3.3", slot="62—71", minutes=9, anchor="编程智能体：循环、权限、沙箱与钩子（9分钟）", layout="workbench",
  title="编程智能体：循环、权限、钩子（B 线检查点③）",
  question="编程智能体每一步在做什么？危险命令在哪一步、靠什么拦下？",
  transition="写代码的活，现在可以交给编程智能体。",
  student_operation="点循环示意图的一步，mini-swe-agent 源码对应行高亮；在 hook-sim 里先用子串规则、再改成正则，看哪些命令被拦、哪些绕过。",
  observable_output="源码与示意图联动；子串规则拦下 rm -rf output/、放过 rm -r -f output/ 并提示“绕过”；正则两条都拦；ls、git status 始终放行。",
  lesson_evidence="讲义 3.3；扩充部分乙一、丙四；案例 C-08、C-14、C-15；mini-swe-agent 04d809c 源码；R-06、R-07、R-08、R-10 ③（待录）",
  layers={"basic": "循环示意图与源码联动（丙四基础层）；hook-sim（乙一）；检查点③回放。", "advanced": "R-06 mini-swe-agent 运行记录逐步回放（丙四进阶层）；R-07 opencode 插件拦下 rm -rf；R-08 Codex 两档对照；C-15 子智能体绕过钩子。"},
  nature=[("静态", "源码与示意图"), ("实际计算", "hook-sim 规则匹配"), ("预存回放", "R-06、R-07、R-08、R-10 ③"), ("教学构造", "各工具的执行结果（hook-sim 内）"), ("实际运行", "现场智能体，默认关闭")],
  live_switch={"default": "off", "fallback": "R-10 ③ 同一步的回放"},
  priority="P1", batch=2, extension=["乙一", "丙四"], cases=["C-08", "C-14", "C-15"], aliases=["D26"],
  recordings=["R-06", "R-07", "R-08", "R-10 ③"], missing=["R-06", "R-07", "R-08", "R-10 ③"],
  changes=["方案把 R-06 回放列为基础层一；扩充部分丙四的基础层是“循环示意图与源码联动”，回放在进阶层。按扩充部分改：源码联动（静态，不依赖录制）为基础层，R-06 移入进阶层。",
           "D26（mini-swe-agent 源码导读）并入本页：丙四的基础层与进阶层都在这里落下。"],
  term_anchors=[A("钩子", "hook-sim：命令停在钩子处并显示理由", "页面内计算", "ready"),
                A("正则表达式", "hook-sim 规则改成正则", "页面内计算", "ready"),
                A("覆盖", "C-15：钩子覆盖不到子智能体", "案例卡 C-15", "ready", sense="范围"),
                A("覆盖", "R-08：写文件命令覆盖已有文件", "R-08", "planned", sense="替换"),
                A("沙箱", "R-08：Codex 只读与只改当前项目两档", "R-08"),
                A("JSON", "opencode 会话里工具调用的参数", "R-10 ③")],
  concepts=["编程智能体", "沙箱", "钩子"],
  notes={"purpose": "说清钩子在循环的哪一步起作用、局限在哪里。", "guide": "现场智能体默认关闭。", "mechanism": "hook-sim 只做规则匹配；各工具的真实拦截看 R-07。"})

page(id="D09", section="3.4", slot="71—75", minutes=4, anchor="静态分析与类型系统（4分钟）", layout="flow4",
  title="静态检查与类型",
  question="不运行程序，能先查出哪些错？",
  transition="代码写出来，先不运行，看看能查出什么。",
  steps=["ruff check", "按提示修改", "cargo check", "没有处理的新情况"],
  student_operation="看两段回放；对照 C-13 的数字说明静态分析挡得住、挡不住哪一类问题。",
  observable_output="ruff 的几条警告与修改后的干净输出；cargo check 报“这里没有处理新情况”。",
  lesson_evidence="讲义 3.4；案例 C-13；R-09、R-10 ③（待录）",
  layers={"basic": "两段回放。", "advanced": "代数数据类型的小例（概念表）。"},
  nature=[("预存回放", "R-09、R-10 ③ 中的 ruff 段")],
  priority="P1", batch=2, cases=["C-13"], recordings=["R-09", "R-10 ③"], missing=["R-09", "R-10 ③"],
  term_anchors=[A("类型", "cargo check 的报错行", "R-09"), A("编译", "cargo check 输出的 Checking 行", "R-09", sense="译成可执行文件")],
  concepts=["静态分析", "代数数据类型"],
  notes={"purpose": "静态检查是第一道防线。", "guide": "只放两段，不展开。", "mechanism": "R-09 在 dezoomify-rs 副本上只做 cargo check，不编译全部。"})

page(id="D10", section="4.1", slot="75—80", minutes=5, anchor="为什么测试要放在中心（5分钟）", layout="diagram",
  title="自觉快不等于实际快",
  question="用了 AI，开发是变快了还是变慢了？谁说了算？",
  transition="测试为什么要放在中心？先看三项研究。",
  student_operation="先猜“用 AI 后耗时变化”，再翻开实测；对照自估与实测。",
  observable_output="METR 2025 三个数字（事前预计、事后自估、实测）并排，附置信区间与实验条件；Perry 2023、Shen 与 Tamkin 2026 各一张卡。",
  lesson_evidence="讲义 4.1；案例 C-09、C-10、C-11（数字已在 11-29 核对）",
  layers={"basic": "三项研究。", "advanced": "实验条件全文与原文链接。"},
  nature=[("静态", "论文所报数字，不复算")],
  priority="P0", batch=1, cases=["C-09", "C-10", "C-11"],
  notes={"purpose": "说明“作者的信心”不能代替测试。", "guide": "先让学生猜。", "mechanism": "数字照论文所报；实验条件用完整陈述句写（L-018）。"})

page(id="D11", section="4.2", slot="80—92", minutes=12, anchor="测试的分类（12分钟）；@fig-test-grain；@fig-test-goal", layout="workbench",
  title="测试的分类与金字塔",
  question="一个项目的测试，各在测什么、在哪一层？",
  transition="测试有颗粒度之分，也有目标之分。",
  student_operation="把 dezoomify-rs 的测试拖到颗粒度与目标的格子里；点一个测试名，看它的源码。进阶：对照体检表找缺口。",
  observable_output="放对的格子变绿；点开测试名显示文件与行号（562e87e）；cargo test 回放逐个列出测试名与 ok。",
  lesson_evidence="讲义 4.2 @fig-test-grain、@fig-test-goal；扩充部分甲二；R-12（待录）",
  layers={"basic": "拖放分类；测试源码。", "advanced": "体检表；可切换为引文核对器（教学构造）的测试清单。"},
  nature=[("实际计算", "拖放判定"), ("静态", "测试源码（562e87e）"), ("预存回放", "R-12 cargo test")],
  priority="P0", batch=1, extension=["甲二"], recordings=["R-12"], missing=["R-12（回放部分）"],
  term_anchors=[A("测试", "点开一个测试名：十来行源码", "dezoomify-rs tests/（562e87e）", "ready"),
                A("函数", "测试源码里被调用的函数", "dezoomify-rs tests/（562e87e）", "ready"),
                A("依赖", "联网测试：只在设了 DEZOOMIFY_LIVE_TESTS 时运行", "dezoomify-rs tests/live_dezoomers.rs", "ready", sense="外部依赖"),
                A("编译", "cargo test 回放里的 Compiling 行", "R-12", sense="译成可执行文件"),
                A("构建", "cargo test 先构建再运行", "R-12")],
  concepts=["单元测试", "集成测试", "端到端测试", "冒烟测试"],
  notes={"purpose": "两种分类各有用处。", "guide": "时间不足时只讲颗粒度一张（讲义压缩办法）。", "mechanism": "测试清单从 562e87e 源码统计（#[test] 247 个；tests/ 约 30 个）。"})

page(id="D12", section="4.3", slot="92—98", minutes=6, anchor="测试用例怎样写（6分钟）", layout="workbench",
  title="写三条测试用例",
  question="为自己的那件事，写出正常、边界、错误输入三条测试用例。",
  transition="分类讲完，自己写三条。",
  student_operation="在三栏表格里填写，或在纸上写；填完后看每栏的自查问题。",
  observable_output="三条用例；按等价类、边界值、错误输入各给一个自查问题；可导出。",
  lesson_evidence="讲义 4.3",
  layers={"basic": "三栏表格。", "advanced": "期望值从哪里来（权威工具的输出）。"},
  nature=[("实际计算", "表格与导出")],
  priority="P0", batch=1,
  concepts=["测试用例", "等价类", "边界值", "回归测试"],
  notes={"purpose": "学生自己写。", "guide": "纸上写也可以。", "mechanism": "只存在本页浏览器内存；导出为 Markdown。"})

page(id="D13", section="4.4", slot="98—110", minutes=12, anchor="不写固定例子：属性测试与模糊测试（12分钟）", layout="workbench",
  title="不写固定例子：属性测试与模糊测试（B 线检查点④⑤）",
  question="不给固定例子，怎样检验“对一切输入都成立”？",
  transition="固定例子总有想不到的情况。",
  student_operation="tile-grid：先手算 W=5、H=3、t=2，再点“生成一百组”；选一种错误写法重新测试，看反例缩小。mini-fuzz：开始、暂停，点开一个崩溃输入并下载。",
  observable_output="正确写法一百组（验收一千组）全部通过；“边缘宽度写死为 t”缩小到 W=1、H=1、t=2，面积两边 2 与 1；大多数变异被“格式错误”正常拒绝，少数崩溃被标红保存。",
  lesson_evidence="讲义 4.4；扩充部分甲三、乙二、乙三、乙四；案例 C-06；R-10 ④⑤（待录）",
  layers={"basic": "tile-grid、mini-fuzz、检查点④⑤回放。", "advanced": "缩小过程逐步动画（甲三：W=93847、H=2、t=512 → W=513、H=1、t=512）；覆盖率引导（预存）；regex-timer；变异测试见 D24。"},
  nature=[("实际计算", "tile-grid、mini-fuzz"), ("预存回放", "R-10 ④⑤；覆盖率引导；甲三缩小动画"), ("教学构造", "预置解析器与它的缺陷")],
  priority="P0", batch=1, extension=["甲三", "乙二", "乙三", "乙四"], cases=["C-06"],
  recordings=["R-10 ④⑤"], missing=["R-10 ④⑤（回放部分）"],
  changes=["扩充部分乙二只点名一种错误写法（把 min(t, W - x) 改成 t）；“三种常见错误”另两种（丢掉边缘不满的小块、宽高写反）由本线程补出，标教学构造，教师 12-02 同意使用。",
           "D24（变异测试）保留为单独的课后页，本页进阶层放链接，不并入：本页课上已有三层。"],
  term_anchors=[A("函数", "tile-grid 显示被测函数的签名", "页面内计算", "ready"),
                A("分支", "预置解析器源码里 if／else 两条走法高亮", "页面内计算", "ready", sense="程序"),
                A("JSON", "mini-fuzz 变异出的 info.json", "页面内计算", "ready"),
                A("覆盖", "进阶层“已覆盖分支数—运行次数”曲线", "预存回放（乙三）", "planned", sense="范围")],
  concepts=["属性测试", "模糊测试"],
  notes={"purpose": "让“缩小反例”被看见。", "guide": "先手算，再随机。", "mechanism": "tile-grid 与 D01 共用；随机数用固定种子，课上可复现。"})

page(id="D14", section="4.5", slot="110—118", minutes=8, anchor="人工测试（8分钟）", layout="flow4",
  title="人工测试：换一台电脑",
  question="开发者自己没想到的问题，怎样才能发现？",
  transition="自动测试之外，还要换一个人、换一台电脑试。",
  steps=["拿到成品", "运行", "卡住的地方", "写成回归测试"],
  student_operation="跟着回放记下每一处卡住的地方；回想一个开发者没试过的问题。",
  observable_output="每一处卡住的地方配一行“写成哪一条回归测试”。",
  lesson_evidence="讲义 4.5；R-13（待录）",
  layers={"basic": "R-13 回放。", "advanced": "—"},
  nature=[("预存回放", "R-13 文字记录与录屏截图（教师的 Windows 电脑，2026-12-03）")],
  priority="P1", batch=2, recordings=["R-13"], missing=["R-13"],
  changes=["12-03 R-13 在教师的 Windows 电脑上录完；PowerShell 5.1 文字记录收不到外部程序输出，据录屏补录并标明；这台电脑不是全新机器。"],
  term_anchors=[A("环境", "新电脑上缺 Python 的那一行", "R-13")],
  notes={"purpose": "“在我电脑上能跑”的反面。", "guide": "—", "mechanism": "R-13 在第二台电脑或新用户账户上录。"})

page(id="D15", section="4.6", slot="118—126", minutes=8, anchor="日志与调试器（8分钟）", layout="workbench",
  title="日志与调试器",
  question="程序出错时，怎样知道它做到哪一步、哪里出了问题？",
  transition="测试告诉我们错了，日志与调试器告诉我们错在哪里。",
  student_operation="切换日志级别开关；进阶：pdb-sim 中点 n、s、c、p。",
  observable_output="级别越低显示的行越多；pdb-sim 当前行移动、变量表更新。",
  lesson_evidence="讲义 4.6；扩充部分甲四、丙二；R-14（待录）",
  layers={"basic": "log-filter 读 R-14 日志。", "advanced": "pdb-sim（丙二）；改写一段差的日志（甲四）。"},
  nature=[("预存回放", "R-14 日志"), ("实际计算", "级别过滤"), ("教学构造", "pdb-sim 的变量快照（预存）")],
  priority="P1", batch=2, extension=["甲四", "丙二"], recordings=["R-14"], missing=["R-14"],
  concepts=["日志", "调试器"],
  notes={"purpose": "日志是给将来的自己看的。", "guide": "时间不足只演示 breakpoint() 与 p。", "mechanism": "日志附生成它的命令行与版本号。"})

page(id="D16", section="4.7", slot="126—130", minutes=4, anchor="测试基础设施的维护（4分钟）", layout="workbench",
  title="偶发失败与测试的维护",
  question="同一份代码，测试有时过、有时不过，是怎么回事？",
  transition="测试多了，本身也要维护。",
  student_operation="点矩阵中时过时不过的一行，选最可能的成因；读 live-compat.yml 的三处注释。",
  observable_output="全绿全红的为确定；时红时绿的高亮并算出失败率；配置中“每周一定时”“失败不阻止合并”“用环境变量开关”三处标出。",
  lesson_evidence="讲义 4.7；扩充部分甲五；dezoomify-rs live-compat.yml（562e87e）",
  layers={"basic": "flaky-matrix；live-compat.yml。", "advanced": "成因表。"},
  nature=[("实际计算", "失败率"), ("教学构造", "结果矩阵（若取得 dezoomify-rs 实际记录则改为预存回放）"), ("静态", "live-compat.yml")],
  priority="P1", batch=2, extension=["甲五"],
  term_anchors=[A("环境变量", "live-compat.yml 中 DEZOOMIFY_LIVE_TESTS: 1", "dezoomify-rs live-compat.yml", "ready"),
                A("YAML", "live-compat.yml", "dezoomify-rs live-compat.yml", "ready"),
                A("持续集成", "定时运行的检查", "dezoomify-rs live-compat.yml", "ready")],
  concepts=["偶发失败"],
  notes={"purpose": "偶发失败不能忽略。", "guide": "—", "mechanism": "矩阵若用教学构造，页面标明。"})

page(id="D17", section="4.8", slot="130—135", minutes=5, anchor="代码评审（5分钟）", layout="flow4",
  title="代码评审",
  question="别人（或另一个智能体）怎样检查你的改动？",
  transition="测试之外，还要有人看。",
  steps=["开拉取请求", "三平台检查", "另开会话评审", "意见贴回拉取请求"],
  student_operation="看检查点⑥：推分支、开拉取请求、三平台检查通过后合并；再看补录的评审：另开一个只读会话，只给它差异，它提出三条意见；对照拉取请求页截图。",
  observable_output="拉取请求页上三项检查通过；补录的评审会话列出三条意见，贴在拉取请求页上。",
  lesson_evidence="讲义 4.8；R-10 ⑥ 与补录的评审会话",
  layers={"basic": "检查点⑥回放与拉取请求页截图。", "advanced": "评审会话的完整回放。"},
  nature=[("预存回放", "R-10 ⑥ 与补录的评审会话"), ("静态", "拉取请求页截图（2026-12-03）")],
  priority="P1", batch=2, recordings=["R-10 ⑥ 附：另开新会话评审"], missing=["R-10 ⑥ 附"],
  changes=["方案写“它的意见由教师逐条贴到 PR 页面上”；在公开仓库的 PR 页发评论属于对外操作，录制时每次先经教师确认。"],
  term_anchors=[A("拉取请求", "PR 评审页", "R-10 ⑥ 截图")],
  concepts=["代码评审"],
  notes={"purpose": "评审是测试之外的另一道防线。", "guide": "—", "mechanism": "评审意见来自另一个新会话，只给它 diff 与测试结果。"})

page(id="D18", section="5.1—5.2", slot="135—146", minutes=11, anchor="打包与分发（8分钟）；发布与上架（3分钟）；@fig-pack", layout="workbench",
  title="打包、安装包与发布（B 线检查点⑥）",
  question="怎样把工具交到不会用命令行的人手里？",
  transition="测试通过，接下来把它交出去。",
  student_operation="在 pack-decide 中选语言运行方式、受众、平台；点 optimized-builds.yml 的一行看注释；看检查点⑥打包回放。",
  observable_output="对应的交付方式卡片；配置行与“三台虚拟机—三个文件—一个发布页”联动；dist/ 中出现一个文件，大小说明解释器也装进去了。",
  lesson_evidence="讲义 5.1 @fig-pack、5.2；扩充部分丙三；dezoomify-rs optimized-builds.yml（562e87e）；R-15（待录）",
  layers={"basic": "pack-decide；配置注释；检查点⑥。", "advanced": "签名与 macOS 首次运行被拦（R-01 附）。"},
  nature=[("实际计算", "pack-decide"), ("静态", "optimized-builds.yml"), ("预存回放", "R-15")],
  priority="P1", batch=2, extension=["丙三"], recordings=["R-15", "R-01 附"], missing=["R-15"],
  term_anchors=[A("可执行文件", "dist/ 中出现的那个文件", "R-15"),
                A("运行时", "pack-decide 选“字节码”时的卡片", "页面内计算", "ready", sense="执行字节码的程序"),
                A("分发", "pack-decide 的交付方式卡片", "页面内计算", "ready"),
                A("发布", "optimized-builds.yml 与 Releases 页的对应", "dezoomify-rs optimized-builds.yml", "ready")],
  concepts=["打包", "安装包"],
  notes={"purpose": "交付方式由受众决定。", "guide": "—", "mechanism": "pack-decide 规则照扩充部分丙三。"})

page(id="D19", section="5.3", slot="146—155", minutes=9, anchor="许可证、隐私与项目记录（9分钟）", layout="workbench",
  title="许可证、数据去向与项目记录",
  question="交出去之前，还要交代哪些事？",
  transition="交出去之前，还要交代清楚三件事。",
  student_operation="对照三种许可证；填 CITATION.cff 几个字段，看右侧生成的引用格式。",
  observable_output="MIT、GPL-3.0、Apache-2.0 三栏对照；CITATION.cff 预览实时更新。",
  lesson_evidence="讲义 5.3",
  layers={"basic": "许可证卡、数据条款对照、CITATION.cff。", "advanced": "—"},
  nature=[("静态", "许可证卡与数据条款"), ("实际计算", "CITATION.cff 预览")],
  priority="P1", batch=2,
  term_anchors=[A("接口", "数据条款对照：网页版与开放平台（API）", "讲义 5.3", "ready", sense="API")],
  concepts=["开源许可证"],
  notes={"purpose": "许可证、数据去向、项目记录。", "guide": "—", "mechanism": "数据条款据讲义 5.3，查看日期照录。"})

page(id="D20", section="结语", slot="155—160", minutes=5, anchor="结语", layout="workbench",
  title="使用说明中的代码部分",
  question="交作业时，怎样如实说明代码是怎样写出来、怎样检验过的？",
  transition="最后，把这一路留下的记录写进使用说明。",
  student_operation="勾选要列入的项；取消“测试”一项看草稿变化。",
  observable_output="按讲义结语示例生成的说明草稿；附件一栏默认为空；取消测试后，“以……做测试，全部通过后方才使用”一句消失，并提示“没有测试，这句话就不能写”。",
  lesson_evidence="讲义结语；B 线会话摘要、git log、测试结果（录制后接入）",
  layers={"basic": "declaration-code。", "advanced": "—"},
  nature=[("实际计算", "草稿生成"), ("预存回放", "输入取自 tiny-tiles-demo 的真实记录（R-10）")],
  priority="P0", batch=1,
  notes={"purpose": "回到第十一周的使用说明。", "guide": "—", "mechanism": "导出中不含 Key（schema 强制）。"})

page(id="D29", section="贯穿", slot="全讲（各页链入；课后整理）", minutes=0, anchor="B 线六个检查点；扩充部分乙〇第四列", layout="through",
  title="贯穿：一个小工具的六个检查点",
  question="一个从两句需求出发的小工具，经过哪六步才交到别人手里？换成你自己的那件事，每一步要做什么？",
  transition="把散在各页的 B 线串成一条线。",
  steps=["① 需求", "② 环境", "③ 第一版", "④ 测试与持续集成", "⑤ 模糊测试", "⑥ 打包与评审"],
  student_operation="逐阶段查看 tiny-tiles-demo 在这一步做了什么（回放片段、提交号、链到讲解页）；同时为导入时写下的那件事填同一阶段的一栏（乙〇第四列）；最后导出整份记录。",
  observable_output="侧栏六阶段的完成状态；每阶段左为 B 线的做法与证据（提交号、回放时间点），右为学生自己的填写；导出 Markdown。",
  lesson_evidence="B 线示例仓库 tiny-tiles-demo（录制后）；演示开发方案第四节；扩充部分乙〇；docs/week12/b-line/录制脚本_六个检查点.md",
  layers={"basic": "六阶段与各阶段的 B 线证据。", "advanced": "可切换为引文核对器（若另做 B′ 线）；或按指引自己做一个小程序、复现一个小工具。"},
  nature=[("预存回放", "R-10 各检查点"), ("实际计算", "贯穿记录的保存、导出与恢复"), ("静态", "阶段说明")],
  priority="P0", batch=1, extension=["乙〇"], recordings=["R-10 ①—⑥"], missing=["R-10（未录前各阶段显示“待课前录制”）"],
  changes=["方案没有贯穿页；教师 12-02 定：以 B 线六个检查点做贯穿页。之后若另做引文核对器（B′ 线），作为可切换的第二条线；也可让学生按指引自己做一个小程序或复现一个小工具。"],
  notes={"purpose": "让六个检查点成为全讲的一条线。", "guide": "课上在各讲解页点“贯穿”进出；课后学生自己填完。", "mechanism": "记录存浏览器；导出前不含 Key；导入先验证，坏文件保留旧记录。"})

# ---------------- 第二部分：课后进阶页与工具页 ----------------
page(id="D21", section="附录", slot="课后", minutes=0, anchor="甲〇；各节“本节用词”", layout="concepts",
  title="词语页",
  question="本讲反复出现的背景词，各指什么、在演示的哪里看见？",
  transition="课后可在这里查任何一个背景词。",
  student_operation="搜索；切换只看同词异义；点锚点跳到回放的那一行或截图；登记“我不懂的词”并导出。",
  observable_output="每条显示讲义小字、甲〇释义、所在讲义小节、演示锚点；同词异义两义并列。",
  lesson_evidence="扩充部分甲〇（演示接口）；讲义各节“本节用词”；docs/week12/terms.json",
  layers={"basic": "词表与锚点。", "advanced": "词语自测（甲〇进阶层）。"},
  nature=[("静态", "词表"), ("实际计算", "搜索、自测、登记导出")],
  priority="P0", batch=1, extension=["甲〇"],
  notes={"purpose": "三处释义同出一源。", "guide": "—", "mechanism": "由 terms.json 生成，不在页面另写释义。"})

page(id="D22", section="附录", slot="课后", minutes=0, anchor="概念讲解表", layout="concepts",
  title="概念页（40 条）",
  question="本讲的知识点概念。",
  transition="课后复习概念。",
  student_operation="搜索；点首次出现页跳转。",
  observable_output="40 条概念卡，各附首次出现页。",
  lesson_evidence="概念讲解表_修订候选_20261128.typ",
  layers={"basic": "概念卡。", "advanced": "—"},
  nature=[("静态", "概念表")],
  priority="P0", batch=1,
  changes=["与词语页（D21）并列，不合并：概念表收本讲知识点，词语页收背景词。依赖、技术栈、锁文件、提交、分支、拉取请求、持续集成、沙箱、钩子九个词两边都有，词语层的浮注点开后附“概念页”链接。"],
  notes={"purpose": "沿用第十、十一周做法。", "guide": "—", "mechanism": "typ-concepts-to-md.mjs 转换。"})

page(id="D24", section="4.4、4.8（课后）", slot="课后", minutes=0, anchor="扩充部分乙四", layout="workbench",
  title="变异测试",
  question="覆盖率高，测试就好吗？",
  transition="课后进阶：检验测试本身。",
  student_operation="切换三组测试；为一个存活的变异体写一条新测试，点重算。",
  observable_output="三组覆盖率可能都是 100%，变异得分差别很大；补一条测试后某个变异体由白变红。",
  lesson_evidence="扩充部分乙四；甲三进阶层",
  layers={"basic": "三组测试的得分（预存）。", "advanced": "学生新增测试后重算（简化）。"},
  nature=[("预存回放", "三组测试的变异结果（mutmut 3.9.0 实跑）"), ("实际计算", "补一条测试后的重算")],
  priority="P2", batch=3, extension=["乙四", "甲三"], recordings=["mutmut 结果（待核实丙表 C-06）"], missing=["mutmut 结果"],
  notes={"purpose": "覆盖率不等于测试质量。", "guide": "—", "mechanism": "变异得分＝被杀死的变异体数／变异体总数。"})

page(id="D25", section="课后", slot="课后", minutes=0, anchor="扩充部分乙五、乙六", layout="workbench",
  title="从机制卡到程序；带校验的固定抽取流程",
  question="一张机制卡怎样拆成需求、参数与测试？不确定的模型调用怎样包进确定的校验？",
  transition="课后进阶：把前几周的东西做成程序。",
  student_operation="拖放机制卡各栏；改字段的校验规则，看被拒绝的条数。",
  observable_output="程序骨架逐步填满；把“已知结局”拖到“测试”时提醒；拒绝数随规则变化。",
  lesson_evidence="扩充部分乙五、乙六；第九周 4.3；第七周练习材料",
  layers={"basic": "乙五拖放。", "advanced": "乙六校验与重试。"},
  nature=[("教学构造", "公开构建里的样例机制卡与样例抽取记录（虚构）"), ("静态", "导入的本机材料包里的机制卡"), ("预存回放", "本机材料包里的模型输出"), ("实际计算", "程序骨架、校验、重试路径与正确率")],
  priority="P2", batch=3, extension=["乙五", "乙六"],
  changes=["乙六预置的第七周练习材料不放进公开可见的课件（教师 12-02）：公开构建中只留结构与教学构造样例，第七周材料仅本机载入。", "12-03 改为“导入本机材料包”（教师 12-03）：格式 w12-d25-pack/v1，也可直接导入第九周贯穿记录 w09-through/v1 取其中的机制卡；材料包存在本浏览器，不进仓库、不进公开站点。"],
  notes={"purpose": "连接前几周。", "guide": "—", "mechanism": "—"})

page(id="D27", section="课后", slot="课后", minutes=0, anchor="案例整理", layout="workbench",
  title="案例页",
  question="本讲的十七个案例。",
  transition="课后读案例。",
  student_operation="按讲义节次筛选；点开卡片。",
  observable_output="十七张卡片，各附学生可做与出处。",
  lesson_evidence="案例整理.typ C-01—C-17",
  layers={"basic": "卡片。", "advanced": "—"},
  nature=[("静态", "案例卡")],
  priority="P2", batch=3,
  changes=["C-07（引文核对器）只显示卡片文字与 39 行脚本的说明；练习材料受版权限制，不进课件。"],
  notes={"purpose": "—", "guide": "—", "mechanism": "—"})

page(id="D28", section="附录", slot="课后", minutes=0, anchor="工具与资源；丁一；丁二", layout="workbench",
  title="工具、资源与可练习的材料",
  question="课后从哪里补哪一块？",
  transition="课后自学的入口。",
  student_operation="按阶段筛选；扫二维码。",
  observable_output="资源列表随阶段变化；每项附许可与查看日期。",
  lesson_evidence="讲义附录“工具与资源”；扩充部分丁一、丁二",
  layers={"basic": "资源表与二维码。", "advanced": "在 dezoomify-rs 仓库里找“联网测试单独隔离”的配置（丁二）。"},
  nature=[("静态", "资源表")],
  priority="P1", batch=2, extension=["丁一", "丁二"],
  notes={"purpose": "—", "guide": "—", "mechanism": "二维码在构建时生成。"})

# 第一批（2026-12-02）：所有页都有组件；FULL 为完整实现，其余为"页表内容＋已有静态材料＋录制槽"的通用组件
FULL = {"D00": "w12-map", "D01": "w12-tile", "D03": "w12-deps", "D07": "w12-git", "D08": "w12-agent", "D10": "w12-studies", "D11": "w12-kinds",
        "D12": "w12-cases", "D13": "w12-props", "D20": "w12-decl", "D21": "w12-words", "D22": "concept-table", "D29": "w12-thru",
        "D02": "w12-try", "D04": "w12-stack", "D06": "w12-env", "D15": "w12-logs", "D16": "w12-flaky", "D18": "w12-pack", "D19": "w12-lic", "D24": "w12-mut", "D27": "w12-cases17", "D28": "w12-res", "D14": "w12-d14", "D25": "w12-d25"}
# 这些页的组件已完整；其中仍有待录制的部分（R-01 截图、R-10、R-15）在页内显示“待课前录制”
PARTIAL_REC = {"D02", "D06", "D18"}
for p in P:
    p["status"] = "prototype"
    p["build"] = ("完整（页内仍有待课前录制的部分）" if p["id"] in PARTIAL_REC else "完整") if p["id"] in FULL else "部分：页表内容、已有静态材料与录制槽（待课前录制）"
    p["component"] = FULL.get(p["id"], "w12-page")
    p["through"] = {"D05": "① 需求", "D06": "② 环境", "D07": "②③④⑥ git 与持续集成", "D08": "③ 第一版", "D09": "③ 第一版", "D13": "④⑤ 测试", "D17": "⑥ 评审", "D18": "⑥ 打包"}.get(p["id"], "")

# 12-03 前端对齐（评审甲、乙）：补齐步骤条；动手观察改写成与页面实际控件一致
STEPS = {
 "D01": ["手算小例", "换成真实 info.json", "点一块看网址"],
 "D02": ["第一次运行", "换一张图再试", "读仓库首页", "看发布页"],
 "D03": ["依赖树", "三个层次", "关掉一个服务", "四次事故", "进阶：正则耗时"],
 "D04": ["受众", "交付形态", "技术栈筛选"],
 "D06": ["uv 建项目（B 线②）", "锁文件挡住换版本", "包名核验"],
 "D07": ["现场：空文件夹到第一次提交", "读一段 diff", "PR 与持续集成"],
 "D08": ["循环与沙箱", "钩子规则", "插件拦下 rm -rf", "B 线③ 第一版"],
 "D10": ["先猜", "翻开实测", "对照"],
 "D11": ["按颗粒度", "按目标", "看 cargo test 回放"],
 "D12": ["写那件事", "填三栏", "自查", "导出"],
 "D13": ["属性测试（tile-grid）", "模糊测试（mini-fuzz）", "B 线检查点④⑤"],
 "D15": ["读日志", "按级别过滤", "进阶：调试器"],
 "D16": ["看十次运行", "找时过时不过的一行", "选成因", "读 live-compat.yml"],
 "D18": ["选运行方式与受众", "看交付卡", "B 线⑥ 打包", "读发布流程"],
 "D19": ["对照三种许可证", "填 CITATION.cff", "看生成的引用"],
 "D20": ["勾选要列入的项", "看草稿变化", "导出"],
 "D24": ["三组测试的得分", "选一条补充测试", "看重算结果"],
 "D25": ["乙五：机制卡到程序", "乙六：校验与重试"],
}
OPS = {
 "D01": "改宽、高、小块边长，看块数和橙色的边缘小块；切到“真实图像的 info.json”，换一张图；点网格里的一块，看它的位置或网址。",
 "D02": "跟着回放看第一次运行：程序先列出 7 档分辨率，再问下哪一档；再看换一张图后一块也下不下来；读右边截图里“已归档”的黄条与发布页上三个平台的文件。",
 "D03": "点上方步骤切换：展开依赖树；在服务拓扑上“关掉”一个服务；点事故表一行看“触发—潜伏—放大—暴露—缺的防线”。进阶：拖动长度滑块，点“计时”看正则耗时。",
 "D04": "点三类受众，看各自交付什么；在右边勾选需求（命令行、图形界面、跨平台、处理数据、放在服务器上），相应行高亮。",
 "D06": "看 B 线检查点②回放里 uv 建项目；看锁文件怎样挡住“偷偷换版本”；包名核验：五个包名先猜哪两个是编造的，全部选完后看查询结果。",
 "D07": "点上方步骤切换：看现场演示的步骤；读一段 diff；看 B 线检查点⑥里推分支、开拉取请求、三平台检查与合并。",
 "D08": "在钩子规则里先用子串匹配、再改成正则，看右边哪些命令被拦、哪些漏过；往下看插件真实拦下 rm -rf 的回放，以及 B 线检查点③。",
 "D10": "先在心里猜“用 AI 后耗时变化”，再点“翻开实测”，对照自估与实测。",
 "D11": "用下拉框切换颗粒度与目标两种分法，看 dezoomify-rs 的测试落在哪一格；看 cargo test 的回放。",
 "D12": "在三栏里填写（或在纸上写），填完看每栏的自查问题；可导出。",
 "D13": "点上方步骤切换。属性测试：先手算 W=5、H=3、t=2，再点“生成并检验”；换一种错误写法，看反例怎样缩小。模糊测试：点“开始”，点开一个崩溃输入并下载。",
 "D15": "切换日志文件（京都的成功、史密森尼的失败）与级别复选框，看显示的行数变化。进阶：在调试器里点 n、c，看变量。",
 "D16": "点矩阵里时过时不过的一行，选最可能的成因；读右边 live-compat.yml 的三处。",
 "D18": "选运行方式、受众、平台，看交付卡变化；看 B 线检查点⑥的打包回放；读 optimized-builds.yml。",
 "D19": "对照三种许可证；填 CITATION.cff 的几个字段，看下方生成的引用格式。",
 "D20": "勾选要列入的项；取消“测试”一项，看草稿变化。",
 "D24": "看三组测试的变异得分；勾选一条补充测试，页面立刻重算存活的变异体与得分。",
 "D14": "点上方步骤切换：先看拿到成品与运行两段的实际结果，再只看卡住的几步；最后一步把每处卡住之处对到一条改进或回归测试，并写下一个开发者没试过的问题。右边按标签看三张录屏截图。",
 "D25": "乙五：给机制卡的每一栏选一个去处，看右边程序骨架怎样填满；把标了“已知结局”的一栏放进测试，看提醒。乙六：改生年的上下限，看每条记录走一次合格、重试后合格还是失败；点一行看经过；看按字段的正确率。课堂上教师先点“导入本机材料包”载入第七、九周材料；未导入时用的是虚构样例。",
 "D27": "点左侧的案例编号，看问题、材料、发现与局限。",
}
for p in P:
    if p["id"] in STEPS: p["steps"] = STEPS[p["id"]]
    if p["id"] in OPS: p["student_operation"] = OPS[p["id"]]

# 12-03：按已录制的回放更新"看见锚点"与依据里的"（待录）"
import glob as _g, os as _o, re as _re
_REC = {}
for _f in _g.glob(_o.path.join(_o.path.dirname(__file__), '..', 'recordings', '*', 'meta.json')):
    _m = json.load(open(_f, encoding='utf8')); _REC[_o.path.basename(_o.path.dirname(_f))] = _m
_CP = '①②③④⑤⑥'
def _done(src):
    ids = _re.findall(r'R-\d\d', src or '')
    if not ids: return '预存数据' in (src or '') or '数据' in (src or '')
    rid = ids[-1]
    if rid == 'R-15': rid, src = 'R-10', src + ' ⑥'   # R-15 录在检查点⑥里
    m = _REC.get(rid)
    if not m or m.get('status') == 'pending': return False
    ns = _re.findall(r'[①-⑥]', src)
    if rid == 'R-10' and ns:
        return all(_o.path.exists(_o.path.join(_o.path.dirname(__file__), '..', 'recordings', 'R-10', f'R-10_cp{_CP.index(n) + 1}.cast')) for n in ns)
    if '截图' in src: return bool(m.get('screenshots') or m.get('sources')) and 'macOS' not in src
    return True
for p in P:
    for a in p.get('term_anchors', []):
        if a['status'] == 'planned' and _done(a['source']): a['status'] = 'ready'
    ev = p.get('lesson_evidence', '')
    p['lesson_evidence'] = _re.sub('(R-[0-9][0-9][^；（]*)（待录）', lambda mm: mm.group(1) + ('' if _done(mm.group(1)) else '（待录）'), ev)

ids = [p["id"] for p in P]
assert len(ids) == len(set(ids))
json.dump(P, sys.stdout, ensure_ascii=False, indent=1)
sys.stdout.write("\n")
