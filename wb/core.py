"""工作台宿主核心：论文文件夹、修订库、只追加的运行记录、流程卡与门、清单与授权、配置检查。

只用标准库（Python 3.10+）。所有职能与插件都经这里读写；日志由宿主写，模型不能写运行记录。
"""
from __future__ import annotations

import datetime as _dt
import fnmatch
import hashlib
import json
import os
import re
import stat
from pathlib import Path

from . import _toml

STATIONS = ["S0", "S1", "S2", "S3", "S4", "S5", "S6", "S7", "S8", "S9"]
STATION_NAMES = {
    "S0": "问题意识", "S1": "检索与建库", "S2": "阅读与笔记", "S3": "材料与证据", "S4": "分析与论证",
    "S5": "起草", "S6": "修改与润色", "S7": "核注与格式", "S8": "模拟校对与评审", "S9": "投稿包",
}
GATE_QUESTIONS = {  # 讲义图 1 第四列
    "S0": "问题能否由材料回答；边界在哪里？",
    "S1": "检索范围、遗漏与停止理由是什么？",
    "S2": "各家归属是否准确；我站在哪里？",
    "S3": "原页、版本、修订与用途能否回查？",
    "S4": "输出能支持到哪一句；推理是否成立？",
    "S5": "主体架构与核心观点是否由作者形成？",
    "S6": "每处意思改变是否由作者裁决？",
    "S7": "引文与转述是否回原页；体例是否合刊物？",
    "S8": "每条意见怎样处理，退回哪一站？",
    "S9": "刊物是否允许这种使用；授权、披露与责任是否清楚？",
}
STATUSES = {"未开始", "进行中", "已过门", "返工中", "跳过"}
# 只有声明 evidence = true 的职能（以及作者）能写的路径
EVIDENCE_PATHS = ["records/引注表.csv", "stations/S3/证据表.csv"]
# 任何职能、插件都不能写的路径（作者稿、运行记录、原件缓存、流程卡）
HOST_ONLY = ["records/runs/**", "sources/**", "流程卡.md", "workbench.toml", ".wb/**", "stations/S5/**"]


class WBError(Exception):
    """可预期的拒绝：授权、门、配置。"""


def now_iso() -> str:
    return _dt.datetime.now(_dt.timezone(_dt.timedelta(hours=8))).isoformat(timespec="seconds")


def sha256(data: bytes) -> str:
    return hashlib.sha256(data).hexdigest()


def _match(path: str, patterns) -> bool:
    return any(fnmatch.fnmatchcase(path, p) or (p.endswith("/**") and path.startswith(p[:-3] + "/")) for p in patterns)


# ---------------------------------------------------------------- 清单
class Manifest:
    REQUIRED = ["id", "version", "schema", "name", "kind", "stations", "reads", "writes", "side_effects"]

    def __init__(self, data: dict, path: Path):
        self.data, self.path = data, path
        miss = [k for k in self.REQUIRED if k not in data]
        if miss:
            raise WBError(f"清单 {path} 缺字段：{', '.join(miss)}")
        if data["schema"] != "workbench.plugin/1":
            raise WBError(f"清单 {path} 的 schema 应为 workbench.plugin/1")
        if not re.fullmatch(r"\d+\.\d+\.\d+", data["version"]):
            raise WBError(f"清单 {path} 的 version 须为 x.y.z")
        if data["kind"] not in ("role", "plugin"):
            raise WBError(f"清单 {path} 的 kind 只能是 role 或 plugin")
        bad = [s for s in data["stations"] if s not in STATIONS]
        if bad:
            raise WBError(f"清单 {path} 声明了不存在的站：{bad}")
        if data["side_effects"] not in ("none", "network", "writes-library"):
            raise WBError(f"清单 {path} 的 side_effects 无效")
        if data["kind"] == "plugin":
            if data.get("evidence"):
                raise WBError(f"插件 {data['id']} 不能声明 evidence = true：生成物不作证据")
            allowed = [f"stations/{s}/{data['id']}/**" for s in data["stations"]]
            for w in data["writes"]:
                if not any(w == a or w.startswith(a[:-2]) for a in allowed):
                    raise WBError(f"插件 {data['id']} 的写入 {w} 超出所在站的插件目录 {allowed}")

    id = property(lambda self: self.data["id"])
    kind = property(lambda self: self.data["kind"])
    stations = property(lambda self: self.data["stations"])
    evidence = property(lambda self: bool(self.data.get("evidence")))
    gate_questions = property(lambda self: self.data.get("gate_questions", []))

    def may_read(self, path: str) -> bool:
        return _match(path, self.data["reads"])

    def may_write(self, path: str) -> bool:
        if _match(path, HOST_ONLY):
            return False
        if path in EVIDENCE_PATHS:
            return self.evidence
        return _match(path, self.data["writes"])


# ---------------------------------------------------------------- 流程卡
_FIELD = re.compile(r"^(状态|产物|过门问题|作者判断|日期|待核|跳过理由|查询清单核准)[：:]\s*(.*)$")
_PLUGQ = re.compile(r"^- \[([\w.\-]+)\] (.+?)\s+答[：:]\s*(.*)$")


def parse_flowcard(text: str) -> dict:
    cards, cur = {}, None
    for line in text.splitlines():
        m = re.match(r"^## (S\d)\b", line)
        if m:
            cur = cards.setdefault(m.group(1), {"plugin_q": []})
            continue
        if cur is None:
            continue
        m = _FIELD.match(line.strip())
        if m:
            cur[m.group(1)] = m.group(2).strip()
            continue
        m = _PLUGQ.match(line.strip())
        if m:
            cur["plugin_q"].append({"plugin": m.group(1), "q": m.group(2), "a": m.group(3).strip()})
    return cards


def render_flowcard(title: str) -> str:
    out = [f"# 流程卡：{title}", "", "（每站的“作者判断”“日期”由作者本人填写；宿主只改“状态”。）", ""]
    for s in STATIONS:
        out += [f"## {s} {STATION_NAMES[s]}", "状态：未开始", "产物：", f"过门问题：{GATE_QUESTIONS[s]}",
                "插件门问题：", "作者判断：", "日期：", "待核：", "跳过理由：", *(["查询清单核准："] if s == "S1" else []), ""]
    return "\n".join(out)


# ---------------------------------------------------------------- 论文文件夹
class Workspace:
    def __init__(self, root):
        self.root = Path(root).resolve()
        if not (self.root / "workbench.toml").exists():
            raise WBError(f"{self.root} 不是论文工作区（缺 workbench.toml）")
        self.cfg = _toml.load(self.root / "workbench.toml")
        cand = Path(self.cfg.get("workbench", {}).get("path") or "")
        self.wb_root = cand if (cand / "wb" / "core.py").exists() else Path(__file__).resolve().parents[1]

    # -- 路径
    def rel(self, p) -> str:
        p = Path(p)
        if p.is_absolute():
            p = p.resolve().relative_to(self.root)
        s = p.as_posix()
        if s.startswith("..") or "/../" in s:
            raise WBError(f"路径越出工作区：{s}")
        return s

    def abs(self, rel: str) -> Path:
        return self.root / self.rel(rel)

    # -- 清单
    def manifests(self) -> dict:
        found = {}
        for d in ("roles", "plugins"):
            for f in sorted((self.wb_root / d).glob("**/*.toml")):
                if d == "plugins" and f.name != "plugin.toml":
                    continue
                m = Manifest(_toml.load(f), f)
                if m.id in found:
                    raise WBError(f"清单 id 重复：{m.id}")
                found[m.id] = m
        return found

    def enabled_plugins(self) -> list:
        return list(self.cfg.get("plugins", {}).get("enabled", []))

    def actor(self, actor_id: str) -> Manifest | None:
        if actor_id == "author":
            return None
        ms = self.manifests()
        if actor_id not in ms:
            raise WBError(f"未登记的职能或插件：{actor_id}")
        m = ms[actor_id]
        if m.kind == "plugin" and actor_id not in self.enabled_plugins():
            raise WBError(f"插件 {actor_id} 未启用（workbench.toml [plugins] enabled）")
        return m

    # -- 流程卡
    def flowcard(self) -> dict:
        return parse_flowcard((self.root / "流程卡.md").read_text(encoding="utf-8"))

    def set_status(self, station: str, status: str) -> None:
        if status not in STATUSES:
            raise WBError(f"状态无效：{status}")
        p = self.root / "流程卡.md"
        lines = p.read_text(encoding="utf-8").splitlines()
        cur = None
        for i, line in enumerate(lines):
            m = re.match(r"^## (S\d)\b", line)
            if m:
                cur = m.group(1)
            elif cur == station and line.startswith("状态："):
                lines[i] = f"状态：{status}"
                break
        p.write_text("\n".join(lines) + "\n", encoding="utf-8")

    def sign(self, station: str, fields: dict) -> dict:
        """作者签门：只改该站的给定字段（状态、产物、作者判断、日期、待核、跳过理由、查询清单核准）。"""
        allowed = {"状态", "产物", "作者判断", "日期", "待核", "跳过理由", "查询清单核准"}
        bad = set(fields) - allowed
        if bad:
            raise WBError(f"不能签这些字段：{bad}")
        if "状态" in fields and fields["状态"] not in STATUSES:
            raise WBError(f"状态无效：{fields['状态']}")
        p = self.root / "流程卡.md"
        lines = p.read_text(encoding="utf-8").splitlines()
        cur, done = None, set()
        for i, line in enumerate(lines):
            m = re.match(r"^## (S\d)\b", line)
            if m:
                cur = m.group(1)
                continue
            if cur == station:
                for k, v in fields.items():
                    if line.startswith(k + "："):
                        lines[i] = f"{k}：{v}"
                        done.add(k)
        if set(fields) - done:
            raise WBError(f"流程卡 {station} 缺字段行：{set(fields) - done}")
        p.write_text("\n".join(lines) + "\n", encoding="utf-8")
        return fields

    def answer_plugin(self, station: str, pid: str, idx: int, answer: str) -> None:
        """回答某站某插件的第 idx 个门问题（从 1 起）。"""
        p = self.root / "流程卡.md"
        lines = p.read_text(encoding="utf-8").splitlines()
        cur, k = None, 0
        for i, line in enumerate(lines):
            m = re.match(r"^## (S\d)\b", line)
            if m:
                cur = m.group(1)
                continue
            if cur == station and line.startswith(f"- [{pid}] "):
                k += 1
                if k == idx:
                    head = line.split(" 答：", 1)[0]
                    lines[i] = f"{head} 答：{answer}"
                    p.write_text("\n".join(lines) + "\n", encoding="utf-8")
                    return
        raise WBError(f"{station} 没有插件 {pid} 的第 {idx} 个门问题")

    def gate(self, station: str) -> dict:
        """调起 station 的职能之前检查：前一站（跳过的站往前推）是否已过门。"""
        if station not in STATIONS:
            raise WBError(f"站无效：{station}")
        k = STATIONS.index(station)
        cards = self.flowcard()
        reasons: list = []
        if cards.get(station, {}).get("状态") == "返工中":
            return {"station": station, "checked": None, "result": "pass", "reasons": ["本站返工中，允许重新调起"]}
        j = k - 1
        while j >= 0 and cards.get(STATIONS[j], {}).get("状态") == "跳过":
            c = cards[STATIONS[j]]
            if not c.get("跳过理由"):
                reasons.append(f"{STATIONS[j]} 标为跳过，但没有跳过理由")
            j -= 1
        if j < 0:
            return {"station": station, "checked": None, "result": "fail" if reasons else "pass", "reasons": reasons}
        prev = STATIONS[j]
        c = cards.get(prev)
        if c is None:
            reasons.append(f"流程卡缺 {prev} 一节")
        else:
            if c.get("状态") != "已过门":
                reasons.append(f"{prev} 状态为“{c.get('状态', '')}”，未过门")
            if not c.get("作者判断"):
                reasons.append(f"{prev} 缺作者判断")
            if not re.fullmatch(r"\d{4}-\d{2}-\d{2}", c.get("日期", "")):
                reasons.append(f"{prev} 缺日期或日期不是 YYYY-MM-DD")
            for prod in [x.strip() for x in re.split(r"[;；]", c.get("产物", "")) if x.strip()]:
                if not (self.root / prod).exists():
                    reasons.append(f"{prev} 的产物不存在：{prod}")
            for q in c.get("plugin_q", []):
                if q["plugin"] in self.enabled_plugins() and not q["a"]:
                    reasons.append(f"{prev} 的插件门问题未回答：[{q['plugin']}] {q['q']}")
            reasons += self.pending_missing(prev, station, cards)
        return {"station": station, "checked": prev, "result": "fail" if reasons else "pass", "reasons": reasons}

    # ------------------------------------------------ 待核链
    @staticmethod
    def pending_items(text: str) -> list:
        """把“待核”拆成条目：按“；”分条，去掉条目中的括注（补充说明），只比对条目本身。"""
        if not text or text.strip() in ("无", "（无）"):
            return []
        out = []
        for x in re.split(r"[；;]", text):
            core = re.sub(r"（[^（）]*）|\([^()]*\)", "", x).strip()
            if core and not re.match(r"^(已核|已解决)[:：]", core):
                out.append(core)
        return out

    def pending_missing(self, prev: str, station: str, cards: dict | None = None) -> list:
        """prev 的每条待核须在 station 的待核中出现，或在其中写明“已核：……”“已解决：……”。"""
        cards = cards or self.flowcard()
        nxt = cards.get(station, {}).get("待核", "")
        have = set(self.pending_items(nxt))
        done = " ".join(re.findall(r"(?:已核|已解决)[:：]([^；;]+)", nxt))
        return [f"{prev} 有待核“{it}”，须抄入 {station} 的待核（或写明“已核：{it}”）"
                for it in self.pending_items(cards.get(prev, {}).get("待核", "")) if it not in have and it not in done]

    def pending_chain(self) -> list:
        """全链复查：已过门（或返工中）的各站，前一站的待核是否都抄下来了。门只在过门那一刻检查，事后改写待核要靠这里发现。"""
        cards, errs = self.flowcard(), []
        live = [s for s in STATIONS if cards.get(s, {}).get("状态") not in (None, "", "未开始", "跳过")]
        for a, b in zip(live, live[1:]):
            errs += ["待核链：" + e for e in self.pending_missing(a, b, cards)]
        return errs

    # -- 插件启停（改 workbench.toml 一行，门问题并入流程卡）
    def set_plugin(self, pid: str, enable: bool) -> dict:
        ms = self.manifests()
        if pid not in ms or ms[pid].kind != "plugin":
            raise WBError(f"没有这个插件：{pid}")
        m = ms[pid]
        en = self.enabled_plugins()
        if enable and pid not in en:
            en.append(pid)
        if not enable and pid in en:
            en.remove(pid)
        cfgp = self.root / "workbench.toml"
        txt = cfgp.read_text(encoding="utf-8")
        line = "enabled = [" + ", ".join(json.dumps(x, ensure_ascii=False) for x in en) + "]"
        txt2 = re.sub(r"(?m)^enabled = \[.*\]$", line, txt)
        cfgp.write_text(txt2, encoding="utf-8")
        self.cfg = _toml.load(cfgp)
        fc = self.root / "流程卡.md"
        lines = fc.read_text(encoding="utf-8").splitlines()
        removed = []
        out, cur = [], None
        for line in lines:
            mm = re.match(r"^## (S\d)\b", line)
            if mm:
                cur = mm.group(1)
            if line.startswith(f"- [{pid}] "):
                removed.append(line)
                continue
            out.append(line)
            if enable and cur in m.stations and line.startswith("插件门问题："):
                for q in m.gate_questions:
                    out.append(f"- [{pid}] {q} 答：")
        fc.write_text("\n".join(out) + "\n", encoding="utf-8")
        return {"plugin": pid, "enabled": enable, "stations": m.stations,
                "gate_questions_added": m.gate_questions if enable else [], "gate_lines_removed": removed}

    # -- 配置检查
    def check_config(self) -> list:
        errs = []
        roles = self.cfg.get("models", {}).get("roles", {})
        cons = self.cfg.get("constraints", {})
        waivers = cons.get("waivers", [])
        for reviewer in [r for r in roles if r.startswith("wb-review")]:
            for other in cons.get("review_differs_from", []):
                if other in roles and roles[other] == roles[reviewer]:
                    w = [x for x in waivers if x.get("role") == reviewer and x.get("same_as") == other]
                    if w and w[0].get("reason") and w[0].get("date"):
                        continue
                    errs.append(f"审稿职能 {reviewer} 与 {other} 用同一模型 {roles[reviewer]}；须换模型，或在 [[constraints.waivers]] 写明理由与日期")
        for pid in self.enabled_plugins():
            try:
                self.actor(pid)
            except WBError as e:
                errs.append(str(e))
        provs = self.cfg.get("providers", {})
        for r, spec in roles.items():
            prov = spec.split(":", 1)[0]
            if prov not in provs:
                errs.append(f"职能 {r} 的模型提供方 {prov} 未在 [providers] 登记")
        return errs


# ---------------------------------------------------------------- 修订库
class RevStore:
    def __init__(self, ws: Workspace):
        self.ws = ws
        self.base = ws.root / ".wb" / "revs"

    def revs(self, rel: str) -> list:
        d = self.base / rel
        return sorted(d.iterdir()) if d.exists() else []

    def put(self, rel: str, data: bytes) -> str:
        rel = self.ws.rel(rel)
        n = len(self.revs(rel)) + 1
        h = sha256(data)
        d = self.base / rel
        d.mkdir(parents=True, exist_ok=True)
        f = d / f"{n:04d}_{h[:12]}"
        f.write_bytes(data)
        os.chmod(f, stat.S_IRUSR | stat.S_IRGRP | stat.S_IROTH)
        live = self.ws.root / rel
        live.parent.mkdir(parents=True, exist_ok=True)
        if live.exists():
            os.chmod(live, stat.S_IRUSR | stat.S_IWUSR | stat.S_IRGRP | stat.S_IROTH)
        live.write_bytes(data)
        return f"wb://{rel}?rev={n}"

    def get(self, addr: str) -> bytes:
        m = re.fullmatch(r"wb://(.+)\?rev=(\d+)", addr)
        if not m:
            raise WBError(f"地址无效：{addr}")
        revs = self.revs(m.group(1))
        n = int(m.group(2))
        if not 1 <= n <= len(revs):
            raise WBError(f"没有这个修订：{addr}")
        return revs[n - 1].read_bytes()

    def addr_of_live(self, rel: str) -> str | None:
        revs = self.revs(rel)
        return f"wb://{rel}?rev={len(revs)}" if revs else None


# ---------------------------------------------------------------- 运行记录（只追加，哈希链）
class RunLog:
    def __init__(self, ws: Workspace):
        self.ws = ws
        self.dir = ws.root / "records" / "runs"
        self.dir.mkdir(parents=True, exist_ok=True)

    def files(self) -> list:
        return sorted(p for p in self.dir.glob("[0-9]" * 6 + "_*.json"))

    def append(self, rec: dict, attachments: dict | None = None) -> dict:
        import fcntl
        with open(self.dir / ".lock", "a") as lk:  # 多个进程同时追加时串行化，序号与哈希链不撞
            fcntl.flock(lk, fcntl.LOCK_EX)
            try:
                return self._append(rec, attachments)
            finally:
                fcntl.flock(lk, fcntl.LOCK_UN)

    def _append(self, rec: dict, attachments: dict | None = None) -> dict:
        fs = self.files()
        seq = len(fs) + 1
        prev = sha256(fs[-1].read_bytes()) if fs else None
        rec = {"schema": "workbench.run/1", "seq": seq, "prev_sha256": prev, "time": now_iso(), **rec}
        stem = f"{seq:06d}_{rec['time'][:19].replace('-', '').replace(':', '')}_{rec.get('station') or 'NA'}_{rec.get('actor', {}).get('id', 'host')}"
        for name, content in (attachments or {}).items():
            ap = self.dir / f"{seq:06d}.{name}"
            ap.write_text(content if isinstance(content, str) else json.dumps(content, ensure_ascii=False, indent=1), encoding="utf-8")
            os.chmod(ap, 0o444)
            rec.setdefault("attachments", {})[name] = ap.relative_to(self.ws.root).as_posix()
        p = self.dir / (stem + ".json")
        p.write_text(json.dumps(rec, ensure_ascii=False, indent=1), encoding="utf-8")
        os.chmod(p, 0o444)
        return rec

    def records(self) -> list:
        return [json.loads(p.read_text(encoding="utf-8")) for p in self.files()]

    def verify(self) -> list:
        errs, prev = [], None
        for i, p in enumerate(self.files(), 1):
            if not p.name.startswith(f"{i:06d}_"):
                errs.append(f"运行记录缺号或乱序：期望 {i:06d}，见 {p.name}")
            r = json.loads(p.read_text(encoding="utf-8"))
            if r.get("seq") != i:
                errs.append(f"{p.name} 的 seq 不符")
            if r.get("prev_sha256") != prev:
                errs.append(f"{p.name} 的哈希链断开（前一份记录被改动或删除）")
            for a in (r.get("attachments") or {}).values():
                if not (self.ws.root / a).exists():
                    errs.append(f"{p.name} 的附件缺失：{a}")
            prev = sha256(p.read_bytes())
        return errs
