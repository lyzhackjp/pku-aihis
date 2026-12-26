// D24 的判断与选段保存在 JSON 字符串中。允许旧记录缺省字段。
export function checkPageState(ui) {
  if (ui === undefined) return;
  const invalid = () => { throw Error("页面记录格式错误。"); };
  const record = v => v && typeof v === "object" && !Array.isArray(v);
  if (!record(ui)) invalid();
  for (const [key, value] of Object.entries(ui)) {
    if (!key.startsWith("week05/v3/") || typeof value !== "string") invalid();
    if (key !== "week05/v3/rev2/D24") continue;
    let s;
    try { s = JSON.parse(value); } catch { invalid(); }
    if (!record(s)) invalid();
    for (const field of ["report", "query", "manual", "question", "d24terms", "d24answer"])
      if (Object.hasOwn(s, field) && typeof s[field] !== "string") invalid();
    if ("mode" in s && !["sample", "local"].includes(s.mode)) invalid();
    for (const field of ["unit", "through", "unitSize"]) {
      if (!(field in s)) continue;
      const n = s[field];
      if (!(typeof n === "number" || (typeof n === "string" && /^\d+$/.test(n))) ||
          !Number.isSafeInteger(+n) || +n < 0 || (field === "through" && +n > 6) ||
          (field === "unitSize" && +n < 1)) invalid();
    }
    for (const field of ["scopeKeys", "d24scope"])
      if (field in s && (!Array.isArray(s[field]) || s[field].some(x => typeof x !== "string"))) invalid();
    if ("d24grades" in s && !record(s.d24grades)) invalid();
  }
}

// 与通用导入器的 originalParagraph 一致，校订后的文字不替代初读。
async function checkParagraphs(projects, originals, affected) {
  const cache = new Map();
  for (const p of projects) {
    const sources = new Map(p.sources.map(s => [s.id, s.attachments]));
    for (const x of p.segments || []) {
      if (affected && !affected.has(x.attachmentId)) continue;
      if (x.derived || (x.method !== "本机纯文本" && !/^文本段落 /.test(x.locator || ""))) continue;
      const a = sources.get(x.sourceId)?.find(f => f.id === x.attachmentId);
      if (!a || !/\.(txt|md)$/i.test(a.name) || x.pdfPage != null ||
          !Number.isSafeInteger(x.paragraph) || x.paragraph < 1 ||
          x.locator !== "文本段落 " + x.paragraph) throw Error("文本段落定位不符。");
      const file = originals.get(a.id);
      if (!file) continue;
      if (!cache.has(a.id)) cache.set(a.id, (await file.text()).split(/\n\s*\n/).filter(Boolean));
      const text = cache.get(a.id)[x.paragraph - 1], first = x.history?.[0]?.text;
      if (typeof text !== "string" || (x.originalText ?? first ?? x.text) !== text ||
          (first != null && first !== text)) throw Error("文本段落与初读不符。");
    }
  }
}

// 多个项目按编号共用原件。收到的文件、已有登记和本机实物三者必须一致。
export async function checkedFiles(projects, files, digest, required = [], {
  retained = [], lookup = async () => undefined, complete = false,
} = {}) {
  const expected = new Map(), accepted = new Map(), hashes = new Map();
  const attachments = list => list.flatMap(p => p.sources.flatMap(s => s.attachments));
  function register(a) {
    // 同号实物只有一份，不能用它为多条登记反推身份。逐条登记须能独立核对。
    if (expected.has(a.id)) {
      const prior = expected.get(a.id);
      if (!prior || !a.sha256) throw Error("本机同号附件缺少可比对的原件指纹。");
      if (prior !== a.sha256) throw Error("同号附件的原件指纹冲突。");
    }
    expected.set(a.id, a.sha256);
  }
  const incoming = attachments(projects);
  for (const a of incoming) register(a);
  for (const a of attachments(retained)) if (expected.has(a.id)) register(a);
  for (const { id, blob } of files) {
    if (!expected.has(id) || !(blob instanceof Blob)) throw Error("附件与清单不符。");
    const hash = await digest(blob);
    if ((expected.get(id) && expected.get(id) !== hash) ||
        (hashes.has(id) && hashes.get(id) !== hash)) throw Error("附件指纹校验失败。");
    hashes.set(id, hash);
    accepted.set(id, blob);
  }
  // 书目可以没有原件。整包送回、清单明示随包提供的原件不得缺失。
  for (const id of complete ? expected.keys() : required) {
    if (!accepted.has(id)) throw Error("缺少清单中登记的附件。");
  }
  const originals = new Map(accepted);
  for (const [id, registered] of expected) {
    const local = await lookup(id);
    if (!local) continue;
    const wanted = hashes.get(id) || registered;
    if (!wanted || await digest(local) !== wanted) throw Error("本机同号附件无法核对，请检查原件。");
    originals.set(id, local);
  }
  await checkParagraphs(projects, originals);
  // 补交原件时，同时核对将引用它的旧段落，避免写出无法读回的备份。
  await checkParagraphs(retained, originals, expected);
  // 旧格式的实物从本次核验起补记指纹，只修改待接收的项目副本。
  for (const a of incoming) if (!a.sha256 && hashes.has(a.id)) a.sha256 = hashes.get(a.id);
  return accepted;
}
