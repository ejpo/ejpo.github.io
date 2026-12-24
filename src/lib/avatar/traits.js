// Avatar definition. Everything that controls how the generated avatar looks and behaves lives here.
//
// - ME: fixed features (colours + head/body proportions)
// - HAIR_STYLES / HATS / GLASSES / TOPS / FACIAL / MOUTHS: the randomised parts and their shape parameters
// - PERSONALITY: ranges for how each generated avatar moves and reacts
//
// Each avatar comes from a 24-bit seed, so a look can be shared via the URL hash (#1a2b3c).
// NOTE: generate() draws random numbers in a fixed order. Add new draws at the END of generate()
// so existing seeds keep their look (test/traits.test.js checks this).

/** Angles are in degrees. On the head, `elevation` 0 is eye level, 90 is the crown; `azimuth` 0 is the nose. */
export const ME = {
  skin: '#f0c4a0',
  eyes: '#2b2118',
  hair: ['#2a1d16', '#3b2619', '#5a3a22', '#7a4a26'],
  dyedHair: ['#36c5b0', '#e0569a', '#8a6cff', '#e8e2d4'],
  dyedChance: 0.12,
  outline: '#1a1410',

  shape: {
    headWidth: 1, // head radii (scene units)
    headHeight: 1.16,
    headDepth: 0.96,
    jaw: 0.28, // 0 = round head, higher = narrower chin
    eyeSpread: 19, // azimuth of each eye
    eyeElevation: 2,
    eyeSize: 1,
    browElevation: 15,
    noseSize: 1,
    noseElevation: -12,
    mouthElevation: -30,
    mouthWidth: 0.24,
    earSize: 1,
    neckLength: 0.55,
    neckRadius: 0.3,
    shoulderWidth: 1.45,
    torsoDepth: 0.62, // front-to-back squash of the torso
    upperArm: 0.95, // arm segment lengths and thickness
    forearm: 0.9,
    armRadius: 0.17,
    handSize: 1,
  },
};

/**
 * Hair is a shell around the head. A vertex is covered when its elevation is above the hairline,
 * which is interpolated from `front`, `side` and `back` around the head.
 * volume: shell thickness · fringe: { teeth, depth } jagged fringe · part: { at, raise, width } lifts the
 * hairline around one azimuth · spikes: { count, rows, height } · quiff: height of a front swoop ·
 * curls: bumpiness · back: length of hair hanging down the back (long hair / mullet) · bun: bun radius ·
 * ears: keep the ears uncovered · fitsUnderHat: false = never combined with a hat
 */
export const HAIR_STYLES = {
  messy: { fitsUnderHat: true, volume: 0.09, hairline: { front: 26, side: -6, back: -40 }, fringe: { teeth: 9, depth: 14 }, curls: 0.03, ears: true },
  buzz: { fitsUnderHat: true, volume: 0.035, hairline: { front: 38, side: 6, back: -38 }, ears: true },
  sidepart: { fitsUnderHat: true, volume: 0.1, hairline: { front: 30, side: -4, back: -40 }, part: { at: -35, raise: 18, width: 22 }, quiff: 0.06, ears: true },
  curly: { fitsUnderHat: true, volume: 0.13, hairline: { front: 30, side: -2, back: -40 }, curls: 0.14, ears: true },
  long: { fitsUnderHat: true, volume: 0.09, hairline: { front: 32, side: -30, back: -60 }, part: { at: 0, raise: 10, width: 10 }, back: 1.7 },
  spiky: { fitsUnderHat: false, volume: 0.08, hairline: { front: 28, side: -4, back: -40 }, spikes: { count: 7, rows: 3, height: 0.42 }, fringe: { teeth: 6, depth: 10 }, ears: true },
  bun: { fitsUnderHat: false, volume: 0.06, hairline: { front: 34, side: -6, back: -42 }, bun: 0.36, ears: true },
  quiff: { fitsUnderHat: false, volume: 0.07, hairline: { front: 34, side: 2, back: -40 }, quiff: 0.42, ears: true },
  mullet: { fitsUnderHat: true, volume: 0.09, hairline: { front: 26, side: -4, back: -50 }, fringe: { teeth: 7, depth: 10 }, back: 0.9, ears: true },
  afro: { fitsUnderHat: false, volume: 0.48, hairline: { front: 30, side: -10, back: -45 }, curls: 0.1, ears: true },
  bald: { fitsUnderHat: true, volume: 0 },
};

/**
 * Hats sit on a shell like the hair, covering everything above `line` (front/back elevation).
 * thickness: shell thickness · cuff: { height, thickness } band at the bottom · pompom: chance of a pompom
 * brim: { length, width, droop, back } · tilt: [min, max] random sideways tilt (radians)
 */
export const HATS = {
  beanie: { line: { front: 18, back: -8 }, thickness: 0.16, cuff: { height: 12, thickness: 0.22 }, pompom: 0.5, tilt: [-0.08, 0.08] },
  cap: { line: { front: 26, back: 6 }, thickness: 0.12, brim: { length: 0.55, width: 0.85, droop: 0.2 }, tilt: [-0.06, 0.06] },
  backcap: { line: { front: 22, back: 10 }, thickness: 0.12, brim: { length: 0.45, width: 0.75, droop: -0.35, back: true }, strap: true, tilt: [-0.08, 0.08] },
  bucket: { line: { front: 26, back: 10 }, thickness: 0.14, flare: { width: 0.5, droop: 0.35 }, tilt: [-0.1, 0.1] },
  headphones: { cups: 0.3, band: 0.07, tilt: [0, 0] },
  headband: { line: { front: 30, back: 14 }, band: 10, thickness: 0.17, tilt: [-0.05, 0.05] },
  beret: { size: 1.2, tilt: [0.2, 0.35] },
};

/** size: lens scale · frame / lens colours · lensOpacity · style chooses the lens outline (see glasses.js) */
export const GLASSES = {
  round: { size: 1, frame: '#1a1410', lens: '#cfe8ff', lensOpacity: 0.25 },
  square: { size: 1, frame: '#1a1410', lens: '#cfe8ff', lensOpacity: 0.25 },
  aviator: { size: 1.05, frame: '#c9a24a', lens: '#1b2a38', lensOpacity: 0.92 },
  wayfarer: { size: 1.05, frame: '#0b0d10', lens: '#0b0d10', lensOpacity: 0.95 },
  visor: { size: 1, frame: '#29e6ff', lens: '#ff4fd8', lensOpacity: 0.85 },
  '3d': { size: 1, frame: '#f4f4f4', lens: ['#ff3b4a', '#29c7ff'], lensOpacity: 0.75 },
  pixel: { size: 1, frame: '#050505', lens: '#050505', lensOpacity: 1 },
  heart: { size: 1.05, frame: '#c2185b', lens: '#ff4f8b', lensOpacity: 0.85 },
  monocle: { size: 1, frame: '#c9a24a', lens: '#cfe8ff', lensOpacity: 0.25 },
};

/**
 * neckline: crew | v | hood | zip | collar | turtle | jacket · pattern: null | check | stripes
 * logo: draw a sine logo on the chest · sleeves: short | long
 * hood (hood/zip necklines): { back, front } thickness of the hood at the back of the neck and where it
 * meets at the chest, { drop } how far down the chest the two ends reach
 */
const HOOD = { back: 0.26, front: 0.06, width: 0.36, drop: 0.5 };
export const TOPS = {
  tee: { neckline: 'crew', sleeves: 'short' },
  vneck: { neckline: 'v', sleeves: 'short' },
  hoodie: { neckline: 'hood', sleeves: 'long', hood: HOOD },
  ziphoodie: { neckline: 'zip', sleeves: 'long', hood: HOOD },
  shirt: { neckline: 'collar', sleeves: 'long' },
  flannel: { neckline: 'collar', pattern: 'check', sleeves: 'long' },
  turtleneck: { neckline: 'turtle', sleeves: 'long' },
  stripes: { neckline: 'crew', pattern: 'stripes', sleeves: 'long' },
  jacket: { neckline: 'jacket', sleeves: 'long' },
  graphic: { neckline: 'crew', logo: true, sleeves: 'short' },
};

/**
 * Facial hair. shell: a thin layer over the lower face (below `top` elevation, within `sides` azimuth),
 * with the mouth left clear. mustache / goatee: separate tufts. mix: how much hair colour vs skin (stubble).
 */
export const FACIAL = {
  stubble: { shell: { top: -14, sides: 78, thickness: 0.012 }, mix: 0.4 },
  mustache: { mustache: 1 },
  goatee: { mustache: 0.8, goatee: 1 },
  beard: { shell: { top: -24, sides: 84, thickness: 0.08 }, mustache: 1, mix: 1 },
};

/** Resting expression: smile (-1..1), open (0..1), width scale, skew (-1..1, lop-sided), teeth (0..1) */
export const MOUTHS = {
  smile: { smile: 0.55, open: 0, width: 1, skew: 0, teeth: 0 },
  grin: { smile: 0.75, open: 0.35, width: 1.1, skew: 0, teeth: 1 },
  smirk: { smile: 0.3, open: 0, width: 0.9, skew: 0.6, teeth: 0 },
  open: { smile: 0, open: 0.45, width: 0.55, skew: 0, teeth: 0 },
  neutral: { smile: 0, open: 0, width: 0.85, skew: 0, teeth: 0 },
};

/**
 * Behaviour ranges, each avatar gets a random value in [min, max].
 * energy: how big signal reactions are · curiosity: how far it turns to follow the cursor ·
 * fidget: how often it blinks and glances around when idle · snappiness: how quickly it moves
 */
export const PERSONALITY = {
  energy: [0.6, 1.4],
  curiosity: [0.6, 1.1],
  fidget: [0.4, 1.2],
  snappiness: [0.7, 1.4],
};

export const HAIR = Object.keys(HAIR_STYLES);
export const HAT_LIST = Object.keys(HATS);
export const GLASSES_LIST = Object.keys(GLASSES);
export const TOP_LIST = Object.keys(TOPS);
export const FACIAL_LIST = Object.keys(FACIAL);
export const MOUTH_LIST = Object.keys(MOUTHS);

const CLOTHES = [
  '#ff7a2f', '#2f6fff', '#1fae7a', '#e03e52', '#f2c230', '#7d4cdb', '#1d2733', '#e8e6e1',
  '#3d8fb8', '#9a5b34', '#6b7a3a', '#d6609e', '#4a4f59', '#29b8c9',
];
const HATCOL = ['#1d2733', '#e03e52', '#2f6fff', '#f2c230', '#1fae7a', '#e8e6e1', '#ff7a2f', '#7d4cdb'];
const RINGS = ['#7dffb0', '#ff7a2f', '#7ad7ff', '#ffd36b', '#ff7ad1'];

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
  const range = ([a, b]) => a + (b - a) * r();

  const hat = chance(0.45) ? pick(HAT_LIST) : null;
  const hairOptions = hat ? HAIR.filter((h) => HAIR_STYLES[h].fitsUnderHat) : HAIR;
  const top = pick(TOP_LIST);
  const c1 = pick(CLOTHES);
  let c2 = pick(CLOTHES);
  while (c2 === c1) c2 = pick(CLOTHES);

  const t = {
    seed,
    hair: pick(hairOptions),
    hairColor: chance(ME.dyedChance) ? pick(ME.dyedHair) : pick(ME.hair),
    hat,
    hatColor: pick(HATCOL),
    glasses: chance(0.65) ? pick(GLASSES_LIST) : null,
    top,
    c1,
    c2,
    facial: chance(0.35) ? pick(FACIAL_LIST) : null,
    mouth: pick(MOUTH_LIST),
    earring: chance(0.2),
    freckles: chance(0.2),
    ring: pick(RINGS),
  };

  // --- added in v2 (keep appending below this line) ---
  t.personality = Object.fromEntries(Object.entries(PERSONALITY).map(([k, v]) => [k, range(v)]));
  t.hatTilt = hat ? range(HATS[hat].tilt ?? [0, 0]) : 0;
  t.pompom = hat ? chance(HATS[hat].pompom ?? 0) : false;
  t.hairVolume = range([0.85, 1.15]);
  return t;
}

/** Lighten (amt > 0) or darken (amt < 0) a hex colour. */
export function shade(hex, amt) {
  const n = parseInt(hex.slice(1), 16);
  const f = (c) => Math.max(0, Math.min(255, Math.round(c + (amt > 0 ? (255 - c) * amt : c * amt))));
  const [r, g, b] = [(n >> 16) & 255, (n >> 8) & 255, n & 255].map(f);
  return `#${((1 << 24) | (r << 16) | (g << 8) | b).toString(16).slice(1)}`;
}

/** Mix two hex colours (t = 0 → a, 1 → b). */
export function mix(a, b, t) {
  const pa = parseInt(a.slice(1), 16), pb = parseInt(b.slice(1), 16);
  const ch = (p, s) => (p >> s) & 255;
  const c = [16, 8, 0].map((s) => Math.round(ch(pa, s) + (ch(pb, s) - ch(pa, s)) * t));
  return `#${((1 << 24) | (c[0] << 16) | (c[1] << 8) | c[2]).toString(16).slice(1)}`;
}
