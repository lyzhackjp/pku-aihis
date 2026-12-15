"""course.journal-docx 的小样本测试（第十二讲“测出它会错在哪里”）。夹具是教学构造的 3 节 4 注稿，不含任何课程材料。

运行：python3 -m unittest tests.test_journal_docx -v（需要 pandoc；没有则跳过）
"""
import importlib.util
import io
import re
import shutil
import sys
import unittest
import zipfile
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]
sys.path.insert(0, str(ROOT))
spec = importlib.util.spec_from_file_location("journal_docx", ROOT / "plugins" / "course.journal-docx" / "journal_docx.py")
J = importlib.util.module_from_spec(spec); spec.loader.exec_module(J)

FIXTURE = """# 修改稿 v1（教学构造）

## 引言

教学构造的首段。[^1]

## 一、第一节

第二段，引用一条日文书籍。[^2]

## 结语：教学构造的结语

结语段落。[^3]

[^1]: 李某：《教学构造论文》，《某学报》2013年第1期，第1页。
[^2]: 参见伊藤某『教学構造の書』、東京：某書房、1889年、2-10頁。
[^3]: 第90回帝国議会衆議院某委員会議録第2号、1946年7月1日、発言004（某）
"""


@unittest.skipUnless(shutil.which("pandoc"), "没有 pandoc")
class JournalDocx(unittest.TestCase):
    @classmethod
    def setUpClass(cls):
        cls.profile, _ = J.load_profile("日本文论")
        cls.docx, cls.rep = J.build(FIXTURE, cls.profile, {"主标题": "教学构造的题目", "作者": "某某"})
        cls.z = zipfile.ZipFile(io.BytesIO(cls.docx))

    def test_opens_and_has_real_footnotes(self):
        fn = self.z.read("word/footnotes.xml").decode()
        self.assertEqual(len(re.findall(r'<w:footnote w:id="\d+">', fn)), 3)
        self.assertEqual(self.rep["stats"]["footnotes"], 3)
        self.assertNotIn("endnotes.xml", " ".join(self.z.namelist()))

    def test_circled_numbers_restart_each_page(self):
        d = self.z.read("word/document.xml").decode()
        self.assertIn('w:numFmt w:val="decimalEnclosedCircleChinese"', d)
        self.assertIn('w:numRestart w:val="eachPage"', d)

    def test_japanese_note_font(self):
        self.assertEqual(self.rep["stats"]["ja_footnotes"], 2)
        self.assertIn("MS Mincho", self.z.read("word/footnotes.xml").decode())

    def test_style_rules_found(self):
        rules = {f["rule"] for f in self.rep["findings"]}
        for r in ("R01", "R03", "R04", "R06", "R07", "R10", "R11"):
            self.assertIn(r, rules)

    def test_autofix_only_mechanical(self):
        did = {(x["rule"], x["did"]) for x in self.rep["autofixed"]}
        self.assertEqual({r for r, _ in did}, {"R01", "R11"})
        d = self.z.read("word/document.xml").decode()
        self.assertNotIn("引言", d)
        self.assertNotIn("修改稿 v1", d)
        self.assertIn("结语：教学构造的结语", d)   # 结语标题只报告，不擅改

    def test_no_duplicate_styles(self):
        s = self.z.read("word/styles.xml").decode()
        ids = re.findall(r'w:styleId="([^"]+)"', s)
        self.assertEqual(len(ids), len(set(ids)))


if __name__ == "__main__":
    unittest.main()
