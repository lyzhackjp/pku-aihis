# 用 schemas/w12-structures.schema.json 校验 examples/ 与 terms.json；另跑三个必须被拒的反例。
# 候选，未经教师确认｜2026-12-02，第一步｜用法：python3 docs/week12/plan-src/validate_examples.py
import json, sys, pathlib
from jsonschema import Draft202012Validator
D = pathlib.Path(__file__).resolve().parents[1]
S = json.loads((D / 'schemas/w12-structures.schema.json').read_text())
def V(name):
    return Draft202012Validator({"$ref": f"#/$defs/{name}", "$defs": S["$defs"]})
plan = {
 'cast.tiny.example.json': 'cast', 'cast.pending.example.json': 'cast',
 'annotations.tiny.example.json': 'annotationTrack',
 'session.tiny.example.json': 'agentSession', 'session.pending.example.json': 'agentSession',
 'deptree.dezoomify-rs.example.json': 'depTree', 'services.escriptorium.example.json': 'serviceList',
 'screenshots.example.json': 'screenshotSet', 'declaration.example.json': 'declarationInput'}
bad = 0
for f, k in plan.items():
    errs = list(V(k).iter_errors(json.loads((D / 'examples' / f).read_text())))
    print(('通过' if not errs else '失败'), f, k, *[e.message for e in errs[:3]])
    bad += bool(errs)
terms = json.loads((D / 'terms.json').read_text())['terms']
te = [e for t in terms for e in V('term').iter_errors(t)]
print(('通过' if not te else '失败'), f'terms.json {len(terms)} 条'); bad += bool(te)
# 反例
neg = [
 ('cast', {"cast_id": "x", "meta": {"recording_id": "R-01", "status": "pending", "nature": "预存回放"}, "events": [{"time": 0, "type": "o", "text": "伪造输出"}], "checkpoints": []}, '待录制却带输出'),
 ('declarationInput', {"tool": "opencode", "model": "m", "dates": "d", "tests": None, "attachments": [], "apiKey": "x"}, '说明草稿带 apiKey'),
 ('agentSession', {"session_id": "x", "meta": {"recording_id": "R-06", "status": "pending", "nature": "预存回放"}, "agent": {"name": "a", "version": "1"}, "steps": [{"index": 1, "mode": "build", "permission_state": "自动执行"}]}, '待录制会话却有步骤'),
]
for k, obj, why in neg:
    ok = not list(V(k).iter_errors(obj))
    print(('错误：未拒绝' if ok else '已拒绝'), why); bad += ok
sys.exit(1 if bad else 0)
