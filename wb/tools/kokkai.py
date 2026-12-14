"""国会会议录检索用 API（https://kokkai.ndl.go.jp/api.html）的薄封装。

约束（据官方说明页）：不并发；每次取回后等几秒再发下一次；speech、meeting_list 每次 1—100 条，meeting 1—10 条。
本封装另加两条：查询必须在 stations/S1/查询清单.json 里、且流程卡 S1 已写“查询清单核准”；每个请求一份运行记录，
原始响应存 sources/kokkai/ 并设只读。
"""
from __future__ import annotations

import json
import os
import time
import urllib.error
import urllib.parse
import urllib.request

from ..core import WBError, now_iso, sha256

BASE = "https://kokkai.ndl.go.jp/api/"
ENDPOINTS = {"speech": 100, "meeting_list": 100, "meeting": 10}
PARAMS = {"startRecord", "maximumRecords", "nameOfHouse", "nameOfMeeting", "any", "speaker", "from", "until",
          "supplementAndAppendix", "contentsAndIndex", "searchRange", "closing", "speechNumber", "speakerPosition",
          "speakerGroup", "speakerRole", "speechID", "issueID", "sessionFrom", "sessionTo", "issueFrom", "issueTo"}


def load_plan(host) -> dict:
    p = host.ws.root / "stations" / "S1" / "查询清单.json"
    if not p.exists():
        raise WBError("缺 stations/S1/查询清单.json")
    plan = json.loads(p.read_text(encoding="utf-8"))
    ok = host.ws.flowcard().get("S1", {}).get("查询清单核准", "")
    if not ok:
        raise WBError("流程卡 S1 未写“查询清单核准”（作者核准查询清单后才可调 API）")
    for q in plan["queries"]:
        bad = set(q["params"]) - PARAMS
        if bad or q["endpoint"] not in ENDPOINTS:
            raise WBError(f"查询 {q['id']} 含未登记的参数或接口：{bad or q['endpoint']}")
    return plan


class Client:
    def __init__(self, host, fetch=None):
        self.host = host
        cfg = host.ws.cfg.get("tools", {}).get("kokkai", {})
        self.interval = float(cfg.get("min_interval_s", 3.0))
        self.daily_cap = int(cfg.get("daily_cap", 400))
        self.state = host.ws.root / ".wb" / "kokkai_state.json"
        self._fetch = fetch or _http_get

    def _throttle(self) -> None:
        st = json.loads(self.state.read_text()) if self.state.exists() else {}
        today = now_iso()[:10]
        if st.get("day") != today:
            st = {"day": today, "count": 0, "last": 0}
        if st["count"] >= self.daily_cap:
            raise WBError(f"今日请求已达上限 {self.daily_cap}")
        wait = st["last"] + self.interval - time.time()
        if wait > 0:
            time.sleep(wait)
        st["count"] += 1
        st["last"] = time.time()
        self.state.parent.mkdir(parents=True, exist_ok=True)
        self.state.write_text(json.dumps(st))

    def request(self, qid: str, endpoint: str, params: dict) -> dict:
        lim = ENDPOINTS[endpoint]
        params = {**params, "recordPacking": "json"}
        params.setdefault("maximumRecords", lim)
        if int(params["maximumRecords"]) > lim:
            raise WBError(f"{endpoint} 每次最多 {lim} 条")
        url = BASE + endpoint + "?" + urllib.parse.urlencode(params)
        self._throttle()
        t0 = time.time()
        status, body = self._fetch(url)
        rel = f"sources/kokkai/{qid}/{endpoint}_{params.get('startRecord', 1):05}.json"
        f = self.host.ws.root / rel
        f.parent.mkdir(parents=True, exist_ok=True)
        if f.exists():
            os.chmod(f, 0o644)
        f.write_bytes(body)
        os.chmod(f, 0o444)
        try:
            data = json.loads(body.decode("utf-8"))
        except ValueError:
            data = {"message": "响应不是 JSON"}
        self.host._record(station="S1", actor={"kind": "tool", "id": "kokkai"}, action="tool:kokkai." + endpoint,
                          nature="实际运行", query_id=qid, request={"url": url}, http_status=status,
                          outputs=[{"addr": f"wb://{rel}", "sha256": sha256(body)}],
                          counts={k: data.get(k) for k in ("numberOfRecords", "numberOfReturn", "startRecord", "nextRecordPosition")},
                          error=data.get("message"), seconds=round(time.time() - t0, 2), side_effects=["network"],
                          network=[{"host": "kokkai.ndl.go.jp", "requests": 1}], result="ok" if status == 200 and "message" not in data else "error")
        return data

    def run_query(self, q: dict, count_only: bool = False, max_requests: int | None = None) -> dict:
        ep, params = q["endpoint"], dict(q["params"])
        if count_only:
            params["maximumRecords"] = 1
            d = self.request(q["id"], "meeting_list" if ep == "meeting" else ep, params)
            return {"id": q["id"], "numberOfRecords": d.get("numberOfRecords"), "error": d.get("message")}
        cap = max_requests or q.get("max_requests", 10)
        start, n, got = int(params.get("startRecord", 1)), 0, 0
        total = None
        while n < cap:
            params["startRecord"] = start
            d = self.request(q["id"], ep, params)
            n += 1
            if "message" in d:
                return {"id": q["id"], "error": d["message"], "requests": n}
            total = d.get("numberOfRecords")
            got += d.get("numberOfReturn") or 0
            nxt = d.get("nextRecordPosition")
            if not nxt:
                break
            start = int(nxt)
        return {"id": q["id"], "numberOfRecords": total, "fetched": got, "requests": n,
                "complete": total is not None and got >= int(total)}


def speeches(ws, qid: str | None = None) -> list:
    """把已存的 speech 响应展开为发言表（发言表的列见 schemas/speech.json）。"""
    out, seen = [], set()
    base = ws.root / "sources" / "kokkai"
    for f in sorted(base.glob(f"{qid or '*'}/speech_*.json")):
        d = json.loads(f.read_text(encoding="utf-8"))
        for r in d.get("speechRecord", []) or []:
            if r["speechID"] in seen:
                continue
            seen.add(r["speechID"])
            out.append({"system": "国会会議録", "speechID": r["speechID"], "issueID": r.get("issueID"),
                        "session": r.get("session"), "nameOfHouse": r.get("nameOfHouse"),
                        "nameOfMeeting": r.get("nameOfMeeting"), "issue": r.get("issue"), "date": r.get("date"),
                        "speechOrder": r.get("speechOrder"), "speaker": r.get("speaker"),
                        "speakerPosition": r.get("speakerPosition"), "speakerRole": r.get("speakerRole"),
                        "speech": r.get("speech"), "speechURL": r.get("speechURL"),
                        "meetingURL": r.get("meetingURL"), "pdfURL": r.get("pdfURL"),
                        "query": f.parent.name, "source_file": f.relative_to(ws.root).as_posix()})
    return out


def _http_get(url: str) -> tuple:
    req = urllib.request.Request(url, headers={"User-Agent": "pku-aihis-workbench/0.1 (course demo; low rate)"})
    try:
        with urllib.request.urlopen(req, timeout=60) as r:
            return r.status, r.read()
    except urllib.error.HTTPError as e:  # type: ignore[attr-defined]
        return e.code, e.read()
