#!/usr/bin/env python3
"""第十四周演示：由页表（docs/week14/page-map.json）生成 prototype/index.html 与 data/data.js。
候选，未经教师确认。2026-12-15，Claude（lesson-agent，lesson-demo）。"""
import html
import json
import sys
from pathlib import Path

APP = Path(__file__).resolve().parents[1]
REPO = APP.parents[1]
pm = json.loads((REPO / "docs" / "week14" / "page-map.json").read_text(encoding="utf-8"))
pages = pm["pages"]
deck = {"name": "第十四讲 · 从研究到写作：一篇历史论文的人机协同流程", "channel": "pku-aihis-week14-20261217",
        "store": "pku-aihis-week14/", "entries": {"runs": {"label": "运行记录", "page": "DR"}, "pack": {"label": "材料包", "page": "DP"}}}
(APP / "prototype" / "data" / "data.js").write_text(
    "// 由 scripts/build_index.py 依 docs/week14/page-map.json 生成\nwindow.DECK_DATA = " +
    json.dumps({"pages": pages, "glossary": {"categories": [], "previous": []}, "deck": deck}, ensure_ascii=False) + ";\n",
    encoding="utf-8")
a = lambda s: html.escape(str(s or ""), quote=True)
slides = []
for p in pages:
    notes = "目的：" + p["notes"]["purpose"] + "\n范例引导：" + p["notes"]["guide"] + "\n机制背景：" + p["notes"]["mechanism"]
    slides.append(
        f'<deck-slide slide-id="{a(p["id"])}" data-status="prototype" kicker="{a(p["kicker"])}" header-title="{a(p["title"])}" '
        f'transition="{a(p["transition"])}" theme="{a(p.get("theme", "light"))}" layout="{a(p.get("layout", "normal"))}" mode="{a(p["mode"])}" notes="{a(notes)}">'
        f'<w14-page pid="{a(p["id"])}"></w14-page><div slot="footer">{html.escape(p["footer"])}</div></deck-slide>')
idx = f"""<!doctype html>
<html lang="zh-CN"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">
<title>第十四周 · 从研究到写作：一篇历史论文的人机协同流程</title>
<!-- 候选，未经教师确认。由 scripts/build_index.py 依页表生成；请改页表后重新生成。 -->
<link rel="stylesheet" href="vendor/week11/deck.css">
<link rel="stylesheet" href="w14.css">
<link rel="stylesheet" href="opening.css">
<link rel="stylesheet" href="reading.css">
<script defer src="data/data.js"></script>
<script defer src="data/w14-public.js"></script>
<script defer src="vendor/week11/deck-core.js"></script>
<script defer src="w14-core.js"></script>
<script defer src="opening.js"></script>
<script defer src="reading.js"></script>
<script defer src="w14-labs.js"></script>
</head><body><div id="app"><p id="w14-loading" style="padding:2em;font-size:18px;color:#56616b">正在载入演示数据……</p></div>
<template id="deck-template"><deck-container>
{chr(10).join(slides)}
</deck-container></template>
</body></html>
"""
(APP / "prototype" / "index.html").write_text(idx, encoding="utf-8")
print(f"{len(pages)} 页")
