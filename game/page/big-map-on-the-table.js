// Spread the map out and plan. Click a landmark to make for it, drag from one line to another to try a
// fold of your own, or take one of the routes that have been worked out; time waits while you read.
import { harmOf, kilometres, weighNow } from '../find/walk-or-fold-route-costs.js';
import { planAtOnce } from '../find/keep-the-route-fresh.js';
import { whatTheFoldHides } from '../fold/what-the-fold-hides.js';
import { whyNotFold } from '../fold/never-fold-where-you-stand.js';
import { CREASE_EVERY, DEEP, WIDE, clamp } from '../land/map-sheet.js';
import { LANDMARKS } from '../land/places-with-names.js';
import { arrivalText } from '../play/daylight-runs-out.js';
import { mutter } from '../play/the-journey.js';
import { card, freshCanvas, write } from './cards-on-the-page.js';
import { drawFoldedMap, paperToMap } from './draw-the-folded-map.js';

const PANEL = 0.35;
const snap = (t, end) => clamp(Math.round(t / CREASE_EVERY) * CREASE_EVERY, CREASE_EVERY, end - CREASE_EVERY);

export function layBigMap(page, pocket) {
  const table = card(page, 'big-map', '<canvas></canvas>');
  const [canvas] = table.children;
  const routes = card(table, 'routes');
  const lost = card(table, 'lost');
  card(table, 'map-keys', '<kbd>DRAG</kbd>TRY A FOLD &nbsp; <kbd>CLICK</kbd>NEXT LANDMARK &nbsp; <kbd>M</kbd>BACK', 'card keys');
  table.hidden = true;
  const state = { open: false, plan: null, options: [], chosen: 0, drag: null, scale: 1, left: 0, top: 0 };
  let journey = null;

  const weigh = () => {
    planAtOnce(journey);
    state.plan = journey.target ? weighNow({ ...journey, planned: null, strip: null }, journey.target) : null;
    state.options = state.plan ? [{ walk: true, route: state.plan.walk }, ...state.plan.folds.slice(0, 2)].filter((o) => o.route) : [];
    state.chosen = 0;
  };
  /** The strip under consideration: dragged by hand, or the chosen route's. */
  const strip = () => state.drag?.strip ?? state.options[state.chosen]?.strip ?? null;
  const choose = (n) => {
    if (n >= state.options.length) return;
    state.drag = null;
    state.chosen = n;
    journey.planned = state.options[n].strip ?? null;
  };
  const mapPoint = (event) => {
    const box = canvas.getBoundingClientRect();
    const sharp = canvas.width / box.width;
    return paperToMap(journey.folds, ((event.clientX - box.left) * sharp - state.left) / state.scale, ((event.clientY - box.top) * sharp - state.top) / state.scale);
  };

  function draw() {
    const { pen, w, h } = freshCanvas(canvas);
    const edge = h * 0.035;
    state.scale = Math.min((w * (1 - PANEL) - edge * 1.6) / WIDE, (h - edge * 2) / DEEP);
    state.left = edge;
    state.top = Math.max(edge, (h - DEEP * state.scale) * 0.42);
    pen.setTransform(state.scale, 0, 0, state.scale, state.left, state.top);
    pen.fillStyle = 'rgba(28,42,80,.28)';
    pen.fillRect(14, 16, WIDE, DEEP);
    const option = state.options[state.chosen];
    const folded = option && !option.walk && !state.drag;
    drawFoldedMap(pen, journey, pocket, { dot: (w / canvas.clientWidth) / state.scale, marks: 1.7, strip: strip(), route: option && !state.drag ? { route: option.route, folds: folded ? option.folds : { shut: journey.folds.shut, lift: null } } : null });
  }
  function list() {
    const rows = state.options.map((option, n) => {
      const big = option.walk ? `WALK <span class="coral">${kilometres(option.route.metres)}</span>` : `FOLD ${option.heading} <span class="coral">${kilometres(option.route.metres)}</span>`;
      return `<div class="way${n === state.chosen && !state.drag ? ' chosen' : ''}" data-n="${n}"><div class="big"><kbd>${n + 1}</kbd>${big}</div><div class="mid">${option.walk ? `arrive ${arrivalText(journey, option.route.seconds)}` : `but ${option.says}`}</div></div>`;
    });
    write(routes, journey.target ? `<div class="big">TO ${journey.target.name}</div>${rows.join('')}` : '<div class="big">THE ATLAS IS FULL</div>');
    const now = strip();
    if (!now) {
      write(lost, '');
      return;
    }
    const hid = whatTheFoldHides(now, journey.country, journey.residents);
    const refusal = whyNotFold(journey.folds, now, journey.walker, journey.clips) ?? (now.b - now.a > journey.foldReach ? `YOUR WIRE REACHES ${journey.foldReach} M` : null);
    const parts = [...hid.landmarks.map((m) => m.name), ...hid.towns.map((t) => t.name.toUpperCase()), ...hid.rivers.map((r) => `${r.name.toUpperCase()} BELOW IT`)];
    const people = hid.people.length + hid.towns.reduce((sum, town) => sum + town.homes, 0);
    write(lost, `<div class="big">${refusal ?? `${now.b - now.a} M WILL VANISH`}</div><div class="mid">${parts.slice(0, 5).join('<br>') || 'NOTHING ANYONE WILL MISS'}${parts.length > 5 ? `<br>AND ${parts.length - 5} MORE` : ''}</div>${people && !refusal ? `<div class="mid" style="color:#ffc04a;margin-top:.4em">${people} DOORS SHUT, HARM ${harmOf(hid)}</div>` : ''}`);
  }
  routes.addEventListener('click', (event) => {
    const row = event.target.closest('.way');
    if (row) choose(Number(row.dataset.n));
  });
  canvas.addEventListener('mousedown', (event) => (state.from = mapPoint(event)));
  canvas.addEventListener('mousemove', (event) => {
    if (!state.from) return;
    const to = mapPoint(event);
    const [dx, dy] = [to.x - state.from.x, to.y - state.from.y];
    const axis = Math.abs(dx) > Math.abs(dy) ? 0 : 1;
    const [p, q] = axis === 0 ? [snap(state.from.x, WIDE), snap(to.x, WIDE)] : [snap(state.from.y, DEEP), snap(to.y, DEEP)];
    if (Math.abs(p - q) < CREASE_EVERY) return;
    state.drag = { strip: { axis, a: Math.min(p, q), b: Math.max(p, q) } };
  });
  addEventListener('mouseup', (event) => {
    if (!state.open || !state.from) return;
    const { from } = state;
    state.from = null;
    if (state.drag && event.target === canvas) {
      const refusal = whyNotFold(journey.folds, state.drag.strip, journey.walker, journey.clips);
      journey.planned = refusal ? null : state.drag.strip;
      if (refusal) mutter(journey, refusal);
      return;
    }
    const near = LANDMARKS.map((mark) => ({ mark, away: Math.hypot(mark.x - from.x, mark.y - from.y) })).sort((p, q) => p.away - q.away)[0];
    if (near.away > 90 || journey.stamps.has(near.mark.id)) return;
    journey.chosen = journey.target = near.mark;
    journey.planned = null;
    weigh();
  });

  return {
    isOpen: () => state.open,
    open(now) {
      journey = now;
      state.open = true;
      state.drag = null;
      table.hidden = false;
      document.exitPointerLock?.();
      weigh();
    },
    close() {
      state.open = false;
      table.hidden = true;
    },
    choose,
    draw() {
      draw();
      list();
    },
  };
}
