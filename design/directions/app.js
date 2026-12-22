import * as binder from './binder.js';
import * as front from './front.js';
import * as night from './night.js';

const looks = { binder, night, front };
const screens = { today: 'today', whip: 'whipSheet', call: 'call' };
const order = Object.keys(screens);
const el = (id) => document.getElementById(id);
let look = 'binder';
let screen = 'today';

function draw() {
  for (const [name, art] of Object.entries(looks)) {
    const box = el(`look-${name}`);
    box.innerHTML = art[screens[screen]]();
    box.scrollTop = 0;
    box.classList.toggle('on', name === look);
  }
  for (const b of document.querySelectorAll('[data-look]')) b.setAttribute('aria-pressed', b.dataset.look === look);
  scrollTo(0, 0);
}

/** The address holds the look and screen, e.g. #night-whip, so a reload comes back to the same place. */
function read() {
  const [l, s] = location.hash.slice(1).split('-');
  if (l in looks) look = l;
  if (s in screens) screen = s;
  draw();
}

function go(l, s) {
  const hash = `#${l}-${s}`;
  if (location.hash === hash) scrollTo(0, 0);
  else location.hash = hash;
}

let timer = 0;
function toast(text) {
  el('toast').textContent = text;
  clearTimeout(timer);
  timer = setTimeout(() => (el('toast').textContent = ''), 1800);
}

document.addEventListener('click', (e) => {
  const b = e.target.closest('button');
  if (!b) return;
  if (b.id === 'next') return go(look, order[(order.indexOf(screen) + 1) % order.length]);
  if (b.dataset.look) return go(b.dataset.look, screen);
  const inLook = b.closest('.look')?.id.slice(5) ?? look;
  if (b.dataset.go) return go(inLook, b.dataset.go);
  if ('pick' in b.dataset) {
    for (const other of b.closest('.look').querySelectorAll('[data-pick]')) other.setAttribute('aria-pressed', other === b);
    return;
  }
  toast('Just a picture for now');
});

addEventListener('hashchange', read);
read();
