"""命令行：python3 -m wb <命令>。工作区由 -w 或环境变量 WB_WORKSPACE 指定。"""
from __future__ import annotations

import argparse
import json
import os
import shutil
import sys
from pathlib import Path

from . import secrets, views
from .actions import Host
from .core import STATIONS, RevStore, RunLog, WBError, Workspace, render_flowcard, sha256

WB_ROOT = Path(__file__).resolve().parents[1]
HOST_FILES = ["AGENTS.md", "CLAUDE.md", ".codex/config.toml", ".gemini/settings.json", ".mcp.json", ".claude/settings.json"]


def _ws(a) -> Workspace:
    return Workspace(a.workspace or os.environ.get("WB_WORKSPACE") or ".")


def cmd_init(a) -> int:
    root = Path(a.dir).resolve()
    if (root / "workbench.toml").exists() and not a.force:
        print("已是工作区；要重建宿主文件请加 --force（不会动记录与产物）")
        return 1
    root.mkdir(parents=True, exist_ok=True)
    for d in ["records/runs", "sources", "plugins", "package", ".wb/revs"] + [f"stations/{s}" for s in STATIONS]:
        (root / d).mkdir(parents=True, exist_ok=True)
    tpl = (WB_ROOT / "templates" / "paper" / "workbench.toml").read_text(encoding="utf-8")
    if not (root / "workbench.toml").exists():
        (root / "workbench.toml").write_text(tpl.replace("{{WB_ROOT}}", a.host_wb_root or str(WB_ROOT)).replace("{{TITLE}}", a.title), encoding="utf-8")
    if not (root / "流程卡.md").exists():
        (root / "流程卡.md").write_text(render_flowcard(a.title), encoding="utf-8")
    for name, cols in (("AI使用日志.csv", views.LOG_COLS), ("引注表.csv", views.CITE_COLS)):
        p = root / "records" / name
        if not p.exists():
            p.write_text(",".join(cols) + "\n", encoding="utf-8")
    install_hosts(root, a.host_wb_root, a.host_workspace, a.host_python)
    print(f"已建工作区 {root}")
    return 0


def install_hosts(root: Path, host_wb_root=None, host_workspace=None, host_python=None) -> None:
    """把三家宿主的入口与配置装进论文文件夹：同一份 AGENTS.md 与职能 skill，MCP 都指向本工作台。

    host_* 是运行宿主的那台机器上看到的路径（工作区在共享文件夹里时，与本进程看到的路径可能不同）。"""
    subst = {"{{WB_ROOT}}": host_wb_root or str(WB_ROOT), "{{WORKSPACE}}": host_workspace or str(root),
             "{{PYTHON}}": host_python or "python3"}
    for rel in HOST_FILES:
        src = WB_ROOT / rel if rel == "AGENTS.md" else WB_ROOT / "hosts" / "templates" / rel
        txt = src.read_text(encoding="utf-8")
        for k, v in subst.items():
            txt = txt.replace(k, v)
        dst = root / rel
        dst.parent.mkdir(parents=True, exist_ok=True)
        dst.write_text(txt, encoding="utf-8")
    for d in (".agents/skills", ".claude/skills"):
        tgt = root / d
        if tgt.exists():
            shutil.rmtree(tgt)
        shutil.copytree(WB_ROOT / ".agents" / "skills", tgt)


def check_hosts(root: Path, path_map=None) -> list:
    """静态检查：入口文件能找到 AGENTS.md；skill 在各宿主目录都在且一致；MCP 配置指向可启动的服务。"""
    errs = []
    if not (root / "AGENTS.md").exists():
        errs.append("缺 AGENTS.md（Codex 入口）")
    cl = (root / "CLAUDE.md").read_text(encoding="utf-8") if (root / "CLAUDE.md").exists() else ""
    if "@AGENTS.md" not in cl:
        errs.append("CLAUDE.md 未引入 @AGENTS.md")
    try:
        gs = json.loads((root / ".gemini/settings.json").read_text(encoding="utf-8"))
        fn = gs.get("context", {}).get("fileName")
        if "AGENTS.md" not in (fn if isinstance(fn, list) else [fn]):
            errs.append(".gemini/settings.json 的 context.fileName 未含 AGENTS.md")
        _check_mcp_entry(gs.get("mcpServers", {}).get("workbench"), ".gemini/settings.json", errs, path_map)
    except FileNotFoundError:
        errs.append("缺 .gemini/settings.json")
    try:
        mj = json.loads((root / ".mcp.json").read_text(encoding="utf-8"))
        _check_mcp_entry(mj.get("mcpServers", {}).get("workbench"), ".mcp.json", errs, path_map)
    except FileNotFoundError:
        errs.append("缺 .mcp.json（Claude Code 项目级 MCP）")
    from . import _toml
    try:
        ct = _toml.load(root / ".codex/config.toml")
        _check_mcp_entry(ct.get("mcp_servers", {}).get("workbench"), ".codex/config.toml", errs, path_map)
    except FileNotFoundError:
        errs.append("缺 .codex/config.toml")
    ref = WB_ROOT / ".agents" / "skills"
    names = sorted(p.parent.name for p in ref.glob("*/SKILL.md"))
    for d in (".agents/skills", ".claude/skills"):
        for n in names:
            f = root / d / n / "SKILL.md"
            if not f.exists():
                errs.append(f"{d}/{n}/SKILL.md 缺失")
            elif sha256(f.read_bytes()) != sha256((ref / n / "SKILL.md").read_bytes()):
                errs.append(f"{d}/{n}/SKILL.md 与工作台版本不一致（运行 wb init --force 同步）")
    return errs


def _map(p: str, path_map) -> str:
    for host_prefix, local_prefix in (path_map or {}).items():
        if p.startswith(host_prefix):
            return local_prefix + p[len(host_prefix):]
    return p


def _check_mcp_entry(e, where, errs, path_map=None) -> None:
    if not e:
        errs.append(f"{where} 未配置 workbench MCP 服务")
        return
    cmd = e.get("command")
    if not cmd or not (Path(cmd).exists() or shutil.which(cmd)):
        errs.append(f"{where} 的 MCP 命令不存在：{cmd}")
    args = e.get("args", [])
    if "wb.mcp_server" not in " ".join(args):
        errs.append(f"{where} 的 MCP 参数未指向 wb.mcp_server")
    env = e.get("env", {})
    if not Path(_map(env.get("PYTHONPATH", ""), path_map)).joinpath("wb", "mcp_server.py").exists():
        errs.append(f"{where} 的 PYTHONPATH 找不到 wb/mcp_server.py")
    if not Path(_map(env.get("WB_WORKSPACE", ""), path_map)).joinpath("workbench.toml").exists():
        errs.append(f"{where} 的 WB_WORKSPACE 不是论文工作区")


def verify(ws: Workspace) -> list:
    errs = RunLog(ws).verify() + ws.pending_chain()
    rev = RevStore(ws)
    for p in sorted((ws.root / "stations").rglob("*")):
        if not p.is_file() or ".DS_Store" in p.name or "/citecheck/" in p.as_posix():
            continue
        rel = p.relative_to(ws.root).as_posix()
        revs = rev.revs(rel)
        if not revs:
            errs.append(f"未经宿主写入的文件（无修订记录）：{rel}")
        elif revs[-1].read_bytes() != p.read_bytes():
            errs.append(f"文件在宿主之外被改动：{rel}（最新修订 {revs[-1].name}）")
    keys = secrets.loaded_values()
    if keys:
        for p in (ws.root / "records").rglob("*"):
            if p.is_file():
                t = p.read_text(encoding="utf-8", errors="ignore")
                if any(k in t for k in keys):
                    errs.append(f"记录中出现 Key：{p.relative_to(ws.root)}")
    return errs


def main(argv=None) -> int:
    ap = argparse.ArgumentParser(prog="wb", description="论文工作台 v1")
    ap.add_argument("-w", "--workspace")
    sub = ap.add_subparsers(dest="cmd", required=True)
    s = sub.add_parser("init"); s.add_argument("dir"); s.add_argument("--title", default="未命名论文"); s.add_argument("--force", action="store_true")
    s.add_argument("--host-wb-root"); s.add_argument("--host-workspace"); s.add_argument("--host-python")
    sub.add_parser("status")
    s = sub.add_parser("gate"); s.add_argument("station")
    s = sub.add_parser("plugin"); s.add_argument("action", choices=["enable", "disable", "list"]); s.add_argument("id", nargs="?")
    sub.add_parser("check-config")
    sub.add_parser("check-hosts")
    sub.add_parser("verify")
    s = sub.add_parser("syco", help="谄媚自检：采纳率与反方复核"); s.add_argument("action", choices=["scan", "merge"]); s.add_argument("--file")
    s = sub.add_parser("run", help="调起一个核心职能")
    s.add_argument("role"); s.add_argument("--station", required=True); s.add_argument("--task", required=True, help="任务说明文件")
    s.add_argument("--input", action="append", default=[]); s.add_argument("--output", required=True); s.add_argument("--slot")
    s.add_argument("--max-tokens", type=int, default=8192)
    s.add_argument("--param", action="append", default=[], help="额外请求参数 键=JSON 值，如 thinking={\"type\":\"disabled\"}")
    s = sub.add_parser("write", help="作者或职能写入产物（经授权与修订）")
    s.add_argument("actor"); s.add_argument("path"); s.add_argument("--from-file", required=True); s.add_argument("--station")
    s = sub.add_parser("sign", help="作者签门（改流程卡并记运行记录）")
    s.add_argument("station"); s.add_argument("--field", action="append", default=[], help="字段=值，可多次"); s.add_argument("--source", required=True, help="判断来自何处，如“教师 2026-12-14 对话”")
    s = sub.add_parser("external", help="登记工作台之外的 AI 工作")
    s.add_argument("role"); s.add_argument("path"); s.add_argument("--station", required=True); s.add_argument("--from-file", required=True)
    s.add_argument("--provider", required=True); s.add_argument("--model", required=True); s.add_argument("--via", required=True); s.add_argument("--note", default="")
    s = sub.add_parser("kokkai"); s.add_argument("action", choices=["check-plan", "count", "fetch", "table"]); s.add_argument("--only", default="")
    s = sub.add_parser("lit", help="既有研究检索：NDL、J-STAGE、CiNii Research（第三讲）")
    s.add_argument("action", choices=["check-plan", "fetch", "table", "recall"]); s.add_argument("--only", default="")
    s.add_argument("--gold", default="stations/S2/course.lit-read/已知文献.json", help="作者提供的已知应找到的文献（召回检查）")
    s = sub.add_parser("export"); s.add_argument("what", choices=["ai-log", "usage", "package"])
    s = sub.add_parser("keys", help="只显示 Key 是否可用，不显示 Key")
    a = ap.parse_args(argv)
    try:
        if a.cmd == "init":
            return cmd_init(a)
        ws = _ws(a)
        if a.cmd == "status":
            for k, c in ws.flowcard().items():
                print(k, c.get("状态", ""), "｜判断：", (c.get("作者判断") or "—")[:40], "｜日期：", c.get("日期") or "—")
            print("启用插件：", ws.enabled_plugins())
        elif a.cmd == "gate":
            g = Host(ws).gate(a.station)
            print(json.dumps(g, ensure_ascii=False, indent=1))
            return 0 if g["result"] == "pass" else 2
        elif a.cmd == "plugin":
            if a.action == "list":
                for m in ws.manifests().values():
                    print(m.kind, m.id, m.stations, "启用" if m.id in ws.enabled_plugins() else "")
            else:
                r = ws.set_plugin(a.id, a.action == "enable")
                Host(ws)._record(station=None, actor={"kind": "author", "id": "author"}, action="plugin:" + a.action,
                                 nature="实际运行", plugin=r, result="ok")
                print(json.dumps(r, ensure_ascii=False, indent=1))
        elif a.cmd == "check-config":
            e = ws.check_config()
            print("\n".join(e) or "配置检查通过")
            from wb import sycophancy
            for x in sycophancy.config_warnings(ws):
                print("警告：" + x)
            return 1 if e else 0
        elif a.cmd == "check-hosts":
            pm = dict(x.split("=", 1) for x in os.environ.get("WB_PATH_MAP", "").split(";") if "=" in x)
            e = check_hosts(ws.root, pm)
            print("\n".join(e) or "三家宿主静态检查通过（Codex、Claude Code、Gemini CLI）")
            return 1 if e else 0
        elif a.cmd == "verify":
            names = [p["key_env"] for p in ws.cfg.get("providers", {}).values()]
            try:
                secrets.load(names)
            except PermissionError:
                pass
            e = verify(ws)
            print("\n".join(e) or f"verify 通过：{len(RunLog(ws).files())} 份运行记录，哈希链完整，产物均有修订，待核链完整")
            from wb import sycophancy
            for x in sycophancy.warnings(ws):
                print("警告：" + x)
            return 1 if e else 0
        elif a.cmd == "syco":
            from wb import sycophancy
            if a.action == "scan":
                print(json.dumps(sycophancy.scan(ws), ensure_ascii=False, indent=1))
            else:
                r = sycophancy.merge(ws, a.file)
                print(json.dumps({k: r[k] for k in ("path", "n", "rebutted", "changed")}, ensure_ascii=False))
        elif a.cmd == "run":
            task = Path(a.task).read_text(encoding="utf-8")
            extra = {k: json.loads(v) for k, v in (x.split("=", 1) for x in a.param)} or None
            r = Host(ws).call_model(a.role, a.station, task, a.input, a.output, slot=a.slot, max_tokens=a.max_tokens, extra_params=extra)
            print("运行号", r["record"]["seq"], "→", r["output_addr"])
        elif a.cmd == "write":
            print(Host(ws).write(a.actor, a.path, Path(a.from_file).read_bytes(), station=a.station))
        elif a.cmd == "sign":
            f = dict(x.split("=", 1) for x in a.field)
            plug = {k: v for k, v in f.items() if k.startswith("插件答|")}
            f = {k: v for k, v in f.items() if k not in plug}
            if f:
                ws.sign(a.station, f)
            for k, v in plug.items():  # 插件答|插件id|序号=回答
                _, pid, idx = k.split("|")
                ws.answer_plugin(a.station, pid, int(idx), v)
            f.update(plug)
            Host(ws)._record(station=a.station, actor={"kind": "author", "id": "author"}, action="sign", nature="实际运行",
                             fields=f, source=a.source, result="ok")
            print(json.dumps(f, ensure_ascii=False))
        elif a.cmd == "external":
            print(Host(ws).write_external(a.role, a.station, a.path, Path(a.from_file).read_bytes(),
                                          {"provider": a.provider, "requested": a.model, "via": a.via}, a.note))
        elif a.cmd == "kokkai":
            from .tools import kokkai
            h = Host(ws)
            plan = kokkai.load_plan(h)
            qs = [q for q in plan["queries"] if not a.only or q["id"] in a.only.split(",")]
            if a.action == "check-plan":
                print(f"查询清单 {len(plan['queries'])} 条，已核准；本次选中 {len(qs)} 条")
            elif a.action == "count":
                for q in qs:
                    c = kokkai.Client(h, system=q.get("system", "kokkai"))
                    print(json.dumps(c.run_query(q, count_only=True), ensure_ascii=False))
            elif a.action == "fetch":
                for q in qs:
                    c = kokkai.Client(h, system=q.get("system", "kokkai"))
                    print(json.dumps(c.run_query(q), ensure_ascii=False))
            elif a.action == "table":
                rows = kokkai.speeches(ws)
                Host(ws).write("wb-search", "stations/S1/发言表.json", json.dumps(rows, ensure_ascii=False, indent=1), station="S1")
                print(f"发言表 {len(rows)} 条")
        elif a.cmd == "lit":
            from .tools import literature as lit
            h = Host(ws)
            if a.action in ("check-plan", "fetch"):
                plan = lit.load_plan(h)
                qs = [q for q in plan["queries"] if not a.only or q["id"] in a.only.split(",")]
                if a.action == "check-plan":
                    print(f"文献查询清单 {len(plan['queries'])} 条，已核准；本次选中 {len(qs)} 条")
                else:
                    c = lit.Client(h)
                    for q in qs:
                        for row in c.run(q):
                            print(json.dumps(row, ensure_ascii=False))
            elif a.action == "table":
                t = lit.table(ws)
                h.write("wb-search", "stations/S1/文献表.json", json.dumps(t, ensure_ascii=False, indent=1), station="S1")
                print(f"文献表 {len(t['records'])} 条（去重后）")
            elif a.action == "recall":
                recs = json.loads((ws.root / "stations/S1/文献表.json").read_text(encoding="utf-8"))["records"]
                gold = json.loads((ws.root / a.gold).read_text(encoding="utf-8"))["items"]
                r = lit.recall(recs, gold)
                h.write("wb-search", "stations/S1/文献召回.json", json.dumps({"gold": a.gold, "results": r}, ensure_ascii=False, indent=1), station="S1")
                print(f"已知文献 {len(r)} 篇，检索结果中出现 {sum(x['found'] for x in r)} 篇")
        elif a.cmd == "export":
            if a.what == "ai-log":
                print(f"AI 使用日志 {len(views.ai_log(ws))} 行")
            elif a.what == "usage":
                (ws.root / "package").mkdir(exist_ok=True)
                out = ws.root / "package" / "人工智能使用情况说明_草稿.md"
                new = views.usage_statement(ws)
                if out.exists():  # 作者已写的责任声明原样保留
                    old = out.read_text(encoding="utf-8")
                    mark = "## （4）责任声明"
                    if mark in old and "由作者本人撰写" not in old.split(mark, 1)[1]:
                        new = new.split(mark, 1)[0] + mark + old.split(mark, 1)[1]
                Host(ws).write("author", "package/人工智能使用情况说明_草稿.md", new, station="S9", note="导出使用说明（作者已写的第（4）项原样保留）")
                print("已生成 package/人工智能使用情况说明_草稿.md")
            else:
                rows = views.package_list(ws)
                views._write_csv(ws.root / "package" / "材料包清单.csv", ["注号", "文件名", "地址", "许可", "入包", "原因"], rows)
                print(f"材料包清单 {len(rows)} 行")
        elif a.cmd == "keys":
            names = [p["key_env"] for p in ws.cfg.get("providers", {}).values()]
            print(json.dumps(secrets.load(names), ensure_ascii=False))
        return 0
    except WBError as e:
        print("拒绝：" + str(e), file=sys.stderr)
        return 2


if __name__ == "__main__":
    sys.exit(main())
