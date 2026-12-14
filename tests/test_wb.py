"""论文工作台 v1 的验收测试。夹具全部是教学构造（自造的发言与稿件），不含任何课程材料。

运行：python3 -m unittest discover -s tests -v
"""
import json
import os
import subprocess
import sys
import tempfile
import unittest
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]
sys.path.insert(0, str(ROOT))

from wb import cli, secrets, views  # noqa: E402
from wb.actions import Host  # noqa: E402
from wb.core import RevStore, RunLog, WBError, Workspace  # noqa: E402
from wb.tools import kokkai  # noqa: E402

FAKE = "教学构造"


def new_ws() -> Workspace:
    d = tempfile.mkdtemp(prefix="wbtest_")
    assert cli.main(["init", d, "--title", f"{FAKE}：测试论文"]) == 0
    return Workspace(d)


def sign(ws: Workspace, station: str, product: str, judgement="作者判断（教学构造）", date="2026-12-14", extra=None):
    """模拟作者在流程卡上签门。"""
    p = ws.root / "流程卡.md"
    lines = p.read_text(encoding="utf-8").splitlines()
    cur = None
    for i, l in enumerate(lines):
        if l.startswith("## "):
            cur = l.split()[1]
        if cur == station:
            if l.startswith("状态："):
                lines[i] = "状态：已过门"
            elif l.startswith("产物："):
                lines[i] = "产物：" + product
            elif l.startswith("作者判断："):
                lines[i] = "作者判断：" + judgement
            elif l.startswith("日期："):
                lines[i] = "日期：" + date
            for k, v in (extra or {}).items():
                if l.startswith(k + "："):
                    lines[i] = f"{k}：{v}"
    p.write_text("\n".join(lines) + "\n", encoding="utf-8")


def fake_model(text="模型输出（教学构造）"):
    from wb.adapters import openai_compat

    def call(provider, model, messages, max_tokens=8192, timeout=600, extra=None):
        return {"text": text, "reasoning": None, "model_returned": model + "-test", "finish_reason": "stop",
                "usage": {"prompt_tokens": 10, "completion_tokens": 5}, "id": "test-1", "seconds": 0.0,
                "request_meta": openai_compat.build(provider, model, messages, max_tokens, extra)[2]}
    return call


class T(unittest.TestCase):
    def setUp(self):
        self.ws = new_ws()
        self.h = Host(self.ws)
        from wb.adapters import openai_compat
        self._orig = openai_compat.call
        openai_compat.call = fake_model()
        os.environ["MOONSHOT_API_KEY"] = "sk-test-kimi-0000000000"
        os.environ["DEEPSEEK_API_KEY"] = "sk-test-ds-00000000000"

    def tearDown(self):
        from wb.adapters import openai_compat
        openai_compat.call = self._orig

    # 1 门：流程卡缺作者判断或日期时拦下下一站，并写进运行记录
    def test_gate_blocks_and_logs(self):
        self.h.write("author", "stations/S0/问题卡.md", "问题卡（教学构造）", station="S0")
        sign(self.ws, "S0", "stations/S0/问题卡.md", date="")
        with self.assertRaises(WBError) as cm:
            self.h.call_model("wb-search", "S1", "提出查询", ["stations/S0/问题卡.md"], "stations/S1/查询候选.md")
        self.assertIn("缺日期", str(cm.exception))
        last = RunLog(self.ws).records()[-1]
        self.assertEqual(last["result"], "blocked")
        self.assertEqual(last["gate"]["checked"], "S0")
        sign(self.ws, "S0", "stations/S0/问题卡.md")
        r = self.h.call_model("wb-search", "S1", "提出查询", ["stations/S0/问题卡.md"], "stations/S1/查询候选.md")
        self.assertEqual(r["record"]["result"], "ok")

    def test_gate_pending_must_carry_over(self):
        self.h.write("author", "stations/S0/问题卡.md", "x", station="S0")
        sign(self.ws, "S0", "stations/S0/问题卡.md", extra={"待核": "A14-07"})
        self.assertEqual(self.ws.gate("S1")["result"], "fail")
        sign(self.ws, "S1", "", extra={"待核": "A14-07"})
        self.ws.set_status("S1", "进行中")
        self.assertEqual(self.ws.gate("S1")["result"], "pass")

    # 2 运行记录只追加；改产物生成新修订，旧修订可回查
    def test_append_only_and_revisions(self):
        a1 = self.h.write("author", "stations/S0/问题卡.md", "第一版", station="S0")
        a2 = self.h.write("author", "stations/S0/问题卡.md", "第二版", station="S0")
        self.assertTrue(a1.endswith("rev=1") and a2.endswith("rev=2"))
        self.assertEqual(RevStore(self.ws).get(a1).decode(), "第一版")
        self.assertEqual(cli.verify(self.ws), [])
        f = RunLog(self.ws).files()[0]
        os.chmod(f, 0o644)
        f.write_text(f.read_text(encoding="utf-8").replace("author", "someone"), encoding="utf-8")
        self.assertTrue(any("哈希链断开" in e for e in cli.verify(self.ws)))

    def test_outside_edit_detected(self):
        self.h.write("author", "stations/S0/问题卡.md", "宿主写入", station="S0")
        (self.ws.root / "stations/S0/问题卡.md").write_text("绕过宿主改的", encoding="utf-8")
        (self.ws.root / "stations/S0/私自新建.md").write_text("x", encoding="utf-8")
        errs = cli.verify(self.ws)
        self.assertTrue(any("宿主之外被改动" in e for e in errs))
        self.assertTrue(any("未经宿主写入" in e for e in errs))

    # 3 审稿人与框架、读证同模型时配置检查报错；默认配置通过；豁免须有理由与日期
    def test_review_model_constraint(self):
        self.assertEqual(self.ws.check_config(), [])
        p = self.ws.root / "workbench.toml"
        t = p.read_text(encoding="utf-8").replace('wb-frame = "deepseek:deepseek-v4-pro"', 'wb-frame = "kimi:kimi-k3.1-pro"')
        p.write_text(t, encoding="utf-8")
        errs = Workspace(self.ws.root).check_config()
        self.assertTrue(any("wb-review-a" in e and "wb-frame" in e for e in errs))
        t += '\n[[constraints.waivers]]\nrole = "wb-review-a"\nsame_as = "wb-frame"\nreason = "准备阶段只有一种模型（教学构造）"\ndate = "2026-12-14"\n'
        t += '\n[[constraints.waivers]]\nrole = "wb-review-b"\nsame_as = "wb-frame"\nreason = "同上"\ndate = "2026-12-14"\n'
        p.write_text(t, encoding="utf-8")
        self.assertEqual(Workspace(self.ws.root).check_config(), [])

    # 4 插件启停改变站与门；人物模拟类插件写证据表被拒绝
    def test_plugin_toggle_and_persona_denied(self):
        before = self.ws.flowcard()["S4"]["plugin_q"]
        r = self.ws.set_plugin("course.dh-text", True)
        after = self.ws.flowcard()["S4"]["plugin_q"]
        self.assertEqual(len(before), 0)
        self.assertEqual(len(after), 2)
        self.assertIn("course.dh-text", self.ws.enabled_plugins())
        # 插件门问题未答，S4 过门后 S5 的门不放行
        self.h.write("wb-frame", "stations/S4/诊断.md", "诊断（教学构造）", station="S4")
        sign(self.ws, "S4", "stations/S4/诊断.md")
        g = self.ws.gate("S5")
        self.assertEqual(g["result"], "fail")
        self.assertTrue(any("插件门问题未回答" in x for x in g["reasons"]))
        self.ws.set_plugin("course.dh-text", False)
        self.assertEqual(len(self.ws.flowcard()["S4"]["plugin_q"]), 0)
        self.assertEqual(self.ws.gate("S5")["result"], "pass")
        self.assertEqual(r["gate_questions_added"][0], "至少回读了哪三条原文？")
        # persona
        with self.assertRaises(WBError):
            self.h.write("course.persona", "stations/S4/course.persona/假说.md", "x", station="S4")  # 未启用
        self.ws.set_plugin("course.persona", True)
        self.h.write("course.persona", "stations/S4/course.persona/假说.md", "假说（教学构造）", station="S4")
        for target in ("stations/S3/证据表.csv", "records/引注表.csv"):
            with self.assertRaises(WBError):
                self.h.write("course.persona", target, "伪证据", station="S4")
        last = RunLog(self.ws).records()[-1]
        self.assertEqual(last["result"], "denied")

    def test_dh_text_plugin_runs(self):
        rows = [{"speechID": f"T{i}", "date": f"20{d}-01-01", "speaker": "某某（教学构造）", "speech": s, "speechURL": "https://example.invalid"}
                for i, (d, s) in enumerate([("05", "皇統と男系の問題"), ("06", "男系男子の継承"), ("17", "皇位継承の安定")])]
        self.h.write("wb-search", "stations/S1/发言表.json", json.dumps(rows, ensure_ascii=False), station="S1")
        plugin = ROOT / "plugins/course.dh-text/dh_text.py"
        p = subprocess.run([sys.executable, str(plugin), "-w", str(self.ws.root), "--terms", "皇統,男系"], capture_output=True, text=True)
        self.assertNotEqual(p.returncode, 0)  # 未启用被拒
        self.ws.set_plugin("course.dh-text", True)
        p = subprocess.run([sys.executable, str(plugin), "-w", str(self.ws.root), "--terms", "皇統,男系"], capture_output=True, text=True)
        self.assertEqual(p.returncode, 0, p.stderr)
        dist = json.loads((self.ws.root / "stations/S4/course.dh-text/分布.json").read_text(encoding="utf-8"))
        self.assertEqual(dist["by_year"]["2005"], {"皇統": 1, "男系": 1})

    # 5 通用适配：运行记录格式；Key 不进任何记录
    def test_generic_adapter_record_and_no_key(self):
        from wb.adapters import openai_compat
        key = os.environ["MOONSHOT_API_KEY"]
        openai_compat.call = fake_model(text=f"输出里混入了 Key：{key}")
        secrets.load(["MOONSHOT_API_KEY"])
        self.h.write("author", "stations/S0/问题卡.md", "问题卡", station="S0")
        sign(self.ws, "S0", "stations/S0/问题卡.md")
        r = self.h.call_model("wb-search", "S1", "任务", ["stations/S0/问题卡.md"], "stations/S1/查询候选.md")
        rec = r["record"]
        for k in ("schema", "seq", "prev_sha256", "time", "station", "actor", "host", "model", "inputs", "outputs", "gate", "attachments"):
            self.assertIn(k, rec)
        self.assertEqual(rec["model"]["requested"], "kimi-k3.1-pro")
        self.assertEqual(rec["model"]["params"]["reasoning_effort"], "low")
        for p in (self.ws.root).rglob("*"):
            if p.is_file():
                self.assertNotIn(key, p.read_text(encoding="utf-8", errors="ignore"), p)

    def test_extra_params_recorded(self):
        self.h.write("author", "stations/S0/问题卡.md", "q（教学构造）", station="S0")
        sign(self.ws, "S0", "stations/S0/问题卡.md")
        r = self.h.call_model("wb-search", "S1", "t", ["stations/S0/问题卡.md"], "stations/S1/x.md", extra_params={"thinking": {"type": "disabled"}})
        self.assertEqual(r["record"]["model"]["params"]["thinking"], {"type": "disabled"})

    def test_read_authorization(self):
        self.h.write("author", "stations/S5/作者稿.md", "作者稿（教学构造）", station="S5")
        with self.assertRaises(WBError):
            self.h.read("wb-review-a", "stations/S5/作者稿.md", station="S8")
        with self.assertRaises(WBError):
            self.h.write("wb-frame", "stations/S5/作者稿.md", "改作者稿", station="S6")

    # 6 使用说明只收关键环节；材料包排除受限并列出未入包
    def test_usage_and_package(self):
        self.h.write("author", "stations/S0/问题卡.md", "q", station="S0")
        sign(self.ws, "S0", "stations/S0/问题卡.md")
        self.h.call_model("wb-search", "S1", "t", ["stations/S0/问题卡.md"], "stations/S1/a.md")
        self.h.call_model("wb-search", "S1", "t", ["stations/S0/问题卡.md"], "stations/S1/b.md")
        rows = views.ai_log(self.ws)
        self.assertEqual(len(rows), 2)
        p = self.ws.root / "records/AI使用日志.csv"
        rows[0].update({"作者处理": "采纳", "核验": "已核", "关键环节": "是"})  # 作者填写
        views._write_csv(p, views.LOG_COLS, rows)
        rows = views.ai_log(self.ws)  # 作者栏保留
        self.assertEqual(rows[0]["关键环节"], "是")
        st = views.usage_statement(self.ws)
        self.assertIn("运行 " + rows[0]["运行号"], st)
        self.assertNotIn("运行 " + rows[1]["运行号"], st)
        cite = self.ws.root / "records/引注表.csv"
        cite.write_text(",".join(views.CITE_COLS) + "\n"
                        "1,§1,会议录（教学构造）,国会会議録,kokkai://X/1,発言番号,1,原页,已核原页,官方公开文本,001_x.txt,\n"
                        "2,§1,研究（教学构造）,出版社,,页,10,转引,已核原页,受限,002_y.pdf,\n"
                        "3,§2,会议录（教学构造）,国会会議録,kokkai://X/2,発言番号,2,识读,无法核,官方公开文本,,\n", encoding="utf-8")
        pk = {r["注号"]: r["入包"] for r in views.package_list(self.ws)}
        self.assertEqual(pk, {"1": "公开包", "2": "本机包", "3": "未入包"})

    def test_external_ai_logged(self):
        self.h.write_external("wb-search", "S1", "stations/S1/查询清单.json", "{}（教学构造）",
                              {"provider": "anthropic", "requested": "claude（教学构造）", "via": "聊天应用"}, "起草")
        rows = views.ai_log(self.ws)
        self.assertEqual(len(rows), 1)
        self.assertIn("聊天应用", rows[0]["工具与版本"])
        with self.assertRaises(WBError):
            self.h.write_external("wb-search", "S1", "stations/S3/证据表.csv", "x", {"provider": "x", "requested": "y"}, "")

    # 7 三家宿主静态检查
    def test_host_static_check(self):
        self.assertEqual(cli.check_hosts(self.ws.root), [])
        (self.ws.root / "CLAUDE.md").write_text("no import", encoding="utf-8")
        (self.ws.root / ".claude/skills/wb-frame/SKILL.md").write_text("改过", encoding="utf-8")
        errs = cli.check_hosts(self.ws.root)
        self.assertTrue(any("CLAUDE.md" in e for e in errs))
        self.assertTrue(any(".claude/skills/wb-frame" in e for e in errs))

    # 8 会议录：查询清单须核准；每个请求一份记录；原件只读
    def test_kokkai_plan_and_records(self):
        plan = {"queries": [{"id": "T1", "endpoint": "speech", "params": {"any": "皇統", "from": "2005-01-01", "until": "2005-12-31"}, "max_requests": 3}]}
        self.h.write("wb-search", "stations/S1/查询清单.json", json.dumps(plan, ensure_ascii=False), station="S1")
        with self.assertRaises(WBError):
            kokkai.load_plan(self.h)
        sign(self.ws, "S1", "stations/S1/查询清单.json", extra={"查询清单核准": "2026-12-14 作者（教学构造）"})
        pages = [{"numberOfRecords": 3, "numberOfReturn": 2, "startRecord": 1, "nextRecordPosition": 3,
                  "speechRecord": [{"speechID": "A_1", "issueID": "A", "date": "2005-02-01", "speaker": "某（教学构造）", "speech": "皇統", "speechURL": "u1"},
                                   {"speechID": "A_2", "issueID": "A", "date": "2005-02-01", "speaker": "某", "speech": "皇統2", "speechURL": "u2"}]},
                 {"numberOfRecords": 3, "numberOfReturn": 1, "startRecord": 3,
                  "speechRecord": [{"speechID": "B_1", "issueID": "B", "date": "2005-03-01", "speaker": "某", "speech": "皇統3", "speechURL": "u3"}]}]
        urls = []

        def fetch(url):
            urls.append(url)
            return 200, json.dumps(pages[len(urls) - 1], ensure_ascii=False).encode()
        self.ws.cfg["tools"]["kokkai"]["min_interval_s"] = 0
        c = kokkai.Client(self.h, fetch=fetch)
        r = c.run_query(kokkai.load_plan(self.h)["queries"][0])
        self.assertEqual((r["fetched"], r["requests"], r["complete"]), (3, 2, True))
        self.assertIn("recordPacking=json", urls[0])
        self.assertIn("startRecord=3", urls[1])
        recs = [x for x in RunLog(self.ws).records() if x["action"] == "tool:kokkai.speech"]
        self.assertEqual(len(recs), 2)
        self.assertEqual(len(kokkai.speeches(self.ws)), 3)
        f = next((self.ws.root / "sources/kokkai/T1").glob("*.json"))
        self.assertEqual(oct(f.stat().st_mode)[-3:], "444")

    # 9 MCP 外壳
    def test_mcp_server(self):
        env = {**os.environ, "WB_WORKSPACE": str(self.ws.root), "PYTHONPATH": str(ROOT)}
        msgs = [{"jsonrpc": "2.0", "id": 1, "method": "initialize", "params": {}},
                {"jsonrpc": "2.0", "method": "notifications/initialized"},
                {"jsonrpc": "2.0", "id": 2, "method": "tools/list"},
                {"jsonrpc": "2.0", "id": 3, "method": "tools/call", "params": {"name": "wb_write", "arguments": {"actor": "course.persona", "path": "stations/S3/证据表.csv", "content": "x"}}},
                {"jsonrpc": "2.0", "id": 4, "method": "tools/call", "params": {"name": "wb_gate", "arguments": {"station": "S1"}}}]
        p = subprocess.run([sys.executable, "-m", "wb.mcp_server"], input="\n".join(json.dumps(m) for m in msgs) + "\n",
                           capture_output=True, text=True, env=env)
        out = [json.loads(l) for l in p.stdout.splitlines()]
        self.assertEqual([o["id"] for o in out], [1, 2, 3, 4])
        self.assertIn("wb_write", [t["name"] for t in out[1]["result"]["tools"]])
        self.assertTrue(out[2]["result"]["isError"])
        self.assertIn('"result": "fail"', out[3]["result"]["content"][0]["text"].replace('":"', '": "'))


if __name__ == "__main__":
    unittest.main()
