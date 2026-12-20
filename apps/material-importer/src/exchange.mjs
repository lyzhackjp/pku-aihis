// 候选，未经教师确认。交换仍用 pku-history-project/v1。
import {
  emptyProject,
  validateProject,
  sha256,
} from "../../../packages/course-project/project.mjs";

import { week04Locator } from "../../../packages/course-project/week04-backup.mjs";

// The physical page, revision and box belong to the original document.
export function setPrintedPage(x, value) {
  x.printedPage = value;
  if (x.week04?.pageId)
    x.locator = week04Locator(x.pdfPage, value, x.week04.ordinal);
}
export function refreshLocators(project) {
  for (const x of project.segments)
    if (x.week04?.pageId) setPrintedPage(x, x.printedPage ?? "");
  return project;
}

export const destinations = {
  3: "另存正文 JSON，不含向量。只供旧格式转换，不能直接建索引。",
  4: "可在此读入第四周完整备份。该周书库另有导入入口，不能直接送回。",
  5: "项目和原件进入知识库。同编号项目会替换，含笔记、旧稿和处理记录。",
  6: "接收项目与附件。页影用于识读，普通 PDF 或文字不会自动变成页影。",
  7: "正文可在 D23 和 D30 选用。原件、旧稿和笔记留在这里。",
  8: "正文加入文本材料。原件、旧稿和笔记留在这里。",
  9: "回课件声明成文时间、材料层次和模型权限。可拒绝接收。",
  10: "接收正文和出处。请在课件另核模型权限。",
  11: "接收正文和出处。请在课件另核模型权限。",
};

// Derive the destination from the live opener. A query string alone is never authority.
export function peerWeek(href, openerHref, name) {
  const here = new URL(href),
    there = new URL(openerHref);
  const origins = here.searchParams.getAll("receiver");
  if (
    origins.length !== 1 ||
    origins[0] !== here.origin ||
    there.origin !== here.origin ||
    !/^https?:$/.test(here.protocol)
  )
    return 0;
  const root = there.pathname.replace(/index\.html$/, "");
  const week = Number(
    root.match(/\/week(0[5-9]|1[01])\/$/)?.[1] ||
      name.match(/^week(0[5-9]|1[01])-material-importer$/)?.[1],
  );
  if (
    !week ||
    !root.endsWith("/") ||
    name !== "week" + String(week).padStart(2, "0") + "-material-importer"
  )
    return 0;
  if (
    /\/week\d+\//.test(root) &&
    !root.endsWith("/week" + String(week).padStart(2, "0") + "/")
  )
    return 0;
  return here.pathname.replace(/index\.html$/, "") ===
    root + (week < 7 ? "assets/" : "") + "importer/"
    ? week
    : 0;
}
export function isReply(event, peer, origin, pending) {
  if (!peer || peer.closed || event.source !== peer || event.origin !== origin)
    return false;
  return pending
    ? ["PKU_IMPORT_ACCEPTED", "PKU_IMPORT_REJECTED"].includes(event.data?.type)
    : event.data?.type === "PKU_IMPORT_HELLO";
}
export const restricted = (s) =>
  s.included === false ||
  s.localOnly === true ||
  [s.kind, s.week04?.kind].some(
    (k) => typeof k === "string" && /^教师研究/.test(k.trim()),
  );
// v1 exports made before working notes carried explicit flags remain readable.
const localNote = (x) =>
  x.localOnly ||
  x.method === "第四周题录附注" ||
  x.locator === "第四周题录附注（无原件）" ||
  /^w4n-/.test(x.id) ||
  /^教师工作稿/.test(x.verification || "");
export const isText = (s) =>
  !!s.text.trim() && !s.derived && !s.supersededBy && !localNote(s);
export const textParagraphs = (text) => text.split(/\n\s*\n/).filter(Boolean);
const isPlain = (x) =>
  x.method === "本机纯文本" || /^文本段落 /.test(x.locator || "");
const isWord = (x) =>
  x.method === "Mammoth + DOCX 段落结构" || x.method === "DOCX 脚注结构";
function textProblem(x, a, sending) {
  if (!isPlain(x) && !isWord(x)) return "";
  const foot = x.method === "DOCX 脚注结构";
  const n = foot ? x.footnoteId : x.paragraph;
  const label = isPlain(x) ? "文本段落 " : foot ? "脚注 " : "正文段落 ";
  if (
    !Number.isSafeInteger(n) ||
    n < 1 ||
    x.locator !== label + n ||
    x.pdfPage != null ||
    !a ||
    !x.attachmentId ||
    !(isPlain(x) ? /\.(txt|md)$/i : /\.docx$/i).test(a.name)
  )
    return "正文段落或脚注定位与原件不符。";
  if (sending && a.needsTextCheck) return "请先补交文字原件并核对定位。";
  return "";
}
function checkReading(x, text) {
  const first = x.history?.[0]?.text;
  if (
    typeof text !== "string" ||
    (x.originalText ?? first ?? x.text) !== text ||
    (first != null && first !== text)
  )
    throw Error("段落原文与初次识读不符，请核对原件。");
}
export function originalParagraph(x, paragraphs) {
  if (
    !Number.isSafeInteger(x.paragraph) ||
    x.paragraph < 1 ||
    x.locator !== "文本段落 " + x.paragraph
  )
    throw Error("文本段落定位不符。");
  const text = paragraphs[x.paragraph - 1];
  checkReading(x, text);
  return text;
}
const isPDF = (a) =>
  /\.pdf$/i.test(a?.name || "") ||
  /^application\/pdf(?:;|$)/i.test(a?.type || "");

// A standalone image has a single canvas. A PDF segment must identify its page.
export function visualPage(a, x) {
  if (!isPDF(a)) return 1;
  const n = x?.pdfPage;
  if (!Number.isSafeInteger(n) || n < 1 || (a.pages != null && n > a.pages))
    return null;
  return n;
}

// Check before replacing a project and again before sending older local records.
// A source-level total describes its first file. Extra files have their own totals.
function pageProblem(project, sending = false) {
  const sources = new Map();
  for (const s of project.sources) {
    const files = new Map();
    sources.set(s.id, { source: s, files });
    if (
      s.pdfPages != null &&
      (!Number.isSafeInteger(s.pdfPages) || s.pdfPages < 1)
    )
      return "材料的 PDF 页数无效。";
    for (const a of s.attachments) {
      if (files.has(a.id)) return "同一材料含重复附件编号。";
      if (a.pages != null && (!Number.isSafeInteger(a.pages) || a.pages < 1))
        return "附件的 PDF 页数无效。";
      if (
        s.attachments[0] === a &&
        s.pdfPages != null &&
        a.pages != null &&
        s.pdfPages !== a.pages
      )
        return "材料与原件的 PDF 页数不符。";
      files.set(a.id, a);
    }
  }
  for (const x of project.segments) {
    const { source: s, files } = sources.get(x.sourceId);
    const a = x.attachmentId ? files.get(x.attachmentId) : s.attachments[0];
    if (x.attachmentId && !a) return "片段找不到对应原件。";
    const problem = textProblem(x, a, sending);
    if (problem) return problem;
    if (
      x.week04?.pageId &&
      (!x.pdfPage ||
        !x.attachmentId ||
        x.week04.documentInstanceId !== a?.week04?.documentInstanceId ||
        x.uri !==
          `patchouli://texts/${x.week04.documentInstanceId}/page-${x.pdfPage}.md?rev=${x.week04.treeRevisionId}&box=${x.week04.boxId}`)
    )
      return "第四周正文与出处链接不符。";
    if (
      !x.attachmentId &&
      files.size > 1 &&
      isText(x) &&
      s.attachments.some(isPDF)
    )
      return "PDF 页序缺少对应的附件编号。";
    if (x.pdfPage == null) {
      if ((isPDF(a) || a?.needsPageCheck) && (x.attachmentId || isText(x)))
        return "正文关联了 PDF，但缺少页序。请核对原件。";
      continue;
    }
    if (sending && a?.needsPageCheck)
      return "缺少 PDF 原件，请先补交并核对页数。";
    if (!x.attachmentId && files.size > 1)
      return "PDF 页序缺少对应的附件编号。";
    const limit = a?.pages ?? (a === s.attachments[0] ? s.pdfPages : undefined);
    if (
      !Number.isSafeInteger(x.pdfPage) ||
      x.pdfPage < 1 ||
      (limit != null && x.pdfPage > limit)
    )
      return "PDF 页序无效或超过原件页数。";
  }
  return "";
}
export function plan(project, week) {
  const all = week === 5 || week === 6;
  const allowed = new Set(
    project.sources.filter((s) => !restricted(s)).map((s) => s.id),
  );
  const excluded = project.sources.length - allowed.size;
  const segments = project.segments.filter(
    (x) => allowed.has(x.sourceId) && isText(x),
  );
  const used = new Set(segments.map((x) => x.sourceId));
  const sources = project.sources.filter((s) => used.has(s.id));
  const files = new Map();
  if (all)
    for (const s of project.sources)
      for (const a of s.attachments) files.set(a.id, a);
  const hasDrafts =
    project.segments.some(localNote) ||
    Object.keys(project.week04Drafts?.values || {}).length > 0;
  const reason =
    week === 4
      ? "只支持从第四周读入"
      : all && hasDrafts
        ? "含第四周附注或工作稿，仅保留在本机"
        : all && excluded
          ? "项目含受限材料，不能整包送回"
          : all && !project.sources.length
            ? "请先导入材料"
            : !all && !segments.length
              ? "尚无可送出的正文"
              : "";
  return {
    all,
    excluded,
    files,
    segments,
    sources,
    reason: pageProblem(project, true) || reason,
  };
}
export function outbound(project, week) {
  const p = checkedProject(project);
  if (!destinations[week]) throw Error("没有对应的接收入口。");
  const view = plan(p, week);
  if (view.reason) throw Error(view.reason);
  if (view.all) return p;
  const result = emptyProject("导入的正文");
  result.id = p.id;
  result.sources = view.sources.map(({ id, title, kind, author, date }) => ({
    id,
    title,
    kind,
    author,
    date,
    attachments: [],
  }));
  result.segments = view.segments.map(
    ({
      id,
      sourceId,
      text,
      pdfPage,
      printedPage,
      locator,
      method,
      verification,
      revision,
    }) => ({
      id,
      sourceId,
      text,
      pdfPage,
      printedPage,
      locator,
      method,
      verification,
      revision,
    }),
  );
  return validateProject(result);
}
export function thirdWeek(project) {
  const p = outbound(project, 3);
  const sources = new Map(p.sources.map((s) => [s.id, s]));
  return p.segments.map((x) => {
    const s = sources.get(x.sourceId);
    return {
      id: x.id,
      source_id: s.id,
      title: s.title,
      author: s.author,
      date: s.date,
      file_page: x.pdfPage,
      printed_page: x.printedPage,
      locator: x.locator,
      text: x.text,
      status: x.verification,
      extraction_method: x.method,
    };
  });
}
export function checkMissing(missing, manifest) {
  const declared = manifest?.missingAttachments;
  if (
    !Array.isArray(declared) ||
    JSON.stringify([...missing].sort()) !== JSON.stringify([...declared].sort())
  )
    throw Error("附件缺失清单与实收文件不符。");
}
// The shared v1 contract permits extensions. Check the fields that this
// importer renders or edits before offering to replace the current project.
function checkedProject(input) {
  const p = validateProject(input);
  function strings(record, names, label) {
    for (const key of names) {
      if (record[key] != null && typeof record[key] !== "string")
        throw Error(label + "格式错误。");
    }
  }
  function flags(record, names) {
    for (const key of names)
      if (record[key] != null && typeof record[key] !== "boolean")
        throw Error("材料使用范围或片段标记格式错误。");
  }
  function snapshot(x) {
    if (
      x.inputSnapshot != null &&
      (!Array.isArray(x.inputSnapshot) ||
        x.inputSnapshot.some((row) => !row || typeof row !== "object"))
    )
      throw Error("引用快照格式错误。");
  }
  strings(p, ["title", "question", "scope"], "项目信息");
  if (p.revision == null) p.revision = 0;
  if (!Number.isSafeInteger(p.revision) || p.revision < 0)
    throw Error("项目修订号无效。");
  for (const s of p.sources) {
    strings(s, ["kind"], "材料角色");
    if (typeof s.date === "number" && Number.isFinite(s.date))
      s.date = String(s.date);
    strings(s, ["author", "date"], "题录");
    flags(s, ["included", "localOnly"]);
    if (s.week04 != null) {
      if (typeof s.week04 !== "object" || Array.isArray(s.week04))
        throw Error("第四周来源格式错误。");
      strings(s.week04, ["kind"], "第四周材料角色");
    }
    for (const a of s.attachments) {
      strings(a, ["name", "type", "sha256"], "附件信息");
      if (!a.name.trim()) throw Error("附件名无效。");
    }
  }
  for (const x of p.segments) {
    strings(x, ["verification"], "人工核验状态");
    strings(
      x,
      [
        "attachmentId",
        "originalText",
        "locator",
        "method",
        "printedPage",
        "uri",
        "supersededBy",
      ],
      "片段定位或校订记录",
    );
    flags(x, ["derived", "localOnly"]);
    snapshot(x);
    if (
      x.revision != null &&
      (!Number.isSafeInteger(x.revision) || x.revision < 0)
    )
      throw Error("片段修订号无效。");
    if (
      x.history != null &&
      (!Array.isArray(x.history) ||
        x.history.some((h) => typeof h?.text !== "string"))
    )
      throw Error("校订记录格式错误。");
    if (x.week04?.pageId) {
      const w = x.week04;
      if (
        ![w.pageId, w.documentInstanceId, w.treeRevisionId, w.boxId].every(
          (k) => typeof k === "string" && k,
        )
      )
        throw Error("第四周出处记录不完整。");
    }
  }
  for (const note of p.notes) snapshot(note);
  for (const e of p.events) strings(e, ["action", "time"], "处理记录");
  if (
    p.comparisons != null &&
    (!Array.isArray(p.comparisons) ||
      p.comparisons.some(
        (r) =>
          typeof r?.sourceId !== "string" ||
          typeof r.engine !== "string" ||
          typeof r.text !== "string" ||
          !Number.isFinite(r.ms) ||
          !Number.isSafeInteger(r.pdfPage) ||
          r.pdfPage < 1,
      ))
  )
    throw Error("识读比较记录格式错误。");
  if (p.week04Drafts != null) {
    const values = p.week04Drafts.values;
    if (
      !values ||
      typeof values !== "object" ||
      Array.isArray(values) ||
      Object.values(values).some((v) => typeof v !== "string")
    )
      throw Error("第四周独立草稿格式错误。");
  }
  return refreshLocators(p);
}

// Keep old bytes out of metadata-only restores. A matching ID alone is insufficient.
export async function prepareRestore(
  input,
  files,
  lookup,
  inspectPDF,
  inspectWord,
) {
  const project = checkedProject(input);
  const map = new Map(),
    waiting = new Map();
  for (const f of files) {
    const hash = await sha256(f.blob);
    if (map.has(f.id) && map.get(f.id) !== hash) throw Error("附件内容冲突。");
    map.set(f.id, hash);
    waiting.set(f.id, f);
  }
  const totals = new Map();
  const readings = new Map();
  for (const x of project.segments) {
    if (!isPlain(x) && !isWord(x)) continue;
    if (!readings.has(x.attachmentId)) readings.set(x.attachmentId, []);
    readings.get(x.attachmentId).push(x);
  }
  const seen = new Map(),
    missing = new Set();
  for (const s of project.sources)
    for (const a of s.attachments) {
      if (typeof a.name !== "string") throw Error("附件名无效。");
      const hash = map.get(a.id);
      if (hash && a.sha256 && hash !== a.sha256) throw Error("附件校验失败。");
      const old = await lookup(a.id);
      if (old && (await sha256(old)) !== (hash || a.sha256))
        throw Error("本机同编号原件与备份不符。");
      if (hash) a.sha256 = hash;
      const original = waiting.get(a.id)?.blob ?? old;
      const pdf = isPDF(a) || isPDF(original);
      if (pdf && !isPDF(a)) a.type = "application/pdf";
      if (pdf && !original) a.needsPageCheck = true;
      if (original && inspectPDF && pdf) {
        if (!totals.has(a.id)) totals.set(a.id, await inspectPDF(original));
        const count = totals.get(a.id);
        if (a.pages != null && count !== a.pages)
          throw Error("备份页数与 PDF 原件不符。");
        a.pages = count;
        delete a.needsPageCheck;
      }
      const runs = readings.get(a.id);
      if (runs) {
        if (!original) a.needsTextCheck = true;
        else if (/\.(txt|md)$/i.test(a.name)) {
          const paragraphs = textParagraphs(await original.text());
          for (const x of runs) originalParagraph(x, paragraphs);
          delete a.needsTextCheck;
        } else if (/\.docx$/i.test(a.name) && inspectWord) {
          const doc = await inspectWord(original, s.id, a.id);
          const byLocator = new Map(
            doc.segments.map((x) => [x.locator, x.text]),
          );
          for (const x of runs) checkReading(x, byLocator.get(x.locator));
          delete a.needsTextCheck;
        }
      }
      if (seen.has(a.id) && seen.get(a.id) !== a.sha256)
        throw Error("附件编号冲突。");
      seen.set(a.id, a.sha256);
      if (!hash && !old) missing.add(a.id);
    }
  if ([...map.keys()].some((id) => !seen.has(id)))
    throw Error("未登记的附件。");
  const problem = pageProblem(project);
  if (problem) throw Error(problem);
  return { project, files: [...waiting.values()], missing: missing.size };
}

// One original can back several records, including imports with older file IDs.
export function matchingOriginals(project, hash) {
  const matches = new Map();
  for (const s of project.sources)
    for (const a of s.attachments)
      if (a.sha256 === hash && !matches.has(a.id)) matches.set(a.id, s.id);
  return matches;
}
