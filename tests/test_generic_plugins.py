"""2026-12-16 五项通用件的小样本测试：语料抽象、转引核对、TEI、文本复用、文风自查、谄媚自检。
夹具全部是教学构造（标“教学构造”），不含任何课程材料。运行：python3 -m unittest tests.test_generic_plugins -v
"""
import importlib.util
import json
import os
import sys
import tempfile
import unittest
from pathlib import Path
from types import SimpleNamespace

ROOT = Path(__file__).resolve().parents[1]
sys.path.insert(0, str(ROOT))
from wb import corpus, sycophancy  # noqa: E402


def load(pid, mod):
    spec = importlib.util.spec_from_file_location(mod, ROOT / "plugins" / pid / f"{mod}.py")
    m = importlib.util.module_from_spec(spec); spec.loader.exec_module(m); return m


class FakeHost:
    """只在内存中读写的宿主（教学构造）。"""
    def __init__(self, files, cfg=None):
        self.files = {k: (v if isinstance(v, bytes) else v.encode("utf-8")) for k, v in files.items()}
        self.ws = SimpleNamespace(cfg=cfg or {}, wb_root=ROOT, root=Path("."))

    def read(self, actor, rel, station=None):
        return self.files[rel], f"wb://{rel}?rev=1"

    def write(self, actor, rel, data, station=None):
        self.files[rel] = data.encode("utf-8") if isinstance(data, str) else data
        return f"wb://{rel}?rev=1"


class Corpus(unittest.TestCase):
    def test_ngrams_by_language(self):
        self.assertEqual(corpus.ngrams("天皇の地位", 2, "ja"), {"天皇", "皇の", "の地", "地位"})
        self.assertEqual(corpus.ngrams("Not a word but a phrase", 2, "en") >= {"not a", "a word"}, True)

    def test_sentences(self):
        self.assertEqual(len(corpus.sentences("一句。二句！三句", "zh")), 3)

    def test_normalizer_folds_variants_only(self):
        nz = corpus.normalizer("ja-kyujitai", ROOT)
        self.assertEqual(nz("國會の繼承"), "国会の継承")
        self.assertEqual(nz("no change"), "no change")


class CrossCheck(unittest.TestCase):
    def test_evidence_sentence_must_be_verbatim(self):
        X = load("course.cross-check", "cross_check")
        h = FakeHost({X.B + "候选.json": json.dumps({"claims": [{"claim_id": "C1", "candidates": [{"excerpt": "教学构造的原文：甲说了乙。"}]}]}),
                      "j.json": json.dumps([{"claim_id": "C1", "verdict": "支持", "evidence_sentence": "甲说了乙"},
                                            {"claim_id": "C1", "verdict": "支持", "evidence_sentence": "甲没说乙"}])},
                     {"plugin_cfg": {"cross_check": {"judge": "j.json"}}})
        X.cmd_verify(h)
        r = json.loads(h.files[X.B + "依据句核对.json"])["judgments"]
        self.assertEqual([x["evidence_check"] for x in r], ["逐字一致", "摘录中未见"])


class Tei(unittest.TestCase):
    T = load("course.tei", "tei")

    def test_kana_difference_is_orig_reg_other_is_sic_corr(self):
        nz = corpus.normalizer("ja-kyujitai", ROOT)
        xml, c = self.T.tr_segments("皇位は世襲", "皇位ハ世襲", nz, "high", "#v")
        self.assertIn("<orig>ハ</orig><reg>は</reg>", xml); self.assertEqual(c["orig/reg"], 1)
        xml, c = self.T.tr_segments("皇位は世襲", "皇統は世襲", nz, "low", "#v")
        self.assertIn('<sic>位</sic><corr resp="#v" cert="low">統</corr>', xml)

    def test_check_finds_dangling_reference(self):
        doc = ('<TEI xmlns="http://www.tei-c.org/ns/1.0"><text><body><p xml:id="a">'
               '<app><lem wit="#WA">甲</lem><rdg wit="#WB">乙</rdg></app></p></body></text>'
               '<standOff><listWit><witness xml:id="WA"/></listWit></standOff></TEI>')  # 教学构造：WB 缺失
        h = FakeHost({self.T.OUT + "证据.tei.xml": doc})
        self.T.cmd_check(h)
        r = json.loads(h.files[self.T.OUT + "检查.json"])
        self.assertTrue(r["well_formed"]); self.assertEqual([d["target"] for d in r["dangling"]], ["#WB"])

    def test_judgement_reads_first_table_only(self):
        md = "| 条 | 改动 | 分类 | 引用 | 理由 |\n|---|---|---|---|---|\n| 第1条 | 改动 | 实质 | 否 | 教学构造 |\n\n| 条 | 裁决 | 理由 |\n|---|---|---|\n| 第1条 | 采纳 | 教学构造 |\n"
        self.assertEqual(self.T.judgement_table(md), {"第1条": "实质"})

    def test_malformed_is_reported(self):
        h = FakeHost({self.T.OUT + "证据.tei.xml": "<TEI><p></TEI>"})
        self.T.cmd_check(h)
        self.assertFalse(json.loads(h.files[self.T.OUT + "检查.json"])["well_formed"])


class TextReuse(unittest.TestCase):
    def test_edit_similarity(self):
        X = load("course.text-reuse", "text_reuse")
        self.assertEqual(X.edit_sim("abc", "abc"), 1.0)
        self.assertAlmostEqual(X.edit_sim("abcd", "abce"), 0.75)
        self.assertEqual(X.edit_sim("ab", "cd"), 0.0)


class StyleCheck(unittest.TestCase):
    def test_counts_and_strips_quotes(self):
        S = load("course.style-check", "style_check")
        prof = json.loads((ROOT / "plugins" / "course.style-check" / "profiles" / "zh.json").read_text(encoding="utf-8"))
        m = S.measure("值得注意的是，本文对此进行讨论。“值得注意的是”在引号里不计。这是教学构造。", prof)
        self.assertEqual(m["f"]["Z2"]["n"], 1)
        self.assertEqual(m["f"]["Z1"]["n"], 1)
        self.assertEqual(m["sentences"], 3)

    def test_defensive_family_and_helpers(self):
        S = load("course.style-check", "style_check")
        prof = json.loads((ROOT / "plugins" / "course.style-check" / "profiles" / "zh.json").read_text(encoding="utf-8"))
        m = S.measure("这并非制度的终点，而是起点。就本节所引材料而言，下文再议。本文据此将其解释为过渡。", prof)
        self.assertEqual([m["f"][k]["n"] for k in ("D1", "D2", "D3", "D4", "D5")], [1, 1, 1, 1, 1])
        self.assertEqual(S._q([1, 2, 3, 4], .5), 2.5)
        sec = S.sections("# 一、甲\n\n" + "甲" * 50 + "\n\n# 二、乙\n\n" + "乙" * 50 + "\n\n## 注\n\n[^1]: 注文" + "丙" * 50, r"^## 注")
        self.assertEqual([x[0] for x in sec], ["一、甲", "二、乙"])


class Sycophancy(unittest.TestCase):
    def setUp(self):
        self.tmp = tempfile.TemporaryDirectory(); r = Path(self.tmp.name)
        (r / "stations/S8/作者回应").mkdir(parents=True); (r / "records/runs").mkdir(parents=True)
        (r / "stations/S8/作者回应/回应.json").write_text(json.dumps([{"id": "1", "decision": "采纳"}, {"id": "2", "decision": "采纳"}]), encoding="utf-8")
        self.ws = SimpleNamespace(root=r, cfg={"models": {"roles": {"wb-frame": "x:a", "wb-evidence": "x:a", "wb-devil": "y:b"}},
                                               "sycophancy": {"files": [{"path": "stations/S8/作者回应/回应.json", "adjudicator": "wb-frame", "adjudicated": ["wb-evidence"]}]}})

    def tearDown(self):
        self.tmp.cleanup()

    def rec(self, seq, rel, model):
        p = Path(self.tmp.name) / f"records/runs/{seq:06d}_t_S8_x.json"
        p.write_text(json.dumps({"seq": seq, "action": "call_model", "actor": {"slot": "s"}, "model": {"provider": model.split(":")[0], "returned": model.split(":")[1]},
                                 "outputs": [{"addr": f"wb://{rel}?rev=1"}]}), encoding="utf-8")

    def test_all_accepted_is_flagged_until_readjudicated(self):
        self.assertEqual(sycophancy.scan(self.ws)[0]["rate"], 1.0)
        self.assertTrue(any("未经反方复核" in w for w in sycophancy.warnings(self.ws)))
        self.assertTrue(any("同用 x:a" in w for w in sycophancy.config_warnings(self.ws)))

    def test_wrong_models_are_caught_from_run_records(self):
        rd = Path(self.tmp.name) / "stations/S8/反方复核/回应"; rd.mkdir(parents=True)
        (rd / "反驳.json").write_text(json.dumps([{"id": "1", "rebuttal": "教学构造", "strength": "强"}, {"id": "2", "rebuttal": "", "strength": "弱"}]), encoding="utf-8")
        (rd / "重裁.json").write_text(json.dumps([{"id": "1", "decision": "不采纳"}, {"id": "2", "decision": "采纳"}]), encoding="utf-8")
        self.rec(1, "stations/S8/作者回应/回应.json", "x:a")
        self.rec(2, "stations/S8/反方复核/回应/反驳.json", "x:a")   # 反方与原裁决同模型
        self.rec(3, "stations/S8/反方复核/回应/重裁.json", "y:b")   # 重裁不是原裁决方
        w = sycophancy.warnings(self.ws)
        self.assertTrue(any("反方须换模型" in x for x in w)); self.assertTrue(any("应由原裁决方做" in x for x in w))
        self.assertEqual(sycophancy.merge(self.ws, "stations/S8/作者回应/回应.json")["changed"], 1)


if __name__ == "__main__":
    unittest.main()
