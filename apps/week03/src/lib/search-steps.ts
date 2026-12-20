// 候选，未经教师确认。第三周 D05–D09。
export function contextWindow(words: string[], center: number) {
  return words.filter((_, i) => i !== center && Math.abs(i - center) <= 2);
}

type Weight = {
  token_id: number;
  token: string;
  weight: number;
  in_input?: boolean;
};
export function sparseScore(weights: Weight[], query: Weight[], ratio: number) {
  const max = weights.reduce((s, v) => Math.max(s, v.weight), 0);
  const threshold = max * ratio;
  const kept = weights.filter((w) => w.weight > threshold);
  const map = new Map(kept.map((w) => [w.token_id, w.weight]));
  const parts = query.map((w) => ({ ...w, doc: map.get(w.token_id) ?? 0 }));
  return {
    max,
    threshold,
    kept,
    parts,
    score: parts.reduce((s, w) => s + w.weight * w.doc, 0),
  };
}

export function booleanHits<T extends { text: string }>(
  docs: T[],
  a: string,
  b: string,
) {
  if (!a.trim() || !b.trim()) return [];
  const marks = docs.map((d) => ({
    d,
    left: d.text.includes(a),
    right: d.text.includes(b),
  }));
  return [
    marks.filter((x) => x.left && x.right),
    marks.filter((x) => x.left || x.right),
    marks.filter((x) => x.left && !x.right),
  ];
}

export function geometry(cos: number, a: number, b: number) {
  if (!a || !b) return null;
  const c = Math.max(-1, Math.min(1, cos)),
    dot = a * b * c;
  return {
    c,
    dot,
    angle: (Math.acos(c) * 180) / Math.PI,
    dist2: Math.max(0, a * a + b * b - 2 * dot),
  };
}
export function agreement(
  exact: { id: string }[],
  approx: { id: string }[],
  k = 5,
) {
  const target = exact.slice(0, k).map((x) => x.id);
  const found = new Set(approx.slice(0, k).map((x) => x.id));
  const missed = target.filter((x) => !found.has(x));
  return {
    total: target.length,
    overlap: target.length - missed.length,
    missed,
  };
}

export function restoreSettings(
  defaults: Record<string, number>,
  rules: Record<string, number[]>,
  stored: string,
) {
  const out = { ...defaults };
  try {
    const src = JSON.parse(stored);
    for (const [k, [min, max, step = 1]] of Object.entries(rules)) {
      const v = src[k];
      if (
        Number.isFinite(v) &&
        v >= min &&
        v <= max &&
        Math.abs((v - min) / step - Math.round((v - min) / step)) < 1e-7
      )
        out[k] = v;
    }
  } catch {}
  return out;
}

// Editing boundaries never insert characters into the string passed to the worker.
export function editSegments(text: string) {
  const parts: string[] = [];
  let line = "",
    count = 0;
  for (const ch of text) {
    line += ch;
    if (++count === 36 || ch === "\n" || ch === "\r") {
      parts.push(line);
      line = "";
      count = 0;
    }
  }
  if (line || !parts.length) parts.push(line);
  return parts;
}
