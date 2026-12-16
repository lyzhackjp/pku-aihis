"""语料抽象：插件不认识“会议录”“发言者”这些具体名目，只认识一份记录表和一组字段映射。

workbench.toml 中写：
    [corpus]
    path = "stations/S1/发言表.json"   # JSON 数组，或 {"records": [...]}；也可以是 CSV
    id = "speechID"                    # 每条记录的唯一编号
    text = "speech"                    # 正文
    date = "date"                      # 日期（YYYY 或 YYYY-MM-DD）
    who = "speaker"                    # 说话人或作者
    role = "speakerPosition"           # 身份、职务（可空）
    url = "speechURL"                  # 原文地址（可空）
    lang = "ja"                        # zh / ja / en：决定切句、n 元组与规范化表
    normalize = "ja-kyujitai"          # 可空：plugins/_shared/normalize/<名>.json 中的异体字对照
换一个研究（地方志、报刊、书信集……）只需改这一节，插件不用改。
"""
from __future__ import annotations

import csv
import io
import json
import re
from pathlib import Path

DEFAULT = {"id": "id", "text": "text", "date": "date", "who": "who", "role": "role", "url": "url", "lang": "zh", "normalize": ""}
SENT = {"zh": r"(?<=[。！？；])", "ja": r"(?<=[。！？])", "en": r"(?<=[.!?;])\s+"}


def spec(ws) -> dict:
    c = {**DEFAULT, **ws.cfg.get("corpus", {})}
    if not c.get("path"):
        raise ValueError("workbench.toml 缺 [corpus] path：插件不知道语料在哪里")
    return c


def load(host, actor: str, station: str) -> tuple:
    """经宿主读取语料（记入运行记录），返回 (统一字段的记录列表, 地址, 规格)。"""
    c = spec(host.ws)
    raw, addr = host.read(actor, c["path"], station=station)
    if c["path"].endswith(".csv"):
        rows = list(csv.DictReader(io.StringIO(raw.decode("utf-8-sig"))))
    else:
        d = json.loads(raw.decode("utf-8"))
        rows = d.get("records", d) if isinstance(d, dict) else d
    out = [{k: (r.get(c[k]) or "") for k in ("id", "text", "date", "who", "role", "url")} for r in rows]
    return out, addr, c


def normalizer(name: str, root: Path):
    if not name:
        return lambda s: s
    table = json.loads((root / "plugins" / "_shared" / "normalize" / f"{name}.json").read_text(encoding="utf-8"))["map"]
    tr = str.maketrans(table)
    return lambda s: (s or "").translate(tr)


def sentences(text: str, lang: str) -> list:
    t = re.sub(r"\s+", " " if lang == "en" else "", text or "")
    return [s.strip() for s in re.split(SENT.get(lang, SENT["zh"]), t) if s.strip()]


def ngrams(s: str, n: int, lang: str) -> set:
    if lang == "en":
        w = re.findall(r"[a-z0-9']+", s.lower())
        return {" ".join(w[i:i + n]) for i in range(max(0, len(w) - n + 1))}
    s = re.sub(r"[\s、，。・「」『』（）()　]", "", s)
    return {s[i:i + n] for i in range(max(0, len(s) - n + 1))}
