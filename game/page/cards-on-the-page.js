// A few small helpers for the paper cards: make one, and write to it only when its words have changed.

export function card(parent, id, html = '', kind = 'card') {
  const element = document.createElement('div');
  element.id = id;
  element.className = kind;
  element.innerHTML = html;
  element.hidden = html === '';
  parent.append(element);
  return element;
}

const written = new WeakMap();

/** Set the inside of a card; an empty text hides it. */
export function write(element, html, kind = null) {
  if (written.get(element) !== html) {
    written.set(element, html);
    element.innerHTML = html;
    element.hidden = html === '';
  }
  if (kind !== null && element.className !== kind) element.className = kind;
}

/** A canvas that is as sharp as the screen it is on; returns its pen, cleared, in screen dots. */
export function freshCanvas(canvas) {
  const sharp = Math.min(2, devicePixelRatio || 1);
  const [w, h] = [Math.round(canvas.clientWidth * sharp), Math.round(canvas.clientHeight * sharp)];
  if (canvas.width !== w || canvas.height !== h) [canvas.width, canvas.height] = [w, h];
  const pen = canvas.getContext('2d');
  pen.setTransform(1, 0, 0, 1, 0, 0);
  pen.clearRect(0, 0, w, h);
  pen.imageSmoothingQuality = 'high';
  return { pen, w, h };
}
