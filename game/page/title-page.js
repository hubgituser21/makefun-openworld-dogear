// The first page: the name, the rule in one line, the keys, and the country waiting behind it.
import { card } from './cards-on-the-page.js';

export const SLOGAN = 'FOLD THE MAP. THE LAND FOLDS TOO.';

export function layTitlePage(page, begin) {
  const sheet = card(page, 'title-page', `<div class="words card"><div><h1>DOGEAR</h1><p class="coral">FOLD THE MAP.<br>THE LAND FOLDS TOO.</p><div class="go"><kbd>CLICK</kbd>TO SET OUT</div></div>
<div class="keys"><p><kbd>F</kbd>stand the land up</p><p><kbd>E</kbd>clip it shut</p><p><kbd>R</kbd>open it again</p><p><kbd>WHEEL</kbd>how much to fold</p><p><kbd>M</kbd>the big map</p></div>
<div class="keys"><p><kbd>W A S D</kbd>walk</p><p><kbd>SHIFT</kbd>run</p><p><kbd>G</kbd>ride the measuring wheel</p><p><kbd>SPACE</kbd>pick up, tape a tear</p><p><kbd>L</kbd>sound off and on</p></div></div>`, '');
  sheet.style.position = 'absolute';
  sheet.addEventListener('click', () => {
    sheet.remove();
    begin();
  }, { once: true });
  return sheet;
}
