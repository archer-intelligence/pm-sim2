import { blocks, blocksNote, count, memo, news, premier, tabs, week, whip, wobblers } from './content.js';

// A press photo in newspaper dots: a half-built tower and a crane.
const photo = `<svg class="photo" viewBox="0 0 390 170" preserveAspectRatio="xMidYMid slice" role="img" aria-label="A half-built apartment tower and a crane">
  <defs><pattern id="f-dots" width="5" height="5" patternUnits="userSpaceOnUse" patternTransform="rotate(35)"><circle cx="2.500" cy="2.500" r="1.350" fill="#111"/></pattern>
  <pattern id="f-light" width="5" height="5" patternUnits="userSpaceOnUse" patternTransform="rotate(35)"><circle cx="2.500" cy="2.500" r=".7" fill="#111"/></pattern></defs>
  <path fill="#fff" d="M0 0h390v170H0z"/><path fill="url(#f-light)" d="M0 0h390v170H0z"/>
  <path fill="url(#f-dots)" d="M0 170v-52h46v-22h38v30h34v44zM300 170v-74h40v28h50v46z"/>
  <path fill="#fff" stroke="#111" stroke-width="3" d="M146 170V62h96v108z"/>
  <path stroke="#111" stroke-width="3" fill="none" d="M146 84h96M146 106h96M146 128h96M146 150h96M170 62v108M194 40v130M218 62v108M158 62V50M182 62V44M206 62V48M230 62V52"/>
  <path fill="#111" d="M146 106h24v22h-24zM194 128h24v22h-24zM218 84h24v22h-24zM170 150h24v20h-24z"/>
  <path stroke="#111" stroke-width="4" fill="none" d="M276 170V18M168 26h176M276 8l-96 18M276 8l62 18M200 26v22"/><path fill="#111" d="M322 26h22v18h-22zM268 26h16v16h-16zM192 48h16v8h-16z"/></svg>`;

const goFor = (t) => (t === 'Today' ? 'data-go="today"' : t === 'House' ? 'data-go="whip"' : 'data-soon');
const nav = (on) => `<nav>${tabs
  .map((t) => `<button ${t === on ? 'aria-current="page"' : ''} ${goFor(t)}>${t}</button>`)
  .join('')}</nav>`;

export function today() {
  return `<div class="page">
  <div class="plate"><h1>${news.outlet}</h1><p><span>${week.day}, ${week.year}</span><button data-soon><mark>${week.promisesDue} promises due</mark></button></p></div>
  <button class="lead" data-soon><strong>${news.headline}</strong>${photo}<span>${news.deck}</span><small>${news.byline}</small></button>
  <div class="cols">
    <button class="memo" data-soon><small>${memo.from}</small><strong>${memo.title}</strong><span>${memo.body}</span><mark>Labour wants a block</mark></button>
    <button class="text" data-go="whip"><small>${whip.name}, ${whip.role}</small><strong>${whip.text}</strong></button>
  </div>
  <button class="brief" data-go="call"><b>Premier ${premier.name.split(' ')[1]}</b> <span>${premier.waiting}</span></button>
  <section><h2>${blocksNote}</h2><div class="days">${blocks
    .map((b) => `<button data-soon class="${b.plan ? 'full' : 'open'}"><b>${b.day}</b><span>${b.plan || 'Open'}</span></button>`)
    .join('')}</div></section>
  <button class="main" data-soon>End week</button>
  </div>${nav('Today')}`;
}

export function whipSheet() {
  const [first, ...rest] = wobblers;
  return `<div class="page">
  <p class="folio"><span>${count.bill}</span><span>Thursday</span></p>
  <h1 class="splash">Two votes short</h1>
  <div class="score"><div><b>${count.solid}</b><span>solid</span></div><div><b><mark>${count.need}</mark></b><span>needed</span></div>
    <ul><li><b>${count.leaning}</b> leaning</li><li><b>${count.wobbling}</b> wobbling</li><li><b>${count.lost}</b> lost</li></ul></div>
  <p class="fine">${count.why} ${count.trust}</p>
  <article><h2>${first.name}</h2><small>${first.riding}. ${first.state}</small><p>${first.reason}</p>
    <ul>${first.options.map((o) => `<li><button data-soon>${o}</button></li>`).join('')}</ul></article>
  <div class="agate">${rest
    .map((m) => `<button data-soon><b>${m.name}</b><em class="${m.state}">${m.state}</em><small>${m.riding}</small><span>${m.reason}</span></button>`)
    .join('')}</div>
  <button class="main" data-soon>Use Tuesday to work the phones</button>
  </div>${nav('House')}`;
}

export function call() {
  return `<div class="page">
  <p class="folio"><span>${premier.role}</span><span>Line 2</span></p>
  <h1 class="splash quote">“${premier.quote[0]}”</h1>
  <p class="then">“${premier.quote[1]}”</p>
  <p class="by"><b>${premier.name}</b>, ${premier.scene.charAt(0).toLowerCase()}${premier.scene.slice(1)}</p>
  <p class="recall"><mark>He remembers.</mark> ${premier.remembers}</p>
  <div class="answers">${premier.choices
    .map((c) => `<button data-pick><b>${c.say}</b><span>${c.hint}</span></button>`)
    .join('')}</div>
  </div>${nav('Today')}`;
}
