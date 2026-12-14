#!/usr/bin/env python3
"""受限内容拦截（week14 与 workbench 共用）。构建与推送前运行；命中即非零退出。

检查表放在仓库之外，目录由环境变量 PKU_AIHIS_RESTRICTED 给出：
  keywords.txt      每行一个拦截词（个人信息、与本周无关材料的名称等）；仓库里不出现这些词
  keywords_lishi.txt  教师提供的未刊投稿关键词（必须存在且非空，否则拒绝放行）
  fingerprints.txt  受限文稿的 13 字滑窗指纹（sha256 前 16 位，每行一个；make_fingerprints.py 生成）
  allow.txt         公开来源（会议录、法令）的同样指纹；命中这些窗口的不算受限
内置规则：Key 模式、本机路径。只报文件、行号与规则名，不打印命中的原文。
用法：check_restricted.py <文件或目录>…   或   check_restricted.py --git-staged <仓库>
"""
import hashlib
import os
import re
import subprocess
import sys
from pathlib import Path

W = 13
TEXT_EXT = {".md", ".txt", ".json", ".js", ".mjs", ".ts", ".tsx", ".html", ".css", ".csv", ".toml", ".py", ".yml", ".yaml", ".typ", ".svg", ".xml", ".jsonl"}
BUILTIN = [
    ("Key 模式", re.compile(r"\bsk-[A-Za-z0-9]{20,}|Bearer\s+[A-Za-z0-9._\-]{20,}|\"(api_?key|apiKey)\"\s*:\s*\"[^\"]{8,}\"")),
    ("本机路径", re.compile(r"/Users/[^/\s]+/|/sessions/[^/\s]+/mnt/|file:///")),
]


def norm(t: str) -> str:
    return re.sub(r"\s+", "", t)


CJK = re.compile(r"[\u3040-\u30ff\u3400-\u9fff]")


def windows(t: str, cjk_only: bool = False):
    """13 字滑窗指纹。比对时只取含汉字或假名的窗口：受限文稿是中日文正文，纯 ASCII 的网址、代码不比对（避免公开网址误报）。"""
    t = norm(t)
    for i in range(0, max(0, len(t) - W + 1)):
        w = t[i:i + W]
        if cjk_only and not CJK.search(w):
            continue
        yield hashlib.sha256(w.encode("utf-8")).hexdigest()[:16]


def load(d: Path):
    def lines(n):
        p = d / n
        return [l.strip() for l in p.read_text(encoding="utf-8").splitlines() if l.strip() and not l.startswith("#")] if p.exists() else []
    if not lines("keywords_lishi.txt"):
        raise SystemExit("检查表缺 keywords_lishi.txt 或为空：须先登记未刊投稿的关键词（向教师要），拒绝放行")
    return lines("keywords.txt") + lines("keywords_lishi.txt"), set(lines("fingerprints.txt")), set(lines("allow.txt"))


def scan_text(name: str, text: str, kws, fps, allow) -> list:
    hits = []
    for i, line in enumerate(text.splitlines(), 1):
        for rule, rx in BUILTIN:
            if rx.search(line):
                hits.append(f"{name}:{i}：{rule}")
        for j, k in enumerate(kws):
            if k and k in line:
                hits.append(f"{name}:{i}：拦截词 #{j + 1}")
    if fps:
        bad = {h for h in windows(text, cjk_only=True) if h in fps and h not in allow}
        if len(bad) >= 2:
            hits.append(f"{name}：与受限文稿重合的 13 字片段 {len(bad)} 处")
    return hits


def files_from(args):
    if args and args[0] == "--git-staged":
        repo = Path(args[1])
        out = subprocess.run(["git", "-C", str(repo), "diff", "--cached", "--name-only", "--diff-filter=ACMR"], capture_output=True, text=True, check=True).stdout
        for n in out.splitlines():
            blob = subprocess.run(["git", "-C", str(repo), "show", f":{n}"], capture_output=True).stdout
            yield n, blob
        return
    for a in args:
        p = Path(a)
        for f in ([p] if p.is_file() else sorted(x for x in p.rglob("*") if x.is_file() and ".git" not in x.parts and "node_modules" not in x.parts)):
            yield str(f), f.read_bytes()


def main(argv):
    d = os.environ.get("PKU_AIHIS_RESTRICTED")
    if not d or not Path(d).is_dir():
        print("未设置 PKU_AIHIS_RESTRICTED（仓库外的检查表目录），拒绝放行", file=sys.stderr)
        return 3
    kws, fps, allow = load(Path(d))
    if not kws:
        print("检查表 keywords.txt 为空，拒绝放行（须先登记未刊稿关键词）", file=sys.stderr)
        return 3
    hits, n = [], 0
    for name, blob in files_from(argv):
        if Path(name).suffix.lower() in {".docx", ".doc", ".pdf"}:
            hits.append(f"{name}：二进制文稿不应进入仓库")
            continue
        if Path(name).suffix.lower() not in TEXT_EXT and not name.endswith("LICENSE"):
            continue
        if Path(name).name == "check_restricted.py":  # 规则本身含示例模式
            continue
        n += 1
        hits += scan_text(name, blob.decode("utf-8", "ignore"), kws, fps, allow)
    print("\n".join(hits) if hits else f"受限内容检查通过：{n} 个文本文件；拦截词 {len(kws)} 条，指纹 {len(fps)} 条")
    return 1 if hits else 0


if __name__ == "__main__":
    sys.exit(main(sys.argv[1:]))
