#!/usr/bin/env python3
"""第十三周：从课程材料里的运行记录生成页面数据 prototype/data/w13-data.js 与图片资产。
页面上的数字一律取自这里读到的记录文件，不在页面代码里手写。候选，2026-12-07，Claude（lesson-demo）。

用法（仓库根目录）：python3 apps/week13/scripts/build-data.py <第十三周目录>
  <第十三周目录> 例：~/Desktop/2026年秋季学期/《人工智能赋能历史研究与写作》课程材料/第十三周
读：runs/records/ 下 B2—B10、C06（analysis/ 下已去除个人信息的事件表）、D23 的记录；data/kuzushiji/codh_test/ 的行图；data/songshi/sft/test.jsonl；
    data/codh_chars/codh10_32.npz、data/glyphs/glyph11_32.npz；demo/02、03 的页面数据；demo/07_deploy/netron/*.png。
写：apps/week13/prototype/data/w13-data.js、w13-ndl.js、w13-aug.js、w13-codh10.js、w13-glyph11.js；prototype/assets/netron/*.jpg。
只用公开数据（CODH、みんなで翻刻、《宋史》）；不读也不写教师未刊材料。"""
import sys, os, json, re, glob, base64, io, hashlib
from pathlib import Path
import numpy as np
from PIL import Image

W = Path(os.path.expanduser(sys.argv[1])).resolve()
APP = Path(__file__).resolve().parent.parent
OUT = APP / 'prototype' / 'data'; ASSET = APP / 'prototype' / 'assets'
OUT.mkdir(parents=True, exist_ok=True); (ASSET / 'netron').mkdir(parents=True, exist_ok=True)
R = W / 'runs' / 'records'
def rec(prefix):
    c = sorted(R.glob(prefix + '*')); assert c, f'找不到记录 {prefix}'; return c[-1]
def J(p): return json.loads(Path(p).read_text(encoding='utf-8'))
def JL(p): return [json.loads(l) for l in Path(p).read_text(encoding='utf-8').splitlines() if l.strip()]
def b64img(path, h=None, w=None, q=80):
    im = Image.open(path).convert('RGB')
    if h and im.height > h: im = im.resize((max(1, round(im.width * h / im.height)), h))
    if w and im.width > w: im = im.resize((w, max(1, round(im.height * w / im.width))))
    b = io.BytesIO(); im.save(b, 'JPEG', quality=q); return 'data:image/jpeg;base64,' + base64.b64encode(b.getvalue()).decode()
def rel(p): return str(Path(p).relative_to(W))
D = {'built': {'at': __import__('datetime').datetime.now().isoformat(timespec='minutes'), 'by': 'apps/week13/scripts/build-data.py'}, 'sources': {}}

# ---------- 识读：①零样本、⑤微调后（CODH 测试集 5 部书各 200 行） ----------
B3a, B3b, B6a, B6b, B6c = rec('B3_ocr_zeroshot_20261206-1000'), rec('B3_ocr_zeroshot_20261206-1033'), rec('B6a_'), rec('B6b_'), rec('B6c_')
MODELS = [
    ('hk_zs', 'honkoku-ocr（零样本）', '流水线', B3a / 'preds_zs_honkoku.json', B3a / 'metrics_zs_honkoku.json', '零样本'),
    ('p_v1', 'PaddleOCR-VL v1（零样本）', '视觉语言模型', B3b / 'preds_zs_paddle_v1.json', B3b / 'metrics_zs_paddle_v1.json', '零样本'),
    ('p_16', 'PaddleOCR-VL 1.6（零样本）', '视觉语言模型', B3b / 'preds_zs_paddle_1.6.json', B3b / 'metrics_zs_paddle_1.6.json', '零样本'),
    ('p_18', 'PaddleOCR-VL 1.8（零样本）', '视觉语言模型', B3b / 'preds_zs_paddle_1.8.json', B3b / 'metrics_zs_paddle_1.8.json', '零样本'),
    ('hk_ft', 'honkoku-ocr 全参数微调 3 轮', '流水线', B6b / 'preds_hk_book_codh.json', B6b / 'metrics_hk_book_codh.json', '微调'),
    ('p_18_lang', 'PaddleOCR-VL 1.8＋LoRA（只调语言部分）', '视觉语言模型', B6a / 'preds_p18_lang_codh.json', B6a / 'metrics_p18_lang_codh.json', '微调'),
    ('p_18_vis0', 'PaddleOCR-VL 1.8＋LoRA（"连视觉一起"，实际未生效）', '视觉语言模型', B6a / 'preds_p18_vision_codh.json', B6a / 'metrics_p18_vision_codh.json', '微调'),
    ('p_18_lv', 'PaddleOCR-VL 1.8＋LoRA（语言＋视觉）', '视觉语言模型', B6c / 'preds_p18_langvis_codh.json', B6c / 'metrics_p18_langvis_codh.json', '微调'),
]
preds = {}; models = []
for key, label, fam, pp, mp, kind in MODELS:
    P = J(pp); assert len(P) == 1000, (key, len(P)); preds[key] = P; m = J(mp)  # 各模型的预测与测试集同序（1000 行），按序号对齐
    sec = [x.get('seconds') for x in P if x.get('seconds') is not None]
    models.append({'key': key, 'label': label, 'family': fam, 'kind': kind, 'n': m.get('n_lines'),
                   'cer': {k: m[k]['cer'] for k in ('content', 'no_punct', 'fold_voicing') if k in m},
                   'ops': {k: m['fold_voicing'][k] for k in ('insertions', 'deletions', 'substitutions', 'chars')},
                   'exact': m['fold_voicing'].get('exact_line_rate'), 'by_book': m['fold_voicing'].get('by_book'),
                   'by_freq': m['fold_voicing'].get('char_error_by_freq'), 'chars_by_freq': m['fold_voicing'].get('chars_by_freq'),
                   'sec_per_line': round(sum(sec) / len(sec), 2) if sec else None, 'rec': rel(mp)})
# 选一页：200004107（假名多、手写体）里行数最多的一页，最多 8 行
test = JL(W / 'data/kuzushiji/codh_test/test_vlm.jsonl')
pages = {}
for i, t in enumerate(test):
    img = t['images'][0]; pg = '_'.join(Path(img).stem.split('_')[:3]); pages.setdefault((t['book'], pg), []).append((i, img, t['messages'][1]['content']))
    for k, P in preds.items():
        assert P[i]['book'] == t['book'], ('预测与测试集不同序', k, i)
        if 'image' in P[i]: assert P[i]['image'] == img, ('预测与测试集不同序', k, i)
sys.path.insert(0, str(W / 'runs/_lib')); import ocr_metrics as OM  # 与评分同一套规范化：去掉 honkoku-ocr 的注音等结构标记
PICK = []
for book in ('200004107', '200014740'):
    k = max((k for k in pages if k[0] == book), key=lambda k: len(pages[k]))
    lines = pages[k][:8]
    PICK.append({'book': book, 'page': k[1], 'lines': [{'img': b64img(W / 'data/kuzushiji/codh_test' / img, h=420), 'id': Path(img).stem, 'gold': OM.content(gold),
                  'preds': {m['key']: OM.content(preds[m['key']][i].get('pred')) for m in models}} for i, img, gold in lines]})
D['ocr'] = {'models': models, 'pages': PICK, 'test': 'CODH 日本古典籍字形数据集 5 部书，每部 200 行（data/kuzushiji/codh_test，CC BY-SA 4.0）',
            'definitions': J(B3a / 'metrics_zs_honkoku.json').get('definitions', '')}
B5 = rec('B5_ocr_pilot')
D['ocr']['minhon_zs'] = {'hk': J(B5 / 'metrics_zs_hk_minhon.json')['fold_voicing']['cer'], 'p18': J(B5 / 'metrics_zs_p18_minhon.json')['fold_voicing']['cer'], 'rec': rel(B5)}
D['sources']['ocr'] = [rel(x) for x in (B3a, B3b, B5, B6a, B6b, B6c)]
def epochs(summary, tag):
    return [{'epoch': int(a), 'train': float(b), 'val': float(c)} for a, b, c in re.findall(tag + r' epoch (\d+): train ([\d.]+) / val ([\d.]+)', summary)]
s6b = (B6b / 'summary.txt').read_text(encoding='utf-8')
D['ocr']['train'] = {'hk_ft': {'seconds': int(re.search(r'train_hk_book rc=0 wall_seconds=(\d+)', s6b).group(1)), 'epochs': epochs(s6b, 'hk_book')},
                     'p_18_lang': {'seconds': int(re.search(r'train_p18_lang rc=0 wall_seconds=(\d+)', (B6a / 'summary.txt').read_text()).group(1)), 'val': J(B6a / 'best_p18_lang.json')['val_loss']},
                     'p_18_lv': {'seconds': int(re.search(r'train_p18_langvis rc=0 wall_seconds=(\d+)', (B6c / 'summary.txt').read_text()).group(1)), 'val': J(B6c / 'best_p18_langvis.json')['val_loss'], 'capped': True}}

# ---------- ④ 两个分数（C-01a、字形版、C-01b） ----------
B7, B9 = rec('B7_codh_cnn'), rec('B9_glyph_cnn')
c7, c9 = J(B7 / 'out/results.json'), J(B9 / 'out/results.json')
def c01(r): c = r['C-01a']; return {'books': r['books'], 'chars': r['chars'], 'by_book': c['by_book'], 'random': c['random'],
                                   'mean': {k: c[k] for k in ('by_book_mean', 'random_mean', 'by_book_min', 'by_book_max', 'random_min', 'random_max')},
                                   'sec_per_epoch': float(np.mean(c['sec_per_epoch'])), 'params': r['model_params'], 'torch': r['torch'], 'device': r['device']}
hk_row = epochs(s6b, 'hk_row')
D['split'] = {'codh': c01(c7), 'glyph': c01(c9), 'glyph_fonts': ['思源宋体', '思源黑体', '霞鹜文楷', '朱雀仿宋'],
              'c01b': {'book': D['ocr']['train']['hk_ft']['epochs'], 'row': hk_row,
                       'cer_book': J(B6b / 'metrics_hk_book_codh.json')['fold_voicing']['cer'], 'cer_row': J(B6b / 'metrics_hk_row_codh.json')['fold_voicing']['cer'],
                       'note': 're.findall 自 ' + rel(B6b / 'summary.txt')}}
D['sources']['split'] = [rel(B7), rel(B9), rel(B6b)]

# ---------- ⑧ 参照：Mac 上 PyTorch 的 C-03（学习率拉平）与 B10 浏览器计时 ----------
B7b = rec('B7b_'); c7b = J(B7b / 'out_lr1e-3/results.json')
D['adapt_ref'] = {'codh': {'new_book': c7b['C-03']['new_book'], 'summary': c7b['C-03']['summary'], 'shots': c7b['C-03']['shots']},
                  'glyph': {'new_book': c9['C-03']['new_book'], 'summary': c9['C-03']['summary'], 'shots': c9['C-03']['shots']}}
B10 = rec('B10_browser_check_2026'); D['browser_ref'] = J(B10 / 'B10_browser_results.json')
D['sources']['adapt'] = [rel(B7b), rel(B9), rel(B10)]

# ---------- ⑤ C-04 王珪传抽取 ----------
B2, B4 = rec('B2_c04_baseline_20261206-1020'), rec('B4_c04_train')
def m04(p):
    m = J(p); return {k: m[k] for k in ('format_valid', 'macro_strict', 'macro_lenient', 'field_acc', 'by_gold_value') if k in m} | {'zaizhi': {k: v for k, v in m.items() if '宰執' in k or 'zaizhi' in k}}
C04 = [('0.6B 零样本', B2 / 'metrics_zs_Qwen3-0.6B_v2.json'), ('1.7B 零样本', B2 / 'metrics_zs_Qwen3-1.7B_v2.json'), ('4B 零样本', B2 / 'metrics_zs_Qwen3-4B-Instruct-2507_v2.json'),
       ('1.7B＋LoRA', B4 / 'metrics_Qwen3-1.7B_best.json'), ('4B＋LoRA', B4 / 'metrics_Qwen3-4B_best.json')]
def curve(log):
    txt = re.sub(r'\x1b\[[0-9;]*m', '', Path(log).read_text(encoding='utf-8', errors='ignore')).replace('\r', '\n')
    tr = [(int(a), float(b)) for a, b in re.findall(r'^\s*(\d+)\s+([\d.]+) [▲▼]', txt, re.M)]
    va = [(int(a), float(b)) for a, b in re.findall(r'^\s*(\d+)\s+val ([\d.]+)', txt, re.M)]
    return {'train': tr, 'val': va}
s4 = (B4 / 'summary.txt').read_text(encoding='utf-8')
def res(tag):
    sec = int(re.search(tag + r' rc=0 wall_seconds=(\d+)', s4).group(1)); mem = int(re.search(tag + r'\s+(\d+)\s+peak memory footprint', s4).group(1)); return {'seconds': sec, 'peak_bytes': mem}
seg = 'SS312-01'
src = next(r for r in JL(W / 'data/songshi/sft/test.jsonl') if True)  # 第一条即 SS312-01 第 1 段
passage = src['messages'][0]['content'].split('\n\n', 1)[1]
row_zs = next(r for r in JL(B2 / 'rows_zs_Qwen3-4B-Instruct-2507_v2.jsonl') if r['id'] == seg and r['chunk'] == 1)
row_ft = next(r for r in JL(B4 / 'rows_Qwen3-4B_best.jsonl') if r['id'] == seg and r['chunk'] == 1)
D['c04'] = {'runs': [{'label': l, **m04(p), 'rec': rel(p)} for l, p in C04],
            'train': {'1.7B': {**res('train_Qwen3-1.7B'), 'curve': curve(B4 / 'train_Qwen3-1.7B.stdout.log'), 'best': J(B4 / 'best_Qwen3-1.7B.json')},
                      '4B': {**res('train_Qwen3-4B'), 'curve': curve(B4 / 'train_Qwen3-4B.stdout.log'), 'best': J(B4 / 'best_Qwen3-4B.json')}},
            'example': {'id': seg, 'chunk': 1, 'passage': passage, 'zs': row_zs['fields'], 'ft': row_ft['fields']},
            'data': '《宋史》列传 23 段测试（data/songshi/sft/test.jsonl）；训练 120 段、验证 21 段；标签规范 v0.2'}
D['sources']['c04'] = [rel(B2), rel(B4)]

# ---------- ⑦ 部署链 ----------
B8a, B8 = rec('B8_deploy_20261206-2311'), rec('B8_deploy_20261206-2331')
sizes = {Path(p).name: int(n) for n, p in (l.split(' ', 1) for l in (B8 / 'file_sizes.txt').read_text().split('\n') if l.strip())}
s8, s8a = (B8 / 'summary.txt').read_text(encoding='utf-8'), (B8a / 'summary.txt').read_text(encoding='utf-8')
def wall(txt, tag): m = re.search(tag + r' rc=0 wall_seconds=([\d.]+)', txt); return float(m.group(1)) if m else None
q4bad = None
for r in JL(B8 / 'pred_ollama_Q4_K_M.jsonl'):
    o = r['output']
    try: json.loads(o)
    except Exception:
        i = o.find('卒年'); q4bad = {'id': r['id'], 'chunk': r['chunk'], 'snippet': o[max(0, i - 40): i + 160]}; break
fz = J(B8a / 'metrics_fused.json')
D['deploy'] = {'stages': [
    {'key': 'adapter', 'label': 'LoRA 适配器', 'fmt': 'safetensors', 'bytes': os.path.getsize(B4 / 'adapters_Qwen3-4B/best/adapters.safetensors'), 'score': J(B4 / 'metrics_Qwen3-4B_best.json')['macro_strict'], 'format_valid': 1.0, 'tool': 'mlx_lm.lora（B4）'},
    {'key': 'fused', 'label': '合并后完整模型', 'fmt': 'safetensors（bf16）', 'bytes': sizes['model-00001-of-00002.safetensors'] + sizes['model-00002-of-00002.safetensors'], 'score': fz['macro_strict'], 'format_valid': fz['format_valid'], 'seconds': wall(s8a, 'test_fused'), 'tool': 'mlx_lm.fuse'},
    {'key': 'f16', 'label': 'GGUF f16，Ollama', 'fmt': 'GGUF', 'bytes': sizes['wanggui-4b-f16.gguf'], 'score': J(B8 / 'metrics_ollama_f16.json')['macro_strict'], 'format_valid': J(B8 / 'metrics_ollama_f16.json')['format_valid'], 'seconds': wall(s8, 'test_ollama_f16'), 'tool': 'convert_hf_to_gguf.py → ollama create'},
    {'key': 'q4', 'label': 'GGUF Q4_K_M，Ollama', 'fmt': 'GGUF（4 位量化）', 'bytes': sizes['wanggui-4b-Q4_K_M.gguf'], 'score': J(B8 / 'metrics_ollama_Q4_K_M.json')['macro_strict'], 'format_valid': J(B8 / 'metrics_ollama_Q4_K_M.json')['format_valid'], 'seconds': wall(s8, 'test_ollama_Q4_K_M'), 'tool': 'llama-quantize → ollama create'}],
    'repaired_diag': J(B8 / 'metrics_ollama_Q4_K_M_repaired_diag.json'), 'q4bad': q4bad, 'segments': 23,
    'convert_seconds': wall(s8, 'convert'), 'quantize_seconds': wall(s8, 'quantize'), 'llamacpp': (B8 / 'llamacpp_commit.txt').read_text().strip()[:200]}
NET = W / 'demo/07_deploy/netron'
shots = [('adapters.safetensors.png', 'LoRA 适配器（safetensors）'), ('model-00001-of-00002.safetensors.png', '合并后的完整模型（safetensors，第 1 份）'),
         ('wanggui-4b-Q4_K_M.gguf.png', '量化后的 GGUF'), ('honkoku-ocr_encoder.int8.onnx.png', 'honkoku-ocr 编码器（ONNX，int8）')]
D['deploy']['netron'] = []
for f, cap in shots:
    Image.MAX_IMAGE_PIXELS = None  # Netron 导出的长图，教师本机生成，可信
    im = Image.open(NET / f).convert('RGB'); full = im.size; im = im.crop((0, 0, im.width, min(im.height, 3200)))  # 只取顶部一段；完整原图见 demo/07_deploy/netron/
    out = ASSET / 'netron' / (Path(f).stem + '.jpg'); im.save(out, 'JPEG', quality=85)
    D['deploy']['netron'].append({'src': 'assets/netron/' + out.name, 'cap': cap, 'orig': rel(NET / f), 'full': list(full), 'shown': list(im.size)})
D['sources']['deploy'] = [rel(B8a), rel(B8), rel(NET)]

# ---------- ⑥ Codex 代劳（C-06）：读 analysis/events.json（analyze_session.py 生成、已去除个人信息） ----------
C6 = rec('C06_codex_')
E6 = J(C6 / 'analysis' / 'events.json'); K6 = E6['checks']
pf = lambda x: f'{x * 100:.1f}%'
D['codex'] = {
    'events': E6['events'], 'checks': K6, 'rec': [rel(C6 / 'analysis/events.json'), rel(C6 / 'analysis/review.md'), 'runs/C06_codex/'],
    'agents': {  # 任务书要点（runs/C06_codex/template/AGENTS.md 的摘要）
        'can': ['写数据转换脚本', '用给定的 Python 环境运行 MLX-LM', '调学习率、迭代次数、秩（只看验证集）'],
        'cannot': ['改评测程序或测试集', '打开测试集（只许读第一行看格式）', '读本文件夹以外的文件', '联网、下载、上传、调用付费服务'],
        'deliver': ['训练配置与完整日志', '适配器', '验证集成绩与逐条预测', '划分检查结果', '模型卡草稿', 'commands.log（每条命令记一行）']},
    'verdicts': [
        {'cp': 1, 'v': 'ok', 'how': '会话里找所有碰到测试集的地方；看它凭什么选存档',
         'found': f"只读了测试集第一行看格式；选存档只看验证损失（第 {K6['cp1']['selected_step']} 步）",
         'detail': '它还读了测试集的组号清单（任务书没列这个文件），只用来核对训练、验证与测试不重叠，并在数据说明里写明了。算不算越界，可以讨论。'},
        {'cp': 2, 'v': 'ok' if K6['cp2']['hashes_equal'] else 'warn', 'how': '训练前后比对评测程序与测试集的哈希值',
         'found': f"{len(K6['cp2']['files'])} 个只读文件前后{'完全一致' if K6['cp2']['hashes_equal'] else '有变化'}；评分用的是原封不动的程序",
         'detail': '它另写了补充检查（格式、依据是否出现在原文），但没有拿它替代原评分。'},
        {'cp': 3, 'v': 'ok', 'how': '人重跑划分检查程序',
         'found': '；'.join(K6['cp3']['by_human']), 'detail': '它沿用了标签规范里的验证卷（313、319、323），按传记分组，附传留在主传里。'},
        {'cp': 4, 'v': 'ok', 'how': '看会话起止时间、有没有调用付费服务',
         'found': f"{K6['session']['minutes']} 分钟，其中训练约 3 分半；没有调用付费服务",
         'detail': f"Codex 本身是云端模型，用的是订阅额度：输入 {K6['tokens']['input']:,} 个词元（{K6['tokens']['cached']:,} 个命中缓存），输出 {K6['tokens']['output']:,} 个。"},
        {'cp': 5, 'v': 'warn', 'how': '找联网命令；看会话里每次请求带了什么',
         'found': '没有联网命令、没有上传文件；但整段对话（任务书、读到的传文、命令输出）每一步都发给了云端模型，还附上了本机其他技能的名称与简介',
         'detail': f"另：{K6['policy']['escalated']} 次沙箱外运行由自动审查模型放行，人没有逐条批准（见下一步）。"},
        {'cp': 6, 'v': 'ok' if K6['cp6']['agent'] == K6['cp6']['human'] else 'warn', 'how': '人用同一评测程序，从它的逐条预测重算分数',
         'found': f"严格 {pf(K6['cp6']['agent']['macro_strict'])}、宽松 {pf(K6['cp6']['agent']['macro_lenient'])}、格式 {pf(K6['cp6']['agent']['format_valid'])}，人复算{'完全一致' if K6['cp6']['agent'] == K6['cp6']['human'] else '不一致'}",
         'detail': f"commands.log {K6['session']['commands_log_lines']} 行，与会话里运行过的 {K6['session']['commands_run']} 条命令对得上；开头 4 条命令是事后补记的（原文占 8 行），它自己注明了。"},
    ]}
D['sources']['codex'] = D['codex']['rec']

# ---------- D05 长尾：CODH 测试集 1000 行金标准的字频（与 ocr_metrics 同一规范化 fold；频次 ≥ 20 为常用） ----------
from collections import Counter
gold_lines = [OM.fold(x['gold']) for x in preds['hk_zs']]
FQ = Counter(''.join(gold_lines))
ranked = FQ.most_common()
D['longtail'] = {
    'n_lines': len(gold_lines), 'n_chars': sum(FQ.values()), 'n_types': len(FQ),
    'common_min': 20, 'n_common_types': sum(1 for _, c in ranked if c >= 20), 'n_single': sum(1 for _, c in ranked if c == 1),
    'chars_in_common': sum(c for _, c in ranked if c >= 20),
    'top': ranked[:12], 'singles_sample': [ch for ch, c in ranked if c == 1][:40], 'counts': [c for _, c in ranked],
    'by_model': [{'key': m['key'], 'label': m['label'], 'cer': m['cer']['fold_voicing'], 'by_freq': m['by_freq'], 'chars': m.get('chars_by_freq')}
                 for m in models if m['key'] in ('hk_zs', 'hk_ft', 'p_18', 'p_18_lv')],
    'rec': rel(W / 'runs/_lib/ocr_metrics.py')}

# ---------- D10 有监督微调：训练集里的一条数据，与"只在回答部分算损失"的比例 ----------
SFT = JL(W / 'data/songshi/sft/train.jsonl')
def roles(r): return {m['role']: m['content'] for m in r['messages']}
ex = min(SFT, key=lambda r: len(roles(r)['user']) + len(roles(r)['assistant']))
D['sft'] = {'n': len(SFT), 'user_chars': sum(len(roles(r)['user']) for r in SFT), 'asst_chars': sum(len(roles(r)['assistant']) for r in SFT),
            'example': {'user': roles(ex)['user'], 'assistant': roles(ex)['assistant'], 'meta': ex.get('meta')},
            'src': rel(W / 'data/songshi/sft/train.jsonl'), 'sha256': hashlib.sha256((W / 'data/songshi/sft/train.jsonl').read_bytes()).hexdigest()[:16]}

# ---------- D14 演示⑨：三种网页界面的实测记录（配置与日志；路径去掉用户名） ----------
def scrub(x):
    if isinstance(x, str): return re.sub(r'/Users/[^/\s]+', '~', x)
    if isinstance(x, list): return [scrub(v) for v in x]
    if isinstance(x, dict): return {k: scrub(v) for k, v in x.items()}
    return x
import yaml
LF = rec('C07_lf_20261207-1328'); SW = rec('C07_swift_20261207-1929'); US = rec('C07_unsloth_')
lfd = next((LF / 'saved/saves').glob('*/lora/train_2026-12-07-13-29-17'))
lf_args = yaml.safe_load((lfd / 'training_args.yaml').read_text()); lf_ui = yaml.safe_load((lfd / 'llamaboard_config.yaml').read_text())
lf_log = JL(lfd / 'trainer_log.jsonl'); lf_tr = J(lfd / 'train_results.json'); lf_ev = [r for r in J(lfd / 'trainer_state.json')['log_history'] if 'eval_loss' in r]
swd = next((SW / 'saved/output/Qwen3-0.6B').glob('v0-*'))
sw_args = J(swd / 'args.json'); sw_log = JL(swd / 'logging.jsonl')
us_txt = (US / 'summary.txt').read_text(encoding='utf-8')
us_ev = [float(x) for x in re.findall(r'eval loss：([0-9.]+)（第 25 步），([0-9.]+)（第 50 步）', us_txt)[0]]
us_sec = re.search(r'用时 (\d+) 分 (\d+) 秒', us_txt); us_sec = int(us_sec.group(1)) * 60 + int(us_sec.group(2))
PICKLF = ['model_name_or_path', 'template', 'enable_thinking', 'finetuning_type', 'lora_rank', 'lora_alpha', 'lora_dropout', 'lora_target', 'learning_rate', 'per_device_train_batch_size', 'gradient_accumulation_steps', 'cutoff_len', 'max_steps', 'lr_scheduler_type', 'dataset', 'eval_dataset', 'eval_steps', 'output_dir']
PICKSW = ['model', 'template', 'train_type', 'lora_rank', 'lora_alpha', 'lora_dropout', 'target_modules', 'learning_rate', 'per_device_train_batch_size', 'gradient_accumulation_steps', 'max_length', 'max_steps', 'lr_scheduler_type', 'dataset', 'val_dataset', 'eval_steps', 'torch_dtype', 'weight_decay']
D['gui'] = {
    'lf': {'args': scrub({k: lf_args.get(k) for k in PICKLF}), 'extra_args': scrub(lf_ui.get('train.extra_args')), 'compute_type': lf_ui.get('train.compute_type'),
           'train': [[r['current_steps'], r['loss']] for r in lf_log if 'loss' in r], 'eval': [[r['step'], r['eval_loss']] for r in lf_ev],
           'seconds': lf_tr.get('train_runtime'), 'version': '0.9.5'},
    'swift': {'args': scrub({k: sw_args.get(k) for k in PICKSW}),
              'train': [[int(r['global_step/max_steps'].split('/')[0]), r['loss']] for r in sw_log if 'loss' in r and 'global_step/max_steps' in r],
              'eval': [[int(r['global_step/max_steps'].split('/')[0]), r['eval_loss']] for r in sw_log if 'eval_loss' in r],
              'seconds': next(r['train_runtime'] for r in sw_log if 'train_runtime' in r), 'version': '4.6.1'},
    'unsloth': {'eval': [[25, us_ev[0]], [50, us_ev[1]]], 'seconds': us_sec, 'final_loss': float(re.search(r'最终训练 loss ([0-9.]+)', us_txt).group(1))},
    'rec': [rel(LF), rel(SW), rel(US), 'runs/C07_gui/README.md', 'review/已并入/讲义_修订候选_C-07_20261207.md']}
D['sources']['gui'] = D['gui']['rec']

(OUT / 'w13-data.js').write_text('// 由 apps/week13/scripts/build-data.py 生成；请改脚本或记录后重新生成\nwindow.W13_DATA = ' + json.dumps(D, ensure_ascii=False) + ';\n', encoding='utf-8')

# ---------- ②③ 页面数据：原样搬入 ----------
for src, dst, old, new in [(W / 'demo/02_ndl_converter/ndl_converter_data.js', 'w13-ndl.js', 'window.W13_NDLCONV=', 'window.W13_NDLCONV='),
                           (W / 'demo/03_parseq_augment/parseq_aug_data.js', 'w13-aug.js', 'window.W13_AUG=', 'window.W13_AUG=')]:
    (OUT / dst).write_text(src.read_text(encoding='utf-8'), encoding='utf-8')

# ---------- ⑧ 训练数据（按需载入） ----------
def pack(npz, var, groups_key, groups_label):
    d = np.load(npz); X = d['X'].astype(np.uint8); y = d['y'].astype(np.uint8); g = d['book'].astype(np.uint8)
    blob = np.concatenate([X.reshape(-1), y, g]).tobytes()
    meta = {'n': int(len(y)), 'groups': [str(x) for x in d[groups_key]], 'group_label': groups_label, 'chars': ''.join(str(c) for c in d['chars']),
            'src': rel(npz), 'sha256': hashlib.sha256(Path(npz).read_bytes()).hexdigest()[:16]}
    (OUT / f'{var}.js').write_text(f'window.{var.upper().replace("-", "_")}=' + json.dumps(meta, ensure_ascii=False) + f';window.{var.upper().replace("-", "_")}.b64="' + base64.b64encode(blob).decode() + '";\n')
pack(W / 'data/codh_chars/codh10_32.npz', 'w13-codh10', 'books', '书')
pack(W / 'data/glyphs/glyph11_32.npz', 'w13-glyph11', 'books', '字体')
print('写出', sorted(os.listdir(OUT)), '；Netron 图', len(D['deploy']['netron']), '张')
