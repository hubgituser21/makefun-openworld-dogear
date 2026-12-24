// Chance that always falls the same way: the same sheet is printed on every machine.

export function seededRandom(seed) {
  let state = seed >>> 0;
  return () => {
    state = (state + 0x6d2b79f5) >>> 0;
    let t = state;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function corner(ix, iy, seed) {
  let h = Math.imul(ix, 374761393) ^ Math.imul(iy, 668265263) ^ Math.imul(seed, 1442695041);
  h = Math.imul(h ^ (h >>> 13), 1274126177);
  return ((h ^ (h >>> 16)) >>> 0) / 4294967296;
}

/** Smooth noise between 0 and 1, one bump per unit. */
export function noiseAt(x, y, seed) {
  const ix = Math.floor(x);
  const iy = Math.floor(y);
  const fx = x - ix;
  const fy = y - iy;
  const u = fx * fx * fx * (fx * (fx * 6 - 15) + 10);
  const v = fy * fy * fy * (fy * (fy * 6 - 15) + 10);
  const top = corner(ix, iy, seed) * (1 - u) + corner(ix + 1, iy, seed) * u;
  const low = corner(ix, iy + 1, seed) * (1 - u) + corner(ix + 1, iy + 1, seed) * u;
  return top * (1 - v) + low * v;
}

/** Several sizes of noise added up, still between 0 and 1. */
export function roughNoise(x, y, seed, sizes = 4) {
  let sum = 0;
  let weight = 0.5;
  let total = 0;
  for (let i = 0; i < sizes; i += 1) {
    sum += noiseAt(x, y, seed + i * 17) * weight;
    total += weight;
    weight *= 0.5;
    x = x * 2.03 + 11.3;
    y = y * 2.03 + 5.7;
  }
  return sum / total;
}

/** Sharp ridges, for mountains. */
export function ridgeNoise(x, y, seed, sizes = 4) {
  let sum = 0;
  let weight = 0.5;
  let total = 0;
  for (let i = 0; i < sizes; i += 1) {
    const n = 1 - Math.abs(noiseAt(x, y, seed + i * 31) * 2 - 1);
    sum += n * n * weight;
    total += weight;
    weight *= 0.5;
    x = x * 2.1 + 3.1;
    y = y * 2.1 + 7.9;
  }
  return sum / total;
}
