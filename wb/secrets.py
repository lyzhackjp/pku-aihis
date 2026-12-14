"""模型 Key：只在运行时进入本进程的环境变量。

来源依次为：已有环境变量；教师用 scripts/set_keys.sh 写下的会话密钥文件（路径由 WB_SECRETS_FILE 给出，
权限 600，带到期时间，过期即拒绝读取并提示重新设置）。宿主从不把 Key 写进代码、日志、运行记录与导出；
写任何文件前都经 redact()。
"""
from __future__ import annotations

import datetime as _dt
import os
import stat
from pathlib import Path

_LOADED: list = []


def _secrets_file() -> Path | None:
    p = os.environ.get("WB_SECRETS_FILE")
    return Path(p) if p else None


def load(names) -> dict:
    """返回 {变量名: 是否可用}；不返回 Key 本身。"""
    status = {}
    f = _secrets_file()
    entries = {}
    if f and f.exists():
        mode = f.stat().st_mode
        if mode & (stat.S_IRWXG | stat.S_IRWXO):
            raise PermissionError(f"密钥文件 {f} 的权限应为 600")
        for line in f.read_text(encoding="utf-8").splitlines():
            if "=" in line and not line.lstrip().startswith("#"):
                k, v = line.split("=", 1)
                entries[k.strip()] = v.strip()
        exp = entries.pop("WB_EXPIRES", "")
        if exp and _dt.datetime.fromisoformat(exp) < _dt.datetime.now(_dt.datetime.fromisoformat(exp).tzinfo):
            raise PermissionError(f"密钥文件已于 {exp} 到期，请重新运行设置脚本")
    for n in names:
        if not os.environ.get(n) and entries.get(n):
            os.environ[n] = entries[n]
        if os.environ.get(n):
            _LOADED.append(os.environ[n])
        status[n] = bool(os.environ.get(n))
    return status


def redact(text: str) -> str:
    for k in set(_LOADED):
        if k and len(k) >= 8:
            text = text.replace(k, "[REDACTED]")
    return text


def loaded_values() -> list:
    return [k for k in set(_LOADED) if k]
