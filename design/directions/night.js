import { blocks, blocksNote, count, memo, news, premier, tabs, week, whip, wobblers } from './content.js';

// Fixed positions, so the snow is the same every time.
const snow = Array.from({ length: 46 }, (_, i) => {
  const x = (i * 83 + 17) % 390;
  const y = (i * 47 + 9) % 176;
  return `<circle cx="${x}" cy="${y}" r="${1 + (i % 3) * 0.5}"/>`;
}).join('');

const officeWindow = `<svg class="scene" viewBox="0 0 390 200" preserveAspectRatio="xMidYMax slice" aria-hidden="true">
  <defs><linearGradient id="n-sky" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#1b1638"/><stop offset="1" stop-color="#6b4a78"/></linearGradient>
  <linearGradient id="n-cone" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#ffd48a" stop-opacity=".7"/><stop offset="1" stop-color="#ffb866" stop-opacity=".22"/></linearGradient></defs>
  <path fill="url(#n-sky)" d="M0 0h390v200H0z"/>
  <g fill="#120d20"><path d="M0 200v-38h40v-10l14-14 14 14v10h54v-9l12-16 12 16v9h18V76l5-6V56l9-34 9 34v14l5 6v86h16v-9l12-16 12 16v9h46v-10l13-14 13 14v10h96v38z"/>
    <path d="M298 162V52h4v110zM262 56h92v4h-92zM300 40l-34 16h70zM344 60v26h2V60z" opacity=".85"/></g>
  <circle cx="178" cy="92" r="7.5" fill="#fff3cf"/><path d="M178 87v5l3.500 2" stroke="#120d20" stroke-width="1.500" fill="none"/>
  <g fill="#ffd98a"><path d="M16 172h5v9h-5zM30 172h5v9h-5zM84 170h5v9h-5zM100 170h5v9h-5zM142 172h5v9h-5zM212 172h5v9h-5zM236 170h5v9h-5zM250 170h5v9h-5z"/></g>
  <g fill="#fff" opacity=".75">${snow}</g>
  <path d="M126 0h7v200h-7zM258 0h7v200h-7zM0 0h390v7H0z" fill="#2b1c20"/><path d="M0 188h390v12H0z" fill="#3c272b"/>
  <path d="M290 122l-74 78h174v-60l-28-18z" fill="url(#n-cone)"/>
  <path d="M352 188h30v7h-30zM365 108h5v82h-5z" fill="#a98a5b"/><path d="M296 122l16-32h42l16 32z" fill="#e7d3a4"/><path d="M296 122h74v4h-74z" fill="#fff6dd"/></svg>`;

const goFor = (t) => (t === 'Today' ? 'data-go="today"' : t === 'House' ? 'data-go="whip"' : 'data-soon');
const nav = (on) => `<nav>${tabs
  .map((t) => `<button ${t === on ? 'aria-current="page"' : ''} ${goFor(t)}>${t}</button>`)
  .join('')}</nav>`;

export function today() {
  return `${officeWindow}<div class="page desk">
  <header><h1>${week.day}<span>${week.time}</span></h1><button class="due" data-soon>${week.promisesDue} promises due</button></header>
  <button class="phone" data-go="whip"><span class="who"><b>${whip.name}</b><small>${whip.role}, now</small></span><span class="bubble">${whip.text}</span></button>
  <button class="paper" data-soon><small>${news.outlet}</small><strong>${news.headline}</strong><span>${news.deck}</span></button>
  <button class="memo" data-soon><small>${memo.from}. Secret</small><strong>${memo.title}</strong><span>${memo.body} ${memo.ask}</span></button>
  <button class="line2" data-go="call"><i></i><span><b>Premier ${premier.name.split(' ')[1]}</b> ${premier.waiting}</span></button>
  <section><h2>${blocksNote}</h2><div class="days">${blocks
    .map((b) => `<button data-soon class="${b.plan ? 'full' : 'open'}"><b>${b.day}</b><span>${b.plan || 'Open'}</span></button>`)
    .join('')}</div></section>
  <button class="main" data-soon>End week</button>
  </div>${nav('Today')}`;
}

function lamps() {
  const kinds = [
    ...Array(count.solid).fill('solid'),
    ...Array(count.leaning).fill('leaning'),
    ...Array(count.wobbling).fill('wobbling'),
    ...Array(count.lost).fill('lost'),
  ];
  // Five rows of 35 desks, filled column by column so the doubtful ones sit together.
  return `<svg class="lamps" viewBox="0 0 354 58" role="img" aria-label="175 government desks: ${count.solid} solid, ${count.leaning} leaning, ${count.wobbling} wobbling, ${count.lost} lost">${kinds
    .map((k, i) => `<rect class="${k}" x="${Math.floor(i / 5) * 10 + 3}" y="${(i % 5) * 11 + 3}" width="7" height="8" rx="1.500"/>`)
    .join('')}</svg>`;
}

export function whipSheet() {
  const [first, ...rest] = wobblers;
  return `<div class="page chamber">
  <header><h1>${count.bill}<span>${count.when}</span></h1></header>
  <div class="big"><b>${count.solid}</b><span>solid.<br>You need ${count.need}.</span></div>
  ${lamps()}
  <p class="key"><span class="k solid"></span>Solid ${count.solid}<span class="k leaning"></span>Leaning ${count.leaning}<span class="k wobbling"></span>Wobbling ${count.wobbling}<span class="k lost"></span>Lost ${count.lost}</p>
  <p class="quiet">${count.why} ${count.trust}</p>
  <article><h3>${first.name}</h3><small>${first.riding}. ${first.state}</small><p>${first.reason}</p>
    <div class="opts">${first.options.map((o) => `<button data-soon>${o}</button>`).join('')}</div></article>
  <div class="names">${rest
    .map((m) => `<button data-soon><span class="k ${m.state.toLowerCase()}"></span><span><b>${m.name}</b> <small>${m.riding}. ${m.state}</small><span>${m.reason}</span></span></button>`)
    .join('')}</div>
  <button class="main" data-soon>Use Tuesday to work the phones</button>
  </div>${nav('House')}`;
}

export function call() {
  return `<div class="page oncall">
  <header><h1>Premier ${premier.name}<span>${premier.scene}</span></h1><time>0:41</time></header>
  <svg class="wave" viewBox="0 0 350 44" aria-hidden="true">${Array.from({ length: 58 }, (_, i) => {
    const h = 5 + Math.abs(Math.sin(i * 0.9) * Math.cos(i * 0.23)) * 36;
    return `<rect x="${i * 6 + 2}" y="${(44 - h) / 2}" width="3" height="${h}" rx="1.500"/>`;
  }).join('')}</svg>
  <blockquote>${premier.quote.map((q) => `<p>${q}</p>`).join('')}</blockquote>
  <p class="recall"><b>What he remembers</b>${premier.remembers}</p>
  <div class="say">${premier.choices
    .map((c) => `<button data-pick><b>${c.say}</b><span>${c.hint}</span></button>`)
    .join('')}</div>
  </div>${nav('Today')}`;
}
