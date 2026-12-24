// The sky: bands of coloured paper, a sun with printed rays, and clouds cut in layers.
import { makeProgram } from './webgl-program.js';

const SKY_VERTEX = `
uniform mat4 uAway;
out vec3 vRay;
void main() {
  vec2 p = vec2(gl_VertexID == 1 ? 3.0 : -1.0, gl_VertexID == 2 ? 3.0 : -1.0);
  vec4 a = uAway * vec4(p, -1.0, 1.0);
  vec4 b = uAway * vec4(p, 1.0, 1.0);
  vRay = b.xyz / b.w - a.xyz / a.w;
  gl_Position = vec4(p, 0.99999, 1.0);
}`;

const SKY_FRAGMENT = `
in vec3 vRay;
uniform vec3 uSun; uniform vec3 uHaze; uniform vec3 uSkyLow; uniform vec3 uSkyHigh; uniform float uTime;
out vec4 colour;
float hash(vec2 p) { return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }
float noise(vec2 p) {
  vec2 i = floor(p), f = fract(p);
  f = f * f * (3.0 - 2.0 * f);
  return mix(mix(hash(i), hash(i + vec2(1, 0)), f.x), mix(hash(i + vec2(0, 1)), hash(i + 1.0), f.x), f.y);
}
// One row of cloud: rounded puffs along a flat base line.
float puffs(float round, float high, float base, float size, float seed) {
  float x = round / size + seed;
  float tall = 0.0;
  for (int k = -1; k <= 1; k++) {
    float cell = floor(x) + float(k);
    float middle = cell + 0.5 + (hash(vec2(cell, seed)) - 0.5) * 0.5;
    float r = 0.34 + 0.5 * hash(vec2(cell, seed + 3.0));
    float there = step(0.36, noise(vec2(cell * 0.31, seed * 2.0)));
    float d = (x - middle) / r;
    tall = max(tall, there * r * sqrt(max(0.0, 1.0 - d * d)));
  }
  return (high - base) / size < tall && high > base ? 1.0 : 0.0;
}
void main() {
  vec3 ray = normalize(vRay);
  float high = asin(ray.y);
  float round = atan(ray.x, -ray.z);
  vec3 sky = mix(uHaze, uSkyLow, smoothstep(0.0, 0.16, high));
  sky = mix(sky, uSkyHigh, smoothstep(0.12, 0.85, high));
  float toSun = acos(clamp(dot(ray, uSun), -1.0, 1.0));
  vec3 side = normalize(cross(uSun, vec3(0, 1, 0)));
  float spoke = atan(dot(ray, side), dot(ray, cross(side, uSun)));
  float rays = step(0.5, fract(spoke / 6.28318 * 18.0));
  sky = mix(sky, vec3(1.0, 0.87, 0.55), 0.24 * rays * (1.0 - smoothstep(0.1, 0.62, toSun)));
  sky = mix(sky, vec3(1.0, 0.80, 0.36), 1.0 - smoothstep(0.088, 0.090, toSun));
  sky = mix(sky, vec3(1.0, 0.94, 0.72), 1.0 - smoothstep(0.066, 0.068, toSun));
  float drift = uTime * 0.0015;
  for (int layer = 0; layer < 3; layer++) {
    float n = float(layer);
    float base = 0.30 - n * 0.085;
    float size = 0.17 - n * 0.035;
    float at = round + drift * (1.0 + n * 0.5);
    float shade = puffs(at - 0.012, high + 0.014, base, size, 4.0 + n * 9.0);
    float cloud = puffs(at, high, base, size, 4.0 + n * 9.0);
    float inner = puffs(at + 0.01, high + 0.03, base, size, 4.0 + n * 9.0);
    sky = mix(sky, sky * vec3(0.86, 0.92, 0.95), shade * 0.7);
    sky = mix(sky, mix(vec3(1.0, 0.985, 0.95), uHaze, 0.12 + n * 0.17), cloud);
    sky = mix(sky, mix(vec3(1.0, 0.97, 0.90), uHaze, 0.32 + n * 0.17), cloud * (1.0 - inner) * 0.5);
  }
  colour = vec4(sky, 1.0);
}`;

const blend = (a, b, t) => a.map((v, i) => v + (b[i] - v) * t);
const DAWN = { haze: [1.0, 0.905, 0.745], low: [0.84, 0.925, 0.86], high: [0.42, 0.74, 0.76] };
const NOON = { haze: [0.95, 0.94, 0.85], low: [0.72, 0.90, 0.88], high: [0.33, 0.67, 0.74] };
const DUSK = { haze: [1.0, 0.76, 0.56], low: [0.96, 0.72, 0.60], high: [0.36, 0.48, 0.66] };

/** The three papers of the sky at an hour of the day. */
export function skyPapers(hour) {
  const early = Math.min(1, Math.max(0, (hour - 7.5) / 3.5));
  const late = Math.min(1, Math.max(0, (hour - 16.5) / 3));
  const from = late > 0 ? NOON : DAWN;
  const to = late > 0 ? DUSK : NOON;
  const t = late > 0 ? late : early;
  return { haze: blend(from.haze, to.haze, t), low: blend(from.low, to.low, t), high: blend(from.high, to.high, t) };
}

export function createSky(gl) {
  const program = makeProgram(gl, 'sky', SKY_VERTEX, SKY_FRAGMENT);
  const nothing = gl.createVertexArray();
  return {
    program,
    paint() {
      program.use();
      gl.bindVertexArray(nothing);
      gl.depthMask(false);
      gl.drawArrays(gl.TRIANGLES, 0, 3);
      gl.depthMask(true);
      gl.bindVertexArray(null);
    },
  };
}
