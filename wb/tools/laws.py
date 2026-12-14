"""e-Gov 法令 API 第 2 版（https://laws.e-gov.go.jp/api/2/，规格 lawapi-v2.yaml，2026-12-14 读）的薄封装。

接口：/laws（按法令名、法令号检索）、/law_revisions/{法令ID}（改正履历）、/law_data/{法令ID或履历ID}（本文，可指定 asof 时点）。
约束同会议录工具：清单须作者核准（stations/S1/法令清单.json ＋ 流程卡 S1“查询清单核准”）；一次一个请求，间隔 ≥3 秒；
原始响应存 sources/egov/ 并设只读，不覆盖；每个请求一份运行记录。
"""
from __future__ import annotations

import json
import os
import time
import urllib.parse
import urllib.request

from ..core import WBError, sha256

BASE = "https://laws.e-gov.go.jp/api/2/"
ENDPOINTS = {"laws", "law_revisions", "law_data"}


def load_plan(host) -> dict:
    p = host.ws.root / "stations" / "S1" / "法令清单.json"
    if not p.exists():
        raise WBError("缺 stations/S1/法令清单.json")
    if not host.ws.flowcard().get("S1", {}).get("查询清单核准"):
        raise WBError("流程卡 S1 未写“查询清单核准”")
    plan = json.loads(p.read_text(encoding="utf-8"))
    for q in plan["queries"]:
        if q["endpoint"] not in ENDPOINTS:
            raise WBError(f"未登记的接口：{q['endpoint']}")
    return plan


def fetch(host, q: dict, interval: float = 3.0) -> dict:
    ep, arg, params = q["endpoint"], q.get("path_arg", ""), dict(q.get("params", {}))
    url = BASE + ep + (("/" + urllib.parse.quote(arg)) if arg else "") + ("?" + urllib.parse.urlencode(params) if params else "")
    st = host.ws.root / ".wb" / "egov_state.json"
    last = json.loads(st.read_text())["last"] if st.exists() else 0
    if time.time() - last < interval:
        time.sleep(interval - (time.time() - last))
    status, body, err = None, b"", None
    for wait in (0, 10):
        if wait:
            time.sleep(wait)
        try:
            req = urllib.request.Request(url, headers={"User-Agent": "pku-aihis-workbench/0.1 (course demo; low rate)", "Accept": "application/json"})
            with urllib.request.urlopen(req, timeout=60) as r:
                status, body = r.status, r.read()
            err = None
            break
        except urllib.error.HTTPError as e:  # type: ignore[attr-defined]
            status, body, err = e.code, e.read(), None
            break
        except OSError as e:
            err = f"{type(e).__name__}: {e}"
    st.parent.mkdir(parents=True, exist_ok=True)
    st.write_text(json.dumps({"last": time.time()}))
    rel = None
    if not err:
        base = f"sources/egov/{q['id']}_{ep}"
        rel, n = base + ".json", 1
        while (host.ws.root / rel).exists():
            n += 1
            rel = f"{base}_r{n}.json"
        f = host.ws.root / rel
        f.parent.mkdir(parents=True, exist_ok=True)
        f.write_bytes(body)
        os.chmod(f, 0o444)
    host._record(station="S1", actor={"kind": "tool", "id": "egov"}, action="tool:egov." + ep, nature="实际运行",
                 query_id=q["id"], request={"url": url}, http_status=status, error=err,
                 outputs=[{"addr": f"wb://{rel}", "sha256": sha256(body)}] if rel else [],
                 side_effects=["network"], network=[{"host": "laws.e-gov.go.jp", "requests": 1}],
                 result="ok" if status == 200 else "error")
    try:
        data = json.loads(body.decode("utf-8")) if body else {}
    except ValueError:
        data = {}
    return {"id": q["id"], "status": status, "error": err, "file": rel, "data": data}


import urllib.error  # noqa: E402


NDLSEARCH = "https://ndlsearch.ndl.go.jp/api/opensearch"


def ndlsearch(host, qid: str, params: dict, interval: float = 3.0) -> dict:
    """国立国会图书馆检索 OpenSearch（官报按日著录）；原始 XML 存 sources/ndlsearch/。"""
    url = NDLSEARCH + "?" + urllib.parse.urlencode(params)
    time.sleep(interval)
    req = urllib.request.Request(url, headers={"User-Agent": "pku-aihis-workbench/0.1 (course demo; low rate)"})
    with urllib.request.urlopen(req, timeout=60) as r:
        status, body = r.status, r.read()
    rel = f"sources/ndlsearch/{qid}.xml"
    n = 1
    while (host.ws.root / rel).exists():
        n += 1
        rel = f"sources/ndlsearch/{qid}_r{n}.xml"
    f = host.ws.root / rel
    f.parent.mkdir(parents=True, exist_ok=True)
    f.write_bytes(body)
    os.chmod(f, 0o444)
    host._record(station="S1", actor={"kind": "tool", "id": "ndlsearch"}, action="tool:ndlsearch.opensearch", nature="实际运行",
                 query_id=qid, request={"url": url}, http_status=status, outputs=[{"addr": f"wb://{rel}", "sha256": sha256(body)}],
                 side_effects=["network"], network=[{"host": "ndlsearch.ndl.go.jp", "requests": 1}], result="ok" if status == 200 else "error")
    return {"file": rel, "status": status}
