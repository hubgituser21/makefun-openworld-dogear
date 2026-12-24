// The survey's ledger. For each fold: where it was, how long it stayed shut, how many metres it saved you
// and what the country went without. The last page of the atlas is read straight from here.
import { sayWhatGoes, whatTheFoldHides } from '../fold/what-the-fold-hides.js';
import { CREASE_EVERY } from '../land/3-km-by-2-km.js';
import { HOURS_A_SECOND } from './daylight-runs-out.js';

export const lineName = (axis, at) => (axis === 0 ? `LINE ${String(Math.round((at / CREASE_EVERY) * 5) / 10).padStart(2, '0')}` : `LINE ${String.fromCharCode(64 + Math.floor(at / 100))}${at % 100 ? '+' : ''}`);

export function writeFoldDown(journey, fold) {
  const hid = whatTheFoldHides(fold, journey.country, journey.residents);
  const entry = { axis: fold.axis, a: fold.a, b: fold.b, day: journey.day, hour: journey.hour, shutFor: 0, open: false, hid, says: sayWhatGoes(hid), saved: 0 };
  journey.ledger.push(entry);
  journey.foldsMade += 1;
  return entry;
}

export const entryOf = (journey, fold) => journey.ledger.findLast((entry) => !entry.open && entry.axis === fold.axis && entry.a === fold.a && entry.b === fold.b);

/** Shut folds cost the country time, whoever is looking. */
export function keepTheLedger(journey, dt) {
  for (const entry of journey.ledger) {
    if (entry.open) continue;
    if (journey.folds.shut.some((fold) => fold.axis === entry.axis && fold.a === entry.a && fold.b === entry.b)) entry.shutFor += dt * HOURS_A_SECOND;
    else if (journey.folds.lift?.a !== entry.a || journey.folds.lift?.axis !== entry.axis) entry.open = true;
  }
}

/** Everything the country went without, added up over the whole survey. */
export function whatItCost(journey) {
  const total = { hours: 0, saved: 0, towns: new Set(), landmarks: new Set(), rivers: new Set(), people: new Set() };
  for (const entry of journey.ledger) {
    total.hours += entry.shutFor;
    total.saved += entry.saved;
    for (const place of entry.hid.towns) total.towns.add(place.name);
    for (const place of entry.hid.landmarks) total.landmarks.add(place.name);
    for (const river of entry.hid.rivers) total.rivers.add(river.name);
    for (const one of entry.hid.people) total.people.add(one.name);
  }
  return total;
}
