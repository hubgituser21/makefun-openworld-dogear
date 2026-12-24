// The first page: the name, the rule in one line, the keys, and the country waiting behind it.
import { card } from './cards-on-the-page.js';

export const SLOGAN = 'FOLD THE MAP. THE LAND FOLDS TOO.';

export function layTitlePage(page, begin) {
  const sheet = card(page, 'title-page', `<div class="words card"><h1>DOGEAR</h1><p class="coral" style="font-size:1.7em">${SLOGAN}</p>
<p><kbd>W A S D</kbd>walk &nbsp; <kbd>SHIFT</kbd>run &nbsp; <kbd>G</kbd>ride the measuring wheel &nbsp; <kbd>M</kbd>map</p>
<p><kbd>F</kbd>stand the land up &nbsp; <kbd>E</kbd>clip it shut &nbsp; <kbd>R</kbd>open it again &nbsp; <kbd>WHEEL</kbd>how much &nbsp; <kbd>SPACE</kbd>pick up, tape</p>
<p>Fill the atlas: 24 landmarks, 3 days of light. Follow the dog’s folded ear.</p><div class="go">CLICK TO SET OUT</div></div>`, '');
  sheet.style.position = 'absolute';
  sheet.addEventListener('click', () => {
    sheet.remove();
    begin();
  }, { once: true });
  return sheet;
}
