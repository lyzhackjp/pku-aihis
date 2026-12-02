#!/usr/bin/env node
// 汇集第十二周页面要读的数据，写成 prototype/data/w12-data.js（window.W12_DATA）。
// 来源都在仓库里：docs/week12（页表、词表、静态表、回放）、apps/week12/tests/fixtures（固定例子用的原文件）。
// 回放：docs/week12/recordings/<R-xx>/meta.json 与同目录的 .cast、.txt、.diff；没有目录的编号一律按"待课前录制"处理。
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const app = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const docs = path.resolve(app, '../../docs/week12');
const J = (p) => JSON.parse(fs.readFileSync(p, 'utf8'));
const T = (p) => fs.readFileSync(p, 'utf8');

const R_IDS = Array.from({ length: 15 }, (_, i) => `R-${String(i + 1).padStart(2, '0')}`);
const recDir = path.join(docs, 'recordings');
const recordings = {};
for (const id of R_IDS) {
  const d = path.join(recDir, id);
  if (!fs.existsSync(path.join(d, 'meta.json'))) { recordings[id] = { recording_id: id, status: 'pending', files: {}, images: [] }; continue; }
  const meta = J(path.join(d, 'meta.json'));
  const files = {};
  const images = [];
  for (const f of fs.readdirSync(d)) {
    if (f === 'meta.json' || f.startsWith('.')) continue;
    if (/\.(png|jpe?g|gif|webp)$/i.test(f)) {           // 截图：复制到 prototype/assets/rec/<编号>/，数据里只记路径
      const dst = path.join(app, 'prototype/assets/rec', id); fs.mkdirSync(dst, { recursive: true });
      fs.copyFileSync(path.join(d, f), path.join(dst, f)); images.push(`assets/rec/${id}/${f}`);
    } else files[f] = T(path.join(d, f));
  }
  recordings[id] = { ...meta, files, images };
}

const dz = path.join(docs, 'data/dezoomify-rs-562e87e');
const fx = path.join(app, 'tests/fixtures');
const data = {
  built: new Date().toISOString().slice(0, 10),
  terms: J(path.join(docs, 'terms.json')).terms,
  static: J(path.join(docs, 'data/w12-static.json')),
  iiif: J(path.join(docs, 'iiif-candidates.json')).candidates,
  iiifInfo: { 'jp-kyoto-RB00000128': J(path.join(fx, 'kyoto-RB00000128_00001.info.json')), 'jp-kyoto-RB00000141': J(path.join(fx, 'kyoto-RB00000141_00002.info.json')), 'cn-si-F1909.208': J(path.join(fx, 'si-FS-7462_16.info.json')) },
  services: J(path.join(docs, 'examples/services.escriptorium.example.json')),
  dezoomify: {
    commit: '562e87e', license: 'GPL-3.0',
    cargoToml: T(path.join(fx, 'dezoomify-rs-562e87e/Cargo.toml')),
    cargoLock: T(path.join(fx, 'dezoomify-rs-562e87e/Cargo.lock')),
    files: Object.fromEntries(fs.readdirSync(dz).map((f) => [f, T(path.join(dz, f))])),
  },
  declaration: J(path.join(docs, 'examples/declaration.example.json')),
  cases: J(path.join(docs, 'data/cases.json')),
  mutmut: J(path.join(docs, 'data/mutmut.json')),
  pypi: J(path.join(docs, 'data/pypi-check.json')),
  resources: J(path.join(docs, 'data/resources.json')),
  c06: fs.existsSync(path.join(docs, 'recordings/C-06/记录.md')) ? T(path.join(docs, 'recordings/C-06/记录.md')) : null,
  recordings,
};
// 其余两张候选图的 info.json 摘要（2026-12-02 读取；技术元数据）
data.iiifInfo['world-stanford-pd875sq8724'] = { '@id': 'https://stacks.stanford.edu/image/iiif/pd875sq8724/pd875sq8724_00_0001', width: 13475, height: 9820, tiles: [{ width: 1024, height: 1024, scaleFactors: [1, 2, 4, 8, 16, 32, 64, 128] }] };
data.iiifInfo['jp-ndl-1286654'] = { '@id': 'https://dl.ndl.go.jp/api/iiif/1286654/R0000001', width: 6140, height: 10528, tiles: [{ width: 1024, scaleFactors: [1, 2, 4, 8, 16, 32] }] };

const out = path.join(app, 'prototype/data/w12-data.js');
fs.mkdirSync(path.dirname(out), { recursive: true });
fs.writeFileSync(out, `/* 由 apps/week12/scripts/build-data.mjs 生成，勿手改。 */\nwindow.W12_DATA = ${JSON.stringify(data)};\n`);
const done = Object.values(recordings).filter((r) => r.status !== 'pending').map((r) => r.recording_id);
console.log(`已生成 prototype/data/w12-data.js：词条 ${data.terms.length}；回放 ${done.length} 份（${done.join('、') || '无'}），其余待课前录制。`);
