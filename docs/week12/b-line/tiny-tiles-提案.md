# B 线示例仓库提案（待教师确认后才建）

候选，未经教师确认｜2026-12-02，第一步。建仓库、推送、在 PR 页发评论都属对外操作，每一步先经教师确认。

| 项 | 提案 | 说明 |
|---|---|---|
| 仓库名 | `tiny-tiles`（候选：`tiny-tiles-demo`） | 与讲义、方案中的暂名一致；带 `-demo` 更清楚它是课堂示例，不是要人长期使用的工具 |
| 所有者 | 教师账户 `lyzhackjp` 下，公开 | 教师 12-02 定 |
| 一句话说明 | 中文："一个只支持 IIIF 的分片图像下载小工具：课堂示例，从两句需求出发，由编程智能体逐步写成。"英文副说明："A tiny IIIF tile downloader, built step by step with a coding agent for a classroom demo." | GitHub 的 description 只能一行，建议用中文一句 |
| 许可证 | MIT | 与 mini-swe-agent、opencode 一致；dezoomify-rs 是 GPL-3.0，但 B 线不复制它的任何代码，所以不受影响 |
| 本机位置 | 录制时在临时用户 `demo` 的主目录下（`~/tiny-tiles`，提示符只显示 `~`）；录完以后，教师本人账户下的副本放 `~/Desktop/Codex Workplace/tiny-tiles`（`git clone`），在课程材料文件夹之外 | 教师指示的建议位置在教师本人账户下；录制若用临时用户，仓库得先在临时用户那边，见问题 Q-03 |
| 提交作者 | 仓库内单独设置 `git config user.email "<号码>+lyzhackjp@users.noreply.github.com"`，不改全局设置 | 号码用 `gh api user --jq .id` 取得，不写进任何文件 |
| 默认分支 | `main` | — |
| 放什么 | B 线的代码、测试、`.github/workflows/`、`README.md`、`LICENSE`、`pyproject.toml`、`uv.lock`、`.gitignore`、`.env.example`（只有变量名） | — |
| 不放什么 | 任何课程材料、受限材料；下载的图像与拼好的图；Key、`.env`；运行记录与回放（回放放在 `pku-aihis-week12`） | 由 `.gitignore` 与入库前的扫描共同把关 |

## `.gitignore` 草案

```gitignore
# 环境与缓存
.venv/
__pycache__/
*.pyc
.pytest_cache/
.hypothesis/
.ruff_cache/

# 打包产物
build/
dist/
*.spec

# 下载的图像与拼好的图（只在本机）
output/
*.jpg
*.jpeg
*.png
*.tif
*.tiff

# 模糊测试找到的输入与语料（回归测试用到的那一份，另放 tests/regressions/ 并显式加入）
crash-*
corpus/

# 密钥与运行记录
.env
*.cast
*.log
```

`*.spec` 是 PyInstaller 生成的配置；若课上想展示它，改为显式加入。

## GitHub Actions 草案：三种系统跑 pytest（`.github/workflows/test.yml`）

```yaml
name: 测试

on:
  push:
    branches: [main]
  pull_request:

jobs:
  test:
    strategy:
      fail-fast: false
      matrix:
        os: [ubuntu-latest, macos-latest, windows-latest]
    runs-on: ${{ matrix.os }}
    steps:
      - uses: actions/checkout@v4
      - uses: astral-sh/setup-uv@v6
      - run: uv sync --locked
      - run: uv run pytest
```

- 这份草案是对照用的参考答案：检查点④由智能体在录制中自己写出配置；它写出的与草案不同，以录制为准，课上可以拿草案对照着讲。
- `fail-fast: false`：一台虚拟机失败时另两台照跑，学生能看到"只在 Windows 上红"这一类情况。
- `uv sync --locked`：锁文件与 `pyproject.toml` 不一致时直接失败，对应 D06 的 `cargo build --locked`。
- `actions/checkout`、`astral-sh/setup-uv` 的主版本号在建仓库那天按两者的发布页核对（本稿写的 v4、v6 未核到最新）。
- 测试里不访问网络：下载部分用替身（扩充部分甲二），联网的检查若要做，仿 dezoomify-rs `live-compat.yml` 另开一份、用环境变量开关。

## README 骨架（录制后由智能体或教师补全）

一句话说明；安装（`uv sync`）；用法（`uv run tiny-tiles <info.json 网址>`）；测试（`uv run pytest`）；这个仓库怎样写成（六个检查点各对应哪几次提交，链接到课件页）；许可证。
