# IIIF 图像候选（D01、R-01、R-10、R-14 用）

候选，未经教师确认｜Claude（lesson-agent，lesson-demo），2026-12-02｜第一步

三个候选都是公有领域或 CC0，条款允许下载与课堂使用。本步只读了藏品记录、条款页、IIIF 清单与 `info.json`（技术元数据），没有下载图像本身。"可达"分两处记：本线程所在的云端工作区，以及经教师 Mac 当前网络（代理）发出的请求；课堂网络要在课前另试（并入 R-01）。

## 中国史：史密森尼国立亚洲艺术博物馆（弗利尔美术馆）藏《龚氏家族肖像与文书》

| 项 | 内容 |
|---|---|
| 收藏机构 | Smithsonian National Museum of Asian Art（Freer Gallery of Art），Gift of Charles Lang Freer |
| 藏品 | Portraits and documents of the Gong family；明（1368—1644）；手卷，绢本设色，32.3 × 1062.8 cm；中文题名待核 |
| 编号 | F1909.208；记录号 edanmdm:fsg_F1909.208；共 21 张图，候选取其中一张 FS-7462_16 |
| IIIF | `https://ids.si.edu/ids/iiif/FS-7462_16/info.json`（Image API 2，level2；4160 × 2622，小块 512，scaleFactors 1、2、4、8） |
| 条款原文 | 藏品记录"Restrictions & Rights: CC0"（Smithsonian Open Access API，`api.si.edu/openaccess/api/v1.0/content/edanmdm:fsg_F1909.208`，2026-12-02 查看）；使用条款："This Content is not protected by copyright and may be used for commercial and noncommercial purposes without fee or copyright restriction"（https://www.si.edu/termsofuse ，2026-12-02 经搜索摘要查看；页面本身对抓取做了人机验证，未能直接打开） |
| 公有领域或开放许可 | 是：CC0 1.0 |
| 下载与课堂使用 | 允许，无须申请 |
| 可达 | 教师 Mac 网络：`info.json` 返回 200（2026-12-02）；藏品网页本身弹出人机验证 |
| 说明 | 手卷很长，21 张图各是一段；哪一张既有肖像又有文书、最适合课堂，需教师看图后定。4160 × 2622 的图在最高分辨率下是 9 × 6＝54 块，边缘小块宽 64、高 62，正好用来讲"边缘不满一块" |

## 世界史：斯坦福大学图书馆藏 Lorenz Fries《Tabula nova orbis》世界地图（1522 年初刊，1541 年版）

| 项 | 内容 |
|---|---|
| 收藏机构 | Stanford University Libraries，Map Collections（Branner Earth Sciences Library & Map Collections） |
| 藏品 | Tabu. Nova Orbis : Diefert Situs Orbis Hydrographorum ab eo quem Ptolomeus Posuit；Fries, Lorenz（约 1490—1531）据 Waldseemüller"Admiral's Map"改绘，见于 1541 年版托勒密《地理学》；1 幅，29 × 46 cm |
| 编号 | PURL pd875sq8724；SearchWorks 11960539 |
| IIIF | 清单 `https://purl.stanford.edu/pd875sq8724/iiif/manifest`；图像 `https://stacks.stanford.edu/image/iiif/pd875sq8724%2Fpd875sq8724_00_0001/info.json`（Image API 2，level2；13475 × 9820，小块 1024） |
| 条款原文 | "This item is in the public domain. There are no restrictions on use."；"This work has been identified as being free of known restrictions under copyright law, including all related and neighboring rights."（Public Domain Mark 1.0；https://purl.stanford.edu/pd875sq8724 ，2026-12-02 查看；清单 `license` 字段为 `https://creativecommons.org/publicdomain/mark/1.0/`） |
| 公有领域或开放许可 | 是：公有领域标识 1.0 |
| 下载与课堂使用 | 允许，无限制 |
| 可达 | 云端工作区：清单与 `info.json` 均可取得（2026-12-02）；教师 Mac 网络：清单可取得，`info.json` 两次 5 秒内未连通，需课前在浏览器里再试 |
| 说明 | 图很大（最高分辨率 14 × 10＝140 块），下载耗时较长，适合讲"并发与礼貌"；课堂网络能否连到斯坦福是主要风险 |

## 日本史：国立国会図書館藏《大日本沿海輿地全図》第 107 図（伊能図）

| 项 | 内容 |
|---|---|
| 收藏机构 | 国立国会図書館（国立国会図書館デジタルコレクション，古典籍資料・絵図） |
| 藏品 | [大日本沿海輿地全図] 第107図 駿河・遠江（遠江・御前崎・駿河・静岡・蒲原駅）；[伊能忠敬] 測量・製作；[明治6（1873）頃] 写 |
| 编号 | 請求記号 WB39-6；永続的識別子 info:ndljp/pid/1286654 |
| IIIF | 清单 `https://dl.ndl.go.jp/api/iiif/1286654/manifest.json`；图像 `https://dl.ndl.go.jp/api/iiif/1286654/R0000001/info.json`（Image API 2，level1；6140 × 10528，小块 1024） |
| 条款原文 | 书目"著作権情報 pdm""オンライン閲覧公開範囲 インターネット公開"（https://ndlsearch.ndl.go.jp/books/R100000039-I1286654 ，2026-12-02 查看）；转载规定："公開範囲が「インターネット公開（保護期間満了）」となっている場合は、ご自由にご利用いただけます。当館への申請は不要です。"（https://ndl.go.jp/jp/use/reproduction/index.html ，2026-12-02 查看）；清单 `attribution`："国立国会図書館 National Diet Library, JAPAN" |
| 公有领域或开放许可 | 是：公有领域标识（pdm） |
| 下载与课堂使用 | 允许，无须申请；建议注明出处 |
| 可达 | 云端工作区：清单与 `info.json` 均可取得（2026-12-02）；教师 Mac 网络：`dl.ndl.go.jp` 首页返回 200，IIIF 接口 5 秒内未连通，需课前再试 |
| 说明 | 书目页写的公開範囲是"インターネット公開"，没有写出"（保護期間満了）"字样；著作権情報为 pdm，按 NDL 规定可自由使用。若教师要求条款上逐字对应，可在 NDL 页面上再核一次 |

## 建议

- D01 与 R-01 用同一张图。课堂在北京，网络风险最小的是史密森尼一张（经教师网络已连通），建议作主图；NDL 一张作日本史对照，斯坦福一张作"大图"对照（14 × 10 块）。
- 三张图的 `info.json` 是技术元数据，可以存进课件作 D01 的预置输入（断网时仍能算网格）；图像本身是否随课件存一张缩小预览，见问题 Q-07。

机读版：`iiif-candidates.json`。
