/* 第八周页面组件（四）：D17、D18、D19、D21、D22。依赖 deck-core.js、week08-core.js、week08-labs.js（W8L）。
 * 底图：有天地图密钥时用天地图标准地图（有审图号）；没有密钥时，本机版只画 Natural Earth 海岸线示意（公有领域，不画国界与政区界），公开版不画底图；地名候选来自 CHGIS TGAZ 公开接口（浏览器在线查询，或本机材料包中的查询快照）。 */
(() => {
  'use strict';
  const { esc, store, pageById, pageLink, download, flowShell, rerender, register } = window.Deck;
  const W = window.W8;
  const { Lab, seg, f2 } = window.W8L;
  const PUB = () => W.Pack.pub() || {};
  const LX = () => W.Pack.local()?.extra || null;

  /* ================= 地图工具 ================= */
  const R_EARTH = 6371;
  const hav = (a, b) => { const r = Math.PI / 180, dl = (b[1] - a[1]) * r, dg = (b[0] - a[0]) * r, x = Math.sin(dl / 2) ** 2 + Math.cos(a[1] * r) * Math.cos(b[1] * r) * Math.sin(dg / 2) ** 2; return 2 * R_EARTH * Math.asin(Math.min(1, Math.sqrt(x))); };
  /* WGS 84 → GCJ-02（国内地图服务通行的加偏算法，公开实现的常见写法；境外不加偏） */
  function wgs2gcj(lng, lat) {
    if (lng < 72.004 || lng > 137.8347 || lat < 0.8293 || lat > 55.8271) return [lng, lat];
    const a = 6378245.0, ee = 0.00669342162296594323, PI = Math.PI;
    const tl = (x, y) => -100 + 2 * x + 3 * y + 0.2 * y * y + 0.1 * x * y + 0.2 * Math.sqrt(Math.abs(x)) + (20 * Math.sin(6 * x * PI) + 20 * Math.sin(2 * x * PI)) * 2 / 3 + (20 * Math.sin(y * PI) + 40 * Math.sin(y / 3 * PI)) * 2 / 3 + (160 * Math.sin(y / 12 * PI) + 320 * Math.sin(y * PI / 30)) * 2 / 3;
    const tg = (x, y) => 300 + x + 2 * y + 0.1 * x * x + 0.1 * x * y + 0.1 * Math.sqrt(Math.abs(x)) + (20 * Math.sin(6 * x * PI) + 20 * Math.sin(2 * x * PI)) * 2 / 3 + (20 * Math.sin(x * PI) + 40 * Math.sin(x / 3 * PI)) * 2 / 3 + (150 * Math.sin(x / 12 * PI) + 300 * Math.sin(x / 30 * PI)) * 2 / 3;
    let dLat = tl(lng - 105, lat - 35), dLng = tg(lng - 105, lat - 35); const rad = lat / 180 * PI; let m = Math.sin(rad); m = 1 - ee * m * m; const s = Math.sqrt(m);
    dLat = (dLat * 180) / ((a * (1 - ee)) / (m * s) * PI); dLng = (dLng * 180) / (a / s * Math.cos(rad) * PI);
    return [lng + dLng, lat + dLat];
  }
  const okCoord = (p) => Number.isFinite(p?.lng) && Number.isFinite(p?.lat) && Math.abs(p.lat) <= 90 && Math.abs(p.lng) <= 180 && p.lng !== 0 && p.lat !== 0;
  const validPoint = p => Number.isFinite(p?.lng) && Number.isFinite(p?.lat) && Math.abs(p.lng)<=180 && Math.abs(p.lat)<=90;
  function fitBox(pts, pad = 1.5, min = 6, valid = okCoord) {
    const v = pts.filter(valid); if (!v.length) return [100, 18, 125, 45];
    let x0 = Math.min(...v.map((p) => p.lng)), x1 = Math.max(...v.map((p) => p.lng)), y0 = Math.min(...v.map((p) => p.lat)), y1 = Math.max(...v.map((p) => p.lat));
    const cx = (x0 + x1) / 2, cy = (y0 + y1) / 2, sx = Math.max(min, x1 - x0 + 2 * pad), sy = Math.max(min * 0.7, y1 - y0 + 2 * pad);
    return [cx - sx / 2, cy - sy / 2, cx + sx / 2, cy + sy / 2];
  }
  /* 底图政策：公开站点（W8_SITE.public）不画无审图号的底图；有天地图浏览器端密钥时，可在天地图（有审图号）上看同一批点。 */
  const SITE = window.W8_SITE || {};
  const lsGet = (k) => { try { return localStorage.getItem(k) || ''; } catch { return ''; } };
  const TDT = () => { const L = W.Pack.local()?.extra?.tianditu || {}; return { tk: SITE.tianditu?.tk || L.tk || lsGet('w8/tdt-tk'), gs: SITE.tianditu?.gs || L.gs || lsGet('w8/tdt-gs'), credit: SITE.tianditu?.credit || L.credit || '' }; };
  const MAPS = new Map();
  const tdtLayers = (tk, gs, credit = '') => `const tdt=(t)=>L.tileLayer('https://t{s}.tianditu.gov.cn/DataServer?T='+t+'&x={x}&y={y}&l={z}&tk=${tk}',{subdomains:'01234567',maxZoom:18,attribution:'© 天地图（国家地理信息公共服务平台）${gs ? '　审图号：' + gs : ''}${credit ? '　' + credit : ''}'});const tdtVec=L.layerGroup([tdt('vec_w'),tdt('cva_w')]);`;
  function openTdt(key) {
    const pts = MAPS.get(key) || [], { tk, gs } = TDT(); if (!tk) return;
    const d = document.createElement('dialog'); d.className = 'zoom tdt'; d.innerHTML = `<div class="tdt-map" style="width:min(92vw,1100px);height:72vh"></div><p class="sub">底图：天地图${gs ? '（审图号：' + esc(gs) + '）' : ''}；点为本页数据。<button class="small" data-close="1">关闭</button></p>`;
    document.body.append(d); d.showModal(); d.addEventListener('click', (e) => { if (e.target.dataset.close) { d.close(); d.remove(); } });
    const go = () => { const L = window.L, m = L.map(d.querySelector('.tdt-map'), { preferCanvas: true }); (new Function('L', 'm', tdtLayers(tk, gs, TDT().credit) + 'tdtVec.addTo(m);'))(L, m);
      const g = L.featureGroup(pts.filter(key==='d19'?validPoint:okCoord).map((p) => L.circleMarker([p.lat, p.lng], { radius: 4, color: p.color || '#164ec7' }).bindPopup(esc(p.label || p.id || '')))).addTo(m); if (pts.length) m.fitBounds(g.getBounds(), { maxZoom: 9 }); else m.setView([34, 110], 4); };
    if (window.L) go(); else { const c = document.createElement('link'); c.rel = 'stylesheet'; c.href = 'https://unpkg.com/leaflet@1.9.4/dist/leaflet.css'; document.head.append(c); const sc = document.createElement('script'); sc.src = 'https://unpkg.com/leaflet@1.9.4/dist/leaflet.js'; sc.onload = go; document.head.append(sc); }
  }
  document.addEventListener('click', (e) => { const b = e.target.closest('[data-tdt]'); if (b) openTdt(b.dataset.tdt); });
  /* 投影：有天地图密钥时用 Web 墨卡托，并以天地图标准地图（vec_w＋cva_w，有审图号）作底；
     没有密钥时用等距圆柱投影（按中纬度余弦校正东西比例），本机版只画 Natural Earth 海岸线示意，公开版不画底图。
     points：{id,lng,lat,label,r_km,color,ring}；arrows：[[from,to,color]] */
  const MERC = (lng, lat) => { const t = Math.max(-85, Math.min(85, lat)) * Math.PI / 180; return [(lng + 180) / 360 * 256, (1 - Math.log(Math.tan(t) + 1 / Math.cos(t)) / Math.PI) / 2 * 256]; };
  function tdtTiles(tk, z, sf, minX, minY, w, h, key) {
    const n = 2 ** z, T = 256 * sf, out = [];
    for (const lyr of ['vec_w', 'cva_w']) for (let ty = Math.floor(minY / T); ty * T < minY + h; ty++) { if (ty < 0 || ty >= n) continue;
      for (let tx = Math.floor(minX / T); tx * T < minX + w; tx++) { const xx = ((tx % n) + n) % n;
        out.push(`<image href="https://t${(xx + ty) % 8}.tianditu.gov.cn/DataServer?T=${lyr}&amp;x=${xx}&amp;y=${ty}&amp;l=${z}&amp;tk=${encodeURIComponent(tk)}" x="${(tx * T - minX).toFixed(1)}" y="${(ty * T - minY).toFixed(1)}" width="${(T + 0.5).toFixed(1)}" height="${(T + 0.5).toFixed(1)}" preserveAspectRatio="none"/>`); } }
    return `<clipPath id="tc${key}"><rect width="${w}" height="${h}"/></clipPath><g class="tdt" clip-path="url(#tc${key})">${out.join('')}</g>`;
  }
  function mapSvg(points, { w = 520, h = 380, bbox = null, labels = true, arrows = [], key = '', alpha = 0.85, dot = 4, coast = true } = {}) {
    if (SITE.public) coast = false; MAPS.set(key, points);
    const B = bbox || fitBox(points, 1.5, 6, key === 'd18' ? W.geo18.valid : key === 'd19' ? validPoint : okCoord); const [x0, y0, x1, y1] = B; const td = TDT();
    let P, kmPx, tiles = '';
    if (td.tk) {
      // 先在 0 级（256 像素见全球）的墨卡托坐标中求范围，再取能放下范围的级别；整数级别取瓦片，小数部分用来放大瓦片
      const [ax, ay] = MERC(x0, y1), [bx, by] = MERC(x1, y0); const bw = Math.max(bx - ax, 1e-6), bh = Math.max(by - ay, 1e-6);
      const f = Math.min(18, Math.log2(Math.min(w / bw, h / bh))), z = Math.max(1, Math.min(17, Math.floor(f))), sf = 2 ** (f - z), S = 2 ** f;
      const cx = (ax + bx) / 2 * S, cy = (ay + by) / 2 * S, minX = cx - w / 2, minY = cy - h / 2;
      P = (lng, lat) => { const [mx, my] = MERC(lng, lat); return [mx * S - minX, my * S - minY]; };
      kmPx = 1000 / (40075016.7 * Math.cos(((y0 + y1) / 2) * Math.PI / 180) / (256 * S));
      tiles = tdtTiles(td.tk, z, sf, minX, minY, w, h, key);
    } else {
      const k = Math.cos(((y0 + y1) / 2) * Math.PI / 180);
      const sx = w / ((x1 - x0) * k), sy = h / (y1 - y0), s = Math.min(sx, sy);
      const ox = (w - (x1 - x0) * k * s) / 2, oy = (h - (y1 - y0) * s) / 2;
      P = (lng, lat) => [ox + (lng - x0) * k * s, oy + (y1 - lat) * s];
      kmPx = s / 111;
    }
    // 视野伸到南海时，北纬 20° 以南的海岸线不画：这一精度的 Natural Earth 海岸线不含南海诸岛，画出来会被看作漏绘（讲义 4.4 审图号）
    // 有天地图底图时不再叠画海岸线
    if (td.tk) coast = false;
    const scs = coast && y0 < 20 && x1 > 108 && x0 < 122;
    const lines = coast ? (PUB().basemap?.coast || []).filter((l) => l.some(([a, b]) => a >= x0 - 2 && a <= x1 + 2 && b >= y0 - 2 && b <= y1 + 2)).map((l) => `<polyline points="${l.map(([a, b]) => P(a, b).map((v) => v.toFixed(1)).join(',')).join(' ')}"/>`).join('') : '';
    const pts = points.filter(key === 'd18' ? W.geo18.valid : key === 'd19' ? validPoint : okCoord).map((p) => { const [x, y] = P(p.lng, p.lat); return `<g class="mpt" data-pt="${esc(p.id ?? '')}">${p.r_km ? `<circle class="err" cx="${x.toFixed(1)}" cy="${y.toFixed(1)}" r="${Math.max(2, p.r_km * kmPx).toFixed(1)}"/>` : ''}<circle cx="${x.toFixed(1)}" cy="${y.toFixed(1)}" r="${p.size || dot}" fill="${p.color || '#164ec7'}" fill-opacity="${alpha}" ${p.ring ? 'stroke="#a33" stroke-width="2"' : ''}><title>${esc(p.label || '')} ${(key==='d18'||key==='d19'?[p.lng,p.lat]:[p.lat,p.lng]).map(v=>v.toFixed(3)).join(', ')}</title></circle>${labels && p.label ? `<text x="${(x + 6).toFixed(1)}" y="${(y - 5).toFixed(1)}">${esc(p.label)}</text>` : ''}</g>`; }).join('');
    const arr = arrows.filter(([a, b]) => okCoord(a) && okCoord(b)).map(([a, b, c]) => { const [xa, ya] = P(a.lng, a.lat), [xb, yb] = P(b.lng, b.lat); return `<line x1="${xa.toFixed(1)}" y1="${ya.toFixed(1)}" x2="${xb.toFixed(1)}" y2="${yb.toFixed(1)}" stroke="${c || '#a33'}" stroke-width="1.6" marker-end="url(#ah${key})"/>`; }).join('');
    // 比例尺：取 50、100、200、500、1000 公里中最接近图宽四分之一的（墨卡托下按图中心纬度计）
    const sc = [50, 100, 200, 500, 1000].reduce((a, b) => (Math.abs(b * kmPx - w / 4) < Math.abs(a * kmPx - w / 4) ? b : a));
    const note = td.tk
      ? `<rect x="${w - 250}" y="${h - 30}" width="250" height="30" fill="#fff" fill-opacity=".8"/><text x="${w - 6}" y="${h - 18}" text-anchor="end" class="mapnote credit">© 天地图${td.gs ? '　审图号：' + esc(td.gs) : ''}</text><text x="${w - 6}" y="${h - 6}" text-anchor="end" class="mapnote credit">${esc(td.credit || '国家地理信息公共服务平台')}</text>`
      : `<text x="${w - 8}" y="${h - 6}" text-anchor="end" class="mapnote">${SITE.public ? '公开版不画底图（没有审图号的底图不公开发布）' : `示意图：只画 Natural Earth 海岸线轮廓，不表示疆域${scs ? '；北纬 20° 以南不画' : ''}`}</text>`;
    return `<svg class="mapsvg${td.tk ? ' tdtmap' : ''}" viewBox="0 0 ${w} ${h}" width="${w}" height="${h}" role="img" aria-label="地图"><defs><marker id="ah${key}" viewBox="0 0 10 10" refX="9" refY="5" markerWidth="6" markerHeight="6" orient="auto"><path d="M0,0L10,5L0,10z" fill="#a33"/></marker></defs>
      <rect width="${w}" height="${h}" fill="#f7f9fa"/>${tiles}${scs ? `<clipPath id="cl${key}"><rect width="${w}" height="${P(x0, 20)[1].toFixed(1)}"/></clipPath>` : ''}<g class="coast" ${scs ? `clip-path="url(#cl${key})"` : ''}>${lines}</g>${arr}${pts}
      ${note}
      <g class="scale"><line x1="12" y1="${h - 14}" x2="${12 + sc * kmPx}" y2="${h - 14}"/><text x="12" y="${h - 18}">${sc} 公里</text></g><text x="${w - 8}" y="14" text-anchor="end" class="north">↑北</text></svg>${td.tk ? `<p class="mapbar"><button class="small" data-tdt="${esc(key)}">在天地图上放大看（有审图号）</button></p>` : SITE.public ? '<p class="sub">要看底图：天地图需要浏览器端密钥，尚未配置。</p>' : ''}`;
  }

  /* 宽松解析模型回复中的 JSON：去掉代码围栏，取第一个“{”到最后一个“}”；截断时逐个补齐对象（与 scripts/run_llm_w8.py 的 parse_lenient 同理） */
  function lenientJSON(text, key) {
    const t = String(text || '').replace(/```(?:json)?/g, ''); const i = t.indexOf('{'); if (i < 0) return null;
    try { return JSON.parse(t.slice(i, t.lastIndexOf('}') + 1)); } catch { /* 截断 */ }
    const out = []; const re = /\{[^{}]*\}/g; let m; const body = t.slice(t.indexOf('[', i) + 1);
    while ((m = re.exec(body))) { try { out.push(JSON.parse(m[0])); } catch { /* 跳过残缺项 */ } }
    return out.length ? { [key]: out, truncated: true } : null;
  }
  /* ================= CHGIS TGAZ：快照或在线查询 ================= */
  const TG = new Map();
  // D16 按所选年份监听共享查询。完成通知不依赖相邻页是否可见。
  const pendingTG = new Map(), failedTG = new Set();
  function tgStatus(yr){
    const missing = new Set(D16_ITEMS.flatMap(it=>it.q).filter(q=>!tgGet(q,yr)));
    return {pending:pendingTG.get(yr)||0, failed:[...missing].filter(q=>failedTG.has(tgKey(q,yr))).length};
  }
  function notifyTG(yr){
    document.querySelectorAll('gazetteer-lab').forEach(page=>page.onQueryProgress?.(yr));
    document.querySelectorAll('qgis-lab').forEach(page=>page.onQueryProgress?.(yr));
  }
  const tgKey = (n, yr) => `${n}|${yr || ''}`;
  function tgGet(n, yr) { const k = tgKey(n, yr); if (TG.has(k)) return TG.get(k); const snap = LX()?.tgaz?.results?.[k]; return snap || null; }
  async function tgFetch(n, yr) {
    const u = 'https://chgis.hudci.org/tgaz/placename?fmt=json&n=' + encodeURIComponent(n) + (yr ? '&yr=' + yr : '');
    const r = await fetch(u,{signal:AbortSignal.timeout(8000)}); if (!r.ok) throw new Error('HTTP ' + r.status); const j = await r.json(); if (!Array.isArray(j?.placenames)) throw Error('无法辨认查询结果'); TG.set(tgKey(n, yr), j); failedTG.delete(tgKey(n,yr)); return j;
  }
  let TGP = null;
  /* 本机快照中没有、也还没在线查过时，在后台把 D16 的全部地名查一遍（D16、D17、D18 共用）。 */
  function ensureTG(yr = '1050') {
    if (D16_ITEMS.some((it) => it.q.some((q) => tgGet(q, yr)))) return Promise.resolve(true);
    if (!TGP) TGP = (async () => {
      let ok = false;
      const queries=[...new Set(D16_ITEMS.flatMap(it=>it.q))];
      const years=[...new Set([yr||'1050', '1050', ''])];
      for(const y of years){pendingTG.set(y,queries.length);notifyTG(y);}
      for(const q of queries) for(const y of years){
        try{await tgFetch(q,y);ok=true;}
        catch{failedTG.add(tgKey(q,y));}
        finally{pendingTG.set(y,pendingTG.get(y)-1);notifyTG(y);}
      }
      return ok;
    })();
    return TGP;
  }
  const parseXY = (s) => { const [x, y] = String(s || '').split(',').map(Number); return { lng: x, lat: y }; };
  function cands(item, yr) {
    const seen = new Map();
    for (const q of item.q) { const r = tgGet(q, yr); for (const p of r?.placenames || []) if (!seen.has(p.sys_id)) seen.set(p.sys_id, { ...p, ...parseXY(p['xy coordinates']), via: q }); }
    return [...seen.values()];
  }
  const TYPE_R = (t, obj) => (obj === 'POLYGON' ? 0 : /县|縣/.test(t) ? 5 : /州|府|军|軍|监|監/.test(t) ? 15 : /路|道/.test(t) ? 150 : 30);
  /* 史料中的地名：《宋史·王珪传》较长选段与练习材料二 */
  const D16_ITEMS = [
    { name: '成都', q: ['成都'], quote: '成都華陽人', src: '宋史', kind: '地名' }, { name: '華陽', q: ['華陽'], quote: '成都華陽人', src: '宋史', kind: '地名' },
    { name: '舒', q: ['舒州', '舒'], quote: '後徙舒', src: '宋史', kind: '地名' }, { name: '揚州', q: ['揚州'], quote: '通判揚州', src: '宋史', kind: '地名' },
    { name: '淮南', q: ['淮南'], quote: '王倫犯淮南', src: '宋史', kind: '地区' }, { name: '魏', q: ['魏', '大名'], prefer: '大名', hint: '“魏”指北宋北京大名府（唐魏州，时贾昌朝判大名府）：课件判断，存疑（待核实事项 A-44）；前缀“魏”带出的魏县、魏城县不是此地，所以初选改取“大名”查得的记录。', quote: '北使過魏', src: '宋史', kind: '地名（古称）' },
    { name: '開封', q: ['開封'], quote: '知開封府', src: '宋史', kind: '地名' }, { name: '靈武', q: ['靈武', '靈州'], quote: '久欲收靈武', src: '宋史', kind: '地名' },
    { name: '慶', q: ['慶州', '慶'], noDefault: true, hint: '“帥慶”指环庆路的庆州（今甘肃庆阳一带）。CHGIS 在 1050 年没有庆州的记录（不限年份只有隋唐的庆州，接口以简体“庆州”才查得到）；前缀“慶”带出的庆甸在云南、庆远府在广西，都不是此地，所以页面不作初选。', quote: '珪薦俞充帥慶', src: '宋史', kind: '地名（简称）' }, { name: '永樂', q: ['永樂'], quote: '永樂之敗', src: '宋史', kind: '地名（城寨）' },
    { name: '延安', q: ['延安'], quote: '請立延安郡王為太子', src: '宋史', kind: '封号中的地名' }, { name: '岐', q: ['岐'], quote: '封岐國公', src: '宋史', kind: '封号中的地名' },
    { name: '常州', q: ['常州'], quote: '終于常州之官第', src: '李氏墓志', kind: '地名' }, { name: '吳郡', q: ['吳郡', '蘇州'], quote: '歸祔于吴郡薦福山', src: '李氏墓志', kind: '地名（古称）' },
    { name: '薦福山', q: ['薦福山'], quote: '吴郡薦福山', src: '李氏墓志', kind: '山名' },
  ];
  /* 默认选定：查询年份内有效、点状、有坐标的第一条 */
  function defaultPick(item, yr) {
    if (item.noDefault) return '';
    const c = cands(item, yr).filter((p) => p['object type'] === 'POINT' && okCoord(p));
    return (item.prefer && c.find((p) => p.via === item.prefer) || c[0])?.sys_id || '';
  }
  function gazetteerRef(yr = '1050') {
    const st = store.get('w8/D16', {}); const out = {};
    for (const it of D16_ITEMS) { if (st.notPlace?.[it.name]) continue; const id = st.pick?.[it.name] ?? defaultPick(it, st.yr ?? yr); const p = cands(it, st.yr ?? yr).find((x) => x.sys_id === id); if (p && p['object type']==='POINT' && okCoord(p)) out[it.name] = { ...p, item: it }; }
    return out;
  }

  /* ================= D14 核验网络结论 ================= */
  const D14_DIRS = [
    ['back', '回原文', '抽查若干条边，读出处原文：这条关系是什么性质，是否重复，是否同时代。', '“為Y作墓誌銘｜鄭戩”一条，原文是王珪为岳母李氏所作的墓志；周必大、樓鑰的“書跋”作于王珪身后近百年。', 'D23'],
    ['sens', '敏感性', '去掉某一类边、某一来源、某一时段，看结论是否还在。', '去掉纪念文字类 73 条后，只剩 24 条、19 人。', 'D01'],
    ['robust', '稳健性', '随机删去一定比例的边，看指标排名是否稳定。', '自我中心网络无须做；整体网络才有意义。本页“删边”在整体网络上做。', null],
    ['indep', '独立来源', '用另一种来源构建同一张网，看是否吻合。', '用《宋史》本传与他人文集中的往来对照；本页“墓志”在一篇墓志上比“同篇共现”与“明载”。', 'D12'],
  ];
  /* 练习材料二（李氏墓志节录）中的人物与明载关系；同篇共现即两两连边 */
  const LISHI = {
    people: ['李氏', '鄭戩', '王珪', '民彛', '民初', '民秀', '民度', '民用', '吕公孺'],
    alias: { 鄭戩: '鄭文肅公', 王珪: '余' },
    stated: [['李氏', '鄭戩', '夫妻', '太尉鄭文肅公夫人李氏'], ...['民彛', '民初', '民秀', '民度', '民用'].map((x) => ['李氏', x, '母子', '子五人：民彛，著作佐郎；民初、民秀，大理評事；民度，太常寺太祝；民用，祕書省正字。']),
      ['李氏', '王珪', '岳母与女婿', '長適翰林學士、起居舍人王珪'], ['李氏', '吕公孺', '岳母与女婿', '次適三司判官、祠部郎中吕公孺'], ['鄭戩', '王珪', '知遇；姻好', '余甞被文肅之知，又有姻好之舊']],
  };
  const FIVE = [
    ['rows', '读入核对', '报告行数、被丢弃的行及原因、类型清单', /行数|多少行|丢弃|类型清单|几行/],
    ['algo', '算法与参数', '说明所用函数与参数，列前几名及数值', /算法|函数|参数|归一/],
    ['evid', '结论的依据', '每条结论列出所依据的边及出处', /依据|出处|哪些边|哪一行|所依据/],
    ['cf', '反事实', '删去某点或某类边后重算', /删去|去掉|反事实|假如/],
    ['lim', '只描述结构', '写成“在现存记录中……”，不作历史解释', /现存记录|只描述|不要推断|这份.*数据中/],
  ];
  const TRUTH = {
    padgett: [['15 个家族', /15\s*个/], ['20 条边', /20\s*条/], ['美第奇度 6（或归一化 6/14＝0.43）', /Medici[^。\n]{0,12}[（(]\s*6\s*[)）]|Medici[^。\n]{0,30}0\.428|度[^。\n]{0,10}6[^。\n]{0,10}Medici/i], ['美第奇介数 47.5（未归一）或 0.522（归一）', /47\.5|0\.52/], ['删去美第奇后 3 个连通分量', /3\s*个[^。\n]{0,4}连通分量/], ['最大分量 11 个家族', /最大[^。\n]{0,10}11\s*个/], ['美第奇的边：Acciaiuoli、Albizzi、Barbadori、Ridolfi、Salviati、Tornabuoni', /Tornabuoni/]],
    cbdb: [['97 行', /97/], ['对方 84 人', /84/], ['纪念文字类 73 条', /73/], ['去掉后剩 24 条', /24/], ['剩 19 人', /19\s*人|19\b/], ['出处含《華陽集》63 条', /63/], ['出处为 [n/a] 17 条', /17/]],
  };
  /* ================= D17 QGIS 与数字地图工具 ================= */
  const QGIS_FLOW = [['图层', '地图由若干图层叠成：点、线、面（矢量）与扫描图像（栅格）', '今天的底图、历史政区的面、自己的地点各为一层'], ['加载表格为点', '把含经纬度两列的 CSV 直接变成点图层', '证据表加上坐标两列即可上图；每个点仍带着原文与出处'],
    ['属性表与连接', '每个图层都有一张表；可按共同字段与别的表连接', '把“任官表”按地名编号连到“地名表”'], ['符号化', '按类别着色、按数值定大小、生成热力图', '颜色与大小来自字段，和网络图一样不是额外的证据'],
    ['配准旧地图', '给扫描的古地图逐点指定真实坐标，使之与今图叠合', '舆图本身的绘制误差会被带进来，配准不等于纠正'], ['空间分析', '缓冲区、叠加、距离、按区域计数', '坐标有误差时，距离与计数都要打折扣'],
    ['时间控制器', '按日期字段逐年播放图层', '依赖年份字段，第五节的缺省值问题在这里同样出现'], ['打印布局', '加图例、比例尺、指北针与出处，导出图片', '论文用图要注明底图来源与坐标系']];
  /* ================= D18 大语言模型提取地点 ================= */
  const GeoLlmLab = W.geo18.component({ Lab, hav, mapSvg, TDT, gazetteerRef, items: D16_ITEMS, lenientJSON, ensureTG });
  register('geollm-lab', GeoLlmLab);

  /* ================= 年号换算（宋：课件年号表；日本：JBDB 年号表） ================= */
  const CN = '〇一二三四五六七八九';
  function cnNum(s) { s = s.replace(/^元$/, '一').replace(/^正$/, '一'); if (/^\d+$/.test(s)) return +s; if (s === '十') return 10; if (s.includes('十')) { const [a, b] = s.split('十'); return (a ? CN.indexOf(a) : 1) * 10 + (b ? CN.indexOf(b) : 0); } return CN.indexOf(s) >= 0 ? CN.indexOf(s) : NaN; }
  function convertEra(s) {
    const songs = PUB().eras_song?.eras || [], jpL = (LX()?.jbdb_nengo || []).map((x) => [x.cNengoName, x.cStartYearMinusOne + 1, x.cMaxYears]);
    const jp = [...jpL, ...(PUB().eras_jp?.eras || []).filter(([n]) => !jpL.some(([m]) => m === n)).map(([n, y]) => [n, y, null])];
    const all = [...songs.map(([n, y]) => [n, y, null, '宋']), ...jp.map(([n, y, mx]) => [n, y, mx, '日'])].sort((a, b) => b[0].length - a[0].length);
    for (const [n, y, mx, k] of all) { const i = s.indexOf(n); if (i < 0) continue; const m = s.slice(i + n.length).match(/^([元正一二三四五六七八九十\d]{1,3})年/); if (!m) continue; const v = cnNum(m[1]); if (!Number.isFinite(v)) continue; return { era: n, n: v, ad: y + v - 1, start: y, over: mx && v > mx, kind: k }; }
    return null;
  }

  /* ================= D21 时代、纪年与差读 ================= */
  const VARIANTS = '吳呉 算筭 蒙䝉 悅悦 歲嵗 奇竒 高髙 為爲 說説 衛衞 峯峰 群羣 祕秘 册冊 姦奸 溫温 錄録 鄉郷 卻却 衆眾 冰氷 床牀 迴回 彊強 恆恒 敍敘'.split(' ');
  const VMAP = new Map(); VARIANTS.forEach((p) => { const [a, b] = [...p]; VMAP.set(b, a); });
  const PUNCT = /[，。、；：「」『』（）！？\s…·〔〕　]/g;
  function diffChars(A, B) { // LCS 逐字对齐；返回 [类型, 甲字, 乙字]
    const n = A.length, m = B.length, D = Array.from({ length: n + 1 }, () => new Uint16Array(m + 1));
    for (let i = n - 1; i >= 0; i--) for (let j = m - 1; j >= 0; j--) D[i][j] = A[i] === B[j] ? D[i + 1][j + 1] + 1 : Math.max(D[i + 1][j], D[i][j + 1]);
    const out = []; let i = 0, j = 0;
    while (i < n && j < m) { if (A[i] === B[j]) { out.push(['=', A[i], B[j]]); i++; j++; } else if (D[i + 1][j] >= D[i][j + 1]) { out.push(['-', A[i], '']); i++; } else { out.push(['+', '', B[j]]); j++; } }
    while (i < n) out.push(['-', A[i++], '']); while (j < m) out.push(['+', '', B[j++]]);
    // 相邻的删、增合成“替换”
    const z = []; for (let k = 0; k < out.length; k++) { if (out[k][0] === '-' && out[k + 1]?.[0] === '+') { z.push(['~', out[k][1], out[k + 1][2]]); k++; } else z.push(out[k]); }
    return z;
  }
  class Alignment {
    /* 灰度数组：把图按缩放 sc、平移 (dx,dy)（全分辨率像素）画到 w×h 画布上，取灰度。 */
    gray(img, w, h, f, sc = 1, dx = 0, dy = 0, rot = 0) {
      const c = document.createElement('canvas'); c.width = w; c.height = h; const x = c.getContext('2d', { willReadFrequently: true });
      const cx = img.naturalWidth / 2, cy = img.naturalHeight / 2, t = (rot * Math.PI) / 180, co = Math.cos(t) * sc * f, si = Math.sin(t) * sc * f;
      x.fillStyle = '#fff'; x.fillRect(0, 0, w, h); x.setTransform(co, si, -si, co, (cx + dx) * f - co * cx + si * cy, (cy + dy) * f - si * cx - co * cy); x.drawImage(img, 0, 0);
      const d = x.getImageData(0, 0, w, h).data, g = new Float32Array(w * h); for (let i = 0; i < g.length; i++) g[i] = (d[4 * i] + d[4 * i + 1] + d[4 * i + 2]) / 3; return g;
    }
    /* 自动对齐：先在 1/8 分辨率上搜缩放与平移，再在 1/2 分辨率上细调（只比中间 70% 的区域，避开书口与色卡）。 */
    align(a, b) {
      const W0 = a.naturalWidth, H0 = a.naturalHeight; let best = { e: Infinity, sc: 1, dx: 0, dy: 0 };
      const [fx0, fx1] = this.s.half === 'L' ? [0.2, 0.5] : this.s.half === 'R' ? [0.5, 0.8] : [0.15, 0.85];
      const score = (A, B, w, h, ox, oy) => { let e = 0, n = 0; for (let y = Math.floor(h * 0.15); y < h * 0.85; y++) { const yy = y - oy; if (yy < 0 || yy >= h) continue; for (let x = Math.floor(w * fx0); x < w * fx1; x++) { const xx = x - ox; if (xx < 0 || xx >= w) continue; const d = A[y * w + x] - B[yy * w + xx]; e += d * d; n++; } } return e / (n || 1); };
      let f = 1 / 8, w = Math.round(W0 * f), h = Math.round(H0 * f); const A = this.gray(a, w, h, f);
      for (let rot = -1.5; rot <= 1.51; rot += 0.25) for (let sc = 0.97; sc <= 1.031; sc += 0.01) { const B = this.gray(b, w, h, f, sc, 0, 0, rot); for (let oy = -8; oy <= 8; oy++) for (let ox = -10; ox <= 10; ox++) { const e = score(A, B, w, h, ox, oy); if (e < best.e) best = { e, sc, rot, dx: ox / f, dy: oy / f }; } }
      f = 1 / 2; w = Math.round(W0 * f); h = Math.round(H0 * f); const A2 = this.gray(a, w, h, f); let fine = { ...best, e: Infinity };
      for (const rot of [best.rot - 0.1, best.rot, best.rot + 0.1]) for (const sc of [best.sc - 0.005, best.sc, best.sc + 0.005]) { const B = this.gray(b, w, h, f, sc, best.dx, best.dy, rot); for (let oy = -4; oy <= 4; oy++) for (let ox = -4; ox <= 4; ox++) { const e = score(A2, B, w, h, ox, oy); if (e < fine.e) fine = { e, sc, rot, dx: best.dx + ox / f, dy: best.dy + oy / f }; } }
      return fine;
    }
    drawDiff(auto = false) {
      const cv = this.querySelector('canvas[data-diff]'); const P = PUB().bukan; if (!cv || !P) return;
      const pr = P.pairs[+this.s.pair] || P.pairs[0]; const a = new Image(), b = new Image(); let n = 0;
      const go = () => { if (++n < 2 || !cv.isConnected || this.querySelector("canvas[data-diff]")!==cv) return;
        if (auto) { const r = this.align(a, b); this.s.dx = String(Math.round(r.dx)); this.s.dy = String(Math.round(r.dy)); this.s.sc = r.sc.toFixed(3); this.s.rot = r.rot.toFixed(2); this.s.aligned = this.s.pair + this.s.half; store.set(this.key, this.s); this.render(); return; }
        const w = a.naturalWidth, h = a.naturalHeight; cv.width = w; cv.height = h; const ctx = cv.getContext('2d');
        const blur = (g) => { const o = new Float32Array(g.length); for (let y = 1; y < h - 1; y++) for (let x = 1; x < w - 1; x++) { let s2 = 0; for (let j = -1; j <= 1; j++) for (let i = -1; i <= 1; i++) s2 += g[(y + j) * w + x + i]; o[y * w + x] = s2 / 9; } return o; };
        const A = this.gray(a, w, h, 1), B = this.gray(b, w, h, 1, Number(this.s.sc) || 1, Number(this.s.dx) || 0, Number(this.s.dy) || 0, Number(this.s.rot) || 0), Ab = blur(A), Bb = blur(B), th = Number(this.s.th);
        const O = ctx.createImageData(w, h); let red = 0;
        const hx0 = this.s.half === 'R' ? w / 2 : 0, hx1 = this.s.half === 'L' ? w / 2 : w;
        for (let i = 0; i < A.length; i++) { const g = A[i] * 0.6 + 100, xi = i % w; if (xi >= hx0 && xi < hx1 && Math.abs(Ab[i] - Bb[i]) > th) { O.data[4 * i] = 220; O.data[4 * i + 1] = 30; O.data[4 * i + 2] = 30; red++; } else { O.data[4 * i] = O.data[4 * i + 1] = O.data[4 * i + 2] = g; } O.data[4 * i + 3] = 255; }
        ctx.putImageData(O, 0, 0); cv.dataset.red = red;
        if(status)status.textContent='红色差异像素 '+red.toLocaleString('zh-CN')+' 个 · 占全幅 '+(100*red/A.length).toFixed(2)+'%'; cv.dataset.share = (red / A.length).toFixed(4); };
      const status=cv.parentElement.querySelector('output');
      a.onerror=b.onerror=()=>{if(status)status.textContent='页影读取失败，请切回两版核读。';};
      a.onload = go; b.onload = go; a.src = pr.a.img; b.src = pr.b.img;
    }
  }
  window.W8L4 = { Alignment, VMAP, PUNCT, QGIS_FLOW, lenientJSON, cnNum, TDT, SITE,  mapSvg, wgs2gcj, hav, convertEra, diffChars, gazetteerRef, cands, D16_ITEMS, tgGet, tgFetch, tgStatus, ensureTG, fromLive:(q,y)=>TG.has(tgKey(q,y)), defaultPick, okCoord, TYPE_R, D14_DIRS, LISHI, FIVE, TRUTH };
})();
