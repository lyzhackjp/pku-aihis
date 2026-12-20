// 候选，未经教师确认。只在内存中改动公开样本，不读本机材料包。
import assert from 'node:assert/strict';
import test from 'node:test';
import path from 'node:path';
import {read, syncReadme} from './release-catalog.mjs';
import {allowCopy, checkPack} from './release-checks.mjs';

test('README 与实际页表一致', () => syncReadme());
test('只看应用内部的相对路径', () => {
  const source = path.resolve('private', 'tmp', 'apps', 'week11');
  for (const name of ['data/data.js', 'index.html', 'private-note.txt'])
    assert(allowCopy(source, path.join(source, name)));
  for (const name of ['private/notes.txt', 'a/inputs/input.js', 'local-only', 'x.map', 'a/PRIVATE/raw'])
    assert(!allowCopy(source, path.join(source, name)));
});
const sample = await read('apps/week11/prototype/data/w11-public.js');
const start = sample.indexOf('window.W11_PUBLIC = ') + 'window.W11_PUBLIC = '.length;
test('已发布的第十一周材料包', () => checkPack(sample));
function reject(label, mutate, message) {
  test(label, () => {
    const value = JSON.parse(sample.slice(start).trim().slice(0, -1));
    mutate(value);
    const text = sample.slice(0, start) + JSON.stringify(value) + ';';
    assert.throws(() => checkPack(text), message);
  });
}
reject('公开包混入回放', x => x.replays.push({text: 'example'}), /回放/);
reject('回放误作空字符串', x => x.replays = '', /回放/);
reject('教师答案即使为空也拦截', x => x.teacher = {}, /教师字段/);
reject('原页字段即使为空也拦截', x => x.page_images = [], /原页/);
reject('增加未列名的 Word 文件', x => x.docx['extra.docx'] = '', /样稿名单/);
reject('同名样稿被替换', x => x.docx['jia_draft.docx'] = '', /审核基线/);
reject('本机条目写入正文', x => x.packs[0].entries.find(e => e.visibility === '本机材料包').text = 'example', /出现正文/);
test('拒绝附加脚本', () => assert.throws(() => checkPack(sample + 'void 0;'), /非法 JSON/));
