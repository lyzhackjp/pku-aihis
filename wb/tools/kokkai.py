"""国会会议录检索用 API（https://kokkai.ndl.go.jp/api.html）的薄封装。

约束（据官方说明页）：不并发；每次取回后等几秒再发下一次；speech、meeting_list 每次 1—100 条，meeting 1—10 条。
本封装另加两条：查询必须在 stations/S1/查询清单.json 里、且流程卡 S1 已写“查询清单核准”；每个请求一份运行记录，
原始响应存 sources/kokkai/ 并设只读。
"""
from __future__ import annotations

import json
import re
import os
import time
import urllib.error
import urllib.parse
import urllib.request

from ..core import WBError, now_iso, sha256

BASES = {"kokkai": "https://kokkai.ndl.go.jp/api/", "teikoku": "https://teikokugikai-i.ndl.go.jp/api/emp/"}
HOSTS = {"kokkai": "kokkai.ndl.go.jp", "teikoku": "teikokugikai-i.ndl.go.jp"}
SYSTEM_NAMES = {"kokkai": "国会会議録", "teikoku": "帝国議会会議録"}
# 帝国议会会议录检索系统的检索用 API（https://teikokugikai-i.ndl.go.jp/teikoku_api.html，2026-12-14 读）与国会会议录同参数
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
        if bad or q["endpoint"] not in ENDPOINTS or q.get("system", "kokkai") not in BASES:
            raise WBError(f"查询 {q['id']} 含未登记的参数或接口：{bad or q['endpoint']}")
    return plan


class Client:
    def __init__(self, host, fetch=None, system: str = "kokkai"):
        self.host, self.system = host, system
        if system == "teikoku" and not host.ws.cfg.get("tools", {}).get("teikoku", {}).get("enabled"):
            raise WBError("帝国议会会议录 API 未启用（workbench.toml [tools.teikoku] enabled）")
        cfg = host.ws.cfg.get("tools", {}).get(system, {})
        self.interval = float(cfg.get("min_interval_s", 3.0))
        self.daily_cap = int(cfg.get("daily_cap", 400))
        self.state = host.ws.root / ".wb" / f"{system}_state.json"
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

    def request(self, qid: str, endpoint: str, params: dict, tag: str = "") -> dict:
        lim = ENDPOINTS[endpoint]
        params = {**params, "recordPacking": "json"}
        params.setdefault("maximumRecords", lim)
        if int(params["maximumRecords"]) > lim:
            raise WBError(f"{endpoint} 每次最多 {lim} 条")
        url = BASES[self.system] + endpoint + "?" + urllib.parse.urlencode(params)
        t0 = time.time()
        status, body, err = None, b"", None
        for wait in (0, 10, 30):  # 断线后等待重试；仍失败则如实记录
            if wait:
                time.sleep(wait)
            self._throttle()
            try:
                status, body = self._fetch(url)
                err = None
                break
            except OSError as e:  # URLError、SSL 错误都是 OSError
                err = f"{type(e).__name__}: {e}"
        if err:
            self.host._record(station="S1", actor={"kind": "tool", "id": self.system}, action=f"tool:{self.system}." + endpoint,
                              nature="实际运行", query_id=qid, request={"url": url}, error=err, retries=2,
                              side_effects=["network"], network=[{"host": HOSTS[self.system], "requests": 3}], result="error")
            return {"message": "网络错误：" + err}
        base = f"sources/{self.system}/{qid}/{tag}{endpoint}_{int(params.get('startRecord', 1)):05}"
        rel, n = base + ".json", 1
        while (self.host.ws.root / rel).exists():  # 原件不覆盖
            n += 1
            rel = f"{base}_r{n}.json"
        f = self.host.ws.root / rel
        f.parent.mkdir(parents=True, exist_ok=True)
        f.write_bytes(body)
        os.chmod(f, 0o444)
        try:
            data = json.loads(body.decode("utf-8"))
        except ValueError:
            data = {"message": "响应不是 JSON"}
        self.host._record(station="S1", actor={"kind": "tool", "id": self.system}, action=f"tool:{self.system}." + endpoint,
                          nature="实际运行", query_id=qid, request={"url": url}, http_status=status,
                          outputs=[{"addr": f"wb://{rel}", "sha256": sha256(body)}],
                          counts={k: data.get(k) for k in ("numberOfRecords", "numberOfReturn", "startRecord", "nextRecordPosition")},
                          error=data.get("message"), seconds=round(time.time() - t0, 2), side_effects=["network"],
                          network=[{"host": HOSTS[self.system], "requests": 1}], result="ok" if status == 200 and "message" not in data else "error")
        return data

    def pdf(self, min_id: str, station: str = "S3", min_interval: float = 10.0) -> str:
        """帝国议会会议录的原页画像（整号 PDF），存 sources/teikoku/img/<minId>.pdf 并设只读；已有则不再请求。
        接口：/minutes/api/emp/v1/detailPDF/img/<minId>（系统画像页的前端所用；2026-12-16 教师确认访问清单）。"""
        if self.system != "teikoku":
            raise WBError("只有帝国议会会议录提供画像 PDF")
        if not re.fullmatch(r"[0-9A-Z]{21}", min_id):
            raise WBError(f"会议录 ID 格式不对：{min_id}")
        rel = f"sources/teikoku/img/{min_id}.pdf"
        f = self.host.ws.root / rel
        if f.exists():
            return rel
        self.interval = max(self.interval, min_interval)
        url = f"https://{HOSTS['teikoku']}/minutes/api/emp/v1/detailPDF/img/{min_id}"
        t0 = time.time(); status, body, err = None, b"", None
        for wait in (0, 10, 30):
            if wait:
                time.sleep(wait)
            self._throttle()
            try:
                status, body = self._fetch(url); err = None; break
            except OSError as e:
                err = f"{type(e).__name__}: {e}"
        ok = not err and status == 200 and body[:5] == b"%PDF-"
        if ok:
            f.parent.mkdir(parents=True, exist_ok=True); f.write_bytes(body); os.chmod(f, 0o444)
        self.host._record(station=station, actor={"kind": "tool", "id": "teikoku"}, action="tool:teikoku.pdf", nature="实际运行",
                          request={"url": url}, http_status=status, error=err or (None if ok else "响应不是 PDF"), bytes=len(body),
                          outputs=[{"addr": f"wb://{rel}", "sha256": sha256(body)}] if ok else [], seconds=round(time.time() - t0, 2),
                          side_effects=["network"], network=[{"host": HOSTS["teikoku"], "requests": 1}], result="ok" if ok else "error")
        if not ok:
            raise WBError(f"画像 PDF 未取得：{err or status}")
        return rel

    def run_query(self, q: dict, count_only: bool = False, max_requests: int | None = None) -> dict:
        ep, params = q["endpoint"], dict(q["params"])
        if count_only:
            params["maximumRecords"] = 1
            d = self.request(q["id"], "meeting_list" if ep == "meeting" else ep, params, tag="count_")
            return {"id": q["id"], "numberOfRecords": d.get("numberOfRecords"), "error": d.get("message")}
        cap = max_requests or q.get("max_requests", 10)
        start, n, got = int(params.get("startRecord", 1)), 0, 0
        total = None
        while n < cap:
            params["startRecord"] = start
            cached = self.host.ws.root / f"sources/{self.system}/{q['id']}/{ep}_{start:05}.json"
            if cached.exists():  # 已取回的页直接用，不重复请求
                d = json.loads(cached.read_text(encoding="utf-8"))
            else:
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
    """把已存的 speech／meeting 响应展开为发言表（两套系统同格式；count_ 开头的计数响应不算）。"""
    out, seen = [], set()
    for system in ("kokkai", "teikoku"):
        base = ws.root / "sources" / system
        files = sorted(base.glob(f"{qid or '*'}/speech_*.json")) + sorted(base.glob(f"{qid or '*'}/meeting_*.json"))
        for f in files:
            d = json.loads(f.read_text(encoding="utf-8"))
            recs = []
            for r in d.get("speechRecord", []) or []:
                recs.append(r)
            for m in d.get("meetingRecord", []) or []:
                for r in m.get("speechRecord", []) or []:
                    recs.append({**{k: v for k, v in m.items() if k != "speechRecord"}, **r})
            for r in recs:
                sid = r.get("speechID")
                if not sid or sid in seen:
                    continue
                seen.add(sid)
                out.append({"system": SYSTEM_NAMES[system], "speechID": sid, "issueID": r.get("issueID"),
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
