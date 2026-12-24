// Six inks and nothing else. Every colour in the game is one of these, or one of these on cream paper.

export const INKS = {
  cream: '#fbf0d6',
  teal: '#1f9e96',
  moss: '#6f9a3a',
  coral: '#e84b35',
  marigold: '#f5a81c',
  navy: '#1c2a50',
};

const mixed = new Map();

/** A colour as three numbers from 0 to 1. */
export function inkRgb(colour) {
  if (Array.isArray(colour)) return colour;
  if (!mixed.has(colour)) mixed.set(colour, [1, 3, 5].map((at) => parseInt((INKS[colour] ?? colour).slice(at, at + 2), 16) / 255));
  return mixed.get(colour);
}

/** One ink thinned with another: blendInks('navy', 'cream', 0.3) is mostly navy. */
export function blendInks(one, other, share) {
  const a = inkRgb(one);
  const b = inkRgb(other);
  return a.map((v, i) => v + (b[i] - v) * share);
}

export const cssInk = (colour, alpha = 1) => {
  const [r, g, b] = inkRgb(colour).map((v) => Math.round(v * 255));
  return `rgba(${r}, ${g}, ${b}, ${alpha})`;
};
