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
  cream: '#FFF4D6',
  'off white': '#F8F5E9',
  beige: '#D8C3A5',
  'dark beige': '#A98B68',
  'light grey': '#D9DCE1',
  'pearl grey': '#D5D2CD',
  'cool grey': '#AEB7C2',
  'slate mist': '#8793A1',
  'dusty pink': '#D69AA5',
  'dusky pink': '#C57D8E',
  'sweet rose': '#D98291',
  'blush nude': '#D8A9A0',
  'mulberry rose': '#A64D68',
  'denim blue': '#496D9A',
  'ocean blue': '#287C9E',
  'sky blue': '#77B7D8',
  'navy blue': '#172B4D',
  'vibrant purple': '#8246AF',
  'dusty mauve': '#9A7889',
  'rose taupe': '#A8847A',
  'moss ivy': '#68754A',
  'forest sage': '#526B56',
  pistachio: '#A9BC83',
  'bottle green': '#145A3A',
  'sage green': '#91A88A',
  'mustard yellow': '#D4A82A',
  mustard: '#D4A82A',
  wine: '#722F45',
  lavender: '#A18BC1',
  lilac: '#C2A8D8',
  'cocoa brown': '#65443A',
  hazelnut: '#A87952',
  linen: '#DED2B8',
  mushroom: '#A49384',
  white: '#F4F2EC',
  black: '#1A2030'
});

const COLOR_ORDER = Object.keys(COLOR_HEX);
const titleCaseName = (name) => name.replace(/\b\w/g, (letter) => letter.toUpperCase())
  .replace(/Dark Green/, 'Dark green');

export function getColorHex(name) {
  const value = String(name || '').trim();
  if (/^#[\da-f]{3}(?:[\da-f]{3})?$/i.test(value)) return value;
  const normalized = value.toLowerCase();
  if (COLOR_HEX[normalized]) return COLOR_HEX[normalized];
  const family = COLOR_ORDER
    .filter((colorName) => normalized.includes(colorName))
    .sort((a, b) => b.length - a.length)[0];
  return family ? COLOR_HEX[family] : '#9CA3AF';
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
