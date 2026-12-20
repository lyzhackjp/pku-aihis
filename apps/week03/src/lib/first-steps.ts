// 候选，未经教师确认。所有位置按 Unicode 码点计，右端不含。
export function difference(a: string, b: string) {
  const left = Array.from(a),
    right = Array.from(b);
  let start = 0,
    x = left.length,
    y = right.length;
  while (start < x && start < y && left[start] === right[start]) start++;
  while (x > start && y > start && left[x - 1] === right[y - 1]) {
    x--;
    y--;
  }
  return { left, right, start, x, y, changed: x !== start || y !== start };
}

// A conservative envelope, not a one-to-one alignment of converted characters.
export function slices(text: string, limit = 56) {
  const a = Array.from(text),
    parts: string[] = [];
  for (let i = 0; i < a.length; i += limit)
    parts.push(a.slice(i, i + limit).join(""));
  return parts.length ? parts : [""];
}
export function bag(words: string[]) {
  const b: Record<string, number> = Object.create(null);
  for (const w of words) b[w] = (b[w] || 0) + 1;
  return b;
}
export function evidence(text: string, expand: boolean) {
  const start = text.indexOf("假如說有所信仰");
  const pivot = text.indexOf("，那麼", start);
  const end = text.indexOf("。", pivot);
  if (
    start < 0 ||
    pivot < 0 ||
    end < 0 ||
    !text.slice(pivot, end).includes("沒有一項不是宗教")
  )
    return null;
  return {
    lead: text.slice(start, pivot),
    rest: expand ? text.slice(pivot, end + 1) : "",
  };
}
export function choiceIndex(index: number, n: number) {
  return Number.isInteger(index) && index >= 0 && index < n ? index : 0;
}
