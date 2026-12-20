// 候选，未经教师确认。
import "./style.css";
import JSZip from "jszip";
import {
  emptyProject,
  validateProject,
  uid,
  sha256,
  record,
  download,
  editSegment,
} from "../../../packages/course-project/project.mjs";
import {
  openDB,
  loadProject,
  saveProject,
  getAttachment,
} from "../../../packages/course-project/storage.mjs";
import {
  exportArchive,
  importArchive,
} from "../../../packages/course-project/archive.mjs";
import {
  convertWeek04Backup,
  isWeek04Backup,
} from "../../../packages/course-project/week04-backup.mjs";
import {
  identity,
  openPDF,
  pdfText,
  renderPDF,
  renderImage,
  wordSegments,
  bibliography,
  newSegment,
  pagesFrom,
} from "./parsers";
import { ndlOCR, tesseractOCR, visionOCR, cancelOCR } from "./ocr";
import { NDLModelStore, type ModelStatus } from "./ndl/model-loader";
const ndlModels = new NDLModelStore({
  baseURL: new URL(import.meta.env.BASE_URL, document.baseURI).href,
});
let ndlModelStatus: ModelStatus[] = [],
  preparingNDL = false;
let project: any = emptyProject("材料预处理项目"),
  db: any,
  current = "",
  chosenSegment = "",
  mode = "文字层提取",
  range = "1-3",
  language = "jpn",
  vertical = true,
  busy = false,
  status = "",
  controller: AbortController;
let comparisons: any[] = [],
  lastCanvas: HTMLCanvasElement;
const vision = {
  endpoint: "https://api.openai.com/v1",
  model: "gpt-4.1-mini",
  key: "",
};
const receiverParam = new URLSearchParams(location.search).get("receiver");
import {
  destinations,
  peerWeek,
  isReply,
  plan,
  outbound,
  thirdWeek,
  checkMissing,
  prepareRestore,
  matchingOriginals,
  textParagraphs,
  originalParagraph,
  visualPage,
  setPrintedPage,
  refreshLocators,
} from "./exchange.mjs";
let step = 0,
  detail = "",
  destination = 7,
  pending: any,
  waiting = false,
  connected = false;
let permission = false,
  comparisonPage = 0,
  historyPage = 0;
let draft: any;
let meta: any, questionDraft: string | undefined;
let proof = "",
  proofImage = "",
  proofLabel = "";
const openerWindow = window.opener;
let peerDocument: Document;
function liveWeek() {
  try {
    if (
      !openerWindow ||
      openerWindow.closed ||
      window.opener !== openerWindow ||
      (peerDocument && peerDocument !== openerWindow.document)
    )
      return 0;
    return peerWeek(location.href, openerWindow.location.href, window.name);
  } catch {
    return 0;
  }
}
const week = liveWeek();
if (week) {
  destination = week;
  peerDocument = openerWindow.document;
}
const host = document.getElementById("app");
const source = () => project.sources.find((s: any) => s.id === current);
const parts = () => project.segments.filter((x: any) => x.sourceId === current);
const segment = () =>
  parts().find((x: any) => x.id === chosenSegment) || parts()[0];
const original = (x: any) => x.originalText ?? x.history?.[0]?.text ?? x.text;
const attachment = (s: any, x: any) =>
  x?.attachmentId
    ? s.attachments.find((a: any) => a.id === x.attachmentId)
    : s.attachments[0];
const suffix = (a: any) => a?.name.split(".").pop().toLowerCase();
const visual = (a: any) =>
  ["jpg", "jpeg", "png", "webp", "pdf"].includes(suffix(a));
function clearProof() {
  proof = proofImage = proofLabel = "";
  comparisonPage = 0;
}
function choose(id: string) {
  draft = null;
  meta = questionDraft = undefined;
  current = id;
  chosenSegment = "";
  clearProof();
  permission = false;
  detail = "";
  mode = "文字层提取";
  const s = source();
  range = s?.pdfPages ? "1-" + Math.min(3, s.pdfPages) : "1";
  comparisons = (project.comparisons || []).filter(
    (x: any) => x?.sourceId === current,
  );
}
function node<K extends keyof HTMLElementTagNameMap>(
  tag: K,
  text = "",
  className = "",
) {
  const el = document.createElement(tag);
  el.textContent = text;
  el.className = className;
  return el;
}
function button(text: string, fn: () => any, disabled = false, cls = "") {
  const el = node("button", text, cls);
  el.disabled = disabled;
  el.onclick = async () => {
    try {
      await fn();
    } catch (e) {
      status = "操作失败，" + e.message;
      render();
    }
  };
  return el;
}
function row(...children: HTMLElement[]) {
  const group = node("div", "", "row");
  group.append(...children);
  return group;
}
function field(
  label: string,
  value: any,
  change: (value: string) => any,
  type = "text",
) {
  const l = node("label", "", "field");
  const input = type === "textarea" ? node("textarea") : node("input");
  if (input instanceof HTMLInputElement) input.type = type;
  input.value = value ?? "";
  input.oninput = () => change(input.value);
  l.append(node("span", label), input);
  return l;
}
function select(
  label: string,
  value: any,
  options: (string | string[])[],
  change: (value: string) => any,
) {
  const l = node("label", "", "field"),
    menu = node("select");
  for (const o of options) {
    if (typeof o !== "string" && !Array.isArray(o)) continue;
    const [id, title] = typeof o === "string" ? [o, o] : o;
    menu.add(new Option(title, id, false, id === value));
  }
  menu.onchange = () => change(menu.value);
  l.append(node("span", label), menu);
  return l;
}
function showProgress(text: string) {
  status = text;
  const label = document.getElementById("status");
  if (label) label.textContent = text;
}
async function prepareNDLModels() {
  if (busy) return;
  busy = true;
  preparingNDL = true;
  controller = new AbortController();
  status = "正在配置浏览器OCR模型…";
  render();
  try {
    await ndlModels.prepare(showProgress, controller.signal);
    status =
      "四个NDLOCR-Lite模型已下载、校验并缓存；现在可以处理所选页，无需本机启动脚本。";
  } catch (error) {
    status = controller.signal.aborted
      ? "模型配置已取消；已完成的模型仍保留，重试可接续。"
      : `模型配置未完成：${error.message}`;
  } finally {
    ndlModelStatus = await ndlModels.status();
    busy = false;
    preparingNDL = false;
    render();
  }
}
async function clearNDLModels() {
  if (
    busy ||
    !confirm("只清除NDLOCR-Lite模型缓存，保留材料、原件和校订。确定清除？")
  )
    return;
  await ndlModels.clear();
  ndlModelStatus = await ndlModels.status();
  status = "已清除NDLOCR-Lite模型缓存；材料与校订保留。下次可在本页重新配置。";
  render();
}
function modelPanel() {
  const panel = node("details", "", "model-settings") as HTMLDetailsElement;
  const ready = ndlModelStatus.filter((row) => row.cached).length;
  panel.open = true;
  panel.append(node("summary", `NDLOCR-Lite 模型配置 · ${ready} / 4 已缓存`));
  panel.append(
    node(
      "p",
      "首次约 147 MiB。只下载模型，不上传材料。已完成的模型可在本机复用。",
    ),
  );
  panel.append(
    button("下载并配置NDLOCR-Lite模型", prepareNDLModels, busy),
    button(
      "检查模型缓存",
      async () => {
        ndlModelStatus = await ndlModels.status();
        render();
      },
      busy,
    ),
    button("取消模型配置", () => controller?.abort(), !preparingNDL),
    button("清除模型缓存", clearNDLModels, busy || !ready),
  );
  const link = node("a", "模型来源与许可 ↗") as HTMLAnchorElement;
  link.href =
    "https://github.com/yuta1984/ndlocrlite-web/tree/50216ccc3e600f6d0d152862c5a201fdade78112/public/models";
  link.target = "_blank";
  link.rel = "noopener noreferrer";
  panel.append(link);
  return panel;
}
async function persist() {
  await saveProject(db, project);
}
async function blob(a: any) {
  const b = await getAttachment(db, a.id);
  if (!b) throw Error("未找到对应原件，请核对备份。");
  return new File([b as Blob], a.name, { type: a.type });
}
async function unpack(file: File) {
  const zip = await JSZip.loadAsync(file);
  const names = Object.keys(zip.files);
  if (isWeek04Backup(names)) {
    const namesOnly = names
      .filter((n) => !zip.files[n].dir)
      .map((n) => n.split("/").pop());
    if (
      namesOnly.includes("project.json") ||
      namesOnly.includes("manifest.json") ||
      new Set(namesOnly).size !== namesOnly.length
    )
      throw Error("第四周备份含重复文件或混入其他项目。");
    const unzip = async (bytes: Uint8Array) => {
      const inner = await JSZip.loadAsync(bytes);
      const out: Record<string, Uint8Array> = {};
      for (const [k, f] of Object.entries(inner.files))
        if (!f.dir) out[k] = await f.async("uint8array");
      return out;
    };
    const top: Record<string, Uint8Array> = {};
    for (const name of names)
      if (
        /(^|\/)(patchouli\.zip|reading-records\.json|browser-drafts\.json)$/.test(
          name,
        )
      )
        top[name] = await zip.file(name).async("uint8array");
    const r = await convertWeek04Backup(top, unzip, {
      onProgress: showProgress,
    });
    return {
      project: r.project,
      files: r.files.map((f: any) => ({
        id: f.id,
        blob: new Blob([f.bytes], { type: f.type }),
      })),
    };
  }
  const r = await importArchive(JSZip, file);
  const manifest = zip.file("manifest.json");
  if (manifest || r.missing.length)
    checkMissing(
      r.missing,
      manifest && JSON.parse(await manifest.async("string")),
    );
  return r;
}
async function ingest(files: File[]) {
  if (busy || !db || !files.length || pending || guard()) return;
  busy = true;
  status = "正在核对文件与附件…";
  render();
  try {
    const next = validateProject(project),
      additions = [];
    let chosen = current,
      repeats = 0;
    for (const file of files) {
      if (file.size > 512 * 1024 * 1024) throw Error("单文件超过 512 MB。");
      const ext = suffix(file);
      const json = ext === "json" ? JSON.parse(await file.text()) : null;
      if (
        ext === "zip" ||
        (json &&
          ("schema" in Object(json) ||
            "segments" in Object(json) ||
            "sources" in Object(json)))
      ) {
        if (files.length !== 1) throw Error("请单独选择一个备份。");
        const r =
          ext === "zip" ? await unpack(file) : { project: json, files: [] };
        pending = await prepareRestore(
          r.project,
          r.files,
          (id) => getAttachment(db, id),
          pdfCount,
          wordSegments,
        );
        status = "备份已校验。确认恢复前，当前项目保持不变。";
        return;
      }
      if (["ris", "bib", "bibtex", "csv", "json"].includes(ext)) {
        if (
          ext === "json" &&
          !Array.isArray(json) &&
          typeof json?.title !== "string"
        )
          throw Error("无法辨认项目或题录。");
        const list = bibliography(await file.text(), ext);
        if (!list.length) throw Error("未读到题录。");
        next.sources.push(...list);
        chosen = list[0].id;
        record(next, "导入题录，未取得正文", chosen);
        continue;
      }
      if (
        !["pdf", "docx", "txt", "md", "png", "jpg", "jpeg", "webp"].includes(
          ext,
        )
      )
        throw Error("不支持该格式。旧版 Word 请先另存为 DOCX。");
      const item = await identity(file);
      const matches = matchingOriginals(next, item.attachment.sha256);
      if (matches.size) {
        chosen = matches.values().next().value;
        for (const id of matches.keys()) additions.push({ id, blob: file });
        repeats++;
        continue;
      }
      next.sources.push(item.source);
      chosen = item.source.id;
      next.tasks.push({
        id: uid("task"),
        sourceId: chosen,
        status: "待读",
        priority: 2,
        type: "筛选",
        range: "",
        readRange: "",
        next: "选择处理范围，核对文字与原件",
        blocker: "正文尚未处理",
        understanding: "",
      });
      record(next, "登记本机材料", chosen, file.name);
      additions.push({ id: item.attachment.id, blob: file });
    }
    // Recheck all aliases and referenced pages before the single storage transaction.
    const checked = await prepareRestore(
      next,
      additions,
      (id) => getAttachment(db, id),
      pdfCount,
      wordSegments,
    );
    for (const s of checked.project.sources) {
      const a = s.attachments[0];
      if (s.pdfPages == null && a?.pages && suffix(a) === "pdf")
        s.pdfPages = a.pages;
    }
    await saveProject(db, checked.project, checked.files);
    const n = checked.project.sources.length - project.sources.length;
    project = checked.project;
    choose(chosen);
    status =
      "新增 " +
      n +
      " 条材料。" +
      (repeats
        ? "重复原件 " + repeats + " 份，保留既有校订。"
        : "请核对题名和材料角色。");
  } catch (e) {
    status = "未导入，原项目保留。" + e.message;
  } finally {
    busy = false;
    render();
  }
}
async function install() {
  busy = true;
  render();
  try {
    const r = pending;
    await saveProject(db, r.project, r.files);
    project = r.project;
    pending = null;
    choose(project.sources[0]?.id || "");
    status =
      "已恢复 " +
      project.sources.length +
      " 条材料、" +
      project.segments.length +
      " 个片段。缺原件 " +
      r.missing +
      " 份。";
  } finally {
    busy = false;
    render();
  }
}

async function pdfCount(file: Blob) {
  const pdf = await openPDF(file);
  try {
    return pdf.numPages;
  } finally {
    await pdf.destroy();
  }
}
async function canvasFor(s: any, pageNumber: number, a = s.attachments[0]) {
  const file = await blob(a);
  if (
    /\.pdf$/i.test(a.name) ||
    /^application\/pdf(?:;|$)/i.test(a.type || "")
  ) {
    const pdf = await openPDF(file);
    try {
      return await renderPDF(pdf, pageNumber);
    } finally {
      await pdf.destroy();
    }
  }
  return renderImage(file);
}
async function ocr(canvas: HTMLCanvasElement, engine = mode) {
  const progress = showProgress;
  if (engine === "NDLOCR-Lite（本机浏览器）")
    return ndlOCR(canvas, progress, controller.signal);
  if (engine === "Tesseract（本机浏览器）")
    return tesseractOCR(
      canvas,
      language,
      vertical,
      progress,
      controller.signal,
    );
  if (engine === "视觉模型 API（发送选页）")
    return visionOCR(canvas, vision, controller.signal);
  throw Error("图像／扫描页需要选择识读方式。");
}
async function process() {
  const s = source();
  if (!s?.attachments.length || busy) return;
  if (visual(s.attachments[0]) && mode.startsWith("视觉") && !permission)
    throw Error("请先确认选页发送权限。");
  permission = false;
  clearProof();
  busy = true;
  controller = new AbortController();
  status = "正在处理明确选择的范围…";
  render();
  try {
    const a = s.attachments[0],
      file = await blob(a),
      ext = a.name.split(".").pop().toLowerCase();
    if (ext === "docx") {
      const r = await wordSegments(file, s.id, a.id);
      project.segments.push(
        ...r.segments.filter(
          (n: any) =>
            !project.segments.some(
              (o: any) =>
                o.sourceId === n.sourceId &&
                o.locator === n.locator &&
                o.method === n.method,
            ),
        ),
      );
      status = `取得 ${r.segments.length} 个正文／脚注段落；Mammoth 提示 ${r.warnings.length} 项。`;
      s.processingWarnings = r.warnings;
    } else if (["txt", "md"].includes(ext)) {
      const text = await file.text();
      textParagraphs(text).forEach((p, i) => {
        if (
          !project.segments.some(
            (o: any) =>
              o.sourceId === s.id &&
              o.paragraph === i + 1 &&
              o.method === "本机纯文本",
          )
        )
          project.segments.push(
            newSegment(s.id, a.id, p, "本机纯文本", {
              locator: `文本段落 ${i + 1}`,
              paragraph: i + 1,
            }),
          );
      });
      status = "文本段落已登记；段落号不等于印刷页码。";
    } else {
      const pages =
        ext === "pdf"
          ? pagesFrom(range, s.pdfPages || a.pages || (await pdfCount(file)))
          : [1];
      for (const pageNumber of pages) {
        if (controller.signal.aborted)
          throw new DOMException("已取消", "AbortError");
        if (
          project.segments.some(
            (x: any) =>
              x.sourceId === s.id &&
              x.attachmentId === a.id &&
              (ext === "pdf"
                ? x.pdfPage === pageNumber
                : x.locator === "图像全页") &&
              x.method === mode,
          )
        ) {
          status = "跳过已处理页，保留校订文字。";
          continue;
        }
        let text = "",
          blocks = [],
          ms = 0,
          engine = mode;
        if (ext === "pdf" && mode === "文字层提取") {
          const pdf = await openPDF(file);
          try {
            const r = await pdfText(pdf, pageNumber);
            text = r.text;
          } finally {
            await pdf.destroy();
          }
          if (!text.trim()) {
            status = `PDF ${pageNumber} 未提取到文字；请改用识读，未生成虚构正文。`;
            s.status = "待OCR";
            continue;
          }
        } else {
          lastCanvas = await canvasFor(s, pageNumber);
          const r = await ocr(lastCanvas);
          text = r.text;
          blocks = r.blocks;
          ms = r.ms;
          engine = r.engine;
        }
        const seg = newSegment(
          s.id,
          a.id,
          text,
          mode,
          ext === "pdf"
            ? { pdfPage: pageNumber, printedPage: "" }
            : { locator: "图像全页" },
        );
        Object.assign(seg, { blocks, processingMs: ms, engine });
        project.segments.push(seg);
        chosenSegment = seg.id;
        record(
          project,
          "处理所选范围",
          seg.id,
          `${ext === "pdf" ? "PDF " + pageNumber : "图像"}；${engine}`,
        );
        await persist();
      }
      if (!status.includes("未提取") && !status.includes("跳过"))
        status = "所选范围处理完成；文字均保持待核状态。";
    }
    s.processedRange =
      ext === "pdf"
        ? range
        : ext === "docx"
          ? "DOCX正文段落和脚注"
          : "所导入文本／图像";
    await persist();
    if (parts().length && !status.includes("未提取")) step = 2;
  } catch (e) {
    project = refreshLocators((await loadProject(db)) || project);
    status =
      e.name === "AbortError"
        ? "已取消；已完成页保留，可选择剩余范围继续。"
        : `处理失败，已完成部分保留。${e.message}`;
  } finally {
    ndlModelStatus = await ndlModels.status();
    busy = false;
    render();
  }
}
async function compare(engine: string) {
  const s = source();
  if (!s?.attachments.length) return;
  busy = true;
  controller = new AbortController();
  status = `正在用 ${engine} 识读同一页…`;
  render();
  try {
    const x = segment(),
      a = attachment(s, x);
    const pageNo = x ? visualPage(a, x) : 1;
    if (pageNo == null) throw Error("无法定位到 PDF 原页，请核对页序。");
    lastCanvas = await canvasFor(s, pageNo, a);
    const r = await ocr(lastCanvas, engine);
    comparisons.push({
      ...r,
      sourceId: s.id,
      pdfPage: pageNo,
      time: new Date().toISOString(),
    });
    project.comparisons = [
      ...(project.comparisons || []),
      comparisons[comparisons.length - 1],
    ];
    await persist();
    status = `实测完成：${r.engine}，${(r.ms / 1000).toFixed(1)} 秒。`;
  } catch (e) {
    status = `比较失败：${e.message}`;
  } finally {
    ndlModelStatus = await ndlModels.status();
    busy = false;
    render();
  }
}
async function exportZIP() {
  if (busy) return;
  busy = true;
  status = "正在打包本机原件与处理记录…";
  render();
  try {
    const r = await exportArchive(JSZip, project, (id) =>
      getAttachment(db, id),
    );
    download(r.blob, "材料项目_含原件.zip");
    status = `备份已生成；缺失原件 ${r.missing.length} 个。`;
  } finally {
    busy = false;
    render();
  }
}
function lost() {
  connected = false;
  if (waiting) finish("连接中断，未确认接收。请先核对课件，项目仍在本机。");
  else if (!busy) {
    status = "原课件窗口已关闭或切换，请从目标周重新打开。";
    render();
  }
}
let timeout: number;
function finish(message: string) {
  clearTimeout(timeout);
  waiting = busy = false;
  status = message;
  render();
}
async function transfer() {
  if (
    busy ||
    !connected ||
    !week ||
    destination !== week ||
    liveWeek() !== week
  )
    return lost();
  busy = true;
  status = "核对要送回的材料…";
  render();
  try {
    const data = outbound(project, week),
      files = [];
    for (const a of plan(data, week).files.values()) {
      const file = await blob(a);
      if (!a.sha256 || (await sha256(file)) !== a.sha256)
        throw Error("请先核对附件指纹。");
      files.push({ id: a.id, blob: file });
    }
    if (!connected || liveWeek() !== week)
      throw Error("原课件窗口已关闭或切换。");
    openerWindow.postMessage(
      { type: "PKU_PROJECT", project: data, files },
      location.origin,
    );
    waiting = true;
    status = "请回到课件核对接收结果。";
    timeout = window.setTimeout(() => {
      connected = false;
      finish("未收到回执。先核对课件，必要时从原周重新打开。");
    }, 60000);
    render();
  } catch (e) {
    finish("发送失败，" + e.message);
  }
}
window.addEventListener("message", (e) => {
  if (
    !week ||
    liveWeek() !== week ||
    !isReply(e, openerWindow, location.origin, waiting)
  )
    return;
  if (!waiting) {
    if (!connected && !busy) {
      connected = true;
      render();
    }
    return;
  }
  const ok = e.data.type === "PKU_IMPORT_ACCEPTED";
  finish(
    (ok ? "课件已接收。" : "课件拒收，本机项目保留。") + (e.data.message || ""),
  );
});
window.setInterval(() => {
  if (connected && liveWeek() !== week) lost();
}, 750);

const tabs = ["原件", "识读", "校订", "送回"];
const next = (text: string, fn: () => any, disabled = false) =>
  button(text, fn, disabled, "primary");
function pendingDetails() {
  const s = source();
  return (
    (questionDraft !== undefined &&
      questionDraft !== (project.question || "")) ||
    (s &&
      meta &&
      Object.keys(meta).some(
        (k) => meta[k] !== (s[k] ?? (k === "kind" ? "待分类" : "")),
      ))
  );
}
function dirty() {
  if (pendingDetails()) return true;
  const seg = segment();
  return (
    draft &&
    seg &&
    draft.id === seg.id &&
    (draft.text !== seg.text ||
      draft.printedPage !== (seg.printedPage || "") ||
      draft.verification !== (seg.verification || "待核"))
  );
}
function guard() {
  if (!dirty()) return false;
  showProgress(
    pendingDetails()
      ? "请先保存当前改动。"
      : "校订尚未保存，请先保存或放弃改动。",
  );
  return true;
}
window.addEventListener("beforeunload", (e) => {
  if (dirty()) {
    e.preventDefault();
    e.returnValue = true;
  }
});
function go(i: number, panel = "") {
  if (guard()) return;
  detail = panel;
  step = i;
  permission = false;
  status = "";
  render();
  document
    .querySelector<HTMLElement>("[aria-current=step]")
    ?.focus({ preventScroll: true });
}
function page(title: string, ...items: HTMLElement[]) {
  const el = node("section");
  el.append(node("h2", title), ...items);
  return el;
}
function pair(...items: HTMLElement[]) {
  const el = node("div", "", "pair");
  el.append(...items);
  return el;
}
function hint(text: string) {
  return node("p", text, "hint");
}
function check(label: string, tick: (v: boolean) => void) {
  const l = node("label", "", "check"),
    box = node("input");
  box.type = "checkbox";
  box.onchange = () => tick(box.checked);
  l.append(box, label);
  return l;
}
function upload() {
  const input = node("input");
  input.type = "file";
  input.id = "files";
  input.multiple = true;
  input.accept =
    ".pdf,.docx,.png,.jpg,.jpeg,.webp,.txt,.md,.ris,.bib,.bibtex,.csv,.json,.zip";
  input.onchange = () => ingest([...input.files]);
  const drop = node("div", "", "drop");
  drop.append(node("strong", "选取文件或拖到这里"), input);
  drop.ondragover = (e) => e.preventDefault();
  drop.ondrop = (e) => {
    e.preventDefault();
    ingest([...e.dataTransfer.files]);
  };
  return page(
    "加入材料",
    drop,
    hint(
      "原件可选 PDF、Word（DOCX）、图像、TXT 或 Markdown。题录支持 RIS、BibTeX、CSV 和 CSL JSON。",
    ),
    row(
      button("项目问题与记录", () => go(0, "history")),
      button("备份与恢复", () => go(3, "backup")),
    ),
  );
}
function first(s: any) {
  if (pending) {
    const p = pending.project;
    return pair(
      page(
        "待恢复的项目",
        node(
          "p",
          p.sources.length + " 条材料 · " + p.segments.length + " 个片段",
        ),
        node(
          "p",
          "随包原件 " +
            pending.files.length +
            " 份 · 本机仍缺 " +
            pending.missing +
            " 份",
        ),
        hint("只读项目 JSON 时，原件须在本机另行核对。"),
      ),
      page(
        "替换当前项目？",
        node("p", "恢复会替换当前记录和同编号的校订。请先保存现有项目。"),
        button("先备份当前项目", exportZIP),
        row(
          button("取消恢复", () => {
            pending = null;
            go(0);
          }),
          next("确认恢复", install),
        ),
      ),
    );
  }
  if (detail === "history") {
    const question = questionDraft ?? (project.question || "");
    const events = project.events.slice().reverse(),
      e = events[historyPage];
    return pair(
      page(
        "项目问题",
        field("想查清什么？", question, (v) => (questionDraft = v), "textarea"),
        row(
          button("返回", () => go(0)),
          next("保存问题", () =>
            editRecord(
              "登记研究问题",
              project.id,
              (p) => (p.question = questionDraft ?? question),
            ),
          ),
        ),
      ),
      page(
        "处理记录",
        node(
          "p",
          e
            ? String(e.time || "").slice(0, 19) + " · " + e.action
            : "还没有操作记录。",
        ),
        ...(e
          ? [
              pager(historyPage, events.length, (i) => {
                historyPage = i;
                render();
              }),
            ]
          : []),
      ),
    );
  }
  if (!s)
    return pair(
      upload(),
      page(
        "选文件后，看什么？",
        node(
          "p",
          "先核对题名，再选择要读的页。校订时可以对看原件、初次识读和改过的文字。",
        ),
        hint("只有题录时，先补找原件。请勿导入未经许可的材料。"),
        node("p", "备份请单独选择 ZIP 或项目 JSON，核对后再恢复。"),
      ),
    );
  const values = (meta ??= {
    title: s.title,
    author: s.author ?? "",
    date: s.date ?? "",
    kind: s.kind || "待分类",
  });
  const kinds = [
    ...new Set(["待分类", "史料", "二手文献", "教师研究草稿", values.kind]),
  ];
  return pair(
    upload(),
    page(
      s.attachments.length ? "核对原件信息" : "仅有题录，尚无正文",
      field(
        "题名（新文件按文件名暂拟）",
        values.title,
        (v) => (values.title = v),
      ),
      row(
        field("责任者", values.author, (v) => (values.author = v)),
        field("年代", values.date, (v) => (values.date = v)),
      ),
      select("材料角色", values.kind, kinds, (v) => (values.kind = v)),
      row(
        next("保存材料信息", () =>
          editRecord("核对材料信息", s.id, (p) => {
            const item = p.sources.find((x: any) => x.id === s.id);
            Object.assign(item, values);
            if (item.kind === "教师研究草稿") item.included = false;
            else if (s.kind === "教师研究草稿") item.included = true;
          }),
        ),
        button("去识读 →", () => go(1), !s.attachments.length),
      ),
    ),
  );
}
async function editRecord(action: string, id: string, fn: (p: any) => void) {
  const updated = validateProject(project);
  fn(updated);
  record(updated, action, id);
  busy = true;
  try {
    await saveProject(db, updated);
    project = updated;
    meta = questionDraft = draft = undefined;
    historyPage = 0;
    status = action + "已保存。";
    clearProof();
  } finally {
    busy = false;
    render();
  }
}
function needMaterial(text: string) {
  return page(
    "下一步",
    node("p", text),
    button("返回原件", () => go(0)),
  );
}
function read(s: any) {
  permission = false;
  if (detail === "models" || preparingNDL)
    return page(
      "本机识读模型",
      modelPanel(),
      button("返回识读", () => go(1)),
    );
  if (!s?.attachments.length)
    return needMaterial("请先加入有原件的材料。仅有题录时不能提取正文。");
  const a = s.attachments[0],
    pdf = suffix(a) === "pdf",
    image = visual(a) && !pdf;
  const cloud = visual(a) && mode.startsWith("视觉");
  if (detail === "compare") {
    const seg = segment(),
      target = attachment(s, seg);
    const pageNo = seg ? visualPage(target, seg) : 1;
    if (pageNo == null)
      return page(
        "无法定位到 PDF 原页",
        hint("请核对页序再比较。"),
        button("返回识读", () => go(1)),
      );
    const list = comparisons.filter((x) => x.pdfPage === pageNo);
    const r = list[comparisonPage] || list[0];
    return pair(
      page(
        "同页比较",
        hint(suffix(target) === "pdf" ? "PDF 页序 " + pageNo : "图像全页"),
        button("NDLOCR-Lite", () => compare("NDLOCR-Lite（本机浏览器）")),
        button("Tesseract", () => compare("Tesseract（本机浏览器）")),
        button("另窗比较 Scribe.js", () =>
          window.open(
            new URL("comparisons/scribe.html", location.href),
            "_blank",
            "noopener",
          ),
        ),
        button("返回识读", () => go(1)),
      ),
      page(
        "本机识读结果",
        hint(
          r
            ? r.engine + " · " + (r.ms / 1000).toFixed(1) + " 秒"
            : "需另备识读模型。比较结果单独保存。",
        ),
        ...(r
          ? [
              readonlyText("识读原文", r.text),
              pager(comparisonPage, list.length, (i) => {
                comparisonPage = i;
                render();
              }),
            ]
          : []),
      ),
    );
  }
  const form = page("选择范围");
  if (pdf)
    form.append(
      field(
        "PDF 页序（共 " + (s.pdfPages || a.pages || "待查") + " 页）",
        range,
        (v) => (range = v),
      ),
      hint("从第 1 页起，如 1-3,7。印刷页码在校订时另填。"),
    );
  else
    form.append(
      node(
        "p",
        image
          ? "识读整幅图像。"
          : suffix(a) === "docx"
            ? "按正文段落和脚注定位。"
            : "按空行分段，段落号不代表印刷页码。",
      ),
    );
  if (visual(a)) {
    form.append(
      select(
        "处理方式",
        mode,
        [
          "文字层提取",
          "NDLOCR-Lite（本机浏览器）",
          "Tesseract（本机浏览器）",
          "视觉模型 API（发送选页）",
        ],
        (v) => {
          mode = v;
          permission = false;
          render();
        },
      ),
    );
    if (mode.startsWith("Tesseract"))
      form.append(
        row(
          select(
            "语言",
            language,
            ["jpn", "jpn_vert", "chi_sim", "chi_tra", "eng"],
            (v) => (language = v),
          ),
          select(
            "版面",
            vertical ? "纵排" : "自动",
            ["纵排", "自动"],
            (v) => (vertical = v === "纵排"),
          ),
        ),
      );
    if (!cloud)
      form.append(
        row(
          button("本机模型", () => go(1, "models")),
          button("同页比较", () => go(1, "compare")),
        ),
      );
  }
  const info = page(cloud ? "外部接口" : "核对处理方式");
  const start = next(
    "处理所选范围",
    process,
    cloud || (image && mode === "文字层提取"),
  );
  if (cloud) {
    const reset = () => {
      permission = false;
      allow.querySelector("input").checked = false;
      start.disabled = true;
    };
    const allow = check("我有权将所选页图像发往该接口", (v) => {
      permission = v;
      start.disabled = !v;
    });
    info.append(
      field("接口地址", vision.endpoint, (v) => {
        vision.endpoint = v;
        reset();
      }),
      field("模型名", vision.model, (v) => {
        vision.model = v;
        reset();
      }),
      field(
        "密钥（仅本窗口）",
        vision.key,
        (v) => (vision.key = v),
        "password",
      ),
      allow,
    );
    form.querySelector("input")?.addEventListener("input", reset);
  } else
    info.append(
      node(
        "p",
        image && mode === "文字层提取"
          ? "图像没有文字层，请先选择识读方式。"
          : "文字留在本机。提取结果先标为待核，已有校订会保留。",
      ),
      hint(
        mode.startsWith("Tesseract")
          ? "首次运行会联网下载语言数据。"
          : mode.startsWith("NDL")
            ? "首次运行会下载约 147 MiB 模型。"
            : "仅处理当前材料的第一份附件。",
      ),
    );
  info.append(
    row(
      start,
      button("去校订 →", () => go(2), !segment()),
    ),
  );
  return pair(form, info);
}
function pager(index: number, count: number, fn: (i: number) => void) {
  return row(
    button("上一条", () => fn(index - 1), !index),
    hint(index + 1 + " / " + count),
    button("下一条", () => fn(index + 1), index >= count - 1),
  );
}
function readonlyText(label: string, text: string) {
  const box = field(label, text, () => {}, "textarea");
  box.querySelector("textarea").readOnly = true;
  return box;
}
async function inspect(s: any, seg: any) {
  const a = attachment(s, seg);
  const file = await blob(a);
  if (visual(a)) {
    const pageNo = visualPage(a, seg);
    if (pageNo == null) throw Error("无法定位到 PDF 原页，请核对页序。");
    const canvas = await canvasFor(s, pageNo, a);
    proofImage = canvas.toDataURL("image/png");
  } else if (["txt", "md"].includes(suffix(a))) {
    proof = originalParagraph(seg, textParagraphs(await file.text()));
  } else if (suffix(a) === "docx") {
    const data = await wordSegments(file, s.id, a.id);
    proof = data.segments.find((x) => x.locator === seg.locator)?.text;
  }
  if (!proof && !proofImage) throw Error("无法定位，请下载备份后核对原件。");
  proofLabel = a.name;
}
function correction(s: any) {
  const seg = segment();
  if (!seg)
    return s?.attachments.length
      ? page(
          "还没有可校订的片段",
          button("去识读 →", () => go(1)),
        )
      : needMaterial("请先加入文件并处理文字。");
  const loc = (x: any) =>
    x.pdfPage ? "PDF 页序 " + x.pdfPage : x.locator || "位置待核";
  const a = attachment(s, seg);
  if (seg.localOnly || seg.method === "第四周题录附注" || /^w4n-/.test(seg.id))
    return page(
      "第四周题录附注",
      hint("教师工作稿仅在本机保留，不作为正文送出。"),
      readonlyText("工作附注", seg.text),
    );
  const group = node("div", "", "proof");
  if (!draft || draft.id !== seg.id)
    draft = {
      id: seg.id,
      text: seg.text,
      printedPage: seg.printedPage || "",
      verification: seg.verification || "待核",
    };
  const open = async () => {
    if (proofLabel) clearProof();
    else {
      busy = true;
      try {
        render();
        await inspect(s, seg);
      } finally {
        busy = false;
      }
    }
    render();
  };
  const choosePart = select(
    "片段",
    seg.id,
    parts().map((x: any) => [
      x.id,
      x.week04?.pageId
        ? loc(x) + " · 文本块 " + (x.week04.ordinal + 1)
        : loc(x) + " · " + (x.method || "导入记录"),
    ]),
    (v) => {
      if (guard()) {
        choosePart.querySelector("select").value = seg.id;
        return;
      }
      chosenSegment = v;
      clearProof();
      render();
    },
  );
  const toggle = button(proofLabel ? "返回初读" : "核对原件", open, !a);
  const left = page(
    proofLabel
      ? "对应原件"
      : seg.originalText != null || seg.history?.length || seg.revision === 1
        ? "初次识读"
        : "导入底本",
  );
  if (proofImage) {
    const img = node("img");
    img.src = proofImage;
    img.alt = loc(seg);
    left.append(img);
  } else
    left.append(
      readonlyText(
        proofLabel ? "原件文字" : "保留原貌",
        proofLabel ? proof : original(seg),
      ),
    );
  const states = ["待核", "所选短段已核", "难辨，待进一步核对"];
  const imported =
    typeof seg.verification === "string" &&
    seg.verification &&
    !states.includes(seg.verification)
      ? seg.verification
      : "";
  const verification = select(
    "人工核验",
    draft.verification,
    imported ? [...states, [imported, "沿用原记录"]] : states,
    (v) => (draft.verification = v),
  );
  const right = page(
    "校订稿",
    field(
      "校订文字",
      draft.text,
      (v) => {
        draft.text = v;
        if (v !== seg.text) {
          verification.querySelector("select").value = draft.verification =
            "待核";
        }
      },
      "textarea",
    ),
    row(
      field("印刷页码或档号", draft.printedPage, (v) => {
        draft.printedPage = v;
        if (v !== (seg.printedPage || ""))
          verification.querySelector("select").value = draft.verification =
            "待核";
      }),
      verification,
    ),
    ...(imported ? [hint("原记录　" + imported)] : []),
  );
  const save = next("保存校订", () =>
    editRecord("校订与定位", seg.id, (p) => {
      const x = p.segments.find((r: any) => r.id === seg.id);
      x.originalText ??= original(x);
      editSegment(p, x.id, draft.text);
      if ((x.printedPage || "") !== draft.printedPage) {
        record(
          p,
          "校订印刷页码或档号",
          x.id,
          (x.printedPage || "未填") + " → " + (draft.printedPage || "未填"),
        );
      }
      setPrintedPage(x, draft.printedPage);
      x.verification = draft.verification;
    }),
  );
  group.append(
    row(choosePart, toggle),
    pair(left, right),
    row(
      save,
      button("放弃改动", () => {
        draft = null;
        render();
      }),
      button("去送回 →", () => go(3)),
    ),
  );
  return group;
}
function backup() {
  return pair(
    page(
      "保存本机副本",
      node("p", "ZIP 包含原件、题录、初次识读、校订和笔记。请妥善保管。"),
      next("下载项目 ZIP", exportZIP),
      button("只下载项目 JSON", () =>
        download(
          new Blob([JSON.stringify(validateProject(project), null, 2)], {
            type: "application/json",
          }),
          "材料项目.json",
        ),
      ),
    ),
    page(
      "怎样恢复？",
      node(
        "p",
        "在原件页单独选择 ZIP 或项目 JSON。核对数量和缺件后，再确认替换。",
      ),
      hint("JSON 不带原件。第四周完整课程备份可在原件页直接转换。"),
      row(
        button("去原件", () => go(0)),
        button("返回送回", () => go(3)),
      ),
    ),
  );
}
function send() {
  if (detail === "backup") return backup();
  const view = plan(project, destination);
  const n = view.all ? project.sources.length : view.sources.length;
  const m = view.all ? project.segments.length : view.segments.length;
  const linked = connected && destination === week;
  if (detail === "scope") {
    const items = view.all ? project.sources : view.sources;
    const source = items.find((s: any) => s.id === current) || items[0];
    const records = (view.all ? project.segments : view.segments).filter(
      (x: any) => x.sourceId === source.id,
    );
    const x = records.find((x: any) => x.id === chosenSegment) || records[0];
    const left = page(
      "逐项核对",
      node("p", "第 " + destination + " 周 · " + n + " 条材料 · " + m + " 段"),
      select(
        "将送出的材料",
        source.id,
        items.map((s: any) => [s.id, s.title]),
        (v) => {
          choose(v);
          detail = "scope";
          render();
        },
      ),
      hint(
        view.all
          ? "含本条的 " + source.attachments.length + " 份原件和历史记录。"
          : "只送当前正文与出处，不带原件或笔记。",
      ),
      button("返回预览", () => go(3)),
    );
    const right = page("核对文字");
    if (x)
      right.append(
        select(
          "送出片段",
          x.id,
          records.map((r: any, i: number) => [
            r.id,
            i +
              1 +
              " · " +
              (r.pdfPage ? "PDF 页序 " + r.pdfPage : r.locator || "位置待核"),
          ]),
          (v) => {
            choose(source.id);
            detail = "scope";
            chosenSegment = v;
            clearProof();
            render();
          },
        ),
        readonlyText("当前文字", x.text),
        hint(
          (x.verification || "待核") +
            " · 印刷页码或档号 " +
            (x.printedPage || "待核"),
        ),
      );
    else right.append(hint("本条没有正文。"));
    return pair(left, right);
  }
  const target = page(
    "目标周预览",
    select(
      "选择周次",
      String(destination),
      Object.keys(destinations).map((k) => [
        k,
        "第 " +
          Number(k) +
          " 周" +
          (Number(k) === week && connected ? " · 已连接" : ""),
      ]),
      (v) => {
        destination = Number(v);
        status = "";
        render();
      },
    ),
    node("p", destinations[destination]),
    hint("第 12 至 14 周使用各自的入口。"),
  );
  const summary = page(
    destination === 4 ? "读入方向" : view.all ? "整个项目" : "当前有效正文",
  );
  if (destination !== 4)
    summary.append(
      node(
        "p",
        n + " 条材料 · " + m + " 段 · " + view.files.size + " 份原件",
        "count",
      ),
      hint(
        view.all
          ? "含项目问题、处理记录及全部附件。"
          : "跳过附注、空白、派生和已替代片段。另排除 " +
              view.excluded +
              " 条受限材料。",
      ),
    );
  if (!view.reason) target.append(button("逐项核对", () => go(3, "scope")));
  if (view.reason) summary.append(node("p", view.reason, "warn"));
  else if (destination === 3)
    summary.append(
      next("下载第三周 JSON", () =>
        download(
          new Blob([JSON.stringify(thirdWeek(project), null, 2)], {
            type: "application/json",
          }),
          "第三周_处理片段_不含向量.json",
        ),
      ),
    );
  else if (linked) {
    const sendButton = next("送回第 " + week + " 周", transfer, true);
    summary.append(
      check(
        "已核对全部范围，允许送入本机课件",
        (v) => (sendButton.disabled = !v),
      ),
      sendButton,
    );
  } else
    summary.append(hint("仅预览。请从目标周的导入按钮打开本页，并允许弹窗。"));
  summary.append(button("备份与恢复", () => go(3, "backup")));
  return pair(target, summary);
}
function render() {
  const active = document.activeElement as HTMLElement;
  const id = active?.closest("label")?.querySelector("span")?.textContent;
  const label = active?.tagName === "BUTTON" ? active.textContent : "";
  const shell = node("main"),
    header = node("header"),
    nav = node("nav");
  header.append(
    node("strong", "材料导入"),
    node(
      "span",
      connected ? "第 " + week + " 周已连接" : "本机项目",
      "connection",
    ),
    node(
      "span",
      project.sources.length +
        " 条材料 · " +
        project.segments.length +
        " 个片段",
    ),
  );
  for (const [i, title] of tabs.entries()) {
    const b = button(title, () => go(i), !!pending);
    b.prepend(node("span", "0" + (i + 1)));
    if (i === step) b.setAttribute("aria-current", "step");
    nav.append(b);
  }
  const top = node("div", "", "bar");
  if (detail === "scope") top.append(node("p", "仅显示所选周将收到的材料"));
  else if (step === 3)
    top.append(
      hint(
        detail === "backup"
          ? "保存整个项目，包含本机记录。"
          : destination === 4
            ? "第四周备份可从原件页读入。"
            : destination === 5 || destination === 6
              ? "送回范围为整个项目，请先逐项核对。"
              : "从整个项目选取全部有效正文，请先逐项核对。",
      ),
    );
  else if (project.sources.length) {
    top.append(
      select(
        "当前材料",
        current,
        project.sources.map((s: any, i: number) => [
          s.id,
          i + 1 + " · " + s.title,
        ]),
        (v) => {
          if (guard()) {
            top.querySelector("select").value = current;
            return;
          }
          choose(v);
          status = "";
          render();
        },
      ),
    );
  } else top.append(node("p", "从一份文件开始"));
  shell.append(header, nav, top);
  const s = source();
  const content =
    step === 0
      ? first(s)
      : step === 1
        ? read(s)
        : step === 2
          ? correction(s)
          : send();
  const body = node("div", "", "body");
  body.append(content);
  const footer = node("footer"),
    msg = node("p", status || "记录保存在此浏览器。换设备前请下载备份。");
  msg.id = "status";
  msg.setAttribute("role", "status");
  footer.append(msg);
  shell.append(body, footer);
  if (busy || !db || pending) {
    const lock = busy || !db ? shell : top;
    for (const el of lock.querySelectorAll<HTMLInputElement>(
      "input,select,textarea,button",
    ))
      el.disabled = true;
  }
  if (busy && !waiting && step === 1 && controller)
    footer.append(
      button("取消处理", () => {
        controller.abort();
        cancelOCR();
      }),
    );
  if (waiting)
    footer.append(
      button("停止等待", () => {
        connected = false;
        finish("已停止等待。请核对原窗口，勿重复发送。");
      }),
    );
  host.replaceChildren(shell);
  // For long records, keep both texts intact and let readers page through each one.
  for (const area of shell.querySelectorAll("textarea")) {
    const caption = area.parentElement.querySelector("span");
    const turn = (dir: number) => {
      const h = parseFloat(getComputedStyle(area).lineHeight);
      area.scrollTop +=
        dir * Math.max(h, Math.floor((area.clientHeight - 20) / h - 1) * h);
    };
    const controls = row(
      button("上屏", () => turn(-1)),
      button("下屏", () => turn(1)),
    );
    controls.classList.add("paging");
    const update = () => {
      controls.hidden = area.scrollHeight <= area.clientHeight + 1;
    };
    const wrapper = node("div", "", "reading");
    area.parentElement.before(wrapper);
    wrapper.append(area.parentElement, controls);
    area.addEventListener("input", update);
    const observer = new ResizeObserver(() => {
      if (!area.isConnected) observer.disconnect();
      else update();
    });
    observer.observe(area);
    update();
  }
  const focus = id
    ? [...host.querySelectorAll("label")]
        .find((l) => l.querySelector("span")?.textContent === id)
        ?.querySelector<HTMLElement>("select,input,textarea")
    : label
      ? [...host.querySelectorAll("button")].find(
          (b) => b.textContent === label,
        )
      : null;
  focus?.focus({ preventScroll: true });
}
ndlModelStatus = await ndlModels.status();
try {
  db = await openDB("pku-history-material-importer");
  project = refreshLocators((await loadProject(db)) || project);
  choose(project.sources[0]?.id || "");
  if (receiverParam && !week) status = "未核实接收窗口，只能在本机处理或备份。";
  render();
  if (week)
    openerWindow.postMessage({ type: "PKU_IMPORT_READY" }, location.origin);
} catch (e) {
  db = null;
  status = "浏览器项目无法打开，" + e.message;
  render();
}
