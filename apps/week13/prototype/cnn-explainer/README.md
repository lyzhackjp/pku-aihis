# CNN Explainer 本地副本（第十三周 D23 补充页）

候选｜Claude（lesson-demo）｜2026-12-08｜教师 2026-12-08 12:30 同意下载与挂入。

## 来源与许可

- CNN Explainer：Zijie J. Wang 等，Polo Club of Data Science（佐治亚理工学院）。取自 `github.com/poloclub/cnn-explainer` 的 `gh-pages` 分支（构建好的网页），提交 `76879ce0721022000c300c2fb8372224822ef70d`（2023-10-06）。MIT 许可，全文见 `LICENSE-cnn-explainer.txt`。
  论文：Wang et al., "CNN Explainer: Learning Convolutional Neural Networks with Interactive Visualization", IEEE TVCG 2020（arXiv:2004.15004）。
- `lib/d3.min.js`：d3 5.16.0（npm 包 `d3`，`dist/d3.min.js`），BSD-3-Clause，见 `lib/LICENSE-d3.txt`。sha256 `5dbe924b3847df010f0b8572dd6ef42ea87d6370eeff72b13ea236247412a53c`。
- `lib/bulma.min.css`：Bulma 0.8.0（npm 包 `bulma`，`css/bulma.min.css`），MIT，见 `lib/LICENSE-bulma.txt`。sha256 `0fd339cab543a859656bb9e510b0da6192295df1560f2b50b6257e4da1fa1752`。
- TensorFlow.js：用课件已有的 `../vendor/tf-4.22.0.min.js`（Apache-2.0），代替原页的 1.0.0。
- `assets/img/*.jpeg` 为原作者随附的示例图（Tiny ImageNet），原样保留，出处同上。

## 本地化改动（只为不联网）

- `index.html` 重写：路径改为相对路径；去掉 Google Analytics、polyfill.io、推荐弹层（recommender-overlay）、MathJax（页面未用到公式）、Font Awesome、Google 字体 Neucha、平滑滚动库；加 `shim.js`（平滑滚动的空替身）与 `shim.css`（10 个图标换成本地符号）。
- `bundle.js`：`/cnn-explainer/` 改为 `./`；YouTube 播放器的脚本地址改为空脚本（不再加载视频），视频跳转按钮在没有播放器时不做事。其余未改。
- 未带入：两种装饰字体（A Love of Thunder、Coffee and Tea，许可不明）、`.map` 调试文件、`assets/js`、`assets/css` 里的重复副本。

## 怎样打开

它要读模型文件、取图片像素，**不能用 file:// 直接打开**。在 `apps/week13/prototype/` 下运行本机服务（如 `python3 -m http.server 8013`），再打开 `http://127.0.0.1:8013/#D23` 或 `http://127.0.0.1:8013/cnn-explainer/`。

## 已测

2026-12-08 云端 Chrome（无头）经本机服务打开：网络图与 10 张示例图的各层激活正常显示，无页面错误，无任何外网请求。
