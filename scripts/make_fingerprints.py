#!/usr/bin/env python3
"""为受限文稿生成 13 字滑窗指纹（只存哈希），写入仓库外的检查表目录。

用法：make_fingerprints.py <输出 fingerprints.txt 或 allow.txt> <文件>…（.docx、.txt、.md、.json）
"""
import json
import re
import sys
import zipfile
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parent))
from check_restricted import windows  # noqa: E402


def text_of(p: Path) -> str:
    if p.suffix.lower() == ".docx":
        z = zipfile.ZipFile(p)
        parts = [n for n in z.namelist() if re.match(r"word/(document|footnotes|endnotes)\.xml", n)]
        return "\n".join("".join(re.findall(r"<w:t[^>]*>([^<]*)</w:t>", z.read(n).decode("utf-8"))) for n in parts)
    if p.suffix.lower() == ".json":
        d = json.loads(p.read_text(encoding="utf-8"))
        rows = d if isinstance(d, list) else d.get("speechRecord", [])
        return "\n".join(r.get("speech", "") for r in rows)
    return p.read_text(encoding="utf-8")


def main(argv):
    out = Path(argv[0])
    hs = set(out.read_text().split()) if out.exists() else set()
    for a in argv[1:]:
        hs |= set(windows(text_of(Path(a))))
    out.write_text("\n".join(sorted(hs)) + "\n")
    print(f"{out.name}：{len(hs)} 条指纹")


if __name__ == "__main__":
    main(sys.argv[1:])
