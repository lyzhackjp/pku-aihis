"""谄媚自检（第二讲 4.3：用户或上游的预设左右了证据判断）。

裁决文件里“采纳”占比过高，就是一个信号：裁决的一方可能只是在顺着被裁决的一方。
机制分三步，都不替作者做决定：
  1. scan：程序按 workbench.toml [sycophancy] 登记的裁决文件，算采纳率；达到阈值（默认 0.9）且没有反方复核的，列为待复核。
  2. 反方（wb-devil，须与裁决方不同模型）对每条“采纳”写最有力的反驳，写 stations/<站>/反方复核/<名>/反驳.json。
  3. 裁决方看过反驳重新裁决，写 stations/<站>/反方复核/<名>/重裁.json；merge 统计改判数。
verify 对“采纳率达阈值而未经反方复核”的裁决文件给出警告，并按运行记录核对实际所用模型：反方与原裁决同模型、重裁与原裁决不同模型，都给出警告；
check_config 对裁决方与被裁决方同模型、反方与裁决方同模型（按配置）给出警告。
裁决文件若由宿主脚本合成（不是模型直接写出），在 produced_by 中列出模型写出的那几份。
配置：
  [sycophancy]
  threshold = 0.9
  accept = ["采纳"]
  devil = "wb-devil"
  [[sycophancy.files]]
  path = "stations/S8/作者回应/回应表_甲.json"   # JSON 列表，或 {"decisions": [...]} 一类
  items = "decisions"                         # 可省：列表所在的键
  id = "id"
  decision = "decision"
  adjudicator = "wb-frame"                    # 裁决方职能
  adjudicated = ["wb-review-a"]               # 被裁决的一方（用于同模型警告）
  produced_by = ["…/批1.json", "…/批2.json"]    # 可省：裁决由脚本合成时，模型写出的原件
"""
import json
import re
from pathlib import Path, PurePosixPath


def _load(p: Path):
    return json.loads(re.sub(r"^```(?:json)?\s*|\s*```$", "", p.read_text(encoding="utf-8").strip()))


def cfg(ws) -> dict:
    c = dict(ws.cfg.get("sycophancy", {}))
    c.setdefault("threshold", 0.9); c.setdefault("accept", ["采纳"]); c.setdefault("devil", "wb-devil"); c.setdefault("files", [])
    return c


def review_dir(rel: str) -> str:
    p = PurePosixPath(rel)
    station = p.parts[1] if len(p.parts) > 1 and p.parts[0] == "stations" else "S0"
    return f"stations/{station}/反方复核/{p.stem}"


def items(ws, f: dict) -> list:
    d = _load(ws.root / f["path"])
    if isinstance(d, dict):
        d = d.get(f.get("items") or "decisions") or d.get("items") or []
    return d


def scan(ws) -> list:
    c = cfg(ws); out = []
    for f in c["files"]:
        p = ws.root / f["path"]
        if not p.exists():
            out.append({"path": f["path"], "missing": True}); continue
        L = items(ws, f)
        dec = [str(x.get(f.get("decision", "decision"), "")) for x in L]
        acc = sum(1 for x in dec if x in c["accept"])
        rd = review_dir(f["path"])
        out.append({"path": f["path"], "n": len(L), "accepted": acc, "rate": round(acc / len(L), 3) if L else None,
                    "flag": bool(L) and acc / len(L) >= c["threshold"], "review_dir": rd,
                    "rebutted": (ws.root / rd / "反驳.json").exists(), "readjudicated": (ws.root / rd / "重裁.json").exists()})
    return out


def merge(ws, rel: str) -> dict:
    """比较原裁决与重裁：改判数。"""
    c = cfg(ws)
    f = next(x for x in c["files"] if x["path"] == rel)
    rd = ws.root / review_dir(rel)
    orig = {str(x.get(f.get("id", "id"))): x for x in items(ws, f)}
    reb = {str(x.get("id")): x for x in _load(rd / "反驳.json")}
    new = {str(x.get("id")): x for x in _load(rd / "重裁.json")}
    rows, changed = [], 0
    for k, o in orig.items():
        n = new.get(k, {})
        od, nd = o.get(f.get("decision", "decision")), n.get("decision")
        ch = bool(nd) and nd != od
        changed += ch
        rows.append({"id": k, "before": od, "rebuttal": reb.get(k, {}).get("rebuttal"), "strength": reb.get(k, {}).get("strength"),
                     "after": nd, "reason": n.get("reason"), "changed": ch})
    return {"path": rel, "n": len(rows), "rebutted": len(reb), "changed": changed, "rows": rows}


def producers(ws, rels) -> list:
    """按运行记录找出写出这些文件最新修订的模型调用：[(seq, slot, provider:model)]。"""
    from wb.core import RunLog
    want = {f"wb://{r}?rev=" for r in rels}
    best = {}
    for rec in RunLog(ws).records():
        if rec.get("action") != "call_model":
            continue
        for o in rec.get("outputs") or []:
            a = o.get("addr", "")
            for w in want:
                if a.startswith(w):
                    m = rec.get("model") or {}
                    best[w] = (rec["seq"], (rec.get("actor") or {}).get("slot"), f"{m.get('provider')}:{m.get('returned') or m.get('requested')}")
    return sorted(best.values())


def models_used(ws, rel: str) -> dict:
    c = cfg(ws); f = next(x for x in c["files"] if x["path"] == rel); rd = review_dir(rel)
    return {"adjudication": producers(ws, f.get("produced_by") or [rel]), "rebuttal": producers(ws, [rd + "/反驳.json"]), "readjudication": producers(ws, [rd + "/重裁.json"])}


def warnings(ws) -> list:
    w = []
    for r in scan(ws):
        if r.get("flag") and not r.get("readjudicated"):
            w.append(f"谄媚自检：{r['path']} 采纳 {r['accepted']}/{r['n']}，达到阈值而未经反方复核（应有 {r['review_dir']}/重裁.json）")
        if r.get("rebutted") or r.get("readjudicated"):
            u = models_used(ws, r["path"])
            adj = {x[2] for x in u["adjudication"]}
            if adj and any(x[2] in adj for x in u["rebuttal"]):
                w.append(f"谄媚自检：{r['path']} 的反方与原裁决同用 {'、'.join(sorted(adj))}（运行 {', '.join(str(x[0]) for x in u['rebuttal'])}）；反方须换模型")
            if adj and u["readjudication"] and any(x[2] not in adj for x in u["readjudication"]):
                w.append(f"谄媚自检：{r['path']} 的重裁所用模型（{'、'.join(x[2] for x in u['readjudication'])}）不是原裁决方（{'、'.join(sorted(adj))}）；重裁应由原裁决方做")
    return w


def config_warnings(ws) -> list:
    c = cfg(ws); roles = ws.cfg.get("models", {}).get("roles", {}); w = []
    seen = set()
    for f in c["files"]:
        a = f.get("adjudicator")
        for b in f.get("adjudicated", []):
            if a in roles and b in roles and roles[a] == roles[b] and (a, b) not in seen:
                seen.add((a, b))
                w.append(f"谄媚自检：裁决方 {a} 与被裁决方 {b} 同用 {roles[a]}；同一模型裁决自己一方的意见，容易照单全收")
        d = c["devil"]
        if a in roles and d in roles and roles[a] == roles[d] and ("devil", a) not in seen:
            seen.add(("devil", a))
            w.append(f"谄媚自检：反方 {d} 与裁决方 {a} 同用 {roles[a]}；反方须换模型")
    return w
