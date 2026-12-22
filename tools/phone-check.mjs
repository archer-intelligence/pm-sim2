// Plays the built game on a phone-sized screen by tapping, checks every screen for sideways overflow and
// small buttons, reloads half way to test saves, and keeps pictures in shots/.
// Uses the Playwright that is preinstalled in Claude Code cloud sessions, so it is not a dependency.
// `node tools/phone-check.mjs 360 2` plays at 360 wide and saves sharper pictures.
import { mkdirSync } from 'node:fs';
import { createRequire } from 'node:module';
import { preview } from 'vite';

const { chromium } = createRequire(import.meta.url)('playwright');
const width = Number(process.argv[2] ?? 390);
const scale = Number(process.argv[3] ?? 1);
const port = 4100 + (width % 100);

mkdirSync('shots', { recursive: true });
const server = await preview({ preview: { port, strictPort: true } });
const browser = await chromium.launch();
const problems = new Set();
// The wide run takes the first option every time and the narrow run the last, so they see different scenes.
const pick = (options) => (width < 390 ? options.last() : options.first());
const seen = new Set();

const context = await browser.newContext({ viewport: { width, height: 844 }, hasTouch: true, isMobile: true, deviceScaleFactor: scale });
const page = await context.newPage();
page.on('pageerror', (e) => problems.add(`error: ${e.message}`));
page.on('console', (m) => m.type() === 'error' && !/ERR_|Failed to load resource/.test(m.text()) && problems.add(`console: ${m.text()}`));

/** Looks over whatever is on screen, and photographs each kind of screen once. */
async function look(name) {
  const found = await page.evaluate(() => {
    const bad = [];
    const w = document.documentElement.clientWidth;
    if (document.documentElement.scrollWidth > w) bad.push(`page is ${document.documentElement.scrollWidth} wide`);
    for (const b of document.querySelectorAll('button:not(.term), summary')) {
      const r = b.getBoundingClientRect();
      if (r.height < 44) bad.push(`"${b.textContent.slice(0, 30)}" is ${Math.round(r.height)} tall`);
      if (r.left < -1 || r.right > w + 1) bad.push(`"${b.textContent.slice(0, 30)}" runs off the side`);
    }
    for (const e of document.querySelectorAll('b, strong, h1, h2, h3, p, small, span')) if (e.scrollWidth > e.clientWidth + 2 && getComputedStyle(e).display !== 'inline') bad.push(`text cut off: "${e.textContent.slice(0, 40)}"`);
    if (/undefined|NaN|\[object/.test(document.body.innerText)) bad.push('broken text');
    return bad;
  });
  for (const f of found) problems.add(`${name}: ${f}`);
  if (!seen.has(name)) await page.screenshot({ path: `shots/${width}-${name}.png`, fullPage: true });
  seen.add(name);
}
const button = (name) => page.getByRole('button', { name, exact: false }).first();
const has = (selector) => page.locator(selector).count().then((n) => n > 0);

try {
  await page.goto(`http://localhost:${port}/`);
  await button('Take the job').waitFor();
  await look('start');
  await button('Take the job').tap();

  let weeks = 0;
  for (let i = 0; i < 400; i += 1) {
    if (await has('.ending')) break;
    if (await has('.count')) {
      await look('vote');
      while (!(await has('.count .main'))) await page.locator('.roll').tap();
      await look('voted');
      await page.locator('.count .main').tap();
    } else if (await has('.wrap')) {
      await look(`wrap${weeks}`);
      weeks += 1;
      await page.locator('.wrap .main').tap();
      if (weeks === 3) {
        // Close the game and come back: it should offer to carry on from the same week.
        const before = await page.locator('h1').innerText();
        await page.waitForTimeout(300);
        await page.reload();
        await button('Carry on').tap();
        await page.locator('.start').waitFor({ state: 'detached' });
        if ((await page.locator('h1').innerText()) !== before) problems.add('reload: came back somewhere else');
      }
    } else if (await has('.after')) {
      await look(`result${Math.min(3, weeks)}`);
      await page.locator('.after .main').tap();
    } else if (await has('.duel')) {
      const n = await page.locator('.echo').count();
      await look(`qp${n}`);
      await pick(page.locator('.say button')).tap();
    } else if (await has('.say')) {
      await look(await page.locator('.told').getAttribute('class').then((c) => (c ?? 'fallen').replaceAll(' ', '-')).catch(() => 'fallen'));
      await pick(page.locator('.say button:not(:disabled)')).tap();
    } else {
      await look(`today${weeks + 1}`);
      const item = page.locator('.desk > .phone, .desk > .door, .desk > .memo');
      if (await item.count()) await item.first().tap();
      else {
        if (weeks % 3 === 1 && !seen.has(`house${weeks}`)) {
          for (const tab of ['House', 'People', 'Country']) {
            await page.getByRole('button', { name: tab, exact: true }).tap();
            await look(`${tab.toLowerCase()}${weeks}`);
          }
          await page.getByRole('button', { name: 'People', exact: true }).tap();
          await button('Carol Haldane').tap();
          await look('person');
          await button('Back').tap();
          await page.getByRole('button', { name: 'Today', exact: true }).tap();
          await page.locator('.due').tap();
          await look('menu');
          await page.locator('.terms .term').first().tap();
          await look('term');
          await button('Got it').tap();
          await button('Back to work').tap();
        }
        const rows = page.locator('.ask > button');
        const n = await rows.count();
        let spent = false;
        for (let k = 0; k < n && !spent; k += 1) {
          await rows.nth(k).tap();
          const give = page.locator('.ask .more > button:not(:disabled)');
          if (await give.count()) {
            if (k === 0) await look(`ask${weeks}`);
            await give.first().tap();
            spent = true;
          }
        }
        if (!spent) {
          await page.locator('.desk > .main').tap();
          if (await has('.desk > .main small')) await page.locator('.desk > .main').tap();
        }
      }
    }
  }
  if (!(await has('.ending'))) problems.add('never reached an ending');
  await look('ending');
  console.log(`Played ${weeks} weeks at ${width} wide, to "${await page.locator('h1').innerText()}". ${seen.size} screens checked.`);
} catch (e) {
  problems.add(`stopped: ${String(e).slice(0, 400)}`);
  await page.screenshot({ path: `shots/${width}-stuck.png` });
} finally {
  await browser.close();
  await server.close();
}

if (problems.size) {
  console.error([...problems].join('\n'));
  process.exit(1);
}
