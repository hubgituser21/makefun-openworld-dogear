// One thing at a time. News waits its turn on a single card: what was found, stamped, stopped or torn,
// always with the number that was worked out for it.

const SECONDS = { secret: 6, stamp: 5.5, fold: 4.5, dry: 4.5, tear: 6, word: 4.6, road: 5, day: 5 };
const MOST_WAITING = 4;

/** kind: secret, stamp, fold, dry, tear, word, road or day. */
export function tell(journey, kind, big, small = '') {
  const { news } = journey;
  if (news.some((item) => item.big === big)) return;
  // A remark never holds up a discovery.
  const at = kind === 'word' ? news.length : news.findIndex((item, i) => i > 0 && item.kind === 'word');
  news.splice(at < 0 ? news.length : at, 0, { kind, big, small, left: SECONDS[kind] ?? 4, since: 0 });
  while (news.length > MOST_WAITING) news.splice(news.findLastIndex((item) => item.kind === 'word') > 0 ? news.findLastIndex((item) => item.kind === 'word') : 1, 1);
  journey.diary.push({ day: journey.day, hour: journey.hour, kind, big, small });
}

export function letNewsPass(journey, dt) {
  const [first] = journey.news;
  if (!first) return;
  first.since += dt;
  first.left -= dt * (journey.news.length > 2 ? 1.7 : 1);
  if (first.left <= 0) journey.news.shift();
}
