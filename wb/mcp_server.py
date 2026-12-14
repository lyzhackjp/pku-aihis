"""论文工作台的 stdio MCP 服务：把宿主动作接给 Codex、Claude Code、Gemini CLI。

每行一个 JSON-RPC 2.0 对象；日志只写 stderr。所有调用都经 actions.Host，授权、门与运行记录与通用适配相同。
局限：调用方在参数 actor 中自报身份；宿主按该身份的清单核对授权。智能体若绕过 MCP 直接改文件，
由 `wb verify` 比对修订库查出。
"""
from __future__ import annotations

import json
import os
import sys

from .actions import Host
from .core import WBError, Workspace

PROTOCOL = "2025-06-18"
TOOLS = {
    "wb_status": ({}, "读流程卡：各站状态、作者判断、日期与启用的插件"),
    "wb_gate": ({"station": {"type": "string"}}, "门检查：能否调起该站的职能"),
    "wb_find": ({"actor": {"type": "string"}, "pattern": {"type": "string"}}, "按清单授权列出可读文件"),
    "wb_read": ({"actor": {"type": "string"}, "path": {"type": "string"}, "station": {"type": "string"}}, "读取文件，返回内容与带修订号的地址"),
    "wb_write": ({"actor": {"type": "string"}, "path": {"type": "string"}, "content": {"type": "string"}, "station": {"type": "string"}}, "写回产物：授权核对、生成新修订、记运行记录"),
    "wb_cite": ({"actor": {"type": "string"}, "path": {"type": "string"}}, "返回文件当前修订的地址，供引注表使用"),
    "kokkai_search_speech": ({"query_id": {"type": "string"}}, "执行查询清单中已核准的一条国会会议录查询"),
}


def _schema(props):
    return {"type": "object", "properties": props, "required": [k for k in props if k != "station"]}


def handle(host: Host, msg: dict):
    m, p = msg.get("method"), msg.get("params") or {}
    if m == "initialize":
        return {"protocolVersion": PROTOCOL, "capabilities": {"tools": {}}, "serverInfo": {"name": "workbench", "version": "0.1.0"}}
    if m == "tools/list":
        return {"tools": [{"name": n, "description": d, "inputSchema": _schema(props)} for n, (props, d) in TOOLS.items()]}
    if m == "tools/call":
        n, a = p.get("name"), p.get("arguments") or {}
        try:
            if n == "wb_status":
                out = {"flowcard": host.ws.flowcard(), "plugins": host.ws.enabled_plugins()}
            elif n == "wb_gate":
                out = host.gate(a["station"])
            elif n == "wb_find":
                out = host.find(a["actor"], a.get("pattern", "**/*"))
            elif n == "wb_read":
                data, addr = host.read(a["actor"], a["path"], a.get("station"))
                out = {"addr": addr, "content": data.decode("utf-8", "replace")}
            elif n == "wb_write":
                out = {"addr": host.write(a["actor"], a["path"], a["content"], station=a.get("station"))}
            elif n == "wb_cite":
                out = {"addr": host.rev.addr_of_live(host.ws.rel(a["path"]))}
            elif n == "kokkai_search_speech":
                from .tools import kokkai
                plan = kokkai.load_plan(host)
                q = [x for x in plan["queries"] if x["id"] == a["query_id"]]
                if not q:
                    raise WBError("查询清单中没有这一条")
                out = kokkai.Client(host).run_query(q[0])
            else:
                raise WBError(f"未知工具 {n}")
            return {"content": [{"type": "text", "text": json.dumps(out, ensure_ascii=False)}]}
        except WBError as e:
            return {"content": [{"type": "text", "text": "拒绝：" + str(e)}], "isError": True}
    if m and m.startswith("notifications/"):
        return None
    raise ValueError(f"不支持的方法 {m}")


def main() -> None:
    host = Host(Workspace(os.environ["WB_WORKSPACE"]), host_name=os.environ.get("WB_HOST", "mcp"), adapter="mcp")
    for line in sys.stdin:
        if not line.strip():
            continue
        msg = json.loads(line)
        try:
            res = handle(host, msg)
            if "id" in msg and res is not None:
                out = {"jsonrpc": "2.0", "id": msg["id"], "result": res}
            else:
                continue
        except Exception as e:  # noqa: BLE001
            print(repr(e), file=sys.stderr)
            out = {"jsonrpc": "2.0", "id": msg.get("id"), "error": {"code": -32603, "message": str(e)}}
        sys.stdout.write(json.dumps(out, ensure_ascii=False) + "\n")
        sys.stdout.flush()


if __name__ == "__main__":
    main()
