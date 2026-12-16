"""course.style-check：以作者稿为基线，逐段比较修改稿的可数文风现象。

  compare   读作者稿（基线）与修改稿，按段统计各现象的频率与句长离散度；
            段落某现象频率 ≥ 基线的 ratio 倍（且至少出现 min_hits 次），或句长离散度低于档案下限与基线的 cv_factor 倍（默认 0.7）两者中的较小者，记为“偏离”；
            写 文风比较.json（只含计数与段号）与 文风账本_候选.md（含例句，状态一律“候选”）
配置（[plugin_cfg.style_check]）：baseline（作者稿）、target（修改稿）、profile（zh/ja/en 或档案路径）、ratio（默认 2）、min_hits（默认 2）、
  skip_after（从这一行起不计，如“注释”）
  baseline     作者稿（单个文件或文件列表；列表时逐篇合计，并算段落分布）
  baseline     （步骤）算作者基线：各现象在作者各段中的每千字频率分布（中位、75%、90%分位），写 作者基线.json
  select       按“防御性”一族超出作者段落分布上沿（band，默认 90% 分位）的程度给修改稿各段打分，每节至多一段，选出 n 段，写 选段.json（含原文，只在本机）
  trace        逐句查选段来自哪一版（[plugin_cfg.style_check] history 列出各版，按先后），写 溯源.json
  measure      读改写结果（revised：[{id, new}]），算前后计数、是否回到作者区间，以及与作者论文的最长逐字重合，写 前后对照.json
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


def _baseline_paras(host, c, prof):
    files = c["baseline"] if isinstance(c["baseline"], list) else [c["baseline"]]
    out, addrs = [], []
    for f in files:
        raw, a = host.read(PID, f, station="S6"); addrs.append(a)
        out += paragraphs(raw.decode("utf-8"), c.get("skip_after") if f.endswith(".md") else None)
    return out, "；".join(addrs)


def _profile(host, c):
    pr = c.get("profile", "zh")
    ppath = HERE / "profiles" / f"{pr}.json" if "/" not in pr else host.ws.root / pr
    return pr, json.loads(Path(ppath).read_text(encoding="utf-8"))


def _rate(m, fid):
    return m["f"][fid]["n"] / max(1, m["size"]) * 1000


def _q(xs, q):
    xs = sorted(xs)
    if not xs:
        return 0
    i = (len(xs) - 1) * q; lo = int(i); hi = min(lo + 1, len(xs) - 1)
    return round(xs[lo] + (xs[hi] - xs[lo]) * (i - lo), 2)


def cmd_baseline(host):
    c = host.ws.cfg.get("plugin_cfg", {}).get("style_check", {})
    pr, prof = _profile(host, c)
    paras, addr = _baseline_paras(host, c, prof)
    ms = [measure(p, prof) for p in paras]
    tot = sum(m["size"] for m in ms)
    res = {"baseline": addr, "profile": pr, "paragraphs": len(ms), "chars": tot, "features": {}}
    for ft in prof["features"]:
        rs = [_rate(m, ft["id"]) for m in ms if m["size"] >= 80]
        res["features"][ft["id"]] = {"name": ft["name"], "family": ft.get("family"), "pooled": round(sum(m["f"][ft["id"]]["n"] for m in ms) / max(1, tot) * 1000, 2),
                                     "median": _q(rs, .5), "p75": _q(rs, .75), "p90": _q(rs, .9)}
    cvs = [m["cv"] for m in ms if m["cv"] is not None]
    res["cv"] = {"median": _q(cvs, .5), "p25": _q(cvs, .25)}
    host.write(PID, OUT + "作者基线.json", json.dumps(res, ensure_ascii=False, indent=1), station="S6")
    print("作者基线：", len(ms), "段", tot, "字；防御性", {k: (v["pooled"], v["p75"]) for k, v in res["features"].items() if v["family"] == "防御性"})


def sections(text, skip_after=None):
    """修改稿 → [(节名, 段落)]，与 paragraphs() 同样的取舍。"""
    if skip_after:
        m = re.search(skip_after, text, re.M)
        if m:
            text = text[:m.start()]
    sec, out = "", []
    for p in re.split(r"\n\s*\n", text):
        p = p.strip()
        if p.startswith("#"):
            sec = p.lstrip("#").strip(); continue
        if not p or len(p) < 40 or re.match(r"^\[\^", p):
            continue
        out.append((sec, p))
    return out


def cmd_select(host):
    c = host.ws.cfg.get("plugin_cfg", {}).get("style_check", {})
    pr, prof = _profile(host, c)
    braw, _ = host.read(PID, OUT + "作者基线.json", station="S6"); base = json.loads(braw)
    traw, ta = host.read(PID, c["target"], station="S6")
    sp = sections(traw.decode("utf-8"), c.get("skip_after"))
    skip = re.compile(c.get("select_skip_sections", "^(引言|结\\s*语)"))
    dfam = [ft["id"] for ft in prof["features"] if ft.get("family") == "防御性"]
    cands = []
    for i, (sec, p) in enumerate(sp):
        if skip.search(sec) or len(p) < c.get("select_min_len", 150):
            continue
        m = measure(p, prof)
        band = c.get("band", "p90")
        ex = {f: round(_rate(m, f) - base["features"][f][band], 2) for f in dfam}
        score = round(sum(max(0, v) / max(base["features"][f][band], 0.5) for f, v in ex.items()), 2)
        cands.append({"id": f"P{i + 1:02d}", "index": i + 1, "section": sec, "chars": m["size"], "score": score, "hits": {f: m["f"][f]["n"] for f in dfam}, "excess": ex, "text": p})
    cands.sort(key=lambda x: -x["score"])
    pick, used = [], set()
    for x in cands:
        if x["section"] in used or x["score"] <= 0:
            continue
        pick.append(x); used.add(x["section"])
        if len(pick) >= c.get("select_n", 5):
            break
    pick.sort(key=lambda x: x["index"])
    host.write(PID, OUT + "选段.json", json.dumps({"target": ta, "rule": f"防御性一族超出作者段落分布 {c.get('band', 'p90')} 的程度之和；每节至多一段；引言与结语不选", "picked": pick,
                                                  "candidates": [{k: x[k] for k in ("id", "section", "score")} for x in cands]}, ensure_ascii=False, indent=1), station="S6")
    print("选段", [(x["id"], x["section"][:8], x["score"]) for x in pick])


def _sents(t):
    return [s.strip() for s in re.split(r"(?<=[。！？；])", re.sub(r"\[\^\d+\]", "", t)) if len(s.strip()) >= 8]


def cmd_trace(host):
    import difflib
    c = host.ws.cfg.get("plugin_cfg", {}).get("style_check", {})
    sraw, _ = host.read(PID, OUT + "选段.json", station="S6"); sel = json.loads(sraw)
    hist = []
    for h in c.get("history", []):
        raw, a = host.read(PID, h, station="S6"); hist.append((h, a, _sents(raw.decode("utf-8"))))
    pr, prof = _profile(host, c)
    dpat = re.compile("|".join(ft["pattern"] for ft in prof["features"] if ft.get("family") == "防御性"))
    out = []
    for x in sel["picked"]:
        rows = []
        for s in _sents(x["text"]):
            first = None
            for h, a, ss in hist:
                best = max((difflib.SequenceMatcher(None, s, t, autojunk=False).ratio() for t in ss if abs(len(t) - len(s)) < 40), default=0)
                if best >= c.get("trace_ratio", 0.85):
                    first = h; break
            rows.append({"sentence": s, "first_seen": first, "defensive": bool(dpat.search(s))})
        out.append({"id": x["id"], "section": x["section"], "sentences": rows})
    host.write(PID, OUT + "溯源.json", json.dumps({"history": [a for _, a, _ in hist], "paragraphs": out}, ensure_ascii=False, indent=1), station="S6")
    import collections
    print({x["id"]: dict(collections.Counter((r["first_seen"] or "本版新增").split("/")[-1] for r in x["sentences"])) for x in out})


def _lcs_len(a, b):
    sm = __import__("difflib").SequenceMatcher(None, a, b, autojunk=False)
    m = sm.find_longest_match(0, len(a), 0, len(b))
    return m.size, a[m.a:m.a + m.size]


def cmd_measure(host):
    c = host.ws.cfg.get("plugin_cfg", {}).get("style_check", {})
    pr, prof = _profile(host, c)
    base = json.loads(host.read(PID, OUT + "作者基线.json", station="S6")[0])
    sel = json.loads(host.read(PID, OUT + "选段.json", station="S6")[0])
    rraw, ra = host.read(PID, c["revised"], station="S6")
    rev = {x["id"]: x for x in json.loads(re.sub(r"^```(?:json)?\s*|\s*```$", "", rraw.decode("utf-8").strip()))}
    corpus, _ = _baseline_paras(host, c, prof)
    rows = []
    for x in sel["picked"]:
        new = rev.get(x["id"], {}).get("new") or ""
        mb, ma = measure(x["text"], prof), measure(new, prof) if new else None
        feats = {}
        for ft in prof["features"]:
            f = ft["id"]
            feats[f] = {"before": round(_rate(mb, f), 2), "after": round(_rate(ma, f), 2) if ma else None, "band": base["features"][f][c.get("band", "p90")]}
        dfam = [ft["id"] for ft in prof["features"] if ft.get("family") == "防御性"]
        overlap = max((_lcs_len(new, p) for p in corpus), key=lambda t: t[0], default=(0, "")) if new else (0, "")
        rows.append({"id": x["id"], "section": x["section"], "chars_before": mb["size"], "chars_after": ma["size"] if ma else None,
                     "defensive_before": sum(mb["f"][f]["n"] for f in dfam), "defensive_after": sum(ma["f"][f]["n"] for f in dfam) if ma else None,
                     "in_band_before": all(feats[f]["before"] <= feats[f]["band"] for f in dfam), "in_band_after": all((feats[f]["after"] or 0) <= feats[f]["band"] for f in dfam) if ma else None,
                     "cv_before": mb["cv"], "cv_after": ma["cv"] if ma else None, "features": feats,
                     "max_overlap_with_author": overlap[0], "overlap_text": overlap[1] if overlap[0] >= 12 else None})
    host.write(PID, OUT + "前后对照.json", json.dumps({"revised": ra, "author_cv": base["cv"], "rows": rows}, ensure_ascii=False, indent=1), station="S6")
    for r in rows:
        print(r["id"], r["section"][:10], "防御性", r["defensive_before"], "→", r["defensive_after"], "回到作者区间", r["in_band_before"], "→", r["in_band_after"], "与作者论文最长重合", r["max_overlap_with_author"])


def cmd_compare(host):
    c = host.ws.cfg.get("plugin_cfg", {}).get("style_check", {})
    pr = c.get("profile", "zh")
    ppath = HERE / "profiles" / f"{pr}.json" if "/" not in pr else host.ws.root / pr
    prof = json.loads(Path(ppath).read_text(encoding="utf-8"))
    ratio, mh = c.get("ratio", 2), c.get("min_hits", 2)
    bparas, ba = _baseline_paras(host, c, prof)
    traw, ta = host.read(PID, c["target"], station="S6")
    bp = [measure(p, prof) for p in bparas]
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
    ap = argparse.ArgumentParser(); ap.add_argument("-w", "--workspace", required=True); ap.add_argument("step", choices=["compare", "baseline", "select", "trace", "measure"])
    a = ap.parse_args(argv)
    {"compare": cmd_compare, "baseline": cmd_baseline, "select": cmd_select, "trace": cmd_trace, "measure": cmd_measure}[a.step](Host(Workspace(a.workspace)))


if __name__ == "__main__":
    main()
