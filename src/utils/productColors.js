export function mergeProductColors(productColors = [], variantColors = []) {
  const merged = [];
  const seen = new Set();
  for (const rawColor of [...productColors, ...variantColors]) {
    const color = String(rawColor || '').trim();
    const key = color.toLowerCase();
    if (!key || seen.has(key)) continue;
    seen.add(key);
    merged.push(color);
  }
  return merged;
}
