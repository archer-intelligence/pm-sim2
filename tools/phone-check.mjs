// Opens the built game at 390 x 844 with touch, taps the bottom button, and saves pictures to shots/.
// Uses the Playwright that is preinstalled in Claude Code cloud sessions, so it is not a dependency.
import { mkdirSync } from 'node:fs';
import { createRequire } from 'node:module';
import { preview } from 'vite';

const { chromium } = createRequire(import.meta.url)('playwright');

mkdirSync('shots', { recursive: true });
const server = await preview({ preview: { port: 4179, strictPort: true } });
const browser = await chromium.launch();
const problems = [];

try {
  for (const colorScheme of ['light', 'dark']) {
    const page = await browser.newPage({
      viewport: { width: 390, height: 844 },
      hasTouch: true,
      isMobile: true,
      colorScheme,
    });
    page.on('pageerror', (e) => problems.push(`${colorScheme}: ${e.message}`));
    page.on('console', (m) => m.type() === 'error' && problems.push(`${colorScheme}: ${m.text()}`));
    await page.goto('http://localhost:4179/');

    const button = page.getByRole('button');
    await button.tap();
    await button.tap();
    const label = await button.textContent();
    if (label !== 'Working: 2 taps') problems.push(`${colorScheme}: button says "${label}" after 2 taps`);

    const width = await page.evaluate(() => document.documentElement.scrollWidth);
    if (width > 390) problems.push(`${colorScheme}: page is ${width}px wide`);
    await page.screenshot({ path: `shots/phone-${colorScheme}.png` });
    await page.close();
  }
} finally {
  await browser.close();
  await server.close();
}

if (problems.length) {
  console.error(problems.join('\n'));
  process.exit(1);
}
console.log('Phone check passed: page loads, bottom button takes taps, nothing overflows.');
