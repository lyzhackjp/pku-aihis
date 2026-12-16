"""course.journal-docx：把终稿 Markdown 按刊物体例导出为 Word（真脚注），并先做体例检查。

用法：python3 plugins/course.journal-docx/journal_docx.py -w <工作区> --src stations/S6/修改稿_v3.md [--profile 日本文论] [--info stations/S9/投稿信息.json] [--no-autofix]
- 转换复用 pandoc（Markdown → docx）；本脚本补：刊物样式表（reference.docx）、①②脚注逐页重编、日文注字体、体例检查。
- 只做机械修正（见需求卡“自动修正”）；凡涉及意思与取舍的只报告。
- 不调用模型，不访问网络。经宿主读写（以插件身份），插件未启用时宿主拒绝。
"""
import argparse
import hashlib
import io
import json
import re
import subprocess
import sys
import tempfile
import zipfile
from pathlib import Path

HERE = Path(__file__).resolve().parent
PID = "course.journal-docx"
KANA = re.compile(r"[぀-ヿ]")
JA_MARK = re.compile(r"[぀-ヿ『』「」]|頁|閲覧|発言|議録")
W = "http://schemas.openxmlformats.org/wordprocessingml/2006/main"


def load_profile(name):
    p = HERE / "profiles" / f"{name}.json"
    raw = p.read_bytes()
    return json.loads(raw), hashlib.sha256(raw).hexdigest()


# ------------------------------------------------------------------ 解析与体例检查
def split_md(md):
    """返回 (正文行列表, 注 {号: 文}, 注的顺序)。"""
    body, notes, order = [], {}, []
    for line in md.splitlines():
        m = re.match(r"^\[\^(\w+)\]:\s?(.*)$", line)
        if m:
            notes[m.group(1)] = m.group(2).strip(); order.append(m.group(1))
        else:
            body.append(line)
    return body, notes, order


def is_ja_note(t):
    return bool(JA_MARK.search(t))


def check(md, profile, info):
    body, notes, order = split_md(md)
    heads = [(i, len(m.group(1)), m.group(2).strip()) for i, l in enumerate(body) if (m := re.match(r"^(#+)\s+(.*)$", l))]
    out = []
    add = lambda rid, where, detail, fix=None: out.append({"rule": rid, "where": where, "detail": detail, **({"fix": fix} if fix else {})})
    # 工作流标题：唯一的一级“#”且像工作记录
    for i, lv, t in heads:
        if lv == 1 and re.search(r"修改稿|稿件|v\d|S\d|A 端|〔改〕|……", t):
            add("R11", f"第 {i + 1} 行", "工作流标题，不是论文标题", "删除")
    sec = [(i, lv, t) for i, lv, t in heads if lv >= 2]
    top = min((lv for _, lv, _ in sec), default=2)
    h1 = [(i, t) for i, lv, t in sec if lv == top]
    if h1 and re.match(r"^(引言|序言|前言|导言|绪论)\s*$", h1[0][1]):
        add("R01", f"第 {h1[0][0] + 1} 行", f"首段前的标题“{h1[0][1]}”", "删除标题，保留其下文字")
    for i, t in h1:
        if re.match(r"^(引言|序言|前言|导言|绪论)\s*$", t):
            continue
        if re.match(r"^结\s*语", t) or re.match(r"^[一二三四五六七八九十]+、\s*结\s*语\s*$", t):
            if not re.match(r"^[一二三四五六七八九十]+、\s*结\s+语\s*$", t):
                add("R03", f"第 {i + 1} 行", f"结语标题“{t[:40]}”：体例为“X、结  语”（不带副题），结论短时可不设标题")
            continue
        if not re.match(r"^[一二三四五六七八九十]+、", t):
            add("R02", f"第 {i + 1} 行", f"一级标题“{t[:30]}”没有用“一、”式编号")
    for k in order:
        t = notes[k]
        latin = bool(re.match(r"^[A-Za-z]", t))  # 西文注按规范注例以“.”结束
        if not (t.rstrip().endswith("。") or (latin and t.rstrip().endswith("."))):
            add("R04", f"注 {k}", "注末没有句号")
        if is_ja_note(t):
            if re.search(r"第\s*\d+(\s*[-—～~]\s*\d+)?\s*页", t) or "，" in t:
                add("R05", f"注 {k}", "日文文献的注中出现中文页码写法或中文逗号")
            if "『" in t and re.search(r"出版|書房|社|学会", t) and (re.search(r"[：:]\s*\S+?(出版|書房|社|学会)", t) or re.search(r"、\d{4}年、", t)):
                add("R06", f"注 {k}", "日文书籍注写了出版地（“東京：”）或年份带“年”")
        if re.match(r"^(参见)?第\d+回(帝国議会|国会)", t):
            add("R07", f"注 {k}", "会议录名没有加『』，与其他注不一致")
        if "http" in t and "閲覧" in t:
            add("R08", f"注 {k}", "网站注带阅览日期；规范注例不带，保留与否由作者决定")
    if any("〔改〕" in l or "〔/改〕" in l for l in body):
        add("R11", "正文", "残留〔改〕标记", "删除标记，保留文字")
    if any("wb://" in l for l in body) or any("wb://" in t for t in notes.values()):
        add("R11", "正文或注", "残留 wb:// 工作台地址")
    miss = [f for f in profile["front_fields"] + profile["back_fields"] if not (info or {}).get(f) and f != "副标题" and f != "基金项目"]
    if miss:
        add("R10", "前置与后置信息", "缺：" + "、".join(miss) + "（导出稿以“（待作者填写）”占位）")
    add("R09", "正文", "外国人名首次出现附外文名：需人工通读核对（日本人名一般不适用）")
    refs = re.findall(r"\[\^(\w+)\](?!:)", "\n".join(body))
    rep = sorted({k for k in refs if refs.count(k) > 1}, key=lambda k: int(k) if k.isdigit() else 0)
    if rep:
        add("R12", "注 " + "、".join(rep), f"{len(rep)} 个注号在正文中出现不止一次（共 {len(refs) - len(set(refs))} 处重复）；导出后每处各成一条脚注，内容相同，须改为“同上”或调整")
    orphan = [k for k in order if k not in refs]
    if orphan:
        add("R13", "注 " + "、".join(orphan), f"{len(orphan)} 条注在正文中没有引用处，导出时会被丢掉：须补引用处或删去")
    kinds = {r["id"]: r["kind"] for r in profile["rules"]}
    for x in out:
        x["kind"] = kinds.get(x["rule"], "作者判断")
    return out, {"refs": len(refs), "headings": len(sec), "notes": len(order), "ja_notes": sum(1 for k in order if is_ja_note(notes[k]))}


def autofix(md, findings):
    """只做需求卡列出的机械修正；返回 (新稿, 已做的修正列表)。"""
    lines, done = md.splitlines(), []
    drop = set()
    for f in findings:
        if f.get("fix") and f["where"].startswith("第 "):
            n = int(re.findall(r"\d+", f["where"])[0]) - 1
            # 只删标题行本身（注行不计入行号，正文行号与原稿一致）
            body_idx = [i for i, l in enumerate(lines) if not re.match(r"^\[\^\w+\]:", l)]
            if n < len(body_idx):
                drop.add(body_idx[n]); done.append({"rule": f["rule"], "where": f["where"], "did": f["fix"]})
    lines = [l for i, l in enumerate(lines) if i not in drop]
    t = "\n".join(lines)
    if "〔改〕" in t:
        t = t.replace("〔改〕", "").replace("〔/改〕", ""); done.append({"rule": "R11", "where": "正文", "did": "删除〔改〕标记"})
    return t, done


# ------------------------------------------------------------------ 组装 Markdown（pandoc 输入）
def md_for_pandoc(md, info):
    info = info or {}
    ph = lambda k: info.get(k) or "（待作者填写）"
    body, notes, order = split_md(md)
    out = []
    for l in body:
        m = re.match(r"^(#+)\s+(.*)$", l)
        if m:
            lv = len(m.group(1))
            if lv == 1:
                continue                      # 工作流标题已在检查中报告；论文标题取自投稿信息
            out.append("#" * max(1, lv - 1) + " " + m.group(2))
        else:
            out.append(l)
    div = lambda style, text: f'::: {{custom-style="{style}"}}\n{text}\n:::\n'
    lab = lambda s: f'[{s}]{{custom-style="标签"}}'
    front = [div("主标题", ph("主标题"))]
    if info.get("副标题"):
        front.append(div("副标题", "——" + info["副标题"]))
    front += [div("作者", ph("作者")),
              div("提要", lab("内容提要：") + ph("内容提要")),
              div("关键词", lab("关 键 词：") + ph("关键词")),
              div("提要", lab("作者简介：") + ph("作者简介"))]
    if info.get("基金项目"):
        front.append(div("提要", lab("基金项目：") + info["基金项目"]))
    back = ["", div("英文标题", ph("英文标题")), div("作者", ph("英文作者")),
            div("提要", lab("Abstract: ") + ph("英文摘要")), div("关键词", lab("Key Words: ") + ph("英文关键词"))]
    notes_md = [f"[^{k}]: {notes[k]}" for k in order]
    return "\n".join(front) + "\n" + "\n".join(out).strip() + "\n\n" + "\n".join(back) + "\n\n" + "\n".join(notes_md) + "\n"


# ------------------------------------------------------------------ 样式（reference.docx）
def _rpr(st, bold=False):
    f = st["font"]; latin = st.get("latin", "Times New Roman")
    sz = round(st.get("pt", 10.5) * 2)
    return (f'<w:rPr><w:rFonts w:ascii="{latin}" w:hAnsi="{latin}" w:eastAsia="{f}" w:cs="{latin}"/>'
            + ("<w:b/><w:bCs/>" if bold else "<w:b w:val=\"0\"/><w:bCs w:val=\"0\"/>")
            + '<w:i w:val="0"/><w:iCs w:val="0"/><w:color w:val="000000"/>'
            + f'<w:sz w:val="{sz}"/><w:szCs w:val="{sz}"/></w:rPr>')


def _ppr(st, outline=None, keep=False):
    line = st.get("line_pt")
    sp = f'<w:spacing w:before="0" w:after="0" w:line="{round(line * 20)}" w:lineRule="exact"/>' if line else '<w:spacing w:before="120" w:after="120"/>'
    ind = f'<w:ind w:firstLineChars="{st["first_line_chars"] * 100}" w:firstLine="{round(st["first_line_chars"] * st.get("pt", 10.5) * 20)}"/>' if st.get("first_line_chars") else '<w:ind w:firstLine="0" w:firstLineChars="0"/>'
    jc = f'<w:jc w:val="{ {"center": "center", "left": "left"}.get(st.get("align"), "both") }"/>'
    return ("<w:pPr>" + ("<w:keepNext/>" if keep else "") + sp + ind + jc
            + (f'<w:outlineLvl w:val="{outline}"/>' if outline is not None else "") + "</w:pPr>")


def styles_xml(profile):
    S = profile["styles"]
    para = lambda sid, name, st, **kw: (f'<w:style w:type="paragraph" w:customStyle="{1 if kw.get("custom") else 0}" w:styleId="{sid}"><w:name w:val="{name}"/>'
                                        f'<w:basedOn w:val="Normal"/><w:next w:val="{kw.get("next", "BodyText")}"/><w:qFormat/>'
                                        + _ppr(st, kw.get("outline"), kw.get("keep", False)) + _rpr(st, kw.get("bold", False)) + "</w:style>")
    body = S["Body"]
    xs = [
        para("Normal", "Normal", body), para("BodyText", "Body Text", body), para("FirstParagraph", "First Paragraph", body),
        para("Compact", "Compact", body),
        para("Heading1", "heading 1", S["Heading1"], outline=0, keep=True, bold=False),
        para("Heading2", "heading 2", S["Heading2"], outline=1, keep=True),
        para("Heading3", "heading 3", S["Heading3"], outline=2, keep=True),
        para("FootnoteText", "footnote text", S["Footnote"], next="FootnoteText"),
        para("主标题", "主标题", S["Title"], custom=True, next="作者"), para("副标题", "副标题", S["Subtitle"], custom=True, next="作者"),
        para("作者", "作者", S["Author"], custom=True), para("提要", "提要", S["Meta"], custom=True), para("关键词", "关键词", S["MetaKeywords"], custom=True),
        para("英文标题", "英文标题", {**S["Title"], "latin": "Times New Roman"}, custom=True),
        ('<w:style w:type="character" w:customStyle="1" w:styleId="标签"><w:name w:val="标签"/><w:rPr>'
         f'<w:rFonts w:eastAsia="{S["MetaLabel"]["font"]}"/></w:rPr></w:style>'),
        ('<w:style w:type="character" w:styleId="FootnoteReference"><w:name w:val="footnote reference"/><w:rPr><w:vertAlign w:val="superscript"/></w:rPr></w:style>'),
    ]
    return xs


def make_reference(profile, pandoc):
    ref = subprocess.run([pandoc, "--print-default-data-file", "reference.docx"], capture_output=True, check=True).stdout
    zin = zipfile.ZipFile(io.BytesIO(ref))
    buf = io.BytesIO()
    with zipfile.ZipFile(buf, "w", zipfile.ZIP_DEFLATED) as zout:
        for item in zin.infolist():
            data = zin.read(item.filename)
            if item.filename == "word/styles.xml":
                s = data.decode("utf-8")
                new = styles_xml(profile)
                ids = re.findall(r'w:styleId="([^"]+)"', "".join(new))
                for sid in ids:
                    s = re.sub(r'<w:style\b[^>]*w:styleId="%s"[^>]*>.*?</w:style>' % re.escape(sid), "", s, flags=re.S)
                s = s.replace("</w:styles>", "".join(new) + "</w:styles>")
                data = s.encode("utf-8")
            zout.writestr(item, data)
    return buf.getvalue()


# ------------------------------------------------------------------ 导出后补丁
def postprocess(docx, profile):
    fp = profile["footnotes"]; ja = profile["styles"]["Footnote"].get("ja_font", "MS Mincho")
    latin = profile["styles"]["Footnote"].get("latin", "Calibri")
    pr = f'<w:footnotePr><w:numFmt w:val="{fp["numFmt"]}"/><w:numRestart w:val="{fp["restart"]}"/></w:footnotePr>'
    zin = zipfile.ZipFile(io.BytesIO(docx)); buf = io.BytesIO(); stat = {"ja_footnotes": 0, "footnotes": 0}
    with zipfile.ZipFile(buf, "w", zipfile.ZIP_DEFLATED) as zout:
        for item in zin.infolist():
            if item.filename.endswith("/"):
                continue
            data = zin.read(item.filename)
            if item.filename == "word/document.xml":
                s = data.decode("utf-8")
                s = re.sub(r"<w:footnotePr>.*?</w:footnotePr>", "", s, flags=re.S)
                page = '<w:pgSz w:w="11906" w:h="16838"/><w:pgMar w:top="1440" w:right="1440" w:bottom="1440" w:left="1440" w:header="851" w:footer="992" w:gutter="0"/>'
                s = re.sub(r"<w:sectPr\s*/>", "<w:sectPr>" + pr + page + "</w:sectPr>", s)
                if pr not in s:
                    s = re.sub(r"(<w:sectPr\b[^>]*>)((?:\s*<w:(?:headerReference|footerReference)\b[^>]*/>)*)", lambda m: m.group(1) + m.group(2) + pr, s)
                data = s.encode("utf-8")
            elif item.filename == "word/styles.xml":
                # pandoc 会为 custom-style 再补一份空样式；同一 styleId 只留第一份（刊物样式表里的那份）
                s, seen = data.decode("utf-8"), set()
                def dedupe(m):
                    sid = m.group(1)
                    if sid in seen:
                        return ""
                    seen.add(sid); return m.group(0)
                s = re.sub(r'<w:style\b[^>]*w:styleId="([^"]+)"[^>]*>.*?</w:style>', dedupe, s, flags=re.S)
                data = s.encode("utf-8")
            elif item.filename == "word/settings.xml":
                s = data.decode("utf-8")
                if "<w:footnotePr>" in s:
                    s = re.sub(r"<w:footnotePr>", f'<w:footnotePr><w:numFmt w:val="{fp["numFmt"]}"/><w:numRestart w:val="{fp["restart"]}"/>', s, count=1)
                    s = re.sub(r'(<w:footnotePr><w:numFmt[^>]*/><w:numRestart[^>]*/>)(?:<w:numFmt[^>]*/>|<w:numRestart[^>]*/>)+', r"\1", s)
                data = s.encode("utf-8")
            elif item.filename == "word/footnotes.xml":
                s = data.decode("utf-8")
                def fix(m):
                    fn = m.group(0)
                    if re.search(r'w:id="-?[01]"', m.group(1)) and 'w:type=' in m.group(1):
                        return fn                       # 分隔线
                    stat["footnotes"] += 1
                    text = "".join(re.findall(r"<w:t[^>]*>([^<]*)</w:t>", fn))
                    east = ja if JA_MARK.search(text) else profile["styles"]["Footnote"]["font"]
                    if east == ja:
                        stat["ja_footnotes"] += 1
                    fonts = f'<w:rFonts w:ascii="{latin}" w:hAnsi="{latin}" w:eastAsia="{east}" w:cs="{latin}"/>'
                    fn = re.sub(r"<w:r>(?!\s*<w:rPr>)", "<w:r><w:rPr></w:rPr>", fn)
                    def rpr(mm):
                        inner = re.sub(r"<w:rFonts\b[^>]*/>", "", mm.group(1))
                        st = re.match(r"\s*(<w:rStyle\b[^>]*/>)", inner)   # rStyle 必须在 rPr 之首
                        return "<w:rPr>" + (st.group(1) + fonts + inner[st.end():] if st else fonts + inner) + "</w:rPr>"
                    return re.sub(r"<w:rPr>(.*?)</w:rPr>", rpr, fn, flags=re.S)
                s = re.sub(r"<w:footnote\b([^>]*)>.*?</w:footnote>", fix, s, flags=re.S)
                data = s.encode("utf-8")
            zout.writestr(item.filename, data)
    return buf.getvalue(), stat


def pandoc_version(pandoc):
    return subprocess.run([pandoc, "--version"], capture_output=True, text=True, check=True).stdout.splitlines()[0]


def build(md, profile, info=None, pandoc="pandoc", fix=True):
    """纯函数：返回 (docx 字节, 报告)。测试直接调用。"""
    findings, stats = check(md, profile, info)
    done = []
    if fix:
        md, done = autofix(md, findings)
    src = md_for_pandoc(md, info)
    with tempfile.TemporaryDirectory() as d:
        ref = Path(d) / "reference.docx"; ref.write_bytes(make_reference(profile, pandoc))
        inp = Path(d) / "in.md"; inp.write_text(src, encoding="utf-8")
        out = Path(d) / "out.docx"
        subprocess.run([pandoc, str(inp), "-f", "markdown+footnotes+fenced_divs+bracketed_spans", "-t", "docx", "--reference-doc", str(ref), "-o", str(out)], check=True, capture_output=True)
        docx, pstat = postprocess(out.read_bytes(), profile)
    groups = group(findings)
    rep = {"journal": profile["journal"], "pandoc": pandoc_version(pandoc), "stats": {**stats, **pstat},
           "autofixed": done, "findings": findings, "groups": groups,
           "counts": {k: sum(1 for g in groups if g["kind"] == k) for k in ("自动修正", "作者判断", "人工核对")}}
    return docx, rep


def group(findings):
    """同一规则、同一说明的发现合成一行（如 R08 每条注都带阅览日期）。"""
    out = []
    for f in findings:
        g = next((x for x in out if x["rule"] == f["rule"] and x["detail"] == f["detail"] and x["where"].startswith("注") and f["where"].startswith("注 ")), None)
        if g:
            g["where"] += "、" + f["where"][2:]; g["n"] += 1
        else:
            out.append({**f, "n": 1})
    for g in out:
        if g["n"] > 6:
            ns = g["where"][2:].split("、"); g["where"] = f"注 {'、'.join(ns[:4])}……{ns[-1]}（共 {g['n']} 条）"
    return out


def report_md(rep, profile):
    rules = {r["id"]: r for r in profile["rules"]}
    L = [f"# 体例检查：《{rep['journal']}》", "", f"- 转换：{rep['pandoc']}；注 {rep['stats'].get('notes')} 条，正文引用 {rep['stats'].get('refs')} 处，导出为 Word 脚注 {rep['stats'].get('footnotes')} 条（日文注用 MS Mincho：{rep['stats'].get('ja_footnotes')} 条）；编号 ①②，每页重编",
         f"- 自动修正 {len(rep['autofixed'])} 处；待作者判断 {rep['counts']['作者判断']} 组；须人工核对 {rep['counts']['人工核对']} 组" + (f"；已裁决 {rep['counts'].get('已裁决', 0)} 组" if rep['counts'].get('已裁决') else ""), "",
         "| 规则 | 类别 | 位置 | 说明 |", "|---|---|---|---|"]
    for f in rep["groups"]:
        L.append(f"| {f['rule']} {rules[f['rule']]['rule']} | {f['kind']} | {f['where']} | {f['detail']}{('；已' + f['fix']) if f.get('fix') and rep['autofixed'] else ''} |")
    L += ["", "依据：" + profile["source"]]
    return "\n".join(L) + "\n"


def main(argv=None):
    sys.path.insert(0, str(HERE.parents[1]))
    from wb.actions import Host  # noqa: E402
    from wb.core import Workspace  # noqa: E402
    ap = argparse.ArgumentParser()
    ap.add_argument("-w", "--workspace", required=True)
    ap.add_argument("--src", required=True)
    ap.add_argument("--profile", default="日本文论")
    ap.add_argument("--info", default="stations/S9/投稿信息.json")
    ap.add_argument("--no-autofix", action="store_true")
    ap.add_argument("--resolved", default="", help="体例审读的裁决汇总（A 端），其中 resolved 的规则在报告中标“已裁决”")
    ap.add_argument("--pandoc", default="pandoc")
    a = ap.parse_args(argv)
    ws = Workspace(a.workspace); host = Host(ws)
    profile, psha = load_profile(a.profile)
    md, addr = host.read(PID, a.src, station="S9")
    info = None
    if (ws.root / a.info).exists():
        raw, _ = host.read(PID, a.info, station="S9"); info = json.loads(raw)
    docx, rep = build(md.decode("utf-8"), profile, info, a.pandoc, not a.no_autofix)
    if a.resolved and (ws.root / a.resolved).exists():
        raw, raddr = host.read(PID, a.resolved, station="S9"); res = json.loads(raw).get("resolved", {})
        for g in rep["groups"]:
            if g["rule"] in res:
                g["kind"] = "已裁决"; g["detail"] += f"（A 端裁决：{res[g['rule']]['decision']}）"
        rep["counts"] = {k: sum(1 for g in rep["groups"] if g["kind"] == k) for k in ("自动修正", "作者判断", "人工核对", "已裁决")}
        rep["resolved_from"] = raddr
    rep.update({"input": addr, "profile": {"name": a.profile, "sha256": psha}, "info": bool(info)})
    host._record(station="S9", actor={"kind": "plugin", "id": PID}, action="tool:pandoc", nature="实际运行",
                 tool={"name": "pandoc", "version": rep["pandoc"]}, profile=rep["profile"], result="ok")
    base = f"stations/S9/{PID}/"
    host.write(PID, base + f"投稿稿_{profile['journal']}.docx", docx, station="S9")
    host.write(PID, base + "体例检查.json", json.dumps(rep, ensure_ascii=False, indent=1), station="S9")
    host.write(PID, base + "体例检查.md", report_md(rep, profile), station="S9")
    print(json.dumps({"counts": rep["counts"], "autofixed": len(rep["autofixed"]), "stats": rep["stats"]}, ensure_ascii=False))


if __name__ == "__main__":
    main()
