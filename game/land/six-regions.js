// Six countries on one sheet: where each lies, what its paper is, and how its ground is shaped.
import { clamp, ease, SEA } from './3-km-by-2-km.js';
import { noiseAt, ridgeNoise, roughNoise } from './seeded-noise.js';

/** x, y: the heart of the region. wide, deep: how far it reaches. paper: the colour it is printed on. */
export const REGIONS = [
  {
    id: 'downs', name: 'REAM DOWNS', x: 1430, y: 1010, wide: 520, deep: 330, paper: '#f5bd4f', footing: 'stubble',
    shape: (x, y) => 24 + 34 * roughNoise(x / 330, y / 270, 11, 3) + 5 * Math.sin((x + y * 0.4) / 58),
  },
  {
    id: 'wood', name: 'FOXING WOOD', x: 440, y: 760, wide: 520, deep: 420, paper: '#86ab4b', footing: 'leaf',
    shape: (x, y) => 20 + 62 * roughNoise(x / 270, y / 270, 23, 3),
  },
  {
    id: 'fells', name: 'WATERMARK FELLS', x: 1430, y: 260, wide: 720, deep: 330, paper: '#e6eee9', footing: 'snow',
    shape: (x, y) => 24 + 138 * ridgeNoise(x / 470, y / 420, 37, 2) * (0.12 + 0.88 * ease(60, 330, y)),
  },
  {
    id: 'canyons', name: 'GUTTER CANYONS', x: 2560, y: 640, wide: 560, deep: 500, paper: '#ee9670', footing: 'rock',
    shape: (x, y) => {
      const n = noiseAt(x / 225, y / 200, 53) * 0.78 + noiseAt(x / 105, y / 105, 59) * 0.22;
      return 16 + 46 * ease(0.42, 0.5, n) + 36 * ease(0.6, 0.66, n) + 6 * noiseAt(x / 60, y / 60, 61);
    },
  },
  {
    id: 'bleedwater', name: 'BLEEDWATER', x: 2280, y: 1660, wide: 760, deep: 360, paper: '#79c3a6', footing: 'mud',
    shape: (x, y) => SEA - 13 + 34 * roughNoise(x / 200, y / 160, 71, 3) + 8 * ease(1750, 1450, y) - 16 * ease(1840, 1990, y),
  },
  {
    id: 'flats', name: 'VELLUM FLATS', x: 680, y: 1660, wide: 720, deep: 330, paper: '#f6e6c4', footing: 'salt',
    shape: (x, y) => {
      const wave = Math.sin((x * 0.8 + y * 0.6) / 46 + 3 * noiseAt(x / 260, y / 260, 83));
      return 10 + 7 * noiseAt(x / 300, y / 300, 89) + 9 * Math.pow(0.5 + 0.5 * wave, 3) * noiseAt(x / 210, y / 210, 97);
    },
  },
];

const shares = new Float64Array(REGIONS.length);

/** How much of each region is in the ground here; the shares add up to 1. `edge` sharpens the borders. */
export function regionShares(x, y, edge = 3) {
  const wx = x + 150 * (noiseAt(x / 230, y / 230, 5) - 0.5);
  const wy = y + 150 * (noiseAt(x / 230, y / 230, 6) - 0.5);
  let total = 0;
  for (let i = 0; i < REGIONS.length; i += 1) {
    const r = REGIONS[i];
    const dx = (wx - r.x) / r.wide;
    const dy = (wy - r.y) / r.deep;
    const share = Math.exp(-edge * (dx * dx + dy * dy));
    shares[i] = share;
    total += share;
  }
  for (let i = 0; i < REGIONS.length; i += 1) shares[i] /= total || 1;
  return shares;
}

/** The number of the region a point belongs to. */
export function regionIndexAt(x, y) {
  const s = regionShares(x, y);
  let best = 0;
  for (let i = 1; i < s.length; i += 1) if (s[i] > s[best]) best = i;
  return best;
}

/** The bare ground before rivers cut it and towns flatten it. */
export function rawGround(x, y) {
  const s = regionShares(x, y, 4);
  const parts = Array.from(s);
  let height = 0;
  for (let i = 0; i < REGIONS.length; i += 1) if (parts[i] > 0.002) height += parts[i] * REGIONS[i].shape(x, y);
  return clamp(height, -12, 215);
}
