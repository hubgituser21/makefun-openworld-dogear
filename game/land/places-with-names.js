// Every place that has a name on the map: 24 landmarks to survey and the towns between them.
// flat: how much ground is levelled around the place. tall: how high the landmark stands.

export const LANDMARKS = [
  { id: 'quillmill', name: 'QUILLMILL', region: 'downs', x: 1240, y: 850, flat: 46, tall: 150 },
  { id: 'gnomon', name: 'THE GNOMON', region: 'downs', x: 1575, y: 965, flat: 60, tall: 128 },
  { id: 'skep', name: 'SKEP HALL', region: 'downs', x: 1130, y: 1225, flat: 52, tall: 96 },
  { id: 'kitepost', name: 'KITE POST', region: 'downs', x: 1790, y: 1190, flat: 34, tall: 190 },
  { id: 'owlpost', name: 'OWLPOST', region: 'wood', x: 300, y: 470, flat: 40, tall: 140 },
  { id: 'acorn', name: 'ACORN DOME', region: 'wood', x: 640, y: 700, flat: 46, tall: 112 },
  { id: 'antlers', name: 'ANTLER GATE', region: 'wood', x: 830, y: 1040, flat: 44, tall: 120 },
  { id: 'toadstool', name: 'TOADSTOOL INN', region: 'wood', x: 215, y: 985, flat: 44, tall: 100 },
  { id: 'signalhorn', name: 'SIGNAL HORN', region: 'fells', x: 1090, y: 340, flat: 40, tall: 118 },
  { id: 'needles', name: 'THE NEEDLES', region: 'fells', x: 1450, y: 190, flat: 54, tall: 170 },
  { id: 'icechoir', name: 'ICE CHOIR', region: 'fells', x: 1880, y: 330, flat: 50, tall: 130 },
  { id: 'skywinch', name: 'SKY WINCH', region: 'fells', x: 1510, y: 530, flat: 44, tall: 134 },
  { id: 'keyhole', name: 'KEYHOLE ARCH', region: 'canyons', x: 2290, y: 350, flat: 50, tall: 124 },
  { id: 'sisters', name: 'ROPE SISTERS', region: 'canyons', x: 2590, y: 520, flat: 50, tall: 150 },
  { id: 'oldcrane', name: 'THE OLD CRANE', region: 'canyons', x: 2230, y: 830, flat: 44, tall: 146 },
  { id: 'pipecliff', name: 'PIPE CLIFF', region: 'canyons', x: 2830, y: 960, flat: 50, tall: 132 },
  { id: 'inkwell', name: 'INKWELL LIGHT', region: 'bleedwater', x: 2790, y: 1730, flat: 50, tall: 160 },
  { id: 'bucketmill', name: 'BUCKET MILL', region: 'bleedwater', x: 1935, y: 1500, flat: 40, tall: 92 },
  { id: 'heron', name: 'THE HERON', region: 'bleedwater', x: 2380, y: 1590, flat: 42, tall: 156 },
  { id: 'ferrybell', name: 'FERRY BELL', region: 'bleedwater', x: 2480, y: 1290, flat: 36, tall: 104 },
  { id: 'blank', name: 'THE BLANK', region: 'flats', x: 400, y: 1470, flat: 40, tall: 180 },
  { id: 'errata', name: 'THE ERRATA', region: 'flats', x: 860, y: 1735, flat: 56, tall: 110 },
  { id: 'paperweight', name: 'PAPERWEIGHT', region: 'flats', x: 1270, y: 1620, flat: 54, tall: 90 },
  { id: 'longruler', name: 'LONG RULER', region: 'flats', x: 190, y: 1790, flat: 36, tall: 200 },
];

export const TOWNS = [
  { id: 'halfpenny', name: 'Halfpenny Ream', x: 1400, y: 1110, flat: 70, homes: 20 },
  { id: 'selvage', name: 'Selvage', x: 1010, y: 940, flat: 54, homes: 12 },
  { id: 'underleaf', name: 'Underleaf', x: 560, y: 960, flat: 56, homes: 14 },
  { id: 'coldpress', name: 'Coldpress', x: 1290, y: 520, flat: 50, homes: 11 },
  { id: 'gutterby', name: 'Gutterby', x: 2440, y: 690, flat: 56, homes: 14 },
  { id: 'blotting', name: 'Blotting', x: 2210, y: 1380, flat: 56, homes: 13 },
  { id: 'wetproof', name: 'Wetproof', x: 2720, y: 1500, flat: 50, homes: 11 },
  { id: 'marginend', name: 'Margin End', x: 560, y: 1560, flat: 54, homes: 12 },
  { id: 'unprinted', name: 'Unprinted', x: 1060, y: 1870, flat: 44, homes: 8 },
];

/** Where every journey begins: a bare rise in the middle of the sheet with the whole country round it. */
export const START = { id: 'station', name: 'First Station', x: 1480, y: 1400, flat: 16, stands: 74 };

export const PLACES = [...LANDMARKS, ...TOWNS, START];

export function placeById(id) {
  return PLACES.find((place) => place.id === id);
}
