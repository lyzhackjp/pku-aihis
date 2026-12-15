"""course.dh-network：在 S1 发言表上建质问—答辩网络，并做答辩者构成与用语的时序。

规则（写入输出，页面照录）：
- 只用发言表中的发言（S1 取回的命中发言，不是会议全文）。同一会议（issueID）内按 speechOrder 排序；
  主持者（职务含 委員長、議長、会長 或 发言者为空）不作节点，跳过。
- 若一条政府一方的发言紧接在一条非政府发言之后（两者 speechOrder 相差不超过 --gap，中间只可能隔着未取回的主持发言），
  连一条边：质问者 → 答辩者。相邻不等于“回答谁”：这是编码约定，不是史实判断。
- 政府一方：职务栏不空，且不是主持者，也不是参考人、公述人、证人（这些人的职务栏写的是本职）。再分两类：国务大臣（职务含 大臣、総理，或为 内閣官房長官、総理府総務長官）；事务当局（其余，如 政府委員、政府参考人、長官、局長）。
用法：python3 plugins/course.dh-network/dh_network.py -w <工作区> [--gap 3] [--terms 男系,女系,皇統,女性天皇,女系天皇,旧皇族]
经宿主写入（以插件身份），插件未启用时宿主拒绝。
"""
import argparse
import collections
import json
import sys
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parents[2]))
from wb.actions import Host  # noqa: E402
from wb.core import Workspace  # noqa: E402

PID = "course.dh-network"
PERIODS = [("P1", "1946", "0000", "1947-05-02"), ("P2", "1947—2004", "1947-05-03", "2004-12-31"), ("P3", "2005—2011", "2005-01-01", "2011-12-31"),
           ("P4", "2012—2016", "2012-01-01", "2016-12-31"), ("P5", "2017—2020", "2017-01-01", "2020-12-31"), ("P6", "2021—2025", "2021-01-01", "2025-12-31"),
           ("P7", "2026", "2026-01-01", "9999")]


def period(d):
    for pid, name, a, b in PERIODS:
        if a <= (d or "") <= b:
            return pid
    return "?"


MINISTER_KEYS = ("大臣", "総理", "内閣官房長官", "総理府総務長官")  # 内閣官房長官、総理府総務長官为国务大臣职；宮内庁長官、法制局長官不是


def role(r):
    pos = (r.get("speakerPosition") or "").strip()
    if not r.get("speaker") or any(k in pos for k in ("委員長", "議長", "会長")):
        return "chair"
    if (r.get("speakerRole") or "") in ("参考人", "公述人", "証人"):
        return "witness"  # 参考人等职务栏写的是本职（如大学讲师），不是政府一方
    if not pos:
        return "member"
    return "minister" if any(k in pos for k in MINISTER_KEYS) else "official"


def build(rows, gap):
    by_issue = collections.defaultdict(list)
    for r in rows:
        by_issue[r.get("issueID")].append(r)
    nodes, edges, linked = {}, {}, set()
    for iss, rs in by_issue.items():
        seq = [r for r in sorted(rs, key=lambda x: x.get("speechOrder") or 0) if role(r) != "chair"]
        for r in seq:
            n = nodes.setdefault(r["speaker"], {"id": r["speaker"], "roles": collections.Counter(), "positions": collections.Counter(), "periods": collections.Counter(), "speeches": 0})
            n["roles"][role(r)] += 1; n["speeches"] += 1; n["periods"][period(r.get("date"))] += 1
            if r.get("speakerPosition"):
                n["positions"][r["speakerPosition"]] += 1
        for a, b in zip(seq, seq[1:]):
            if role(a) == "member" and role(b) in ("minister", "official") and 0 < (b.get("speechOrder") or 0) - (a.get("speechOrder") or 0) <= gap:
                k = (a["speaker"], b["speaker"])
                e = edges.setdefault(k, {"source": a["speaker"], "target": b["speaker"], "weight": 0, "periods": collections.Counter(), "target_role": role(b), "samples": []})
                e["weight"] += 1; e["periods"][period(b.get("date"))] += 1
                if len(e["samples"]) < 3:
                    e["samples"].append({"q": a["speechID"], "a": b["speechID"], "date": b.get("date"), "meeting": f'{b.get("nameOfHouse") or ""}{b.get("nameOfMeeting") or ""}', "a_position": b.get("speakerPosition"), "a_url": b.get("speechURL")})
                linked.update([a["speechID"], b["speechID"]])
    for n in nodes.values():
        n["main_role"] = n["roles"].most_common(1)[0][0]
        n["roles"], n["positions"], n["periods"] = dict(n["roles"]), dict(n["positions"].most_common(5)), dict(n["periods"])
        n["answers"] = sum(e["weight"] for e in edges.values() if e["target"] == n["id"])
        n["questions"] = sum(e["weight"] for e in edges.values() if e["source"] == n["id"])
    for e in edges.values():
        e["periods"] = dict(e["periods"])
    return nodes, list(edges.values()), linked


def answer_series(rows):
    out = {}
    for pid, name, *_ in PERIODS:
        rs = [r for r in rows if period(r.get("date")) == pid and role(r) in ("minister", "official")]
        c = collections.Counter(role(r) for r in rs)
        pos = collections.Counter(r.get("speakerPosition") for r in rs)
        out[pid] = {"name": name, "government_speeches": len(rs), "minister": c["minister"], "official": c["official"], "top_positions": pos.most_common(6)}
    return out


def term_series(rows, terms):
    by = collections.defaultdict(lambda: collections.Counter())
    n = collections.Counter()
    for r in rows:
        y = (r.get("date") or "????")[:4]
        n[y] += 1
        t = r.get("speech") or ""
        for w in terms:
            if w in t:
                by[y][w] += 1
    return {"terms": terms, "unit": "含该词的发言数（每条发言至多计一次）", "speeches_per_year": dict(sorted(n.items())), "by_year": {y: dict(by[y]) for y in sorted(n)}}


def main(argv=None):
    ap = argparse.ArgumentParser()
    ap.add_argument("-w", "--workspace", required=True)
    ap.add_argument("--gap", type=int, default=3)
    ap.add_argument("--terms", default="男系,女系,皇統,女性天皇,女系天皇,旧皇族")
    a = ap.parse_args(argv)
    host = Host(Workspace(a.workspace))
    data, addr = host.read(PID, "stations/S1/发言表.json", station="S4")
    rows = json.loads(data)
    nodes, edges, linked = build(rows, a.gap)
    rule = {"input": addr, "gap": a.gap, "edge_rule": "同一会议内，政府一方发言紧接非政府发言（speechOrder 相差 ≤ gap，跳过主持者）即连边：质问者→答辩者；相邻不等于“回答谁”",
            "material": "S1 取回的命中发言，不是会议全文", "speeches": len(rows), "linked_speeches": len(linked), "linked_share": round(len(linked) / max(1, len(rows)), 3)}
    base = f"stations/S4/{PID}/"
    host.write(PID, base + "网络.json", json.dumps({**rule, "nodes": sorted(nodes.values(), key=lambda n: -n["speeches"]), "edges": sorted(edges, key=lambda e: -e["weight"])}, ensure_ascii=False, indent=1), station="S4")
    host.write(PID, base + "答辩者时序.json", json.dumps({**rule, "periods": answer_series(rows)}, ensure_ascii=False, indent=1), station="S4")
    host.write(PID, base + "用语时序.json", json.dumps({"input": addr, **term_series(rows, [t for t in a.terms.split(",") if t])}, ensure_ascii=False, indent=1), station="S4")
    host.write(PID, base + "格局与回读.md", "# 格局与回读（作者填写）\n\n格局：\n\n回读 1（speechID）：\n回读 2：\n回读 3：\n\n格局来自：史实／材料构成／检索写法／编码约定（选一并说明）\n", station="S4")
    print(f"节点 {len(nodes)}，边 {len(edges)}，可连成边的发言 {len(linked)}/{len(rows)}（{rule['linked_share']:.0%}）")


if __name__ == "__main__":
    main()
