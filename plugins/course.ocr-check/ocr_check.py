"""course.ocr-check：证据表中帝国议会会议录的 OCR 直引，回原页画像核对，写四层记录。

步骤（每步都经宿主读写并记入运行记录）：
  fetch   取整号画像 PDF（宿主工具 teikoku.pdf，间隔 ≥10 秒；已有则不再请求）
  render  用 pdftoppm 把画像链接所指的页及其下一页转为 150 dpi 的 PNG（只在本机）
  prep    为每条直引写一份核对任务材料（系统识读的短引、会议、页序）
  (模型)  python3 -m wb run wb-evidence --slot wb-vision --station S3 --task <任务> --input 任务/Exxx.json --input 页/..png …
  merge   把模型的第二份识读与系统识读逐字对齐，写 四层记录.json；修订一栏留给作者目验确认
用法：python3 plugins/course.ocr-check/ocr_check.py -w <工作区> {fetch,render,prep,merge}
"""
import argparse
import csv
import difflib
import io
import json
import re
import subprocess
import sys
import tempfile
from pathlib import Path

HERE = Path(__file__).resolve().parent
PID = "course.ocr-check"
BASE = f"stations/S3/{PID}/"


def items(host):
    raw, addr = host.read(PID, "stations/S3/证据表.csv", station="S3")
    rows = [r for r in csv.DictReader(io.StringIO(raw.decode("utf-8-sig"))) if r["系统"] == "帝国議会会議録" and r["用途"] == "直引"]
    out = []
    for r in rows:
        m = re.search(r"/img/([0-9A-Z]{21})/(\d+)", r["画像链接"])
        out.append({"证据号": r["证据号"], "minId": m.group(1), "page": int(m.group(2)), "短引": r["短引"], "会议": r["会议"], "日期": r["日期"],
                    "发言者": r["发言者"], "发言链接": r["发言链接"], "画像链接": r["画像链接"]})
    return out, addr


def pages_of(it):
    return [it["page"], it["page"] + 1]


def cmd_fetch(host, its):
    from wb.tools.kokkai import Client
    c = Client(host, system="teikoku")
    for mid in sorted({i["minId"] for i in its}):
        print(mid, c.pdf(mid, station="S3"))


def cmd_render(host, its, dpi=150):
    done = {}
    for it in its:
        for p in pages_of(it):
            key = (it["minId"], p)
            if key in done:
                continue
            pdf, _ = host.read(PID, f"sources/teikoku/img/{it['minId']}.pdf", station="S3")
            with tempfile.TemporaryDirectory() as d:
                (Path(d) / "a.pdf").write_bytes(pdf)
                r = subprocess.run(["pdftoppm", "-f", str(p), "-l", str(p), "-r", str(dpi), "-gray", "-png", "-singlefile", "a.pdf", "p"], cwd=d, capture_output=True)
                f = Path(d) / "p.png"
                if r.returncode or not f.exists():
                    print("未生成", key); continue
                done[key] = host.write(PID, BASE + f"页/{it['minId']}_p{p:03}.png", f.read_bytes(), station="S3")
    ver = subprocess.run(["pdftoppm", "-v"], capture_output=True, text=True).stderr.splitlines()[0]
    host._record(station="S3", actor={"kind": "plugin", "id": PID}, action="tool:pdftoppm", nature="实际运行", tool={"name": "pdftoppm", "version": ver, "dpi": dpi},
                 outputs=[{"addr": a} for a in done.values()], result="ok")
    print(len(done), "页")


def cmd_prep(host, its):
    for it in its:
        task = {**it, "pages": [f"{BASE}页/{it['minId']}_p{p:03}.png" for p in pages_of(it)]}
        host.write(PID, BASE + f"任务/{it['证据号']}.json", json.dumps(task, ensure_ascii=False, indent=1), station="S3")
    print(len(its), "份任务材料")


def norm(s):
    return re.sub(r"[\s　]+", "", s or "")


def hira(s):
    """片假名→平假名（只用于判断差异是否仅为假名书写方式的不同）。"""
    return "".join(chr(ord(c) - 0x60) if "ァ" <= c <= "ヶ" else c for c in s)


def classify(sys_t, vis):
    if not vis:
        return "未读出"
    if sys_t == vis:
        return "一致"
    if hira(sys_t) == hira(vis):
        return "录文规范差异（原页片假名，系统文本为平假名）"
    return "疑似识读差异（待作者目验）"


def cmd_merge(host, its, addr):
    recs = []
    for it in its:
        rel = BASE + f"识读/{it['证据号']}.json"
        try:
            raw, raddr = host.read(PID, rel, station="S3")
            t = re.sub(r"^```(?:json)?\s*|\s*```$", "", raw.decode("utf-8").strip())
            m = json.loads(t)
        except FileNotFoundError:
            m, raddr = None, None
        except ValueError:
            m, raddr = {"error": "模型输出不是 JSON"}, raddr
        sys_t = norm(it["短引"]); vis = norm((m or {}).get("transcription", ""))
        ops = [{"op": o, "sys": sys_t[a1:a2], "img": vis[b1:b2]} for o, a1, a2, b1, b2 in difflib.SequenceMatcher(None, sys_t, vis, autojunk=False).get_opcodes() if o != "equal"] if vis else []
        recs.append({
            "证据号": it["证据号"],
            "原图": {"source": it["画像链接"], "pdf": f"wb://sources/teikoku/img/{it['minId']}.pdf", "pages": pages_of(it), "found_on_page": (m or {}).get("page")},
            "原始识读": {"system": "帝国議会会議録検索システム（OCR 文本）", "text": it["短引"], "url": it["发言链接"]},
            "第二识读": {"by": "读证职能（支持图像的模型，见运行记录）", "addr": raddr, "text": (m or {}).get("transcription"), "found": (m or {}).get("found"),
                       "confidence": (m or {}).get("confidence"), "notes": (m or {}).get("notes")},
            "差异": ops, "一致": bool(vis) and not ops, "类别": classify(sys_t, vis),
            "修订": {"status": "待作者目验", "改前": None, "改后": None, "依据": "原页目验", "修订人": None, "日期": None},
            "页码": {"会议": it["会议"], "日期": it["日期"], "PDF 页序": pages_of(it)},
        })
    host.write(PID, BASE + "四层记录.json", json.dumps({"input": addr, "records": recs}, ensure_ascii=False, indent=1), station="S3")
    import collections
    print(dict(collections.Counter(r["类别"] for r in recs)))


def main(argv=None):
    sys.path.insert(0, str(HERE.parents[1]))
    from wb.actions import Host
    from wb.core import Workspace
    ap = argparse.ArgumentParser(); ap.add_argument("-w", "--workspace", required=True); ap.add_argument("step", choices=["fetch", "render", "prep", "merge"])
    ap.add_argument("--only", default="")
    a = ap.parse_args(argv)
    host = Host(Workspace(a.workspace))
    its, addr = items(host)
    if a.only:
        its = [i for i in its if i["证据号"] in a.only.split(",")]
    {"fetch": lambda: cmd_fetch(host, its), "render": lambda: cmd_render(host, its), "prep": lambda: cmd_prep(host, its), "merge": lambda: cmd_merge(host, its, addr)}[a.step]()


if __name__ == "__main__":
    main()
