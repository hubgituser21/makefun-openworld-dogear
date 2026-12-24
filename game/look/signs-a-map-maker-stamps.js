// The little signs stamped on open ground, a different one for each kind of country: stubble, leaves,
// peaks, hachures, marsh and salt. Printed once large for the page and once fine for the walker's feet.

export const MAP_SIGNS_GLSL = `
float stroke(vec2 p, vec2 a, vec2 b) { vec2 d = b - a; return length(p - a - d * clamp(dot(p - a, d) / dot(d, d), 0.0, 1.0)); }
float hash(vec2 p) { return fract(sin(dot(p, vec2(41.3, 289.1))) * 43758.5453); }
/** Metres to the nearest sign, in signs of the size they are drawn; 9 where none is stamped. */
float mapSign(vec2 p, int region, float share) {
  vec2 cell = floor(p / 26.0);
  if (hash(cell) > share) return 9.0;
  vec2 q = p - (cell + 0.5) * 26.0 - (vec2(hash(cell + 7.0), hash(cell + 13.0)) - 0.5) * 10.0;
  if (region == 0) return min(min(stroke(q, vec2(-4, 3), vec2(-5, -3)), stroke(q, vec2(0, 3), vec2(0, -5))), stroke(q, vec2(4, 3), vec2(5, -3)));
  if (region == 1) return min(abs(length(q - vec2(0, -2)) - 4.0) + (q.y > 1.0 ? 9.0 : 0.0), stroke(q, vec2(0, 2), vec2(0, 5)));
  if (region == 2) return min(stroke(q, vec2(-6, 3), vec2(0, -4)), stroke(q, vec2(0, -4), vec2(6, 3)));
  if (region == 3) return min(stroke(q, vec2(-5, -3), vec2(-3, 3)), min(stroke(q, vec2(0, -3), vec2(2, 3)), stroke(q, vec2(5, -3), vec2(7, 3))));
  if (region == 4) return min(stroke(q, vec2(-7, 0), vec2(7, 0)), min(stroke(q, vec2(-3, 0), vec2(-3, -4)), stroke(q, vec2(3, 0), vec2(3, -4))));
  return min(length(q) - 0.7, min(length(q - vec2(7, 3)) - 0.7, length(q - vec2(-5, 5)) - 0.7));
}
/** How much ink the signs leave here; \`wide\` is the size of a dot on the screen in metres. */
float signInk(vec2 p, int region, float wide) {
  float page = mapSign(p, region, 0.62);
  float large = 0.22 * smoothstep(0.10, 0.24, wide) * (1.0 - smoothstep(0.34, 0.34 + max(wide, 0.2), page)) * (1.0 - smoothstep(1.2, 3.2, wide));
  float foot = mapSign(p * 7.0 + 31.0, region, 0.30 + 0.5 * hash(floor(p / 41.0))) / 7.0;
  float fine = 0.26 * (1.0 - smoothstep(0.035, 0.035 + max(wide, 0.03), foot)) * (1.0 - smoothstep(0.07, 0.20, wide));
  return max(large, fine);
}
`;
