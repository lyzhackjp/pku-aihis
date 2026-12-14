"""其他工具适配：帝国议会会议录（待 A14-07 核）、citecheck 命令行、法令（待读 e-Gov API 说明）。"""
from __future__ import annotations

import json
import os
import subprocess
import time
import urllib.request
from pathlib import Path

from ..core import WBError, sha256

TEIKOKU_TXT = "https://teikokugikai-i.ndl.go.jp/simple/txt/{issue}"


def teikoku_get_issue_text(host, issue_id: str, query_id: str = "manual") -> str:
    """按会议号取帝国议会会议录的文本页（检索系统简易版的 txt 页）。

    A14-07（是否提供检索 API、自动取得是否合规）核过之前，workbench.toml 须显式写
    [tools.teikoku] enabled = true 才能调用；每次一份运行记录，间隔同国会会议录。"""
    cfg = host.ws.cfg.get("tools", {}).get("teikoku", {})
    if not cfg.get("enabled"):
        raise WBError("帝国议会会议录的自动取得未启用（待核 A14-07；教师确认后在 workbench.toml 打开）")
    if not issue_id.isalnum():
        raise WBError("会议号无效")
    url = TEIKOKU_TXT.format(issue=issue_id)
    time.sleep(float(cfg.get("min_interval_s", 3.0)))
    req = urllib.request.Request(url, headers={"User-Agent": "pku-aihis-workbench/0.1 (course demo; low rate)"})
    with urllib.request.urlopen(req, timeout=60) as r:
        body, status = r.read(), r.status
    rel = f"sources/teikoku/{issue_id}.html"
    f = host.ws.root / rel
    f.parent.mkdir(parents=True, exist_ok=True)
    if f.exists():
        os.chmod(f, 0o644)
    f.write_bytes(body)
    os.chmod(f, 0o444)
    host._record(station="S1", actor={"kind": "tool", "id": "teikoku"}, action="tool:teikoku.get_issue_text",
                 nature="实际运行", query_id=query_id, request={"url": url}, http_status=status,
                 outputs=[{"addr": f"wb://{rel}", "sha256": sha256(body)}], side_effects=["network"],
                 network=[{"host": "teikokugikai-i.ndl.go.jp", "requests": 1}], result="ok" if status == 200 else "error")
    return rel


def citecheck_run(host, paper_docx: str, sources_dir: str, run_label: str, only: str = "", online: bool = False) -> dict:
    """调用 citecheck 命令行原型；不改 citecheck，记下其提交号。不用 --judge-model（只接本机 Ollama）。"""
    cfg = host.ws.cfg.get("tools", {}).get("citecheck", {})
    exe = cfg.get("command")
    repo = cfg.get("repo")
    if not exe or not Path(exe).exists():
        raise WBError("citecheck 未安装或 workbench.toml [tools.citecheck] command 未填")
    out = f"stations/S7/citecheck/{run_label}"
    args = [exe, str(host.ws.abs(paper_docx)), "--sources", str(host.ws.abs(sources_dir)),
            "--out", str(host.ws.abs(out)), "--cache", str(host.ws.root / ".wb" / "citecheck-cache")]
    if only:
        args += ["--only", only]
    if online:
        args += ["--online", "--yes"]
    commit = subprocess.run(["git", "-C", repo, "rev-parse", "--short=12", "HEAD"], capture_output=True, text=True).stdout.strip() if repo else None
    t0 = time.time()
    p = subprocess.run(args, capture_output=True, text=True, cwd=host.ws.root / ".wb")
    host._record(station="S7", actor={"kind": "tool", "id": "citecheck"}, action="tool:citecheck", nature="实际运行",
                 tool={"name": "citecheck", "commit": commit, "args": [a if not a.startswith(str(host.ws.root)) else os.path.relpath(a, host.ws.root) for a in args[1:]]},
                 outputs=[{"addr": f"wb://{out}/"}], exit_code=p.returncode, seconds=round(time.time() - t0, 1),
                 side_effects=["network"] if online else [], result="ok" if p.returncode == 0 else "error",
                 attachments={"stderr.txt": p.stderr[-8000:]})
    return {"exit_code": p.returncode, "out": out, "commit": commit}
