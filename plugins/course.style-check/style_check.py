"""course.style-check：以作者稿为基线，逐段比较修改稿的可数文风现象。

  compare   读作者稿（基线）与修改稿，按段统计各现象的频率与句长离散度；
            段落某现象频率 ≥ 基线的 ratio 倍（且至少出现 min_hits 次），或句长离散度低于档案下限与基线的 cv_factor 倍（默认 0.7）两者中的较小者，记为“偏离”；
            写 文风比较.json（只含计数与段号）与 文风账本_候选.md（含例句，状态一律“候选”）
配置（[plugin_cfg.style_check]）：baseline（作者稿）、target（修改稿）、profile（zh/ja/en 或档案路径）、ratio（默认 2）、min_hits（默认 2）、
  skip_after（从这一行起不计，如“注释”）
只报告，不改稿；不用于判断他人文字是否出自模型。
"""
import argparse
import json
import re
import statistics
import sys
from pathlib import Path

HERE = Path(__file__).resolve().parent
PID = "course.style-check"
OUT = "stations/S6/course.style-check/"


def paragraphs(text, skip_after=None):
    if skip_after:
        m = re.search(skip_after, text, re.M)
        if m:
            text = text[:m.start()]
    out = []
    for i, p in enumerate(re.split(r"\n\s*\n", text)):
        p = p.strip()
        if not p or p.startswith("#") or len(p) < 40 or re.match(r"^\[\^", p):
            continue
        out.append(p)
    return out


def measure(p, prof):
    t = p
    for s in prof.get("strip", []):
        t = re.sub(s, "", t)
    size = len(re.findall(r"[A-Za-z']+", t)) if prof.get("words") else len(re.sub(r"\s", "", t))
    sents = [s for s in re.split(prof["sentence_split"], t) if s.strip()]
    lens = [len(re.findall(r"[A-Za-z']+", s)) if prof.get("words") else len(re.sub(r"\s", "", s)) for s in sents]
    lens = [x for x in lens if x > 0]
    f = {}
    for ft in prof["features"]:
        if ft.get("kind") == "sentence":
            hits = [s for s in sents if len(re.findall(ft["pattern"], s)) >= ft.get("min", 1)]
            f[ft["id"]] = {"n": len(hits), "ex": [h.strip()[:80] for h in hits[:2]]}
        else:
            ms = list(re.finditer(ft["pattern"], t, re.I if prof.get("words") else 0))
            f[ft["id"]] = {"n": len(ms), "ex": [t[max(0, m.start() - 20):m.end() + 20] for m in ms[:2]]}
    cv = statistics.pstdev(lens) / statistics.mean(lens) if len(lens) >= 3 else None
    return {"size": size, "sentences": len(lens), "cv": round(cv, 3) if cv is not None else None, "f": f}


def cmd_compare(host):
    c = host.ws.cfg.get("plugin_cfg", {}).get("style_check", {})
    pr = c.get("profile", "zh")
    ppath = HERE / "profiles" / f"{pr}.json" if "/" not in pr else host.ws.root / pr
    prof = json.loads(Path(ppath).read_text(encoding="utf-8"))
    ratio, mh = c.get("ratio", 2), c.get("min_hits", 2)
    braw, ba = host.read(PID, c["baseline"], station="S6")
    traw, ta = host.read(PID, c["target"], station="S6")
    bp = [measure(p, prof) for p in paragraphs(braw.decode("utf-8"), c.get("skip_after"))]
    tps = paragraphs(traw.decode("utf-8"), c.get("skip_after"))
    tp = [measure(p, prof) for p in tps]
    k = 1000
    tot = lambda ms: sum(m["size"] for m in ms)
    base = {ft["id"]: round(sum(m["f"][ft["id"]]["n"] for m in bp) / max(1, tot(bp)) * k, 2) for ft in prof["features"]}
    cvs = [m["cv"] for m in bp if m["cv"] is not None]
    base_cv = round(statistics.median(cvs), 3) if cvs else None
    tgt = {ft["id"]: round(sum(m["f"][ft["id"]]["n"] for m in tp) / max(1, tot(tp)) * k, 2) for ft in prof["features"]}
    rows, ledger = [], []
    lo = prof["sentence_length"]["low"]
    for i, m in enumerate(tp):
        dev = []
        for ft in prof["features"]:
            n = m["f"][ft["id"]]["n"]; rate = n / max(1, m["size"]) * k
            if n >= mh and rate >= ratio * max(base[ft["id"]], 0.5):
                dev.append({"id": ft["id"], "n": n, "rate": round(rate, 2)})
        if m["cv"] is not None and base_cv is not None and m["cv"] < min(lo, c.get("cv_factor", 0.7) * base_cv):
            dev.append({"id": "L1", "cv": m["cv"]})
        rows.append({"para": i + 1, "size": m["size"], "sentences": m["sentences"], "cv": m["cv"], "counts": {k2: v["n"] for k2, v in m["f"].items()}, "deviations": dev})
        for d in dev:
            ft = next((x for x in prof["features"] if x["id"] == d["id"]), prof["sentence_length"])
            ex = m["f"][d["id"]]["ex"] if d["id"] in m["f"] else [tps[i][:60]]
            ledger.append({"para": i + 1, "id": d["id"], "name": ft["name"], "base": base.get(d["id"], base_cv), "here": d.get("rate", d.get("cv")), "ex": ex})
    names = {ft["id"]: ft["name"] for ft in prof["features"]} | {"L1": prof["sentence_length"]["name"]}
    res = {"baseline": ba, "target": ta, "profile": pr, "unit": prof["unit"], "note": prof.get("note"), "ratio": ratio, "min_hits": mh, "names": names,
           "baseline_rates": base, "baseline_cv": base_cv, "target_rates": tgt, "baseline_paragraphs": len(bp), "rows": rows,
           "flagged": sum(1 for r in rows if r["deviations"])}
    host.write(PID, OUT + "文风比较.json", json.dumps(res, ensure_ascii=False, indent=1), station="S6")
    md = ["# 文风账本（候选）", "", f"基线：{ba}；比较：{ta}；规则档案：{pr}。程序生成，状态一律“候选”，待作者归入“归纳认可／直接要求／原段认可”或删去。只用于作者自查。", "",
          "| 编号 | 段 | 现象 | 作者稿基线 | 本段 | 例句 | 状态 |", "|---|---|---|---|---|---|---|"]
    for j, l in enumerate(ledger):
        md.append(f"| W{j + 1:02d} | {l['para']} | {l['name']} | {l['base']} | {l['here']} | {'／'.join(x.replace('|', '｜').replace(chr(10), ' ') for x in l['ex'])} | 候选 |")
    host.write(PID, OUT + "文风账本_候选.md", "\n".join(md) + "\n", station="S6")
    print("基线段", len(bp), "比较段", len(tp), "偏离段", res["flagged"], "账本候选", len(ledger)); print("基线", base, base_cv); print("修改稿", tgt)


def main(argv=None):
    sys.path.insert(0, str(HERE.parents[1]))
    from wb.actions import Host
    from wb.core import Workspace
    ap = argparse.ArgumentParser(); ap.add_argument("-w", "--workspace", required=True); ap.add_argument("step", choices=["compare"])
    a = ap.parse_args(argv)
    cmd_compare(Host(Workspace(a.workspace)))


if __name__ == "__main__":
    main()
