"""course.cross-check：既有研究对一手材料的转述，逐条回到一手材料。

  prep      汇总阅读笔记的要点（研究、页码、转述、短引），写 要点.json 供读证职能挑出“转述一手材料”的话
  (模型)    读证职能：从要点中挑出可在语料中核对的原子主张，给出日期、人物、检索词
  retrieve  宿主在语料中检索每条主张的候选原文（日期、人物、检索词打分；取前 3 条，截取摘录），写 候选.json
  (模型)    读证职能：逐条判断 支持 / 部分支持 / 归属错误 / 曲解 / 不支持 / 无法核，摘出依据句
  verify    宿主核对依据句是否逐字见于候选摘录
  (模型)    A 端裁决
  merge     合成“一事几说”：同一件事（日期＋人物）下各家怎样说、一手材料怎样说，写 转引核对.json
配置（workbench.toml）：[corpus] 见 wb/corpus.py；[plugin_cfg.cross_check] notes = "<阅读笔记的 glob>"；
  final = "<谄媚自检重裁后的最终判断>"（可省；有则以它为准，原裁决记为 verdict_first）
用法：python3 plugins/course.cross-check/cross_check.py -w <工作区> {prep,retrieve,verify,merge}
"""
import argparse
import json
import re
import sys
from pathlib import Path

HERE = Path(__file__).resolve().parent
PID = "course.cross-check"
B = f"stations/S2/{PID}/"


def J(host, rel):
    raw, addr = host.read(PID, rel, station="S2")
    return json.loads(re.sub(r"^```(?:json)?\s*|\s*```$", "", raw.decode("utf-8").strip())), addr


def cfg(ws):
    c = ws.cfg.get("plugin_cfg", {}).get("cross_check", {})
    return {"notes": c.get("notes", "stations/S2/研究阅读/B端/*.json"), "claims": c.get("claims", "stations/S2/研究阅读/转引核对/B端_主张.json"),
            "judge": c.get("judge", "stations/S2/研究阅读/转引核对/B端_判断.json"), "adjudicate": c.get("adjudicate", "stations/S2/A端复核/转引/裁决.json"),
            "scope": c.get("scope", "（未说明语料范围）"), "final": c.get("final")}


def cmd_prep(host):
    c = cfg(host.ws); out = []
    for rel in sorted(host.find(PID, c["notes"])):
        n, addr = J(host, rel)
        sid = Path(rel).stem
        for i, p in enumerate(n.get("points", [])):
            out.append({"study": sid, "i": i, "page": p.get("page"), "printed_page": p.get("printed_page"), "point": p.get("point"), "quote": p.get("quote"), "kind": p.get("kind")})
    host.write(PID, B + "要点.json", json.dumps({"scope": c["scope"], "points": out}, ensure_ascii=False, indent=1), station="S2")
    print(len(out), "条要点")


def cmd_retrieve(host):
    sys.path.insert(0, str(HERE.parents[1]))
    from wb import corpus
    c = cfg(host.ws)
    recs, addr, sp = corpus.load(host, PID, "S2")
    nz = corpus.normalizer(sp.get("normalize"), host.ws.wb_root)
    claims, caddr = J(host, c["claims"])
    claims = claims.get("claims", claims) if isinstance(claims, dict) else claims
    idx = [(r, nz(r["text"]), nz(r["who"])) for r in recs]
    out = []
    for cl in claims:
        kws = [nz(k) for k in cl.get("keywords", []) if k]
        d, who = str(cl.get("date") or ""), nz(cl.get("who") or "")
        scored = []
        for r, t, w in idx:
            s = sum(1 for k in kws if k and k in t)
            if not s:
                continue
            if d and r["date"].startswith(d[:10]):
                s += 3 if len(d) >= 10 else 2
            elif d[:4] and r["date"][:4] == d[:4]:
                s += 1
            if who and who in w:
                s += 3
            scored.append((s, r, t))
        scored.sort(key=lambda x: -x[0])
        cands = []
        for s, r, t in scored[:3]:
            raw = re.sub(r"\s+", "", r["text"])
            pos = min([raw.find(k) for k in cl.get("keywords", []) if k and raw.find(k) >= 0] or [0])
            cands.append({"id": r["id"], "date": r["date"], "who": r["who"], "role": r["role"], "url": r["url"], "score": s,
                          "excerpt": raw[max(0, pos - 160):pos + 220]})
        out.append({**cl, "candidates": cands})
    host.write(PID, B + "候选.json", json.dumps({"corpus": addr, "claims_from": caddr, "claims": out}, ensure_ascii=False, indent=1), station="S2")
    print(len(out), "条主张；有候选", sum(1 for x in out if x["candidates"]))


def cmd_verify(host):
    c = cfg(host.ws)
    cand, _ = J(host, B + "候选.json")
    by = {x["claim_id"]: x for x in cand["claims"]}
    jd, jaddr = J(host, c["judge"])
    nz = lambda s: re.sub(r"[\s　]+", "", s or "")
    for j in jd:
        ev = nz(j.get("evidence_sentence"))
        ex = "".join(nz(k["excerpt"]) for k in by.get(j["claim_id"], {}).get("candidates", []))
        j["evidence_check"] = "无依据句" if not ev else ("逐字一致" if ev in ex else "摘录中未见")
    host.write(PID, B + "依据句核对.json", json.dumps({"from": jaddr, "judgments": jd}, ensure_ascii=False, indent=1), station="S2")
    import collections
    print(dict(collections.Counter(j["evidence_check"] for j in jd)))


def cmd_merge(host):
    c = cfg(host.ws)
    cand, _ = J(host, B + "候选.json")
    jd, _ = J(host, B + "依据句核对.json")
    ad, aaddr = J(host, c["adjudicate"])
    ad = {x["claim_id"]: x for x in (ad.get("decisions", ad) if isinstance(ad, dict) else ad)}
    jj = {x["claim_id"]: x for x in jd["judgments"]}
    fin = {}
    if c.get("final"):  # 谄媚自检重裁后的最终判断（可省）
        fj, faddr = J(host, c["final"]); fin = {x["claim_id"]: x for x in fj}
    rows = []
    for cl in cand["claims"]:
        j, a = jj.get(cl["claim_id"], {}), ad.get(cl["claim_id"], {})
        rows.append({"claim_id": cl["claim_id"], "study": cl.get("study"), "page": cl.get("page"), "claim": cl.get("claim"), "date": cl.get("date"), "who": cl.get("who"),
                     "verdict_b": j.get("verdict"), "error_type": j.get("error_type"), "evidence": j.get("evidence_sentence"), "evidence_check": j.get("evidence_check"),
                     "source_id": j.get("source_id"), "source_url": next((k["url"] for k in cl["candidates"] if k["id"] == j.get("source_id")), None),
                     "verdict": (fin.get(cl["claim_id"]) or {}).get("final_verdict") or a.get("final_verdict") or j.get("verdict"),
                     "verdict_first": a.get("final_verdict") or j.get("verdict"), "a_decision": a.get("decision"), "a_reason": a.get("reason"),
                     "final_reason": (fin.get(cl["claim_id"]) or {}).get("reason")})
    events = {}
    for r in rows:
        k = f"{(r['date'] or '????')[:10]}｜{r['who'] or '（不详）'}"
        events.setdefault(k, []).append(r["claim_id"])
    host.write(PID, B + "转引核对.json", json.dumps({"from": aaddr, "rows": rows, "events": events}, ensure_ascii=False, indent=1), station="S2")
    import collections
    print(len(rows), "条", dict(collections.Counter(r["verdict"] for r in rows)))


def main(argv=None):
    sys.path.insert(0, str(HERE.parents[1]))
    from wb.actions import Host
    from wb.core import Workspace
    ap = argparse.ArgumentParser(); ap.add_argument("-w", "--workspace", required=True); ap.add_argument("step", choices=["prep", "retrieve", "verify", "merge"])
    a = ap.parse_args(argv)
    h = Host(Workspace(a.workspace))
    {"prep": cmd_prep, "retrieve": cmd_retrieve, "verify": cmd_verify, "merge": cmd_merge}[a.step](h)


if __name__ == "__main__":
    main()
