// Plays the first winter on a phone-sized screen by tapping, and reloads part way to test saves.
// `node tools/phone-check.mjs 360 2` plays at 360 wide and saves sharper pictures.
import { phone } from './phone.mjs';

const width = Number(process.argv[2] ?? 390);
const { page, look, button, has, problems, seen, close, url } = await phone({ width, scale: Number(process.argv[3] ?? 1), port: 4100 + (width % 100) });
// The wide run takes the first option every time and the narrow run the last, so they see different scenes.
const pick = (options) => (width < 390 ? options.last() : options.first());

try {
  await page.goto(url);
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
  await close();
} catch (e) {
  await close(e);
}
