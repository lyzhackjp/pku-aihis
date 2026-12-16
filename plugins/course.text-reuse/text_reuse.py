"""course.text-reuse：语料内的文本复用。

  pairs     切句 → n 元组倒排索引（略去出现在过多句子中的 n 元组）→ 候选句对 → 杰卡德系数与编辑相似度（1-d/max）
            只比不同发言之间的句子；写 句对.json（相似度 ≥ 下限的全部句对）与 家族.json（按默认阈值并查集归并）
  sample    按杰卡德分档抽样，写 样本.json 供读证职能标注（模型标注，待作者核）
  calib     读标注，按阈值算精确率（标注为“沿用”的占比）；写 校准.json
配置（[plugin_cfg.text_reuse]）：n（字或词 n 元组，默认中日 5、英 2）、min_len（句长下限，默认 15 字）、max_df（n 元组最多出现在多少比例的句子中，默认 0.002）、
  strip_prefix（每条发言开头要去掉的正则，如会议录的发言者标头）、floor（写出的相似度下限，默认 0.3）、threshold（默认阈值，默认 0.5）、exclude_roles（不计入的职务，如会议主持）、labels（标注文件）
"""
import argparse
import bisect
import collections
import json
import random
import re
import sys
from pathlib import Path

HERE = Path(__file__).resolve().parent
PID = "course.text-reuse"
OUT = "stations/S4/course.text-reuse/"


def edit_sim(a, b):
    if a == b:
        return 1.0
    la, lb = len(a), len(b)
    prev = list(range(lb + 1))
    for i in range(1, la + 1):
        cur = [i] + [0] * lb
        ca = a[i - 1]
        for j in range(1, lb + 1):
            cur[j] = min(prev[j] + 1, cur[j - 1] + 1, prev[j - 1] + (ca != b[j - 1]))
        prev = cur
    return 1 - prev[lb] / max(la, lb)


def cfg(ws, lang):
    c = ws.cfg.get("plugin_cfg", {}).get("text_reuse", {})
    return {"n": c.get("n", 2 if lang == "en" else 5), "min_len": c.get("min_len", 15), "max_df": c.get("max_df", 0.002), "floor": c.get("floor", 0.3),
            "threshold": c.get("threshold", 0.5), "exclude_roles": c.get("exclude_roles", []), "exclude_who_pattern": c.get("exclude_who_pattern"),
            "strip_prefix": c.get("strip_prefix"), "labels": c.get("labels", "stations/S4/文本复用/B端_标注.json"), "per_bin": c.get("per_bin", 8)}


def cmd_pairs(host):
    sys.path.insert(0, str(HERE.parents[1]))
    from wb import corpus
    recs, addr, sp = corpus.load(host, PID, "S4")
    lang = sp.get("lang", "zh"); C = cfg(host.ws, lang)
    nz = corpus.normalizer(sp.get("normalize"), host.ws.wb_root)
    sents = []  # (sid, rec_idx, text, ngram set)
    for ri, r in enumerate(recs):
        if r["role"] in C["exclude_roles"] or (C["exclude_who_pattern"] and re.search(C["exclude_who_pattern"], r["who"] or "")):
            continue
        text = re.sub(C["strip_prefix"], "", r["text"]) if C["strip_prefix"] else r["text"]
        for s in corpus.sentences(text, lang):
            s = s.strip()
            if len(s) < C["min_len"]:
                continue
            g = set(corpus.ngrams(nz(s), C["n"], lang))
            if g:
                sents.append((len(sents), ri, s, g))
    df = collections.Counter(x for s in sents for x in s[3])
    cap = max(2, int(C["max_df"] * len(sents)))
    inv = collections.defaultdict(list)
    for sid, ri, s, g in sents:
        for x in g:
            if df[x] <= cap and df[x] > 1:
                inv[x].append(sid)
    share = collections.Counter()
    for lst in inv.values():
        for i in range(len(lst)):
            for j in range(i + 1, len(lst)):
                a, b = lst[i], lst[j]
                if sents[a][1] != sents[b][1]:
                    share[(a, b)] += 1
    pairs = []
    for (a, b), k in share.items():
        ga, gb = sents[a][3], sents[b][3]
        if k < 2:
            continue
        jac = len(ga & gb) / len(ga | gb)
        if jac < C["floor"]:
            continue
        sa, sb = sents[a][2], sents[b][2]
        es = edit_sim(sa, sb) if len(sa) * len(sb) < 90000 else None
        ra, rb = recs[sents[a][1]], recs[sents[b][1]]
        if (ra["date"], ra["id"]) > (rb["date"], rb["id"]):
            ra, rb, sa, sb = rb, ra, sb, sa
        pairs.append({"jaccard": round(jac, 3), "edit": round(es, 3) if es is not None else None,
                      "a": {"id": ra["id"], "date": ra["date"], "who": ra["who"], "role": ra["role"], "url": ra["url"], "s": sa},
                      "b": {"id": rb["id"], "date": rb["date"], "who": rb["who"], "role": rb["role"], "url": rb["url"], "s": sb}})
    pairs.sort(key=lambda p: -p["jaccard"])
    for i, p in enumerate(pairs):
        p["pid"] = f"R{i + 1:04d}"
    # 家族：默认阈值下的并查集
    par = {}
    def f(x):
        par.setdefault(x, x)
        while par[x] != x:
            par[x] = par[par[x]]; x = par[x]
        return x
    for p in pairs:
        if p["jaccard"] >= C["threshold"]:
            par[f((p["a"]["id"], p["a"]["s"]))] = f((p["b"]["id"], p["b"]["s"]))
    fam = collections.defaultdict(list)
    seen = {}
    for p in pairs:
        if p["jaccard"] >= C["threshold"]:
            for side in ("a", "b"):
                k = (p[side]["id"], p[side]["s"]); seen[k] = p[side]
    for k, v in seen.items():
        fam[f(k)].append(v)
    fams = []
    for members in fam.values():
        members.sort(key=lambda m: (m["date"], m["id"]))
        fams.append({"size": len(members), "speakers": len({m["who"] for m in members}), "first": members[0], "span": [members[0]["date"], members[-1]["date"]], "members": members})
    fams.sort(key=lambda x: (-x["speakers"], -x["size"]))
    for i, x in enumerate(fams):
        x["fid"] = f"F{i + 1:03d}"
    meta = {"corpus": addr, "config": C, "sentences": len(sents), "df_cap": cap, "candidate_pairs": len(share)}
    host.write(PID, OUT + "句对.json", json.dumps({**meta, "pairs": pairs}, ensure_ascii=False), station="S4")
    host.write(PID, OUT + "家族.json", json.dumps({**meta, "threshold": C["threshold"], "families": fams}, ensure_ascii=False), station="S4")
    print(meta, "句对", len(pairs), "家族", len(fams))


def cmd_sample(host):
    raw, addr = host.read(PID, OUT + "句对.json", station="S4")
    d = json.loads(raw); C = d["config"]
    rnd = random.Random(20261216)
    bins = collections.defaultdict(list)
    for p in d["pairs"]:
        bins[min(9, int(p["jaccard"] * 10))].append(p)
    smp = []
    for b in sorted(bins):
        smp += rnd.sample(bins[b], min(C["per_bin"], len(bins[b])))
    out = [{"pid": p["pid"], "jaccard": p["jaccard"], "a": {k: p["a"][k] for k in ("date", "who", "role", "s")}, "b": {k: p["b"][k] for k in ("date", "who", "role", "s")}} for p in smp]
    rnd.shuffle(out)
    host.write(PID, OUT + "样本.json", json.dumps({"from": addr, "seed": 20261216, "per_bin": C["per_bin"], "pairs": [{k: v for k, v in x.items() if k != "jaccard"} for x in out]}, ensure_ascii=False, indent=1), station="S4")
    print("样本", len(out), {b: len(v) for b, v in sorted(bins.items())})


def cmd_calib(host):
    raw, addr = host.read(PID, OUT + "句对.json", station="S4")
    d = json.loads(raw); C = dict(d["config"])
    C["labels"] = cfg(host.ws, "zh")["labels"]  # 标注路径取当前配置（标注可在句对之后复核、更换）
    jac = {p["pid"]: p["jaccard"] for p in d["pairs"]}
    lraw, laddr = host.read(PID, C["labels"], station="S4")
    labels = json.loads(re.sub(r"^```(?:json)?\s*|\s*```$", "", lraw.decode("utf-8").strip()))
    lab = [(jac[x["pid"]], x["label"]) for x in labels if x["pid"] in jac]
    pos = lambda l: l in ("沿用", "改写沿用")
    rows = []
    for t in [x / 20 for x in range(6, 20)]:
        kept = [l for j, l in lab if j >= t]
        n_kept_all = sum(1 for p in d["pairs"] if p["jaccard"] >= t)
        rows.append({"t": t, "labeled": len(kept), "precision": round(sum(map(pos, kept)) / len(kept), 3) if kept else None,
                     "recall_in_sample": round(sum(map(pos, kept)) / max(1, sum(pos(l) for _, l in lab)), 3), "pairs_kept": n_kept_all})
    res = {"from": laddr, "note": f"标注取自 {C['labels']}（模型标注或复核，以该文件的运行记录为准）；召回只在样本内计算", "dist": dict(collections.Counter(l for _, l in lab)), "curve": rows,
           "labels": [{"pid": x["pid"], "jaccard": jac.get(x["pid"]), "label": x["label"], "reason": x.get("reason")} for x in labels]}
    host.write(PID, OUT + "校准.json", json.dumps(res, ensure_ascii=False, indent=1), station="S4")
    for r in rows:
        print(r)


def main(argv=None):
    sys.path.insert(0, str(HERE.parents[1]))
    from wb.actions import Host
    from wb.core import Workspace
    ap = argparse.ArgumentParser(); ap.add_argument("-w", "--workspace", required=True); ap.add_argument("step", choices=["pairs", "sample", "calib"])
    a = ap.parse_args(argv)
    {"pairs": cmd_pairs, "sample": cmd_sample, "calib": cmd_calib}[a.step](Host(Workspace(a.workspace)))


if __name__ == "__main__":
    main()
