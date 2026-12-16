"""既有研究的检索（第三讲“学术检索”）：NDL 检索 OpenSearch、J-STAGE WebAPI、CiNii Research OpenSearch。

与会议录检索同一套规矩：查询清单经作者核准才能执行；原始响应存 sources/literature/<系统>/<查询号>/ 并设只读；
每次请求记一份运行记录；限速（NDL 每次至少 10 秒，其余至少 3 秒）；只取命中数与前若干条，不宣称找全。
知网（CNKI）没有开放接口：中文文献由作者导出题录后登记，不在本工具内检索。
"""
from __future__ import annotations

import json
import os
import re
import time
import urllib.error
import urllib.parse
import urllib.request
import xml.etree.ElementTree as ET

from ..core import WBError, now_iso, sha256

SYSTEMS = {
    "ndl": {"host": "ndlsearch.ndl.go.jp", "url": "https://ndlsearch.ndl.go.jp/api/opensearch", "interval": 10.0, "ext": "xml"},
    "jstage": {"host": "api.jstage.jst.go.jp", "url": "https://api.jstage.jst.go.jp/searchapi/do", "interval": 3.0, "ext": "xml"},
    "cinii": {"host": "cir.nii.ac.jp", "url": "https://cir.nii.ac.jp/opensearch/all", "interval": 3.0, "ext": "json"},
}
PLAN = "stations/S1/文献查询清单.json"
APPROVAL = "stations/S1/文献查询清单_核准.md"


def load_plan(host) -> dict:
    root = host.ws.root
    if not (root / PLAN).exists():
        raise WBError(f"缺少 {PLAN}")
    if not (root / APPROVAL).exists() or "核准" not in (root / APPROVAL).read_text(encoding="utf-8"):
        raise WBError(f"文献查询清单未经作者核准（{APPROVAL}）")
    plan = json.loads((root / PLAN).read_text(encoding="utf-8"))
    for q in plan["queries"]:
        for s in q["systems"]:
            if s not in SYSTEMS:
                raise WBError(f"{q['id']}：未知系统 {s}")
    return plan


def build_url(system: str, keywords: str, start: int, count: int) -> str:
    base = SYSTEMS[system]["url"]
    if system == "ndl":
        p = {"any": keywords, "cnt": count, "idx": start}
    elif system == "jstage":
        p = {"service": 3, "text": keywords, "count": count, "start": start}
    else:
        p = {"q": keywords, "count": count, "start": start, "format": "json"}
    return base + "?" + urllib.parse.urlencode(p)


def _http_get(url: str) -> tuple:
    req = urllib.request.Request(url, headers={"User-Agent": "pku-aihis-workbench/0.1 (course demo; low rate)"})
    try:
        with urllib.request.urlopen(req, timeout=60) as r:
            return r.status, r.read()
    except urllib.error.HTTPError as e:
        return e.code, e.read()


class Client:
    def __init__(self, host, fetch=None, interval_scale: float = 1.0):
        self.host, self._fetch, self.scale = host, fetch or _http_get, interval_scale
        self.state = host.ws.root / ".wb" / "literature_state.json"

    def _throttle(self, system: str) -> None:
        st = json.loads(self.state.read_text()) if self.state.exists() else {}
        wait = st.get(system, 0) + SYSTEMS[system]["interval"] * self.scale - time.time()
        if wait > 0:
            time.sleep(wait)
        st[system] = time.time()
        self.state.parent.mkdir(parents=True, exist_ok=True)
        self.state.write_text(json.dumps(st))

    def request(self, qid: str, system: str, keywords: str, start: int = 1, count: int = 20) -> tuple:
        url = build_url(system, keywords, start, count)
        status, body, err = None, b"", None
        for wait in (0, 15, 45):  # 429 或断线后等待重试
            if wait:
                time.sleep(wait * self.scale)
            self._throttle(system)
            try:
                status, body = self._fetch(url); err = None
                if status == 429:
                    err = "HTTP 429（请求过频）"; continue
                break
            except OSError as e:
                err = f"{type(e).__name__}: {e}"
        rel = f"sources/literature/{system}/{qid}/p{start:04}.{SYSTEMS[system]['ext']}"
        n = 1
        while (self.host.ws.root / rel).exists():
            n += 1; rel = re.sub(r"(_r\d+)?\.(xml|json)$", f"_r{n}.\\2", rel)
        ok = not err and status == 200
        if ok:
            f = self.host.ws.root / rel
            f.parent.mkdir(parents=True, exist_ok=True); f.write_bytes(body); os.chmod(f, 0o444)
        recs = parse(system, body) if ok else {"total": None, "items": []}
        self.host._record(station="S1", actor={"kind": "tool", "id": f"lit.{system}"}, action=f"tool:lit.{system}", nature="实际运行",
                          query_id=qid, request={"url": url}, http_status=status, error=err,
                          outputs=[{"addr": f"wb://{rel}", "sha256": sha256(body)}] if ok else [],
                          counts={"total": recs["total"], "returned": len(recs["items"])}, side_effects=["network"],
                          network=[{"host": SYSTEMS[system]["host"], "requests": 1}], result="ok" if ok else "error")
        return recs, (rel if ok else None), err

    def run(self, q: dict) -> list:
        out = []
        for s in q["systems"]:
            for page in range(q.get("pages", 1)):
                start = 1 + page * q.get("count", 20) if s != "ndl" else page * q.get("count", 20) + 1
                recs, rel, err = self.request(q["id"], s, q["keywords"], start, q.get("count", 20))
                out.append({"query": q["id"], "system": s, "keywords": q["keywords"], "start": start, "total": recs["total"],
                            "returned": len(recs["items"]), "file": rel, "error": err})
                if err or len(recs["items"]) < q.get("count", 20):
                    break
        return out


# ------------------------------------------------------------------ 解析（统一为同一种题录）
NS = {"dc": "http://purl.org/dc/elements/1.1/", "dcndl": "http://ndl.go.jp/dcndl/terms/", "a": "http://www.w3.org/2005/Atom",
      "prism": "http://prismstandard.org/namespaces/basic/2.0/", "os": "http://a9.com/-/spec/opensearch/1.1/",
      "os1": "http://a9.com/-/spec/opensearchrss/1.0/", "dcterms": "http://purl.org/dc/terms/"}


def _t(e):
    return (e.text or "").strip() if e is not None else ""


def parse(system: str, body: bytes) -> dict:
    if system == "cinii":
        d = json.loads(body.decode("utf-8"))
        items = []
        for it in d.get("items", []):
            ids = it.get("dc:identifier") or []
            doi = next((x.get("@value") for x in ids if isinstance(x, dict) and "DOI" in x.get("@type", "")), "")
            items.append({"system": "cinii", "id": it.get("@id"), "title": it.get("title", ""), "authors": it.get("dc:creator") or [],
                          "year": (it.get("prism:publicationDate") or it.get("dc:date") or "")[:4], "source": it.get("prism:publicationName", ""),
                          "type": it.get("dc:type", ""), "doi": doi, "url": (it.get("link") or {}).get("@id", "")})
        return {"total": d.get("opensearch:totalResults"), "items": items}
    root = ET.fromstring(body)
    if system == "jstage":
        items = []
        for e in root.findall("a:entry", NS):
            ja = e.find("a:article_title/a:ja", NS); en = e.find("a:article_title/a:en", NS)
            names = [_t(n) for n in e.findall("a:author/a:ja/a:name", NS)] or [_t(n) for n in e.findall("a:author/a:en/a:name", NS)]
            items.append({"system": "jstage", "id": _t(e.find("a:id", NS)), "title": _t(ja) or _t(en), "title_en": _t(en), "authors": names,
                          "year": _t(e.find("a:pubyear", NS)), "source": _t(e.find("a:material_title/a:ja", NS)) or _t(e.find("a:material_title/a:en", NS)),
                          "volume": _t(e.find("prism:volume", NS)), "page": _t(e.find("prism:startingPage", NS)), "doi": _t(e.find("prism:doi", NS)),
                          "type": "Article", "url": _t(e.find("a:id", NS))})
        return {"total": int(_t(root.find("os:totalResults", NS)) or 0), "items": items}
    ch = root.find("channel")
    items = []
    for it in ch.findall("item"):
        items.append({"system": "ndl", "id": _t(it.find("guid")), "title": _t(it.find("dc:title", NS)) or _t(it.find("title")),
                      "authors": [_t(c) for c in it.findall("dc:creator", NS)], "year": (_t(it.find("dcterms:issued", NS)) or _t(it.find("dc:date", NS)))[:4],
                      "source": _t(it.find("dcndl:publicationName", NS)), "type": " / ".join(_t(c) for c in it.findall("category")),
                      "doi": "", "url": _t(it.find("link"))})
    return {"total": int(_t(ch.find("os1:totalResults", NS)) or 0), "items": items}


def norm_title(t: str) -> str:
    t = re.sub(r"[\s　「」『』“”\"'《》〈〉()（）:：,，.。・―—\-－~〜]", "", t or "").lower()
    return t


def table(ws) -> dict:
    """汇总所有已取回的响应：去重（DOI 或题名），记每条在哪些系统、哪些查询中出现。"""
    root = ws.root / "sources" / "literature"
    by = {}
    for f in sorted(root.glob("*/*/*")):
        system, qid = f.parts[-3], f.parts[-2]
        try:
            items = parse(system, f.read_bytes())["items"]
        except Exception:  # noqa: BLE001 —— 坏响应只跳过，不中断
            continue
        for it in items:
            k = (it.get("doi") or "").lower() or norm_title(it["title"])[:60]
            if not k:
                continue
            r = by.setdefault(k, {**it, "hits": []})
            r["hits"].append({"system": system, "query": qid})
    recs = sorted(by.values(), key=lambda r: (-len({h['system'] for h in r['hits']}), r.get("year") or ""))
    return {"built": now_iso(), "records": recs}


def recall(records: list, gold: list) -> list:
    """作者提供的“已知应找到”的文献（gold）在检索结果中是否出现：按题名前 14 字的互相包含判断，不用模型。"""
    out = []
    for g in gold:
        ts = [norm_title(x) for x in [g["title"]] + g.get("alt_titles", []) if x]
        def hit(r):
            rt = norm_title(r["title"])
            return any((t[:14] and t[:14] in rt) or (len(rt) >= 8 and rt[:14] in t) for t in ts)
        found = [r for r in records if hit(r)]
        out.append({**g, "found": bool(found), "systems": sorted({h["system"] for r in found for h in r["hits"]}),
                    "queries": sorted({h["query"] for r in found for h in r["hits"]}), "matched": [r["title"] for r in found][:3]})
    return out
