#!/usr/bin/env python3
"""workbench 分支的洁净检查：只许工作台本身，不许课程网页、课程材料与运行记录。"""
import subprocess
import sys
from pathlib import Path

ALLOWED_TOP = {"README.md", "AGENTS.md", "开发进度.md", "LICENSE", ".gitignore", ".agents", "roles", "plugins", "wb", "hosts", "templates", "schemas", "tests", "scripts"}
FORBIDDEN_PARTS = {"records", "sources", "stations", "package", "apps", "docs", "第十四周", "论文工作区"}
FORBIDDEN_SUFFIX = {".docx", ".doc", ".pdf", ".xlsx", ".png", ".jpg"}


def main(repo):
    # -z：文件名不加引号、不转义（非 ASCII 文件名如“需求卡.md”否则会被写成带引号的八进制，2026-12-16 修）
    names = [n for n in subprocess.run(["git", "-C", repo, "ls-files", "-z", "--cached", "--others", "--exclude-standard"], capture_output=True, text=True, check=True).stdout.split("\0") if n]
    errs = []
    for n in names:
        parts = Path(n).parts
        if parts[0] not in ALLOWED_TOP:
            errs.append(f"根目录不允许：{n}")
        if FORBIDDEN_PARTS & set(parts[1:-1]) and not n.startswith("hosts/templates/"):
            errs.append(f"疑似课程材料或运行记录：{n}")
        if Path(n).suffix.lower() in FORBIDDEN_SUFFIX:
            errs.append(f"不允许的文件类型：{n}")
        if parts[0] == "tests" and n.endswith(".py"):
            if "教学构造" not in (Path(repo) / n).read_text(encoding="utf-8"):
                errs.append(f"测试夹具未标“教学构造”：{n}")
    print("\n".join(errs) or f"workbench 洁净检查通过：{len(names)} 个文件")
    return 1 if errs else 0


if __name__ == "__main__":
    sys.exit(main(sys.argv[1] if len(sys.argv) > 1 else "."))
