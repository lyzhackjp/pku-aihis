"""TOML 读取。Python 3.11+ 用标准库 tomllib；3.10 用下面的最小解析器。

最小解析器只支持本工作台用到的子集：注释、[表]、[[表数组]]、裸键与带引号的键、
点号键、字符串（基本与字面）、整数、浮点、布尔、数组（可跨行）、内联表。
"""
from __future__ import annotations

try:  # pragma: no cover - depends on interpreter
    import tomllib as _tomllib  # type: ignore

    def loads(text: str) -> dict:
        return _tomllib.loads(text)
except ModuleNotFoundError:  # Python 3.10
    _tomllib = None

    class _P:
        def __init__(self, s: str):
            self.s, self.i = s, 0

        def ws(self, nl: bool = False) -> None:
            while self.i < len(self.s):
                c = self.s[self.i]
                if c in " \t\r" or (nl and c == "\n"):
                    self.i += 1
                elif c == "#":
                    while self.i < len(self.s) and self.s[self.i] != "\n":
                        self.i += 1
                else:
                    break

        def key(self) -> list:
            parts = []
            while True:
                self.ws()
                c = self.s[self.i]
                if c in "\"'":
                    parts.append(self.string())
                else:
                    j = self.i
                    while self.i < len(self.s) and (self.s[self.i].isalnum() or self.s[self.i] in "_-"):
                        self.i += 1
                    if j == self.i:
                        raise ValueError(f"TOML: 键无效，位置 {self.i}")
                    parts.append(self.s[j:self.i])
                self.ws()
                if self.i < len(self.s) and self.s[self.i] == ".":
                    self.i += 1
                    continue
                return parts

        def string(self) -> str:
            q = self.s[self.i]
            if self.s.startswith(q * 3, self.i):
                end = self.s.index(q * 3, self.i + 3)
                raw = self.s[self.i + 3:end]
                self.i = end + 3
                if raw.startswith("\n"):
                    raw = raw[1:]
                return raw if q == "'" else raw.encode("raw_unicode_escape").decode("unicode_escape")
            self.i += 1
            out = []
            while True:
                c = self.s[self.i]
                if c == q:
                    self.i += 1
                    return "".join(out)
                if c == "\\" and q == '"':
                    n = self.s[self.i + 1]
                    m = {"n": "\n", "t": "\t", '"': '"', "\\": "\\", "r": "\r"}
                    if n in m:
                        out.append(m[n]); self.i += 2; continue
                    if n == "u":
                        out.append(chr(int(self.s[self.i + 2:self.i + 6], 16))); self.i += 6; continue
                    raise ValueError("TOML: 不支持的转义")
                out.append(c)
                self.i += 1

        def value(self):
            self.ws()
            c = self.s[self.i]
            if c in "\"'":
                return self.string()
            if c == "[":
                self.i += 1
                arr = []
                while True:
                    self.ws(nl=True)
                    if self.s[self.i] == "]":
                        self.i += 1
                        return arr
                    arr.append(self.value())
                    self.ws(nl=True)
                    if self.s[self.i] == ",":
                        self.i += 1
            if c == "{":
                self.i += 1
                tbl: dict = {}
                while True:
                    self.ws()
                    if self.s[self.i] == "}":
                        self.i += 1
                        return tbl
                    k = self.key()
                    if self.s[self.i] != "=":
                        raise ValueError("TOML: 内联表缺 =")
                    self.i += 1
                    _set(tbl, k, self.value())
                    self.ws()
                    if self.s[self.i] == ",":
                        self.i += 1
            j = self.i
            while self.i < len(self.s) and self.s[self.i] not in ",]}\n#":
                self.i += 1
            tok = self.s[j:self.i].strip()
            if tok == "true":
                return True
            if tok == "false":
                return False
            try:
                return int(tok.replace("_", ""))
            except ValueError:
                return float(tok)

    def _set(d: dict, keys: list, v) -> None:
        for k in keys[:-1]:
            d = d.setdefault(k, {})
        if keys[-1] in d:
            raise ValueError(f"TOML: 重复的键 {'.'.join(keys)}")
        d[keys[-1]] = v

    def loads(text: str) -> dict:
        p = _P(text)
        root: dict = {}
        cur = root
        while True:
            p.ws(nl=True)
            if p.i >= len(p.s):
                return root
            if p.s.startswith("[[", p.i):
                p.i += 2
                k = p.key()
                p.i += 2
                d = root
                for part in k[:-1]:
                    d = d.setdefault(part, {})
                lst = d.setdefault(k[-1], [])
                cur = {}
                lst.append(cur)
            elif p.s[p.i] == "[":
                p.i += 1
                k = p.key()
                p.i += 1
                cur = root
                for part in k:
                    cur = cur.setdefault(part, {})
            else:
                k = p.key()
                if p.s[p.i] != "=":
                    raise ValueError(f"TOML: 缺 =，位置 {p.i}")
                p.i += 1
                _set(cur, k, p.value())


def load(path) -> dict:
    with open(path, encoding="utf-8") as f:
        return loads(f.read())
