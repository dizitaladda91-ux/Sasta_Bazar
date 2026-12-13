export const COLOR_HEX = Object.freeze({
  red: '#C62828',
  maroon: '#7B1E1E',
  pink: '#E8749A',
  plum: '#5E1F55',
  purple: '#6B4A9E',
  blue: '#2F5DA8',
  'dark green': '#1B5E3B',
  green: '#2E7D32',
  yellow: '#D4A82A',
  orange: '#E07B39',
  brown: '#5A3A2E',
  multigrain: '#CDB79E',
  white: '#F4F2EC',
  black: '#1A2030'
});

const COLOR_ORDER = Object.keys(COLOR_HEX);
const titleCaseName = (name) => name.replace(/\b\w/g, (letter) => letter.toUpperCase())
  .replace(/Dark Green/, 'Dark green');

export function getColorHex(name) {
  return COLOR_HEX[String(name || '').trim().toLowerCase()] || '#9CA3AF';
}

export function getAvailableColors(products = []) {
  const found = new Map();
  for (const product of products) {
    const colors = [
      ...(Array.isArray(product?.colors) ? product.colors : []),
      ...(Array.isArray(product?.variants) ? product.variants.map((variant) => variant?.color) : [])
    ];
    for (const rawColor of colors) {
      const name = String(rawColor || '').trim();
      const key = name.toLowerCase();
      if (!key || found.has(key)) continue;
      const known = COLOR_ORDER.find((colorName) => colorName === key);
      found.set(key, {
        name: known ? titleCaseName(known) : name,
        hex: getColorHex(key)
      });
    }
  }
  return [...found.values()].sort((a, b) => {
    const indexA = COLOR_ORDER.indexOf(a.name.toLowerCase());
    const indexB = COLOR_ORDER.indexOf(b.name.toLowerCase());
    if (indexA >= 0 && indexB >= 0) return indexA - indexB;
    if (indexA >= 0) return -1;
    if (indexB >= 0) return 1;
    return a.name.localeCompare(b.name);
  });
}
