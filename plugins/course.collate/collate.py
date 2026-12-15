"""course.collate：把 e-Gov 法令 API（v2，law_full_text_format=json）取得的两版全文按条对齐、逐字比对。

用法：python3 plugins/course.collate/collate.py -w <工作区> --a sources/egov/L11_law_data.json --b sources/egov/L07_law_data.json [--b2 sources/egov/L06_law_data.json]
- 按 本则（MainProvision）的 条（Article Num）对齐；附则（SupplProvision）按 AmendLawNum 对齐。
- 每条的文字取其下所有 Sentence 的文本，项之间以“／”相隔。
- 只做程序对齐与逐字差异，不判断哪一处要紧。
经宿主写入（以插件身份），插件未启用时宿主拒绝。
"""
import argparse
import difflib
import json
import sys
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parents[2]))
from wb.actions import Host  # noqa: E402
from wb.core import Workspace  # noqa: E402

PID = "course.collate"


def text_of(n):
    if isinstance(n, str):
        return n
    if not isinstance(n, dict):
        return ""
    return "".join(text_of(c) for c in n.get("children", []))


def sentences(n):
    out = []
    def walk(x):
        if isinstance(x, dict):
            if x.get("tag") == "Sentence":
                out.append(text_of(x)); return
            for c in x.get("children", []):
                walk(c)
    walk(n)
    return out


def units(law):
    """返回 {键: {"label", "text", "caption"}}，键为 本则第n条 或 附则（改正法号）。"""
    res = {}
    def walk(x, suppl=None):
        if not isinstance(x, dict):
            return
        tag, attr = x.get("tag"), x.get("attr") or {}
        if tag == "SupplProvision":
            suppl = attr.get("AmendLawNum") or "原始附则"
            key = f"附则｜{suppl}"
            res[key] = {"label": f"附则（{suppl}）", "text": "／".join(sentences(x)), "caption": ""}
            return
        if tag == "Article":
            num = attr.get("Num")
            cap = "".join(text_of(c) for c in x.get("children", []) if isinstance(c, dict) and c.get("tag") == "ArticleCaption")
            paras = [c for c in x.get("children", []) if isinstance(c, dict) and c.get("tag") == "Paragraph"]
            res[f"本则｜{num}"] = {"label": f"第{num.replace('_', 'の')}条", "text": "／".join("".join(sentences(p)) for p in paras), "caption": cap}
            return
        for c in x.get("children", []):
            walk(c, suppl)
    walk(law)
    return res


def ops(a, b):
    sm = difflib.SequenceMatcher(None, a, b, autojunk=False)
    return [{"op": t, "a": a[i1:i2], "b": b[j1:j2]} for t, i1, i2, j1, j2 in sm.get_opcodes()]


def meta(d):
    ri = d.get("revision_info") or {}
    return {"law_title": ri.get("law_title"), "revision_id": ri.get("law_revision_id"), "enforcement": ri.get("amendment_enforcement_date"), "amendment": ri.get("amendment_law_title")}


def main(argv=None):
    ap = argparse.ArgumentParser()
    ap.add_argument("-w", "--workspace", required=True)
    ap.add_argument("--a", required=True)
    ap.add_argument("--b", required=True)
    a = ap.parse_args(argv)
    host = Host(Workspace(a.workspace))
    ra, aa = host.read(PID, a.a, station="S3")
    rb, ab = host.read(PID, a.b, station="S3")
    da, db = json.loads(ra), json.loads(rb)
    ua, ub = units(da["law_full_text"]), units(db["law_full_text"])
    keys = list(dict.fromkeys(list(ua) + list(ub)))
    rows = []
    for k in keys:
        x, y = ua.get(k), ub.get(k)
        status = "新增" if x is None else "删除" if y is None else ("相同" if x["text"] == y["text"] else "改动")
        r = {"key": k, "label": (y or x)["label"], "caption": (y or x)["caption"], "status": status, "a": (x or {}).get("text", ""), "b": (y or {}).get("text", "")}
        if status == "改动":
            r["ops"] = ops(x["text"], y["text"])
        rows.append(r)
    summary = {s: sum(1 for r in rows if r["status"] == s) for s in ("相同", "改动", "新增", "删除")}
    out = {"a": {"input": aa, **meta(da)}, "b": {"input": ab, **meta(db)}, "rule": "按条号对齐（附则按改正法号）；逐字比对；不判断要紧与否", "summary": summary, "rows": rows}
    base = f"stations/S3/{PID}/"
    host.write(PID, base + "对校表.json", json.dumps(out, ensure_ascii=False, indent=1), station="S3")
    host.write(PID, base + "判断.md", "# 对校判断（作者填写）\n\n| 条 | 改动 | 实质／文字整理／条号 | 正文是否引用 | 理由 |\n|---|---|---|---|---|\n", station="S3")
    print(summary)


if __name__ == "__main__":
    main()
