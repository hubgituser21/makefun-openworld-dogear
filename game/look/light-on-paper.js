// How morning light falls on paper: warm on the lit side, clear teal-blue in the shade, never black.
// Every drawn thing is lit by this one piece of shader, so land, towers and people belong together.

export const LIGHT_ON_PAPER_GLSL = `
uniform vec3 uSun;
uniform vec3 uEye;
uniform vec3 uHaze;
uniform mat4 uShadowNear;
uniform mat4 uShadowFar;
uniform sampler2DShadow uShadowMapNear;
uniform sampler2DShadow uShadowMapFar;

float shadowTap(sampler2DShadow map, vec3 p, float texel) {
  float lit = 0.0;
  for (int j = -1; j <= 1; j++) for (int i = -1; i <= 1; i++) lit += texture(map, vec3(p.xy + vec2(i, j) * texel, p.z));
  return lit / 9.0;
}
float sunReaches(vec3 at, vec3 n) {
  vec3 p = (uShadowNear * vec4(at + n * 0.35, 1.0)).xyz * 0.5 + 0.5;
  if (all(greaterThan(p, vec3(0.02))) && all(lessThan(p, vec3(0.98)))) return shadowTap(uShadowMapNear, p, 1.0 / 2048.0);
  p = (uShadowFar * vec4(at + n * 1.6, 1.0)).xyz * 0.5 + 0.5;
  if (any(lessThan(p, vec3(0.005))) || any(greaterThan(p, vec3(0.995)))) return 1.0;
  return shadowTap(uShadowMapFar, p, 1.0 / 4096.0);
}
vec3 lightOnPaper(vec3 ink, vec3 n, vec3 at) {
  float facing = dot(n, uSun);
  float lit = smoothstep(-0.05, 0.55, facing) * sunReaches(at, n);
  vec3 shade = mix(vec3(0.60, 0.70, 0.86), vec3(0.74, 0.80, 0.90), 0.5 + 0.5 * n.y);
  return ink * mix(shade, vec3(1.07, 1.03, 0.95), lit);
}
vec3 intoTheHaze(vec3 colour, vec3 at) {
  float d = length(at - uEye);
  return mix(colour, uHaze, 0.82 * (1.0 - exp(-pow(d / 2700.0, 1.7))));
}
float grain(vec2 p) {
  vec2 i = floor(p);
  vec2 f = fract(p);
  f = f * f * (3.0 - 2.0 * f);
  vec4 h = fract(sin(vec4(dot(i, vec2(127.1, 311.7)), dot(i + vec2(1, 0), vec2(127.1, 311.7)), dot(i + vec2(0, 1), vec2(127.1, 311.7)), dot(i + 1.0, vec2(127.1, 311.7)))) * 43758.5453);
  return mix(mix(h.x, h.y, f.x), mix(h.z, h.w, f.x), f.y);
}
`;
