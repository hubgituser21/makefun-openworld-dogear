// One card for whatever has just happened, and one short line for what the hands refuse to do.
import { card, write } from './cards-on-the-page.js';

export function layNewsCard(page) {
  const news = card(page, 'news');
  const mutter = card(page, 'mutter');
  return (journey) => {
    const [first] = journey.news;
    write(news, first ? `<div class="big">${first.kind === 'word' ? `“${first.big}”` : first.big}</div>${first.small ? `<div class="mid">${first.small}</div>` : ''}` : '', `card ${first?.kind ?? ''}`);
    write(mutter, journey.wordLeft > 0 ? journey.word : '');
  };
}
