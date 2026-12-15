"""待核链：按条目比对（括注不计），verify 时复查各站是否抄下前一站的待核。夹具为教学构造。"""
import sys
import unittest
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]
sys.path.insert(0, str(ROOT)); sys.path.insert(0, str(ROOT / "tests"))
from test_wb import new_ws, sign  # noqa: E402
from wb import cli  # noqa: E402
from wb.actions import Host  # noqa: E402


class PendingChain(unittest.TestCase):
    def test_items_and_verify(self):
        ws = new_ws(); h = Host(ws)
        h.write("author", "stations/S0/问题卡.md", "教学构造", station="S0")
        sign(ws, "S0", "stations/S0/问题卡.md", extra={"待核": "甲项待核；乙项待核（教学构造的补充说明）"})
        self.assertEqual(ws.pending_items("甲；乙（说明）；已核：丙"), ["甲", "乙"])
        # 下一站加了括注、并把乙写成已核：门放行，verify 通过
        sign(ws, "S1", "stations/S0/问题卡.md", extra={"待核": "甲项待核（另附说明）；已核：乙项待核"})
        self.assertEqual(ws.gate("S1")["result"], "pass")
        self.assertEqual(ws.pending_chain(), [])
        # 事后把 S1 的待核改丢一条：门早已过，只有 verify 能发现
        sign(ws, "S1", "stations/S0/问题卡.md", extra={"待核": "已核：乙项待核"})
        errs = cli.verify(ws)
        self.assertTrue(any("待核链" in e and "甲项待核" in e for e in errs), errs)


if __name__ == "__main__":
    unittest.main()
