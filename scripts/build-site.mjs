import {
  cp,
  mkdir,
  writeFile,
  readFile,
  readdir,
  rm,
} from "node:fs/promises";
import path from "node:path";
import { createHash } from "node:crypto";
import {root, releases} from './release-catalog.mjs';
import {allowCopy} from './release-checks.mjs';
import {catalog, home, attach} from './directory/catalog.mjs';
const site = path.join(root, 'site');
await rm(site, { recursive: true, force: true });
await mkdir(site, { recursive: true });
for (const week of releases.weeks) {
  if (!/^week\d{2}$/.test(week)) throw Error("Invalid week");
  const source = path.join(root, 'apps', week, 'www', 'pku-aihis', week);
  await cp(source, path.join(site, week), {
    recursive: true,
    filter: file => allowCopy(source, file) &&
      !(week === 'week04' && path.relative(source, file).split(path.sep).includes('seed')),
  });
  if (week === 'week04') {
    const sourceDir=path.join(root,'apps/week04/src/assets/seed');
    const seed=JSON.parse(await readFile(path.join(sourceDir,'native-seed.json')));
    for(const relative of ['native-seed.json',seed.database.path,...seed.pdfs.map(p=>p.path)]) {
      const target=path.join(site,week,'assets/seed',relative);
      await mkdir(path.dirname(target),{recursive:true});await cp(path.join(sourceDir,relative),target);
    }
  }
}
for (const tool of releases.tools || []) {
  if (tool !== 'material-importer') throw Error('Unapproved public tool');
  const source = path.join(root, 'apps', tool, 'dist');
  await cp(source, path.join(site, tool), {recursive: true, filter: file => allowCopy(source, file)});
}
const directory = await catalog();
for (const week of directory.weeks) {
  const file = path.join(site, 'week' + week.w, 'index.html');
  await writeFile(file, attach(await readFile(file, 'utf8'), week));
}
await writeFile(path.join(site, 'index.html'), await home(directory));
const inventory = [];
const nativeSeed=JSON.parse(await readFile(path.join(site,'week04/assets/seed/native-seed.json')));
if(nativeSeed.pdfs.length!==4||nativeSeed.rows.items!==4)throw Error('Only four TA originals may be seeded');
const allowedPDFs=new Set(nativeSeed.pdfs.map(p=>'week04/assets/seed/'+p.path));
const ocrManifest=JSON.parse(await readFile(path.join(site,'week04/assets/ocr/models.json')));
const allowedModels=new Set(ocrManifest.models.map(m=>'week04/assets/ocr/'+m.file));
const approvedHashes=new Map([nativeSeed.database,...nativeSeed.pdfs].map(row=>['week04/assets/seed/'+row.path,row.sha256]));
const pinned=['d2a7720d45a54257208b1e13e36a8479894cb74155a5efe29462512d42f49da9','48fc40f24f6d2a207a2b1091d3437eb3cc3eb6b676dc3ef9c37384005483683b','e47acedf663230f8863ff1ab0e64dd2d82b838fceb5957146dab185a89d6215c'];
if(ocrManifest.models.length!==3||ocrManifest.models.some((m,i)=>m.sha256!==pinned[i]))throw Error('Unapproved OCR models');
for(const row of ocrManifest.models)approvedHashes.set('week04/assets/ocr/'+row.file,row.sha256);
async function walk(p) {
  for (const e of await readdir(p, { withFileTypes: true })) {
    const f = path.join(p, e.name);
    if (e.isDirectory()) await walk(f);
    else {
      const rel = path.relative(site, f).split(path.sep).join('/');
      if (!e.isFile()) throw Error('Non-regular release file ' + rel);
      if(/\.(sqlite|db)$/i.test(rel)&&rel!=='week04/assets/seed/'+nativeSeed.database.path)
        throw Error('Unexpected database '+rel);
      if (/\.(pdf|docx|typ|onnx|safetensors|zip|env|py)$/i.test(rel) && !allowedPDFs.has(rel) && !allowedModels.has(rel))
        throw Error("Non-public asset " + rel);
      const b = await readFile(f);
      const sha256=createHash("sha256").update(b).digest("hex");
      if(approvedHashes.has(rel)&&approvedHashes.get(rel)!==sha256)throw Error("Public binary changed: "+rel);
      inventory.push({
        path: rel,
        bytes: b.length,
        sha256,
      });
    }
  }
}
await walk(site);
await writeFile(
  path.join(site, "release-manifest.json"),
  JSON.stringify({ weeks: releases.weeks, tools: releases.tools || [], files: inventory }, null, 2),
);
console.log(
  "Classroom site",
  inventory.length,
  "files",
  inventory.reduce((s, x) => s + x.bytes, 0),
  "bytes",
);
