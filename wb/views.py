"""由运行记录派生的视图：AI 使用日志、使用说明草稿、材料包清单、公开导出。"""
from __future__ import annotations

import csv
import io
import json
from pathlib import Path

from .core import RunLog, Workspace

LOG_COLS = ["运行号", "日期", "站", "职能", "工具与版本", "使用方式与参数", "输入", "输出", "作者处理", "核验", "关键环节", "备注"]
AUTHOR_COLS = ["作者处理", "核验", "关键环节", "备注"]
CITE_COLS = ["注号", "正文位置", "文献著录", "系统或藏处", "地址", "页码体系", "页码或发言号", "所据层次", "核验状态", "许可", "材料包文件名", "运行号"]
PUBLIC_LICENSES = {"公有领域", "开放许可", "官方公开文本"}


def _read_csv(p: Path) -> list:
    if not p.exists():
        return []
    with open(p, encoding="utf-8-sig", newline="") as f:
        return list(csv.DictReader(f))


def _write_csv(p: Path, cols: list, rows: list) -> None:
    buf = io.StringIO()
    w = csv.DictWriter(buf, fieldnames=cols, extrasaction="ignore", lineterminator="\n")
    w.writeheader()
    for r in rows:
        w.writerow(r)
    p.parent.mkdir(parents=True, exist_ok=True)
    p.write_text(buf.getvalue(), encoding="utf-8")


def ai_log(ws: Workspace, write: bool = True) -> list:
    """每次模型调用一行；作者四栏从现有文件保留，宿主只重写其余各栏。"""
    p = ws.root / "records" / "AI使用日志.csv"
    keep = {r["运行号"]: r for r in _read_csv(p)}
    rows = []
    for r in RunLog(ws).records():
        if r.get("action") not in ("call_model", "external_ai") or r.get("result") != "ok":
            continue
        m = r.get("model", {})
        row = {"运行号": str(r["seq"]), "日期": r["time"][:10], "站": r.get("station"),
               "职能": r["actor"].get("slot") or r["actor"]["id"],
               "工具与版本": (f"{m.get('provider')} {m.get('returned') or m.get('requested')}（经论文工作台 {r['host'].get('adapter')}）"
                             if r["action"] == "call_model" else f"{m.get('provider')} {m.get('requested')}（{m.get('via', '工作台之外')}；由宿主登记）"),
               "使用方式与参数": json.dumps({k: v for k, v in (m.get("params") or {}).items() if k != "model"}, ensure_ascii=False),
               "输入": "；".join(i["addr"] for i in r.get("inputs", [])),
               "输出": "；".join(o["addr"] for o in r.get("outputs", []))}
        for c in AUTHOR_COLS:
            row[c] = keep.get(row["运行号"], {}).get(c, "")
        rows.append(row)
    if write:
        _write_csv(p, LOG_COLS, rows)
    return rows


def usage_statement(ws: Workspace) -> str:
    """按第十一周四项格式起草；只收作者标为“关键环节”的行，按站、职能、模型归并；第（4）项留给作者自写。"""
    rows = [r for r in ai_log(ws, write=False) if r["关键环节"].strip() in ("是", "Y", "y", "1", "关键")]
    groups: dict = {}
    for r in rows:
        k = (r["站"], r["职能"], r["工具与版本"])
        g = groups.setdefault(k, {"n": 0, "runs": [], "dates": set(), "处理": set(), "核验": set(), "备注": set()})
        g["n"] += 1; g["runs"].append(int(r["运行号"])); g["dates"].add(r["日期"])
        for c in ("作者处理", "核验", "备注"):
            if r[c].strip():
                g["处理" if c == "作者处理" else c].add(r[c].strip())
    tools = sorted({k[2] for k in groups})
    extra = ws.root / "records" / "使用说明_补充.md"
    lines = ["# 人工智能使用情况说明（草稿，由使用日志生成，作者审定）", "", "## （1）工具信息", *([f"- {t}" for t in tools] or ["- （无关键环节）"]), "", "## （2）使用环节"]
    for (st, role, tool), g in sorted(groups.items(), key=lambda x: (x[0][0] or "", min(x[1]["runs"]))):
        lines.append(f"- {st}｜{role}｜{tool}：{g['n']} 次（运行 {min(g['runs'])}—{max(g['runs'])}，{'、'.join(sorted(g['dates']))}）；作者处理：{'；'.join(sorted(g['处理'])) or '（待填）'}")
    if extra.exists():
        lines += ["", extra.read_text(encoding="utf-8").strip()]
    lines += ["", "## （3）输入与输出记录", "完整的提示、原始输出与写入的文件见论文工作区 records/runs/ 中对应运行号的记录与附件（本机保存，不随论文公开）。各环节的核验：",
              *[f"- {st}｜{role}：{'；'.join(sorted(g['核验'])) or '（待填）'}" for (st, role, tool), g in sorted(groups.items(), key=lambda x: (x[0][0] or "", min(x[1]["runs"])))],
              "", "## （4）责任声明", "（由作者本人撰写，写明具体核了什么。）"]
    return "\n".join(lines) + "\n"


def package_list(ws: Workspace) -> list:
    out = []
    for r in _read_csv(ws.root / "records" / "引注表.csv"):
        status, lic = r.get("核验状态", ""), r.get("许可", "")
        if status in ("无法核", "") or not r.get("材料包文件名"):
            where, why = "未入包", "核验状态为“%s”或无材料文件" % (status or "空")
        elif any(lic.startswith(x) for x in PUBLIC_LICENSES) and "待" not in lic:
            where, why = "公开包", lic
        else:
            where, why = "本机包", lic or "许可未填"
        out.append({"注号": r.get("注号"), "文件名": r.get("材料包文件名"), "地址": r.get("地址"),
                    "许可": lic, "入包": where, "原因": why})
    return out
