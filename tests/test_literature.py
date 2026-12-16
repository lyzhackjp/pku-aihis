"""既有研究检索的小样本测试：查询清单须经核准、原件只读、解析三种响应、召回检验。夹具为教学构造。"""
import json
import sys
import unittest
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]
sys.path.insert(0, str(ROOT)); sys.path.insert(0, str(ROOT / "tests"))
from test_wb import FAKE, new_ws  # noqa: E402
from wb.actions import Host  # noqa: E402
from wb.core import RunLog, WBError  # noqa: E402
from wb.tools import literature as L  # noqa: E402

CINII = json.dumps({"opensearch:totalResults": 2, "items": [
    {"@id": "https://cir.nii.ac.jp/crid/1", "title": f"教学構造の皇位継承論（{FAKE}）", "dc:creator": ["某"], "dc:date": "2020", "dc:type": "Article"},
    {"@id": "https://cir.nii.ac.jp/crid/2", "title": "別の題名", "dc:creator": ["某"], "dc:date": "2021"}]}, ensure_ascii=False).encode()
JSTAGE = ('<?xml version="1.0"?><feed xmlns="http://www.w3.org/2005/Atom" xmlns:opensearch="http://a9.com/-/spec/opensearch/1.1/" '
          'xmlns:prism="http://prismstandard.org/namespaces/basic/2.0/"><opensearch:totalResults>1</opensearch:totalResults><entry>'
          f'<article_title><ja>教学構造の皇位継承論（{FAKE}）</ja></article_title><author><ja><name>某</name></ja></author><pubyear>2020</pubyear>'
          '<prism:doi>10.0000/test</prism:doi><id>https://example.org/a</id></entry></feed>').encode()


class Literature(unittest.TestCase):
    def test_plan_fetch_parse_recall(self):
        ws = new_ws(); h = Host(ws)
        plan = {"queries": [{"id": "L01", "keywords": "皇位継承", "systems": ["cinii", "jstage"], "pages": 1, "count": 20}]}
        h.write("wb-search", L.PLAN, json.dumps(plan, ensure_ascii=False), station="S1")
        with self.assertRaises(WBError):
            L.load_plan(h)
        h.write("author", L.APPROVAL, f"核准（{FAKE}）", station="S1")
        bodies = {"cir.nii.ac.jp": CINII, "api.jstage.jst.go.jp": JSTAGE}
        c = L.Client(h, fetch=lambda url: (200, next(v for k, v in bodies.items() if k in url)), interval_scale=0)
        rows = c.run(L.load_plan(h)["queries"][0])
        self.assertEqual([r["returned"] for r in rows], [2, 1])
        f = next((ws.root / "sources/literature/cinii/L01").glob("*"))
        self.assertEqual(oct(f.stat().st_mode)[-3:], "444")
        self.assertEqual(len([x for x in RunLog(ws).records() if x["action"].startswith("tool:lit.")]), 2)
        t = L.table(ws)
        self.assertEqual(len(t["records"]), 3)  # 同题名不同来源：DOI 与题名分别作键，教学构造中不合并
        r = L.recall(t["records"], [{"id": "01", "title": f"教学構造の皇位継承論"}, {"id": "02", "title": "検索に出ない題名"}])
        self.assertEqual([x["found"] for x in r], [True, False])


if __name__ == "__main__":
    unittest.main()
