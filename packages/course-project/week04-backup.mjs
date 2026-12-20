/**
 * Convert a fourth-week complete course backup into the shared course project.
 *
 * Input: the backup's top-level entries as {path: Uint8Array}, plus an unzip
 * function for the nested patchouli.zip (fflate.unzipSync or a JSZip adapter).
 * The backup contains patchouli.zip (library.sqlite + files/*.pdf),
 * reading-records.json and browser-drafts.json.
 *
 * Every converted text segment keeps the week-04 identity it came from:
 * document instance, PDF page, tree revision and box, so a citation can be
 * resolved again as patchouli://texts/{doc}/page-{n}.md?rev=…&box=….
 */
import { openSqlite } from "./sqlite-read.mjs";
import { SCHEMA, validateProject } from "./project.mjs";

export function week04Locator(pdfPage, printedPage, ordinal) {
  if (!Number.isSafeInteger(ordinal) || ordinal < 0) throw Error("第四周文本块序号无效。");
  return `PDF页序${pdfPage}${printedPage ? "；印刷页" + printedPage : ""}；第四周文本块${ordinal + 1}`;
}

export function isWeek04Backup(paths) {
  const names = new Set(paths.map((p) => p.replace(/^.*\//, "")));
  return names.has("patchouli.zip") && names.has("reading-records.json");
}

const safe = (x) => String(x).replace(/[^A-Za-z0-9_-]/g, "-");
async function sha256(bytes) {
  const d = await crypto.subtle.digest("SHA-256", bytes);
  return [...new Uint8Array(d)].map((b) => b.toString(16).padStart(2, "0")).join("");
}
function json(value, fallback) {
  try {
    if (value == null) return fallback;
    if (typeof value !== "string") throw Error();
    return JSON.parse(value);
  } catch {
    throw Error("第四周题录元数据损坏，无法恢复。");
  }
}
// Never interpret a damaged record file as a deliberately empty log.
function parseRecords(bytes, label) {
  try {
    return JSON.parse(new TextDecoder("utf-8", { fatal: true }).decode(bytes));
  } catch {
    throw Error(label + "损坏，无法恢复。");
  }
}
function creators(row) {
  return json(row.creators_json, [])
    .map((c) => c.literal || [c.family, c.given].filter(Boolean).join(c.family && /[぀-鿿]/.test(c.family) ? "" : ", "))
    .filter(Boolean)
    .join("；");
}
// A missing legacy origin is different from a present but damaged one.
export function week04Origin(item) {
  const fields = json(item.custom_fields_json, {});
  const tags = json(item.tags_json, []);
  if (!fields || typeof fields !== "object" || Array.isArray(fields) ||
      !Array.isArray(tags) || tags.some(t => typeof t !== "string"))
    throw Error("第四周题录元数据格式错误。");
  const hasOrigin = Object.hasOwn(fields, "x-pku-material-origin");
  const origin = hasOrigin ? fields["x-pku-material-origin"] : {};
  if (hasOrigin && (!origin || typeof origin !== "object" || Array.isArray(origin) ||
      typeof origin.kind !== "string" || !origin.kind.trim()))
    throw Error("第四周材料角色记录不完整。");
  const teacher = [origin.kind, ...tags].find(k => /^教师研究/.test(k?.trim()));
  const kind = teacher?.trim() || (hasOrigin ? origin.kind.trim() : "课程材料");
  if (!teacher && hasOrigin && !["史料", "二手文献", "课程材料"].includes(kind))
    throw Error("第四周材料角色无法辨认。");
  return { ...origin, kind };
}

/**
 * @param {Record<string, Uint8Array>} entries
 * @param {(bytes: Uint8Array) => any} unzip
 * @param {{onProgress?: (message: string) => void}} [options]
 */
export async function convertWeek04Backup(entries, unzip, { onProgress = (_message) => {} } = {}) {
  const top = Object.fromEntries(Object.entries(entries).map(([k, v]) => [k.replace(/^.*\//, ""), v]));
  if (!isWeek04Backup(Object.keys(top))) throw Error("这不是第四周完整课程备份（缺少 patchouli.zip 或 reading-records.json）。");
  const reading = parseRecords(top["reading-records.json"], "第四周阅读记录");
  if (reading?.schema !== "pku-reading-records/v1" || !Array.isArray(reading.runs) ||
      reading.runs.some((r) => typeof r?.id !== "string" || !r.id || typeof r.itemId !== "string" || !r.itemId))
    throw Error("第四周阅读记录格式错误。");
  const drafts = top["browser-drafts.json"] ? parseRecords(top["browser-drafts.json"], "第四周独立草稿") : null;
  if (top["browser-drafts.json"] && (!drafts?.values || typeof drafts.values !== "object" ||
      Array.isArray(drafts.values) || Object.values(drafts.values).some((v) => typeof v !== "string")))
    throw Error("第四周独立草稿格式错误。");
  onProgress("正在展开第四周书库…");
  const inner = await unzip(top["patchouli.zip"]);
  const sqliteKey = Object.keys(inner).find((k) => /(^|\/)library\.sqlite$/.test(k));
  if (!sqliteKey) throw Error("patchouli.zip 内缺少 library.sqlite。");
  const db = openSqlite(inner[sqliteKey]);
  const lib = db.rows("library_metadata")[0] || {};
  const items = db.rows("items").filter((i) => !i.deleted_at && !i.merged_into_item_id);
  const documents = db.rows("document_instances");
  const instances = documents.filter((d) => d.status !== "deprecated");
  const assets = new Map(db.rows("file_assets").map((a) => [a.file_asset_id, a]));
  const docs = new Set(documents.map((d) => d.document_instance_id));
  const pages = new Map(), byDocument = new Map();
  for (const p of db.rows("pages")) {
    if (!p.page_id || pages.has(p.page_id) || !docs.has(p.document_instance_id))
      throw Error("第四周页记录缺少对应文档或页编号重复。");
    pages.set(p.page_id, p);
    if (!byDocument.has(p.document_instance_id)) byDocument.set(p.document_instance_id, []);
    byDocument.get(p.document_instance_id).push(p);
  }
  const units = db.rows("search_units").filter((u) => !u.superseded_by_unit_id);
  for (const u of units) {
    if (!u.document_instance_id || !docs.has(u.document_instance_id) ||
        pages.get(u.page_id)?.document_instance_id !== u.document_instance_id)
      throw Error("第四周文本块缺少对应页记录或文档不符。");
  }
  if (reading.libraryId !== undefined && reading.libraryId !== lib.library_id)
    throw Error("第四周阅读记录与书库不对应。");

  const project = {
    schema: SCHEMA,
    id: "w4-" + safe(lib.library_id || "library"),
    title: "第四周完整备份：" + (lib.display_name || "书库"),
    question: "",
    scope: `第四周完整课程备份转换：题录 ${items.length} 条、文档实例 ${instances.length} 个、有效文本块 ${units.length} 个；文本块保留第四周文档、页、修订与块编号。`,
    revision: 1,
    sources: [],
    segments: [],
    tasks: [],
    notes: [],
    links: [],
    claims: [],
    events: [],
    origin: { format: "week04-complete-backup", libraryId: lib.library_id, schemaVersion: lib.schema_version, convertedAt: new Date().toISOString() },
  };
  if (drafts) project.week04Drafts = drafts;
  const files = [];
  const sourceOf = new Map();
  let n = 0;
  for (const item of items) {
    const origin = week04Origin(item);
    const kind = origin.kind;
    const id = "w4-" + safe(item.item_id);
    const source = {
      id,
      title: item.title,
      author: creators(item),
      date: origin.date || item.date || "待查",
      kind,
      itemType: item.item_type,
      publication: item.publication_title || "",
      publisher: item.publisher || "",
      edition: [item.publication_title, item.volume && `${item.volume}卷`, item.issue && `${item.issue}号`, item.publisher, item.date].filter(Boolean).join("；") || "待查",
      acquisition: "第四周完整课程备份（Patchouli 书库）转换",
      attachments: [],
      week04: { kind, itemId: item.item_id, citationKey: item.citation_key, packId: origin.packId, packSourceId: origin.sourceId },
    };
    project.sources.push(source);
    sourceOf.set(item.item_id, source);
    for (const doc of instances.filter((d) => d.item_id === item.item_id)) {
      const asset = assets.get(doc.file_asset_id);
      if (!asset) throw Error("第四周书库缺少附件登记。");
      const key = Object.keys(inner).find((k) => k.endsWith("files/" + asset.file_asset_id + ".pdf") || k.endsWith("/" + asset.file_name));
      if (!key) throw Error("第四周书库缺少已登记的原件。");
      // Earlier libraries can omit page_count. Their page table must still be contiguous.
      const docPages = byDocument.get(doc.document_instance_id) || [];
      const count = asset.page_count ?? docPages.length;
      if (!Number.isSafeInteger(count) || count < 1 || docPages.length !== count ||
          docPages.some((p) => !Number.isSafeInteger(p.page_index) || p.page_index < 0 || p.page_index >= count) ||
          new Set(docPages.map((p) => p.page_index)).size !== count)
        throw Error("第四周 PDF 页序无效、重复或与页数不符。");
      const bytes = inner[key];
      const attachment = { id: "w4f-" + safe(asset.file_asset_id), name: asset.file_name, type: "application/pdf", size: bytes.byteLength, sha256: await sha256(bytes), pages: count, week04: { documentInstanceId: doc.document_instance_id, blake3: asset.full_blake3 } };
      source.attachments.push(attachment);
      files.push({ id: attachment.id, bytes, type: "application/pdf" });
      const docUnits = units
        .filter((u) => u.document_instance_id === doc.document_instance_id)
        .map((u) => ({ u, p: pages.get(u.page_id) }))
        .sort((a, b) => a.p.page_index - b.p.page_index || a.u.ordinal - b.u.ordinal);
      for (const { u, p } of docUnits) {
        const pdfPage = p.page_index + 1;
        project.segments.push({
          id: "w4u-" + safe(u.unit_id),
          sourceId: id,
          attachmentId: attachment.id,
          text: u.resolved_text,
          pdfPage,
          printedPage: p.page_label || "",
          locator: week04Locator(pdfPage, p.page_label, u.ordinal),
          verification: u.status === "stale" ? "第四周索引标为待更新；文本取自已提交修订，引用前回原页核对" : "第四周当前修订；识读文本未全篇校勘",
          method: "第四周书库文本块（识读与修订按原记录）",
          uri: `patchouli://texts/${doc.document_instance_id}/page-${pdfPage}.md?rev=${u.tree_revision_id}&box=${u.box_id}`,
          week04: { documentInstanceId: doc.document_instance_id, pageId: u.page_id, treeRevisionId: u.tree_revision_id, boxId: u.box_id, boxType: u.box_type, ordinal: u.ordinal },
        });
      }
      if (++n % 5 === 0) onProgress(`已转换 ${n} 份原件…`);
    }
    // Working drafts without PDFs keep their text in the item note.
    if (!source.attachments.length && item.note)
      project.segments.push({ id: "w4n-" + safe(item.item_id), sourceId: id, text: item.note, derived: true, localOnly: true, locator: "第四周题录附注（无原件）", verification: "教师工作稿；未作为史料核读", method: "第四周题录附注" });
    if (!project.segments.some((s) => s.sourceId === id && !s.derived)) source.noText = true;
  }
  for (const run of reading.runs) {
    const source = sourceOf.get(run.itemId);
    project.events.push({ id: "w4run-" + safe(run.id), time: run.created || "", action: "第四周阅读轮次", target: source?.id || "", detail: run.task || "", week04Run: run });
  }
  project.events.push({ id: "w4-convert", time: project.origin.convertedAt, action: "由第四周完整备份转换", target: project.id, detail: project.scope });
  onProgress("转换完成，正在校验…");
  return { project: validateProject(project), files, summary: summarize(project, files) };
}

export function summarize(project, files = []) {
  const byKind = {};
  for (const s of project.sources) byKind[s.kind] = (byKind[s.kind] || 0) + 1;
  return {
    sources: project.sources.length,
    attachments: files.length,
    pages: project.sources.reduce((n, s) => n + s.attachments.reduce((m, a) => m + (a.pages || 0), 0), 0),
    segments: project.segments.length,
    characters: project.segments.reduce((n, s) => n + [...s.text].length, 0),
    readingRuns: project.events.filter((e) => e.action === "第四周阅读轮次").length,
    byKind,
  };
}
