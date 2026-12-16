// Random avatar generator. Every look comes from a 24-bit seed, so a look can be shared via the URL hash.

/** The fixed parts: edit these to look more like you. */
export const ME = {
  skin: '#f0c4a0',
  eyes: '#2b2118',
  // natural hair colours are picked most often, dyed ones occasionally
  hair: ['#2a1d16', '#3b2619', '#5a3a22', '#7a4a26'],
  dyedHair: ['#36c5b0', '#e0569a', '#8a6cff', '#e8e2d4'],
};

export const HAIR = ['messy', 'buzz', 'sidepart', 'curly', 'long', 'spiky', 'bun', 'quiff', 'mullet', 'afro', 'bald'];
export const HATS = ['beanie', 'cap', 'backcap', 'bucket', 'headphones', 'headband', 'beret'];
export const GLASSES = ['round', 'square', 'aviator', 'wayfarer', 'visor', '3d', 'pixel', 'heart', 'monocle'];
export const TOPS = ['tee', 'vneck', 'hoodie', 'ziphoodie', 'shirt', 'flannel', 'turtleneck', 'stripes', 'jacket', 'graphic'];
export const FACIAL = ['stubble', 'mustache', 'goatee', 'beard'];
export const MOUTHS = ['smile', 'grin', 'smirk', 'open', 'neutral'];

const CLOTHES = [
  '#ff7a2f', '#2f6fff', '#1fae7a', '#e03e52', '#f2c230', '#7d4cdb', '#1d2733', '#e8e6e1',
  '#3d8fb8', '#9a5b34', '#6b7a3a', '#d6609e', '#4a4f59', '#29b8c9',
];
const HATCOL = ['#1d2733', '#e03e52', '#2f6fff', '#f2c230', '#1fae7a', '#e8e6e1', '#ff7a2f', '#7d4cdb'];

function mulberry32(a) {
  return () => {
    a |= 0;
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

export const randomSeed = () => Math.floor(Math.random() * 0xffffff);

export function generate(seed) {
  const r = mulberry32(seed);
  const pick = (arr) => arr[Math.floor(r() * arr.length)];
  const chance = (p) => r() < p;

  const hat = chance(0.45) ? pick(HATS) : null;
  // tall hairstyles don't fit under hats
  const hairOptions = hat ? HAIR.filter((h) => !['spiky', 'quiff', 'bun', 'afro'].includes(h)) : HAIR;
  const top = pick(TOPS);
  const c1 = pick(CLOTHES);
  let c2 = pick(CLOTHES);
  while (c2 === c1) c2 = pick(CLOTHES);

  return {
    seed,
    hair: pick(hairOptions),
    hairColor: chance(0.12) ? pick(ME.dyedHair) : pick(ME.hair),
    hat,
    hatColor: pick(HATCOL),
    glasses: chance(0.65) ? pick(GLASSES) : null,
    top,
    c1,
    c2,
    facial: chance(0.35) ? pick(FACIAL) : null,
    mouth: pick(MOUTHS),
    earring: chance(0.2),
    freckles: chance(0.2),
    ring: pick(['#7dffb0', '#ff7a2f', '#7ad7ff', '#ffd36b', '#ff7ad1']),
  };
}

/** Lighten (amt > 0) or darken (amt < 0) a hex colour. */
export function shade(hex, amt) {
  const n = parseInt(hex.slice(1), 16);
  const f = (c) => Math.max(0, Math.min(255, Math.round(c + (amt > 0 ? (255 - c) * amt : c * amt))));
  const [r, g, b] = [(n >> 16) & 255, (n >> 8) & 255, n & 255].map(f);
  return `#${((1 << 24) | (r << 16) | (g << 8) | b).toString(16).slice(1)}`;
}
