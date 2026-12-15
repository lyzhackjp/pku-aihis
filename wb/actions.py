"""宿主动作：查找、读取、引用、写回、发送（调模型或外部工具）。

三家宿主经 MCP、通用适配直接调用，走的都是这里；授权、门、运行记录只有这一份实现。
"""
from __future__ import annotations

import base64
import json
from pathlib import Path

from . import secrets
from .core import RevStore, RunLog, WBError, Workspace, sha256


class Host:
    def __init__(self, ws: Workspace, host_name: str = "generic", adapter: str = "openai_compat"):
        self.ws, self.rev, self.log = ws, RevStore(ws), RunLog(ws)
        self.host = {"name": host_name, "adapter": adapter, "wb_commit": _wb_commit(ws.wb_root)}
        import os as _os, time as _time, uuid as _uuid
        d = ws.root / ".wb" / "inflight"
        d.mkdir(parents=True, exist_ok=True)
        self._inflight = d / f"{_uuid.uuid4().hex}.json"
        for old in d.glob("*.json"):  # 15 分钟以上仍在的标记：上次调用没有正常结束（进程被终止等），如实补记
            try:
                if _time.time() - old.stat().st_mtime < 900:
                    continue
            except OSError:  # 另一个进程刚清理掉
                continue
            try:
                info = json.loads(old.read_text(encoding="utf-8"))
            except (OSError, ValueError):
                continue
            _drop(old)
            self._record(station=info.get("station"), actor={"kind": "role", "id": info.get("role"), "slot": info.get("slot")},
                         action="call_model", nature="实际运行", model=info.get("model"), inputs=info.get("inputs"),
                         result="error", reasons=[f"调用于 {info.get('started')} 开始后未正常结束（进程被终止），无输出"])

    # -------------------------------------------------- 记录
    def _record(self, **kw) -> dict:
        att = kw.pop("attachments", None)
        if att:
            att = {k: secrets.redact(v if isinstance(v, str) else json.dumps(v, ensure_ascii=False, indent=1)) for k, v in att.items()}
        rec = json.loads(secrets.redact(json.dumps(kw, ensure_ascii=False)))
        rec.setdefault("host", self.host)
        return self.log.append(rec, att)

    def _deny(self, actor: str, action: str, station, why: str, target: str = "") -> None:
        self._record(station=station, actor={"kind": "author" if actor == "author" else "role-or-plugin", "id": actor},
                     action=action, nature="实际运行", result="denied", reasons=[why], target=target)
        raise WBError(why)

    # -------------------------------------------------- 动作
    def find(self, actor: str, pattern: str = "**/*") -> list:
        m = self.ws.actor(actor)
        out = []
        for p in sorted(self.ws.root.glob(pattern)):
            if p.is_file() and ".wb" not in p.parts:
                rel = p.relative_to(self.ws.root).as_posix()
                if m is None or m.may_read(rel):
                    out.append(rel)
        return out

    def read(self, actor: str, rel: str, station=None, log: bool = True) -> tuple:
        rel = self.ws.rel(rel)
        m = self.ws.actor(actor)
        if m is not None and not m.may_read(rel):
            self._deny(actor, "read", station, f"{actor} 无权读取 {rel}", rel)
        data = self.ws.abs(rel).read_bytes()
        addr = self.rev.addr_of_live(rel) or f"wb://{rel}?sha256={sha256(data)[:12]}"
        if log:
            self._record(station=station, actor={"kind": _kind(m), "id": actor}, action="read", nature="实际运行",
                         inputs=[{"addr": addr, "sha256": sha256(data)}], result="ok")
        return data, addr

    def write(self, actor: str, rel: str, data, station=None, note: str = "") -> str:
        rel = self.ws.rel(rel)
        m = self.ws.actor(actor)
        if m is not None:
            if not m.may_write(rel):
                self._deny(actor, "write", station, f"{actor} 无权写入 {rel}（清单 writes 或受保护路径）", rel)
            if station and station not in m.stations:
                self._deny(actor, "write", station, f"{actor} 不在站 {station} 工作（清单 stations={m.stations}）", rel)
        if isinstance(data, str):
            data = data.encode("utf-8")
        data = secrets.redact(data.decode("utf-8", "surrogateescape")).encode("utf-8", "surrogateescape")
        addr = self.rev.put(rel, data)
        self._record(station=station, actor={"kind": _kind(m), "id": actor}, action="write", nature="实际运行",
                     outputs=[{"addr": addr, "sha256": sha256(data)}], result="ok", notes=note)
        return addr

    def write_external(self, role: str, station: str, rel: str, data, model: dict, note: str) -> str:
        """登记在工作台之外完成的 AI 工作（例如在聊天应用里由另一个模型起草），按职能授权写入并如实记录。"""
        m = self.ws.actor(role)
        rel = self.ws.rel(rel)
        if m is None or not m.may_write(rel) or station not in m.stations:
            self._deny(role, "external_ai", station, f"{role} 无权在 {station} 写入 {rel}", rel)
        if isinstance(data, str):
            data = data.encode("utf-8")
        addr = self.rev.put(rel, data)
        self._record(station=station, actor={"kind": "role", "id": role, "slot": "external"}, action="external_ai",
                     nature="实际运行", model=model, outputs=[{"addr": addr, "sha256": sha256(data)}], result="ok", notes=note)
        return addr

    def gate(self, station: str, actor: str = "host") -> dict:
        g = self.ws.gate(station)
        self._record(station=station, actor={"kind": "host", "id": "gate"}, action="gate_check", nature="实际计算",
                     gate=g, result="ok" if g["result"] == "pass" else "blocked")
        return g

    def call_model(self, role: str, station: str, task: str, inputs: list, output: str,
                   slot: str | None = None, max_tokens: int = 8192, extra_system: str = "", extra_params: dict | None = None) -> dict:
        """调起一个职能：门检查 → 读授权材料 → 调模型 → 写产物 → 记一份运行记录（提示与原始输出作附件）。"""
        m = self.ws.actor(role)
        if m is None or m.kind != "role":
            raise WBError(f"{role} 不是核心职能")
        if station not in m.stations:
            raise WBError(f"{role} 不负责 {station}")
        g = self.ws.gate(station)
        if g["result"] != "pass":
            self._record(station=station, actor={"kind": "role", "id": role}, action="call_model", nature="实际运行",
                         gate=g, result="blocked", reasons=g["reasons"])
            raise WBError("门检查未通过：" + "；".join(g["reasons"]))
        if not m.may_write(output):
            self._deny(role, "call_model", station, f"{role} 无权写入 {output}", output)
        slot = slot or role
        spec = self.ws.cfg["models"]["roles"][slot]
        prov_name, model = spec.split(":", 1)
        prov = self.ws.cfg["providers"][prov_name]
        secrets.load([prov["key_env"]])
        cfg_err = [e for e in self.ws.check_config() if slot in e]
        if cfg_err:
            raise WBError("配置检查未通过：" + "；".join(cfg_err))
        docs, in_meta, images = [], [], []
        for rel in inputs:
            data, addr = self.read(role, rel, station, log=False)
            in_meta.append({"addr": addr, "sha256": sha256(data)})
            if rel.lower().endswith((".png", ".jpg", ".jpeg")):  # 图像输入（第六讲：识读）：以 data URL 交给支持图像的模型
                mime = "image/png" if rel.lower().endswith(".png") else "image/jpeg"
                images.append((addr, sha256(data), f"data:{mime};base64," + base64.b64encode(data).decode("ascii")))
                docs.append(f"<<<图像 {rel}（{addr}）：见随附图像 {len(images)}>>>")
            else:
                docs.append(f"<<<文件 {rel}（{addr}）>>>\n{data.decode('utf-8')}\n<<<文件结束>>>")
        system = _system_prompt(self.ws, m) + GENERIC_NOTE + ("\n\n" + extra_system if extra_system else "")
        text = task + "\n\n" + "\n\n".join(docs)
        user = text if not images else [{"type": "text", "text": text}] + [{"type": "image_url", "image_url": {"url": u}} for _, _, u in images]
        messages = [{"role": "system", "content": system}, {"role": "user", "content": user}]
        logged = messages if not images else [messages[0], {"role": "user", "content": [{"type": "text", "text": text}] + [
            {"type": "image_url", "image_url": {"url": f"{a}（图像，sha256 {h[:12]}；原图不入运行记录）"}} for a, h, _ in images]}]
        from .adapters import openai_compat
        from .core import now_iso
        self._inflight.write_text(json.dumps({"station": station, "role": role, "slot": slot, "started": now_iso(),
                                              "model": {"provider": prov_name, "requested": model}, "inputs": in_meta}, ensure_ascii=False), encoding="utf-8")
        try:
            res = openai_compat.call(prov, model, messages, max_tokens=max_tokens, extra=extra_params)
        except BaseException as e:  # 真实失败也记录
            _drop(self._inflight)
            self._record(station=station, actor={"kind": "role", "id": role, "slot": slot}, action="call_model",
                         nature="实际运行", model={"provider": prov_name, "requested": model}, inputs=in_meta,
                         result="error", reasons=[secrets.redact(str(e))], gate=g, attachments={"prompt.json": logged})
            raise
        _drop(self._inflight)
        out_addr = self.rev.put(self.ws.rel(output), secrets.redact(res["text"]).encode("utf-8"))
        rec = self._record(
            station=station, actor={"kind": "role", "id": role, "slot": slot}, action="call_model", nature="实际运行",
            model={"provider": prov_name, "requested": model, "returned": res["model_returned"],
                   "params": res["request_meta"]["params"], "endpoint": res["request_meta"]["endpoint"]},
            inputs=in_meta, outputs=[{"addr": out_addr, "sha256": sha256(res['text'].encode('utf-8'))}],
            usage=res["usage"], seconds=res["seconds"], finish_reason=res["finish_reason"], response_id=res["id"],
            gate=g, side_effects=["network"], truncated=res["finish_reason"] == "length",
            suspect_incomplete=len(res["text"].strip()) < 400, network=[{"host": res["request_meta"]["endpoint"].split("/")[2], "requests": 1}],
            result="ok", attachments={"prompt.json": logged, "output.txt": res["text"],
                                      **({"reasoning.txt": res["reasoning"]} if res.get("reasoning") else {})})
        if len(res["text"].strip()) < 400:
            print("警告：产物不足 400 字，疑似未完成（运行记录已标 suspect_incomplete）", file=__import__("sys").stderr)
        if res["finish_reason"] == "length":
            print("警告：输出到达上限而被截断（运行记录已标 truncated）", file=__import__("sys").stderr)
        return {"record": rec, "output_addr": out_addr, "text": res["text"]}


GENERIC_NOTE = (
    "\n\n---\n# 本次的运行方式（通用适配）\n"
    "你是被宿主以单次调用的方式调起的，没有任何工具可用。门检查、读取授权材料、写入产物与记录都已由宿主完成："
    "门检查已通过，授权材料附在用户消息里。请直接给出本次任务要求的完整产物正文，不要描述你将要做什么，不要请求调用工具。"
)


def _drop(p) -> None:
    """删除临时标记；删不掉（例如没有删除权限）也不影响写入产物与记录。"""
    try:
        if p.exists():
            p.unlink()
    except OSError:
        try:
            p.rename(p.with_suffix(".done"))
        except OSError:
            pass


def _kind(m) -> str:
    return "author" if m is None else m.kind


def _system_prompt(ws: Workspace, m) -> str:
    agents = (ws.wb_root / "AGENTS.md").read_text(encoding="utf-8")
    skill = ws.wb_root / ".agents" / "skills" / m.data.get("skill", m.id) / "SKILL.md"
    s = skill.read_text(encoding="utf-8") if skill.exists() else ""
    return f"{agents}\n\n---\n# 本次调起的职能：{m.data['name']}\n\n{s}"


def _wb_commit(root: Path) -> str | None:
    head = root / ".git"
    try:
        if head.is_file():  # worktree
            gitdir = Path(head.read_text().split(":", 1)[1].strip())
        else:
            gitdir = head
        ref = (gitdir / "HEAD").read_text().strip()
        if ref.startswith("ref:"):
            name = ref.split(" ", 1)[1]
            for g in (gitdir, gitdir.parent.parent):
                p = g / name
                if p.exists():
                    return p.read_text().strip()[:12]
            packed = gitdir.parent.parent / "packed-refs"
            if packed.exists():
                for line in packed.read_text().splitlines():
                    if line.endswith(name):
                        return line[:12]
            return None
        return ref[:12]
    except Exception:
        return None
