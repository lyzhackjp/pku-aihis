"""course.lit-read：既有研究阅读的宿主步骤（实际计算，不调用模型）。

  extract  逐页抽取全文（pdftotext -raw），去掉中日文字间的多余空格与私用区字符，写 文本/<编号>.json
  gold     写召回检验用的“已知文献”表（据作者打包的文献与《收录清单》整理；不是检索结果）
  check    核对读证职能笔记中的每条短引是否逐字见于所标页（去空白后比对），写 笔记核对.json
  matrix   把 A 端裁决的综述矩阵与笔记核对结果合成 综述矩阵.json
用法：python3 plugins/course.lit-read/lit_read.py -w <工作区> {extract,gold,check,matrix}
"""
import argparse
import json
import re
import subprocess
import sys
import tempfile
from pathlib import Path

HERE = Path(__file__).resolve().parent
PID = "course.lit-read"
B2 = f"stations/S2/{PID}/"
B1 = B2  # 已知文献也放 S2（插件只在 S2 工作）
CJK = r"　-〿぀-ヿ㐀-鿿＀-￯"

GOLD = [  # 据作者 2026-12-16 打包的文献与《收录清单》整理；id 与文件名前缀一致
    {"id": "01", "title": "日本的皇位继承制度与皇室典范", "authors": ["李卓"], "year": "2016", "source": "日本问题研究", "lang": "zh", "file": True},
    {"id": "02", "title": "天皇退位的历史与现实", "authors": ["李卓"], "lang": "zh", "file": False, "note": "未找到全文"},
    {"id": "03", "title": "日本皇位继承制度的传统与突破", "authors": ["龚娜"], "year": "2019", "lang": "zh", "file": True},
    {"id": "04", "title": "日本皇位继承：多元认知与保守应对", "authors": ["徐万胜", "张雨欣"], "year": "2023", "lang": "zh", "file": True, "note": "原清单所列为 2022 年《东北亚学刊》版，未找到；所附为题名不同的另一版本"},
    {"id": "05", "title": "日本女性天皇的历史传统、现实障碍与未来展望", "authors": ["龚娜"], "year": "2025", "source": "日本问题研究", "lang": "zh", "file": True},
    {"id": "06", "title": "18・19世紀における女性天皇・女系天皇論", "alt_titles": ["Eighteenth- and Nineteenth-Century Debates on Female and Female-Lineage Emperors"], "authors": ["大川真"], "lang": "ja", "file": True,
     "note": "原清单所列《中央大学文学部紀要》版未找到；所附为日文稿（2020）与英文版（2022），页码不可套用"},
    {"id": "07", "title": "里見岸雄の国体論", "authors": ["福井直秀"], "year": "1985", "lang": "ja", "file": True},
    {"id": "08", "title": "里見岸雄の憲法思想", "alt_titles": ["里見岸雄の憲法思想 国体論と憲法学"], "authors": ["有坂真太郎"], "year": "2024", "lang": "ja", "file": True},
    {"id": "09", "title": "Is the Japanese Monarchy in Crisis Due to Its Gender Bias?", "authors": ["Masako Kamiya"], "year": "2020", "lang": "en", "file": True},
    {"id": "10", "title": "The Divinity of the Emperor and Postwar Japanese Conservative Nationalism", "authors": ["Yijiang Zhong"], "year": "2024", "source": "Religions", "lang": "en", "file": True},
]


def clean(t):
    t = re.sub(r"[\U000f0000-\U0010ffff-]", "", t)
    t = re.sub(rf"(?<=[{CJK}])\s+(?=[{CJK}])", "", t)  # 竖排与断行：中日文字之间的空格和换行都去掉
    t = re.sub(rf"(?<=[{CJK}])[ \t]+(?=[0-9０-９A-Za-z（）()，。、])|(?<=[0-9０-９（）()，。、])[ \t]+(?=[{CJK}])", "", t)
    return re.sub(r"[ \t]+", " ", t).strip()


def pdfs(host):
    return sorted(p for p in host.find(PID, "sources/literature/pdf/*.pdf"))


def cmd_extract(host):
    for rel in pdfs(host):
        data, addr = host.read(PID, rel, station="S2")
        pid = Path(rel).name.split("_")[0]
        with tempfile.TemporaryDirectory() as d:
            f = Path(d) / "a.pdf"; f.write_bytes(data)
            n = int(re.search(r"Pages:\s+(\d+)", subprocess.run(["pdfinfo", str(f)], capture_output=True, text=True).stdout).group(1))
            pages = []
            for i in range(1, n + 1):
                t = subprocess.run(["pdftotext", "-raw", "-f", str(i), "-l", str(i), str(f), "-"], capture_output=True, text=True).stdout
                pages.append({"n": i, "text": clean(t)})
        host.write(PID, B2 + f"文本/{pid}.json", json.dumps({"id": pid, "file": rel, "input": addr, "pages": pages}, ensure_ascii=False, indent=1), station="S2")
        print(pid, n, "页", sum(len(p["text"]) for p in pages), "字")


def cmd_gold(host):
    host.write(PID, B1 + "已知文献.json", json.dumps({"note": "召回检验用：作者 2026-12-16 打包提供的既有研究（编号按作者原清单）；不是检索结果", "items": GOLD}, ensure_ascii=False, indent=1), station="S2")
    print(len(GOLD), "篇")


def nz(s):
    return re.sub(r"[\s　]+", "", s or "")


def load_json(host, rel):
    raw, addr = host.read(PID, rel, station="S2")
    return json.loads(re.sub(r"^```(?:json)?\s*|\s*```$", "", raw.decode("utf-8").strip())), addr


def cmd_check(host):
    out = []
    for rel in sorted(host.find(PID, "stations/S2/研究阅读/B端/*.json")):
        notes, addr = load_json(host, rel)
        pid = Path(rel).stem
        text, _ = load_json(host, B2 + f"文本/{pid}.json")
        pages = {p["n"]: nz(p["text"]) for p in text["pages"]}
        allt = "".join(pages.values())
        rows = []
        for i, pt in enumerate(notes.get("points", [])):
            q, pg = nz(pt.get("quote")), pt.get("page")
            where = "所标页" if q and q in pages.get(pg, "") else "他页" if q and q in allt else "未见"
            rows.append({"i": i, "page": pg, "quote": pt.get("quote"), "check": where})
        c = {k: sum(1 for r in rows if r["check"] == k) for k in ("所标页", "他页", "未见")}
        out.append({"id": pid, "notes": addr, "points": len(rows), **c, "rows": rows})
        print(pid, c)
    host.write(PID, B2 + "笔记核对.json", json.dumps(out, ensure_ascii=False, indent=1), station="S2")


def cmd_matrix(host):
    a, aaddr = load_json(host, "stations/S2/A端复核/研究/综述矩阵.json")
    chk = {x["id"]: x for x in json.loads(host.read(PID, B2 + "笔记核对.json", station="S2")[0])}
    for r in a.get("rows", []):
        k = chk.get(str(r.get("id")))
        if k:
            r["笔记核对"] = {x: k[x] for x in ("points", "所标页", "他页", "未见")}
    host.write(PID, B2 + "综述矩阵.json", json.dumps({"from": aaddr, **a}, ensure_ascii=False, indent=1), station="S2")
    print(len(a.get("rows", [])), "行")


def main(argv=None):
    sys.path.insert(0, str(HERE.parents[1]))
    from wb.actions import Host
    from wb.core import Workspace
    ap = argparse.ArgumentParser(); ap.add_argument("-w", "--workspace", required=True); ap.add_argument("step", choices=["extract", "gold", "check", "matrix"])
    a = ap.parse_args(argv)
    host = Host(Workspace(a.workspace))
    {"extract": cmd_extract, "gold": cmd_gold, "check": cmd_check, "matrix": cmd_matrix}[a.step](host)


if __name__ == "__main__":
    main()
