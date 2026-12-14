"""course.dh-text：在 S1 发言表上做关键词上下文（KWIC）与按年、按会期的分布。

用法：python3 plugins/course.dh-text/dh_text.py -w <工作区> --terms 皇統,男系 [--window 25]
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

PID = "course.dh-text"


def kwic(rows, terms, window):
    out = []
    for r in rows:
        text = r.get("speech") or ""
        for t in terms:
            i = text.find(t)
            while i >= 0:
                out.append({"term": t, "left": text[max(0, i - window):i], "hit": t,
                            "right": text[i + len(t):i + len(t) + window], "speechID": r["speechID"],
                            "date": r.get("date"), "speaker": r.get("speaker"), "speechURL": r.get("speechURL")})
                i = text.find(t, i + len(t))
    return out


def distribution(hits):
    by_year = collections.defaultdict(collections.Counter)
    for h in hits:
        by_year[(h["date"] or "????")[:4]][h["term"]] += 1
    return {y: dict(c) for y, c in sorted(by_year.items())}


def main(argv=None):
    ap = argparse.ArgumentParser()
    ap.add_argument("-w", "--workspace", required=True)
    ap.add_argument("--terms", required=True)
    ap.add_argument("--window", type=int, default=25)
    a = ap.parse_args(argv)
    host = Host(Workspace(a.workspace))
    data, addr = host.read(PID, "stations/S1/发言表.json", station="S4")
    rows = json.loads(data)
    terms = [t for t in a.terms.split(",") if t]
    hits = kwic(rows, terms, a.window)
    base = f"stations/S4/{PID}/"
    host.write(PID, base + "关键词上下文.json", json.dumps({"input": addr, "terms": terms, "window": a.window, "hits": hits}, ensure_ascii=False, indent=1), station="S4")
    host.write(PID, base + "分布.json", json.dumps({"input": addr, "by_year": distribution(hits), "speeches": len(rows)}, ensure_ascii=False, indent=1), station="S4")
    host.write(PID, base + "格局与回读.md", "# 格局与回读（作者填写）\n\n格局：\n\n回读 1（speechID）：\n回读 2：\n回读 3：\n\n格局来自：史实／材料构成／检索写法／OCR（选一并说明）\n", station="S4")
    print(f"{len(hits)} 处命中，{len(rows)} 条发言")


if __name__ == "__main__":
    main()
