// The price of a fold. Everything between the two creases is gone until it opens: towers, towns, bridges,
// people, and every river below the place where the strip swallowed it.
import { LANDMARKS, TOWNS } from '../land/24-landmarks-9-towns.js';
import { RIVERS } from '../land/rivers-run-to-the-sea.js';

const inStrip = (strip, x, y) => {
  const t = strip.axis === 0 ? x : y;
  return t > strip.a && t < strip.b;
};

/** The strips that are out of the world right now. */
export function tuckedStrips(folds) {
  const lift = folds.lift;
  return lift && lift.tuck > 0.5 ? [...folds.shut, lift] : folds.shut;
}

export function isTuckedAway(folds, x, y) {
  return tuckedStrips(folds).some((strip) => inStrip(strip, x, y));
}

/** What a strip { axis, a, b } takes out of the world, before anyone closes it. */
export function whatTheFoldHides(strip, country, people = []) {
  const inside = (place) => inStrip(strip, place.x, place.y);
  return {
    landmarks: LANDMARKS.filter(inside),
    towns: TOWNS.filter(inside),
    rivers: RIVERS.filter((river) => river.line.some(inside)),
    bridges: country.bridges.filter(inside).length,
    people: people.filter((one) => inside(one.home)),
  };
}

const STOPS = {
  quillmill: 'the Quillmill stops', bucketmill: 'the Bucket Mill stops', inkwell: 'the light goes out', skywinch: 'the cable cars stop',
  kitepost: 'the kite comes down', signalhorn: 'the horn falls silent', ferrybell: 'the ferry stops', heron: 'the Heron is gone',
};

/** The heaviest loss in a few words, for the moment of choosing. */
export function sayWhatGoes(hidden) {
  const stopped = hidden.landmarks.find((mark) => STOPS[mark.id]);
  if (stopped) return STOPS[stopped.id];
  if (hidden.rivers.length > 0) return `${hidden.rivers[0].name.replace(/^The /, 'the ')} runs dry`;
  if (hidden.towns.length > 0) return `${hidden.towns[0].name} is gone`;
  if (hidden.landmarks.length > 0) return `${hidden.landmarks[0].name.toLowerCase().replace(/\b\w/g, (c) => c.toUpperCase()).replace(/^The /, 'the ')} is gone`;
  return 'nobody will miss it';
}
