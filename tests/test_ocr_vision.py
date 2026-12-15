"""插件乙相关的小样本测试：图像输入（call_model）与帝国议会画像 PDF 工具。夹具为教学构造，不含任何课程材料。"""
import json
import os
import sys
import unittest
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]
sys.path.insert(0, str(ROOT))
sys.path.insert(0, str(ROOT / "tests"))
from test_wb import FAKE, fake_model, new_ws, sign  # noqa: E402
from wb.actions import Host  # noqa: E402
from wb.core import RunLog  # noqa: E402
from wb.tools import kokkai  # noqa: E402

PNG = b"\x89PNG\r\n\x1a\n" + b"0" * 64  # 教学构造的假图像字节


class OcrVision(unittest.TestCase):
    def setUp(self):
        self.ws = new_ws(); self.h = Host(self.ws)
        from wb.adapters import openai_compat
        self._orig = openai_compat.call; self.seen = []
        base = fake_model("{\"found\": true, \"transcription\": \"教学構造\"}" + "。" * 400)

        def call(provider, model, messages, **kw):
            self.seen.append(messages); return base(provider, model, messages, **kw)
        openai_compat.call = call
        os.environ["MOONSHOT_API_KEY"] = "sk-test-kimi-0000000000"

    def tearDown(self):
        from wb.adapters import openai_compat
        openai_compat.call = self._orig

    def test_image_input_sent_but_not_logged(self):
        self.h.write("author", "stations/S0/问题卡.md", f"问题卡（{FAKE}）", station="S0")
        self.h.write("author", "stations/S0/页.png", PNG, station="S0")
        sign(self.ws, "S0", "stations/S0/问题卡.md")
        r = self.h.call_model("wb-search", "S1", "读图（教学构造）", ["stations/S0/问题卡.md", "stations/S0/页.png"], "stations/S1/识读.md")
        user = self.seen[-1][1]["content"]
        self.assertIsInstance(user, list)
        self.assertTrue(user[1]["image_url"]["url"].startswith("data:image/png;base64,"))
        logged = json.dumps(r["record"], ensure_ascii=False)
        self.assertNotIn("base64,", logged)
        att = "".join(p.read_text(encoding="utf-8", errors="ignore") for p in (self.ws.root / "records").rglob("*") if p.is_file())
        self.assertNotIn("base64,", att)

    def test_teikoku_pdf_saved_readonly_once(self):
        self.ws.cfg.setdefault("tools", {})["teikoku"] = {"enabled": True, "min_interval_s": 0}
        calls = []

        def fetch(url):
            calls.append(url); return 200, b"%PDF-1.7 " + FAKE.encode()
        c = kokkai.Client(self.h, fetch=fetch, system="teikoku")
        rel = c.pdf("009012529X00219460701", min_interval=0)
        self.assertEqual(oct((self.ws.root / rel).stat().st_mode)[-3:], "444")
        c.pdf("009012529X00219460701", min_interval=0)
        self.assertEqual(len(calls), 1)
        self.assertIn("/minutes/api/emp/v1/detailPDF/img/009012529X00219460701", calls[0])
        recs = [x for x in RunLog(self.ws).records() if x["action"] == "tool:teikoku.pdf"]
        self.assertEqual(len(recs), 1)


if __name__ == "__main__":
    unittest.main()
