import { blocks, blocksNote, count, memo, news, premier, tabs, week, whip, wobblers } from './content.js';

const fastener = `<svg class="fastener" viewBox="0 0 220 26" aria-hidden="true">
  <rect x="10" y="9" width="200" height="8" rx="4"/><circle cx="30" cy="13" r="10"/><circle cx="190" cy="13" r="10"/>
  <path d="M30 7v12M190 7v12"/></svg>`;

const clip = `<svg class="clip" viewBox="0 0 24 60" aria-hidden="true"><path d="M7 16v28a5 5 0 0 0 10 0V12a7 7 0 0 0-14 0v34a9 9 0 0 0 18 0V16"/></svg>`;

const building = `<svg viewBox="0 0 120 96" aria-hidden="true"><path class="sky" d="M0 0h120v96H0z"/>
  <path d="M12 96V44h30v52zM50 96V26h28v70zM86 96V56h26v40z"/><path class="line" d="M64 26V6M34 10h74M64 6l-22 4M64 6l36 4M98 10v18"/>
  <path class="win" d="M18 52h6v6h-6zM30 52h6v6h-6zM18 66h6v6h-6zM30 66h6v6h-6zM56 34h6v6h-6zM67 34h6v6h-6zM56 48h6v6h-6zM67 48h6v6h-6zM56 62h6v6h-6zM67 62h6v6h-6zM92 64h6v6h-6zM102 64h6v6h-6z"/></svg>`;

const nav = (on) => `<nav>${tabs
  .map((t) => `<button ${t === on ? 'aria-current="page"' : ''} ${goFor(t)}>${t}</button>`)
  .join('')}</nav>`;
const goFor = (t) => (t === 'Today' ? 'data-go="today"' : t === 'House' ? 'data-go="whip"' : 'data-soon');

export function today() {
  return `<div class="page">
  <header><div class="label"><b>Prime Minister</b><span>${week.day}</span></div>
    <button class="due" data-soon><b>${week.promisesDue}</b> promises due</button></header>
  ${fastener}
  <button class="clipping" data-soon>${building}<span><small>${news.outlet}</small><strong>${news.headline}</strong></span></button>
  <button class="slip" data-go="whip"><span class="slip-head">While you were out</span>
    <span class="row"><i>From</i><b>${whip.name}, ${whip.role}</b></span>
    <span class="ticks"><span>☒ Please call</span><span>☒ Urgent</span><span>☐ Will call back</span></span>
    <span class="hand">${whip.text}</span></button>
  <button class="memo" data-soon>${clip}<span class="stamp">Secret</span>
    <small>${memo.from}<br>Memorandum for the Prime Minister</small><strong>${memo.title}</strong><span>${memo.body}</span><span>${memo.ask}</span></button>
  <button class="tag" data-go="call"><b>Premier ${premier.name.split(' ')[1]}</b> ${premier.waiting}</button>
  <section class="sched"><h2>The week</h2><div class="days">${blocks
    .map((b) => `<button data-soon class="${b.plan ? 'full' : 'open'}"><i>${b.day}</i><span class="hand">${b.plan || 'open'}</span></button>`)
    .join('')}</div><p>${blocksNote}</p></section>
  <button class="main" data-soon>End week</button>
  </div>${nav('Today')}`;
}

export function whipSheet() {
  const [first, ...rest] = wobblers;
  return `<div class="page">
  <header><div class="label"><b>Whip sheet</b><span>${count.bill}</span></div></header>
  ${fastener}
  <section class="sheet">
    <div class="tally"><div><b class="ring">${count.solid}</b><i>solid</i></div><div><b>${count.leaning}</b><i>leaning</i></div>
      <div><b>${count.wobbling}</b><i>wobbling</i></div><div><b>${count.lost}</b><i>lost</i></div></div>
    <p class="need"><b>Need ${count.need}.</b> ${count.why}</p>
    <p class="hand note">${count.trust}</p>
    <article class="open"><h3>${first.name}</h3><small>${first.riding}. ${first.state}</small><p>${first.reason}</p>
      <ul>${first.options.map((o) => `<li><button data-soon><i></i>${o}</button></li>`).join('')}</ul></article>
    ${rest
      .map((m) => `<button class="line ${m.state}" data-soon><span><b>${m.name}</b><small>${m.riding}</small></span><em>${m.state}</em><span class="why">${m.reason}</span></button>`)
      .join('')}
  </section>
  <button class="main" data-soon>Use Tuesday to work the phones</button>
  </div>${nav('House')}`;
}

export function call() {
  return `<div class="page">
  <header><div class="label"><b>Note of call</b><span>${week.day}, ${week.time}</span></div></header>
  ${fastener}
  <section class="sheet callnote">
    <span class="stamp">Decision needed</span>
    <dl><dt>Caller</dt><dd>${premier.name}, ${premier.role}</dd><dt>Line</dt><dd>${premier.scene}</dd></dl>
    ${premier.quote.map((q, i) => `<p class="said">${i === 0 ? '“' : ''}${q}${i ? '”' : ''}</p>`).join('')}
    <p class="hand note">He remembers: ${premier.remembers}</p>
    <h2>The Prime Minister will:</h2>
    <ul class="decide">${premier.choices
      .map((c) => `<li><button data-pick><i></i><span><b>${c.say}</b><span class="hand">${c.hint}</span></span></button></li>`)
      .join('')}</ul>
    <p class="sign"><span>Initials</span></p>
  </section></div>${nav('Today')}`;
}
