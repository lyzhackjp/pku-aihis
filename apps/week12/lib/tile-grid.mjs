// 分片网格与属性测试（D01、D13；扩充部分乙二、甲三）｜候选，未经教师确认｜第十二周第一批
// tiles 照扩充部分乙二的 Python 写法：每块 (x, y, w, h)，w = min(t, W - x)。
import { rng } from './rng.mjs';

export const VARIANTS = {
  correct: { label: '正确写法', nature: '扩充部分乙二' },
  'edge-width-t': { label: '把边缘宽度写死为 t（min(t, W - x) 改成 t）', nature: '扩充部分乙二点名的错误' },
  'drop-partial': { label: '丢掉边缘不满一块的小块', nature: '教学构造（教师 12-02 同意）' },
  'swap-wh': { label: '宽高写反（min(t, H - x)）', nature: '教学构造（教师 12-02 同意）' },
};

export function tiles(W, H, t, variant = 'correct') {
  const out = [];
  const limX = variant === 'drop-partial' ? W - t + 1 : W;
  const limY = variant === 'drop-partial' ? H - t + 1 : H;
  for (let y = 0; y < limY; y += t) {
    for (let x = 0; x < limX; x += t) {
      let w = Math.min(t, W - x);
      const h = Math.min(t, H - y);
      if (variant === 'edge-width-t') w = t;
      if (variant === 'swap-wh') w = Math.min(t, H - x);
      out.push([x, y, w, h]);
    }
  }
  return out;
}

export const countFormula = (W, H, t) => Math.ceil(W / t) * Math.ceil(H / t);

export const PROPS = {
  count: { label: '块数＝⌈W/t⌉·⌈H/t⌉', eval: ({ W, H, t }, ts) => ({ lhs: ts.length, rhs: countFormula(W, H, t) }) },
  area: { label: '各块面积之和＝W·H', eval: ({ W, H }, ts) => ({ lhs: ts.reduce((s, [, , w, h]) => s + w * h, 0), rhs: W * H }) },
};

/** 随机输入：大多数在 1—3000、边长 1—2048；另按比例插入边界组（t>W、W=k·t−1、W=k·t、W=1）。 */
export function gen(seed, n, { maxDim = 3000, maxT = 2048 } = {}) {
  const r = rng(seed); const out = [];
  for (let i = 0; i < n; i++) {
    const t = r.int(1, Math.min(maxT, 64 + (i % 5) * 400));
    let W = r.int(1, maxDim); let H = r.int(1, maxDim);
    switch (i % 8) {
      case 1: W = r.int(1, Math.max(1, t - 1)); break;                       // t > W（t=1 时退为 W=1）
      case 2: W = t * r.int(1, 5) - 1 || 1; break;                           // W = k·t − 1
      case 3: W = t * r.int(1, 5); break;                                    // W = k·t
      case 4: W = 1; break;
      case 5: H = t * r.int(1, 5) - 1 || 1; break;
      default: break;
    }
    out.push({ W: Math.max(1, Math.min(W, maxDim * 5)), H: Math.max(1, Math.min(H, maxDim * 5)), t });
  }
  return out;
}

const fails = (variant, prop, inp) => { const s = PROPS[prop].eval(inp, tiles(inp.W, inp.H, inp.t, variant)); return s.lhs !== s.rhs ? s : null; };

/** 贪心缩小：依次试 W、H、t 减半、减一，仍失败就接受；直到再也缩不动。 */
export function shrink(variant, prop, start) {
  let cur = { ...start }; const steps = [{ ...cur }];
  let moved = true;
  while (moved) {
    moved = false;
    for (const k of ['W', 'H', 't']) {
      for (const cand of [Math.floor(cur[k] / 2), cur[k] - 1]) {
        if (cand < 1 || cand >= cur[k]) continue;
        const next = { ...cur, [k]: cand };
        if (fails(variant, prop, next)) { cur = next; steps.push({ ...cur }); moved = true; break; }
      }
    }
  }
  return { shrunk: cur, steps };
}

export function check(variant, prop, { seed = 1, n = 100 } = {}) {
  const inputs = gen(seed, n);
  let passed = 0;
  for (const inp of inputs) {
    if (!fails(variant, prop, inp)) { passed++; continue; }
    const { shrunk, steps } = shrink(variant, prop, inp);
    return { passed, total: n, failing: inp, shrunk, steps, sides: fails(variant, prop, shrunk) };
  }
  return { passed, total: n, failing: null, shrunk: null, steps: [], sides: null };
}

/** 读 IIIF info.json（Image API 2 或 3），给出某一缩放级别的网格与小块网址。scale＝scaleFactors 中的一个。 */
export function fromInfo(info, scale = 1) {
  const id = info['@id'] ?? info.id;
  const tw = info.tiles?.[0]?.width ?? 512; const th = info.tiles?.[0]?.height ?? tw;
  const region = tw * scale; const regionH = th * scale;
  const W = info.width; const H = info.height;
  const cols = Math.ceil(W / region); const rows = Math.ceil(H / regionH);
  const lastW = W - (cols - 1) * region; const lastH = H - (rows - 1) * regionH;
  return {
    W, H, scale, tileW: tw, tileH: th, cols, rows, count: cols * rows,
    edgeW: lastW === region ? region : lastW, edgeH: lastH === regionH ? regionH : lastH,
    tileUrl(c, r) {
      const x = c * region; const y = r * regionH;
      const w = Math.min(region, W - x); const h = Math.min(regionH, H - y);
      return `${id}/${x},${y},${w},${h}/${Math.ceil(w / scale)},/0/default.jpg`;
    },
  };
}
