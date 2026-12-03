#!/usr/bin/env python3
"""生成 D25 的本机材料包（w12-d25-pack/v1）。只存本机，课堂现场在 D25 点"导入本机材料包"载入；不进仓库、不进公开构建。

教师 2026-12-03 决定：D25 用到的第七周、第九周材料不公开，做成本机导入的材料包。

输入（都可省，至少给一个）：
  --through  第九周贯穿页导出的 JSON（format: w09-through/v1），取其中的机制卡
  --records  抽取记录 JSON：[{id, excerpt, page, attempts: [{字段: 值}…], gold: {字段: 值}, note}…]，
             或对象 {title, note, retry, attempt_labels, fields, records}（retry=false 表示几份输出是独立运行而非重试）
             attempts 是同一条原文前后几次的模型输出（预存，按调用顺序）；gold 是人工核定值。
             第七周的原文片段与模型输出由教师从第七周材料里挑选整理；本脚本不读第七周材料包。
  --fields   字段定义 JSON（可省；省略时用 姓名 str、生年 int 1868—1912、页码 int ≥1）
  --title    材料包标题
输出：--out，默认 apps/week12/local-only/d25-pack.json（该目录已列入 .gitignore）

用法（在仓库根目录）：
  python3 apps/week12/scripts/build-d25-pack.py --through ~/Downloads/w09-through.json --records 记录.json
"""
import argparse, json, os, sys, datetime

FIELDS = [{"name": "name", "label": "姓名", "type": "str", "required": True},
          {"name": "year", "label": "生年（公历）", "type": "int", "min": 1868, "max": 1912},
          {"name": "page", "label": "页码", "type": "int", "min": 1, "max": 9999}]
MF = ["pattern", "actors", "environment", "rules", "schedule", "observation"]


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument("--through"); ap.add_argument("--records"); ap.add_argument("--fields")
    ap.add_argument("--title", default="第七、九周材料（本机）")
    ap.add_argument("--out", default="apps/week12/local-only/d25-pack.json")
    a = ap.parse_args()
    if not (a.through or a.records): sys.exit("至少给 --through 或 --records 之一")
    pack = {"format": "w12-d25-pack/v1", "title": a.title, "built": datetime.datetime.now().astimezone().isoformat(timespec="seconds"),
            "notice": "课堂现场导入的本机材料包；含第七、九周材料，不得放入仓库或公开构建。"}
    if a.through:
        t = json.load(open(a.through, encoding="utf8"))
        if t.get("format") != "w09-through/v1": sys.exit("--through 应为第九周贯穿页导出（w09-through/v1）")
        cards = []
        for i, c in enumerate(t.get("mech_cards", [])):
            f = c.get("fields", {})
            cards.append({"id": c.get("id") or f"w9-{i}", "title": c.get("title") or f"第九周机制卡 {i + 1}", "source": "第九周贯穿记录",
                          "fields": {k: {"text": (f.get(k) or {}).get("text", ""), "origin": list((f.get(k) or {}).get("origin", []))} for k in MF}})
        if not cards: sys.exit("贯穿记录里没有机制卡")
        pack["mech_cards"] = cards
    if a.records:
        R = json.load(open(a.records, encoding="utf8"))
        meta = R if isinstance(R, dict) else {}   # 也可是对象：{title, note, retry, attempt_labels, fields, records}
        recs = meta.get("records", R if isinstance(R, list) else [])
        fields = json.load(open(a.fields, encoding="utf8")) if a.fields else meta.get("fields", FIELDS)
        names = {f["name"] for f in fields}
        for r in recs:
            for k in ("id", "excerpt", "attempts"):
                if k not in r: sys.exit(f"记录缺 {k}：{r}")
            if not r["attempts"]: sys.exit(f"记录 {r['id']} 没有模型输出")
            extra = {k for at in r["attempts"] for k in at} - names
            if extra: print(f"提示：记录 {r['id']} 的输出里有未定义字段 {sorted(extra)}，页面不校验它们", file=sys.stderr)
        pack["extraction"] = {"title": meta.get("title", "第七周抽取记录（本机）"), "note": meta.get("note", "模型输出为预存；人工核定值由教师给出。"), "fields": fields, "records": recs}
        for k in ("retry", "attempt_labels", "source"):
            if k in meta: pack["extraction"][k] = meta[k]
    os.makedirs(os.path.dirname(a.out) or ".", exist_ok=True)
    json.dump(pack, open(a.out, "w", encoding="utf8"), ensure_ascii=False, indent=1)
    print(f"已写 {a.out}：机制卡 {len(pack.get('mech_cards', []))} 张，抽取记录 {len(pack.get('extraction', {}).get('records', []))} 条")


if __name__ == "__main__":
    main()
