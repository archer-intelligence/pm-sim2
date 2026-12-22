// A phone-sized browser on the built game, for the two phone checks. It looks over every screen for sideways overflow,
// small buttons and broken text, and keeps one picture of each kind of screen in shots/.
// Uses the Playwright that is preinstalled in Claude Code cloud sessions, so it is not a dependency.
import { mkdirSync } from 'node:fs';
import { createRequire } from 'node:module';
import { preview } from 'vite';

const { chromium } = createRequire(import.meta.url)('playwright');

export async function phone({ width, scale, port, prefix = '' }) {
  mkdirSync('shots', { recursive: true });
  const server = await preview({ preview: { port, strictPort: true } });
  const browser = await chromium.launch();
  const problems = new Set();
  const seen = new Set();
  const context = await browser.newContext({ viewport: { width, height: 844 }, hasTouch: true, isMobile: true, deviceScaleFactor: scale });
  const page = await context.newPage();
  page.setDefaultTimeout(8000);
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
      for (const e of document.querySelectorAll('b, strong, h1, h2, h3, p, small, span, li')) if (e.scrollWidth > e.clientWidth + 2 && getComputedStyle(e).display !== 'inline') bad.push(`text cut off: "${e.textContent.slice(0, 40)}"`);
      if (/undefined|NaN|\[object|\bnull\b/.test(document.body.innerText)) bad.push('broken text');
      return bad;
    });
    for (const f of found) problems.add(`${name}: ${f}`);
    if (!seen.has(name)) await page.screenshot({ path: `shots/${prefix}${width}-${name}.png`, fullPage: true });
    seen.add(name);
  }
  const button = (name) => page.getByRole('button', { name, exact: false }).first();
  const has = (selector) => page.locator(selector).count().then((n) => n > 0);
  async function close(error) {
    if (error) {
      problems.add(`stopped: ${String(error).slice(0, 500)}`);
      await page.screenshot({ path: `shots/${prefix}${width}-stuck.png` });
    }
    await browser.close();
    await server.close();
    if (problems.size) {
      console.error([...problems].join('\n'));
      process.exit(1);
    }
  }
  return { page, look, button, has, problems, seen, close, url: `http://localhost:${port}/` };
}
