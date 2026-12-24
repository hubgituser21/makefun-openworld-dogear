// The voice of folding: a long groan of card as the country rises, a slap when it lands, the snap of the
// clip, and, the third time, the terrible sound of paper tearing.

const DING = [523.3, 659.3, 784, 1046.5];

export function voiceTheFolds({ rustle, note, drone }) {
  const groan = drone({ frequency: 150, wide: 3.2 });
  const crackle = drone({ frequency: 2600, wide: 0.9 });
  let was = null;
  let news = null;
  return ({ folds, news: waiting }) => {
    const lift = folds.lift;
    const doing = lift?.doing ?? null;
    const moving = lift && doing !== 'hold' ? 1 : 0;
    groan(moving * 0.34, 110 + 150 * (lift?.angle ?? 0));
    crackle(moving * 0.05, 1800 + 2400 * (lift?.angle ?? 0));
    if (doing !== was) {
      if (doing === 'raise') rustle({ from: 300, to: 1700, wide: 0.7, seconds: 0.9, level: 0.2, attack: 0.3 });
      if (was === 'raise' && doing === 'hold') note({ pitch: 98, seconds: 0.9, level: 0.2, bend: 0.8 });
      if (was === 'close' && doing === null) {
        rustle({ from: 900, to: 90, wide: 0.6, seconds: 0.5, level: 0.7 });
        note({ pitch: 1568, seconds: 0.16, level: 0.1, wave: 'square', at: 0.05 });
        note({ pitch: 82, seconds: 0.7, level: 0.35, wave: 'sine', bend: 0.6 });
      }
      if (was === 'lower' && doing === null) rustle({ from: 600, to: 120, wide: 0.6, seconds: 0.4, level: 0.35 });
    }
    was = doing;
    const [first] = waiting;
    if (first && first !== news) {
      if (first.kind === 'secret') DING.forEach((pitch, i) => note({ pitch: pitch * 1.5, seconds: 0.5, level: 0.07, at: i * 0.09 }));
      if (first.kind === 'stamp') {
        rustle({ from: 500, to: 70, wide: 0.7, seconds: 0.22, level: 0.8 });
        DING.forEach((pitch, i) => note({ pitch, seconds: 0.7, level: 0.08, at: 0.16 + (i % 2) * 0.12 + (i > 1 ? 0.24 : 0) }));
      }
      if (first.kind === 'road') [392, 523.3, 659.3].forEach((pitch, i) => note({ pitch, seconds: 0.35, level: 0.08, wave: 'square', at: i * 0.13 }));
      if (first.kind === 'tear') for (let i = 0; i < 9; i += 1) rustle({ from: 2200 + i * 260, to: 900, wide: 0.5, seconds: 0.16, level: 0.5, at: i * 0.09 });
      if (first.kind === 'word') for (let i = 0; i < 5; i += 1) note({ pitch: 240 + ((first.big.charCodeAt(i * 3) || 80) % 12) * 17, seconds: 0.08, level: 0.07, wave: 'sawtooth', at: i * 0.085 });
    }
    news = first ?? null;
  };
}
