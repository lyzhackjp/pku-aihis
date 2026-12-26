import test from 'node:test';
import assert from 'node:assert/strict';
import { sha256 } from '../../../packages/course-project/project.mjs';
import { checkedFiles, checkPageState } from '../src/assets/revision/attachment-check.mjs';

const first = {id: 'scan', blob: new Blob(['第一页'])};
const other = {id: 'text', blob: new Blob(['第二页'])};
const bad = {...other, blob: new Blob(['已损坏'])};
const scan = {id: first.id, sha256: await sha256(first.blob)};
const text = {id: other.id, sha256: await sha256(other.blob)};
const project = (...attachments) => ({sources:[{attachments}]});
const paired = [project(scan, text)];

test('校验原件，允许多份材料共用同一原件', async () => {
  const accepted = await checkedFiles([...paired,project(scan)], [first,other,first],sha256,['scan','text']);
  assert.deepEqual([...accepted.keys()], ['scan','text']);
  assert.equal(await accepted.get('text').text(), '第二页');
});
test('只损坏后一份附件，即使清单仍有效也拒收整批', async () => {
  await assert.rejects(checkedFiles(paired,[first,bad],sha256), /附件指纹校验失败/);
});
test('不接收未登记的附件或非文件内容', async () => {
  await assert.rejects(checkedFiles([project(scan)],[other],sha256), /清单/);
  await assert.rejects(checkedFiles(paired,[{id:'scan',blob:'x'}],sha256), /清单/);
});
test('缺少随包提供的原件时拒收，保留旧书目和明确缺件的兼容性', async () => {
  await assert.rejects(checkedFiles(paired,[first],sha256,['text']), /缺少/);
  assert.equal((await checkedFiles(paired,[],sha256)).size,0);
  assert.equal((await checkedFiles([project({id:'scan'})],[first],sha256)).size,1);
});
test('不同条目声明同号异件或同号实物不同时拒收', async () => {
  await assert.rejects(checkedFiles([...paired,project({...text,id:'scan'})],[first],sha256), /冲突/);
  await assert.rejects(checkedFiles([project({id:'text'})],[other,bad],sha256), /指纹/);
});
test('未随包提供的同号附件仍须与留存项目和本机实物相符', async () => {
  const prior = project({...text, id:'scan'});
  await assert.rejects(checkedFiles([project(scan)],[],sha256,[],{retained:[prior]}), /冲突/);
  const lookup = async () => other.blob;
  await assert.rejects(checkedFiles([project(scan)],[],sha256,[],{lookup}), /本机同号/);
  await assert.rejects(checkedFiles([project({id:'scan'})],[first],sha256,[],{lookup}), /本机同号/);
  assert.equal((await checkedFiles([project(text)],[],sha256,[],{lookup})).size,0);
});
test('完整送回必须附齐原件，旧文件首次入库补记指纹', async () => {
  await assert.rejects(checkedFiles(paired,[first],sha256,[],{complete:true}), /缺少/);
  const copy={id:'scan'};
  await checkedFiles([project(copy)],[first],sha256);
  assert.equal(copy.sha256,scan.sha256);
});
test('缺少原件及指纹的旧登记不会被后来同号的原件补错', async () => {
  const retained = [project({id:'scan'})];
  await assert.rejects(checkedFiles([project(scan)],[first],sha256,[],{retained}), /本机同号/);
  await assert.rejects(checkedFiles(retained,[],sha256,[],{retained:[project(scan)]}), /同号/);
  assert.equal(retained[0].sources[0].attachments[0].sha256,undefined);
  const lookup = async () => first.blob;
  await assert.rejects(checkedFiles([project(scan)],[first],sha256,[],{retained,lookup}), /同号/);
  assert.equal((await checkedFiles([project(scan)],[first],sha256,[],{retained:[project(scan)],lookup})).size,1);
});
test('恢复前核对 D24 判断和选段，兼容旧记录和非 JSON 设置', () => {
  const ui = value => ({'week05/v3/rev2/D24':value});
  checkPageState();
  checkPageState({'week05/v3/embeddingHost':'local', ...ui('{"report":"待核","through":"6","unit":1}')});
  for (const value of ['{','[]','null','42','{"report":false}','{"unit":-1}','{"through":7}','{"unitSize":0}'])
    assert.throws(() => checkPageState(ui(value)), /页面记录/);
});
test('纯文本核对定位与原件，允许已校订正文，拒绝错标或调换原读', async () => {
  const file={id:'txt',blob:new Blob(['甲\n\n乙'])};
  const s={id:'s',attachments:[{id:'txt',name:'test.txt'}]};
  const x={sourceId:'s',attachmentId:'txt',method:'本机纯文本',paragraph:2,locator:'文本段落 2',
           text:'乙改',originalText:'乙',history:[{text:'乙'}]};
  const check=patch=>checkedFiles([{sources:[s],segments:[{...x,...patch}]}],[file],sha256);
  await check({});
  for(const patch of [{locator:'文本段落 1'},{paragraph:1,locator:'文本段落 1'},{history:[{text:'甲'}]}])
    await assert.rejects(check(patch), /文本段落/);
});
test('同包只要有一条同号登记没有指纹，不能用另一份材料的原件代填', async () => {
  const a={id:'scan',name:'grain.txt'};
  for (const rows of [[project(a),project(scan)],[project(scan),project(a)],[project(a,a)]])
    await assert.rejects(checkedFiles(rows,[first],sha256), /同号/);
  assert.equal(a.sha256,undefined);
});
test('另一项目后来补齐同号原件，所有将共用它的旧段落都须回到原文', async () => {
  const file={id:'txt',blob:new Blob(['甲\n\n乙'])};
  const a={id:'txt',name:'test.txt',sha256:await sha256(file.blob)};
  const row=n=>({sources:[{id:'s',attachments:[a]}],segments:[{
    sourceId:'s',attachmentId:'txt',method:'本机纯文本',text:'乙',paragraph:n,locator:'文本段落 '+n,
  }]});
  const send=retained=>checkedFiles([row(2)],[file],sha256,[],{retained});
  await assert.rejects(send([row(1),row(2)]), /文本段落/);
  await assert.rejects(send([row(2),row(1)]), /文本段落/);
  assert.equal((await send([row(2)])).size,1);
});
