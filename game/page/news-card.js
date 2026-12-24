// One card for whatever has just happened, and one short line for what the hands refuse to do.
import { card, write } from './cards-on-the-page.js';

export function layNewsCard(page) {
  const news = card(page, 'news');
  const mutter = card(page, 'mutter');
  return (journey) => {
    const [first] = journey.news;
    // A discovery is told in two lines, and the number that matters is the large one.
    const [head, much] = first && first.kind !== 'word' && first.big.includes(': ') ? first.big.split(': ') : ['', first?.big];
    write(news, first ? `${much && head ? `<div class="head">${head}</div>` : ''}<div class="big">${first.kind === 'word' ? `“${much}”` : much}</div>${first.small ? `<div class="mid">${first.small}</div>` : ''}` : '', `card ${first?.kind ?? ''}`);
    write(mutter, journey.wordLeft > 0 ? journey.word : '');
  };
}
