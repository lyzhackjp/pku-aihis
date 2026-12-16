"""course.tei：由识读记录、对校表与语料生成一份 TEI P5 文件，并检查。

  build   生成 stations/S3/course.tei/证据.tei.xml
            · 识读：系统文本为底本，与第二识读逐段比对；仅为假名或异体之别的写 <choice><orig/><reg/>，
              其余写 <choice><sic/><corr resp cert/>；第二识读未找到的写 <gap/>；尚待目验的加 <note type="pending">
            · 对校：<listWit> 两个见证；每条有出入的条文写 <app><lem wit/><rdg wit/>，分类取作者判断表，未填写的 ana 指向“待作者判断”
            · 人名：<standOff><listPerson>，从语料取被引到的发言者，各年份职务写 <state>；规范化后同名而写法不同的归并为候选（cert="medium"）
  check   格式正确（能解析）；每个 #引用（wit、resp、ana、ref、corresp、target）都有对应的 xml:id；写 检查.json
配置（workbench.toml [plugin_cfg.tei]）：
  transcription = 识读记录 JSON（列表，或 {"records": [...]}）
  tr_fields = { id, sys, img, found, confidence, status, category, source, label }   # 点号路径
  collation = 对校表 JSON（{a:{…}, b:{…}, rows:[{key,label,status,a,b,ops}]}）
  collation_judgement = 作者判断表（markdown 表：条｜改动｜分类｜…）
  persons_from = [["<文件>", "<字段>"], …]   # 从哪些表里取被引到的人名；不给则取语料全部发言者
"""
import argparse
import collections
import difflib
import json
import re
import sys
import unicodedata
import xml.etree.ElementTree as ET
from pathlib import Path
from xml.sax.saxutils import escape as X, quoteattr as QA

HERE = Path(__file__).resolve().parent
PID = "course.tei"
OUT = "stations/S3/course.tei/"
TEI = "http://www.tei-c.org/ns/1.0"
XMLNS = "{http://www.w3.org/XML/1998/namespace}id"
DEF_TR = {"id": "证据号", "sys": "原始识读.text", "img": "第二识读.text", "found": "第二识读.found", "confidence": "第二识读.confidence",
          "status": "修订.status", "category": "类别", "source": "原图.source", "label": "页码.会议", "date": "页码.日期"}


def dig(o, path):
    for k in path.split("."):
        if not isinstance(o, dict):
            return None
        o = o.get(k)
    return o


def slug(s):
    return re.sub(r"[^\w\-.]", "-", str(s))


def kana_fold(s):
    return "".join(chr(ord(c) - 0x60) if "ァ" <= c <= "ヶ" else c for c in s)


def nid(s):
    s = re.sub(r"[^\w\-.]", "-", str(s))
    return s if re.match(r"[^\W\d]", s) else "x" + s  # XML 名称可以汉字、假名开头，只有数字、符号开头才加前缀


def tr_segments(sys_t, img_t, nz, cert, resp):
    """以系统文本为底本，逐段写出 TEI；返回 (xml, 统计)。"""
    out, c = [], collections.Counter()
    sm = difflib.SequenceMatcher(None, sys_t, img_t, autojunk=False)
    for op, i1, i2, j1, j2 in sm.get_opcodes():
        a, b = sys_t[i1:i2], img_t[j1:j2]
        if op == "equal":
            out.append(X(a)); continue
        if a and b and (kana_fold(nz(a)) == kana_fold(nz(b))):
            out.append(f"<choice><orig>{X(b)}</orig><reg>{X(a)}</reg></choice>"); c["orig/reg"] += 1
        elif a and not b:
            out.append(f'<choice><sic>{X(a)}</sic><corr resp="{resp}" cert="{cert}"/></choice>'); c["sic/corr"] += 1
        elif b and not a:
            out.append(f'<supplied resp="{resp}" cert="{cert}">{X(b)}</supplied>'); c["supplied"] += 1
        else:
            out.append(f'<choice><sic>{X(a)}</sic><corr resp="{resp}" cert="{cert}">{X(b)}</corr></choice>'); c["sic/corr"] += 1
    return "".join(out), c


def judgement_table(text):
    """只读第一张 markdown 表（后面可以有裁决表等）。"""
    rows, started = {}, False
    for line in text.splitlines():
        if not line.strip().startswith("|"):
            if started:
                break
            continue
        started = True
        cells = [x.strip() for x in line.strip().strip("|").split("|")]
        if len(cells) >= 3 and cells[0] and not set(cells[0]) <= set("-:") and cells[0] != "条":
            rows[cells[0]] = cells[2]
    return rows


def cmd_build(host):
    sys.path.insert(0, str(HERE.parents[1]))
    from wb import corpus
    cfg = host.ws.cfg.get("plugin_cfg", {}).get("tei", {})
    F = {**DEF_TR, **cfg.get("tr_fields", {})}
    sp = corpus.spec(host.ws)
    nz = corpus.normalizer(sp.get("normalize"), host.ws.wb_root)
    lang = sp.get("lang", "ja")
    stats = collections.Counter(); srcs = []
    # —— 识读
    body = []
    if cfg.get("transcription"):
        raw, a = host.read(PID, cfg["transcription"], station="S3"); srcs.append(a)
        recs = json.loads(raw); recs = recs.get("records", recs) if isinstance(recs, dict) else recs
        for r in recs:
            rid, st = nid(dig(r, F["id"])), dig(r, F["sys"]) or ""
            img, found = dig(r, F["img"]) or "", dig(r, F["found"])
            cert = {"高": "high", "中": "medium", "低": "low"}.get(dig(r, F["confidence"]) or "", "unknown")
            head = f'<head>{X(str(dig(r, F["label"]) or ""))} {X(str(dig(r, F["date"]) or ""))}</head>'
            pb = f'<pb facs={QA(dig(r, F["source"]) or "")}/>' if dig(r, F["source"]) else ""
            if found is False or not img:
                seg, c = X(st) + '<gap reason="second-reading-not-located" resp="#wb-vision"/>', collections.Counter({"gap": 1})
            else:
                seg, c = tr_segments(st, img, nz, cert, "#wb-vision")
            stats.update(c)
            pend = f'<note type="pending">{X(dig(r, F["status"]))}</note>' if (dig(r, F["status"]) or "").startswith("待") else ""
            cat = dig(r, F["category"]) or ""
            cid = "c-" + re.sub(r"[^\w\-.]", "-", cat.split("（")[0] or "未分类")
            body.append(f'<div type="evidence" xml:id={QA(rid)} ana="#{cid}">{head}{pb}<p xml:lang="{lang}">{seg}</p>{pend}</div>')
    cats = sorted({re.search(r'ana="#(c-[^"]+)"', b).group(1) for b in body})
    # —— 对校
    wits, apps, jd_cats = "", [], set()
    if cfg.get("collation"):
        raw, a = host.read(PID, cfg["collation"], station="S3"); srcs.append(a)
        col = json.loads(raw)
        jd = {}
        if cfg.get("collation_judgement"):
            jraw, ja = host.read(PID, cfg["collation_judgement"], station="S3"); srcs.append(ja); jd = judgement_table(jraw.decode("utf-8"))
        wl = []
        for k in ("a", "b"):
            w = col[k]
            wl.append(f'<witness xml:id="W{k.upper()}">{X(w.get("law_title", ""))}（{X(w.get("revision_id", w.get("input", "")))}，施行 {X(w.get("enforcement", ""))}）</witness>')
        wits = "<listWit>" + "".join(wl) + "</listWit>"
        for row in col["rows"]:
            if row["status"] == "相同":
                continue
            cls = jd.get(row["label"]) or jd.get(row["key"]) or "待作者判断"
            jd_cats.add(cls); ana = "#t-" + re.sub(r"[^\w\-.]", "-", cls)
            if row.get("ops"):
                seg = "".join(X(o["a"]) if o["op"] == "equal" else f'<app ana="{ana}"><lem wit="#WA">{X(o["a"])}</lem><rdg wit="#WB">{X(o["b"])}</rdg></app>' for o in row["ops"])
            else:
                seg = f'<app ana="{ana}"><lem wit="#WA">{X(row["a"])}</lem><rdg wit="#WB">{X(row["b"])}</rdg></app>'
            apps.append(f'<div type="article" xml:id={QA("art-" + nid(row["key"]))} n={QA(row["label"])}><p xml:lang="{lang}">{seg}</p></div>')
            stats["app"] += sum(1 for _ in re.finditer("<app ", seg))
    # —— 人名
    recs, ca, _ = corpus.load(host, PID, "S3"); srcs.append(ca)
    want = None
    if cfg.get("persons_from"):
        want = set()
        for path, field in cfg["persons_from"]:
            raw, a = host.read(PID, path, station="S3"); srcs.append(a)
            txt = raw.decode("utf-8-sig")
            if path.endswith(".csv"):
                import csv, io
                want |= {nz(r.get(field) or "") for r in csv.DictReader(io.StringIO(txt))}
            else:
                j = json.loads(re.sub(r"^```(?:json)?\s*|\s*```$", "", txt.strip()))
                j = j.get("rows", j.get("claims", j)) if isinstance(j, dict) else j
                want |= {nz(x.get(field) or "") for x in j if isinstance(x, dict)}
        want.discard("")
    groups = collections.defaultdict(lambda: {"names": collections.Counter(), "roles": collections.defaultdict(set), "n": 0})
    for r in recs:
        if not r["who"]:
            continue
        k = re.sub(r"[\s　]", "", nz(r["who"]))
        if want is not None and k not in {re.sub(r"[\s　]", "", w) for w in want}:
            continue
        g = groups[k]; g["names"][r["who"]] += 1; g["n"] += 1
        if r["role"]:
            g["roles"][r["role"]].add(r["date"][:4])
    persons = []
    for i, (k, g) in enumerate(sorted(groups.items(), key=lambda x: -x[1]["n"])):
        names = "".join(f'<persName n="{n}">{X(nm)}</persName>' for nm, n in g["names"].most_common())
        multi = len(g["names"]) > 1
        states = "".join(f'<state type="role" from="{min(ys)}" to="{max(ys)}"><label>{X(role)}</label></state>' for role, ys in sorted(g["roles"].items(), key=lambda x: min(x[1])))
        mc = ' cert="medium" resp="#host"' if multi else ""
        persons.append(f'<person xml:id="p{i + 1:03d}"{mc}>{names}{states}<note>发言 {g["n"]} 条{"；不同写法按规范化表归并，为辨名候选" if multi else ""}</note></person>')
        stats["person"] += 1; stats["person-merged"] += multi
    taxo = "".join(f'<interp xml:id={QA(c[1:] if c.startswith("#") else c)}>{X(c[2:])}</interp>' for c in cats)
    taxo2 = "".join(f'<interp xml:id={QA("t-" + slug(c))}>{X(c)}</interp>' for c in sorted(jd_cats))
    doc = f'''<?xml version="1.0" encoding="UTF-8"?>
<TEI xmlns="{TEI}">
<teiHeader><fileDesc><titleStmt><title>证据识读、版本异文与人名清单</title>
<respStmt xml:id="host"><resp>机械比对与生成</resp><name>工作台 course.tei 0.1.0</name></respStmt>
<respStmt xml:id="wb-vision"><resp>第二识读（看图）</resp><name>读证职能 wb-vision（模型见运行记录）</name></respStmt>
<respStmt xml:id="author"><resp>目验与判断</resp><name>作者</name></respStmt></titleStmt>
<publicationStmt><p>工作台派生件，不单独发布。</p></publicationStmt>
<sourceDesc><p>{X("；".join(srcs))}</p>{wits}</sourceDesc></fileDesc>
<encodingDesc><p>orig/reg：只为假名或异体之别；sic/corr：识读不同，改正者与把握见 resp、cert；未经作者目验的加 note type="pending"。</p>
<interpGrp type="类别">{taxo}</interpGrp><interpGrp type="异文分类">{taxo2}</interpGrp></encodingDesc></teiHeader>
<text><body><div type="transcription">{"".join(body)}</div><div type="collation">{"".join(apps)}</div></body></text>
<standOff><listPerson>{"".join(persons)}</listPerson></standOff>
</TEI>
'''
    host.write(PID, OUT + "证据.tei.xml", doc, station="S3")
    print(dict(stats))


def cmd_check(host):
    raw, a = host.read(PID, OUT + "证据.tei.xml", station="S3")
    res = {"file": a, "well_formed": True, "error": None, "ids": 0, "refs": 0, "dangling": [], "counts": {}}
    try:
        root = ET.fromstring(raw)
    except ET.ParseError as e:
        res.update(well_formed=False, error=str(e))
        host.write(PID, OUT + "检查.json", json.dumps(res, ensure_ascii=False, indent=1), station="S3"); print(res); return
    ids = {e.get(XMLNS) for e in root.iter() if e.get(XMLNS)}
    res["ids"] = len(ids)
    for e in root.iter():
        for att in ("wit", "resp", "ana", "ref", "corresp", "target"):
            for t in (e.get(att) or "").split():
                if t.startswith("#"):
                    res["refs"] += 1
                    if t[1:] not in ids:
                        res["dangling"].append({"element": e.tag.split("}")[1], "attr": att, "target": t})
    res["counts"] = dict(collections.Counter(e.tag.split("}")[1] for e in root.iter() if e.tag.split("}")[1] in ("choice", "orig", "sic", "corr", "supplied", "gap", "app", "rdg", "person", "persName", "state", "note")))
    host.write(PID, OUT + "检查.json", json.dumps(res, ensure_ascii=False, indent=1), station="S3")
    print({k: res[k] for k in ("well_formed", "ids", "refs")}, "悬空", len(res["dangling"]), res["counts"])


def main(argv=None):
    sys.path.insert(0, str(HERE.parents[1]))
    from wb.actions import Host
    from wb.core import Workspace
    ap = argparse.ArgumentParser(); ap.add_argument("-w", "--workspace", required=True); ap.add_argument("step", choices=["build", "check"])
    a = ap.parse_args(argv)
    h = Host(Workspace(a.workspace))
    {"build": cmd_build, "check": cmd_check}[a.step](h)


if __name__ == "__main__":
    main()
