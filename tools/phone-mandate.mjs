// Plays the mandate on a phone-sized screen by tapping: picks priorities, writes a bill, counts votes, shuffles the
// cabinet, calls votes, then calls an election and sees it through. `node tools/phone-mandate.mjs 390 1 april`
import { execFileSync } from 'node:child_process';
import { phone } from './phone.mjs';

const width = Number(process.argv[2] ?? 390);
const start = process.argv[4] ?? 'april';
const { page, look, button, has, problems, seen, close, url } = await phone({ width, scale: Number(process.argv[3] ?? 1), port: 4300 + (width % 100), prefix: 'm' });
const pick = (options) => (width < 390 ? options.last() : options.first());
const tab = (name) => page.getByRole('button', { name, exact: true }).tap();
const weeks = Number(process.argv[5] ?? 16);
const done = new Set();
const once = async (name, f) => { if (!done.has(name)) { done.add(name); await f(); } };

/** The parts of the House, People and Country tabs you only see by going there. */
async function tour() {
  await tab('House');
  await look('house');
  await button('Write a bill').tap();
  await look('draft-subject');
  await pick(page.locator('.folk > button:not(:disabled)')).tap();
  await look('draft-empty');
  const ideas = page.locator('.picks button');
  await ideas.first().tap();
  await ideas.nth(1).tap();
  await page.locator('.switch').tap();
  await look('draft');
  await page.locator('.switch').tap();
  await button('Send it to the drafters').tap();
  await look('house-drafting');
  await page.locator('.billrow').first().tap();
  await look('bill-drafting');
  const doubter = page.locator('.mp > button');
  if (await doubter.count()) {
    await doubter.first().tap();
    await look('bill-doubter');
    const see = page.locator('.mp .more > button:not(.term):not(:disabled)').first();
    await see.tap();
    await look('result-doubter');
    await page.locator('.after .main').tap();
    if (!(await has('.billpage'))) problems.add('bill: working on someone didn’t come back to the bill');
  }
  await button('Order Paper').tap();
  await button('Rideau Hall').tap();
  await look('house-ways-out');
  await tab('People');
  await look('people');
  await page.locator('.ask > button').first().tap();
  await look('people-table');
  await button('Shuffle the cabinet').tap();
  await look('shuffle');
  await page.locator('.folk > button').nth(1).tap();
  await look('shuffle-pick');
  await page.locator('.folk > button').nth(2).tap();
  await look('shuffle-changed');
  await button('Make the calls').tap();
  await page.locator('.folk > button').nth(5).tap();
  await look('person');
  await button('Back').tap();
  await tab('Country');
  await look('country');
  await tab('Today');
  await page.locator('.due').tap();
  await look('menu');
  await button('Back to work').tap();
}

async function vote() {
  await look(done.has('voted') ? 'vote-again' : 'vote');
  for (let i = 0; i < 14 && !(await has('.count .main')); i += 1) await page.locator('.count h1').tap();
  await look('voted');
  done.add('voted');
  await page.locator('.count .main').tap();
}

try {
  await page.goto(url);
  await button('Skip to April').waitFor();
  await look('start');
  await button(start === 'hung' ? 'A hung Parliament' : 'Skip to April').tap();

  let ended = 0;
  let called = false;
  for (let i = 0; i < 500; i += 1) {
    if (await has('.ending')) break;
    if (await has('.agenda')) {
      await look('agenda');
      const list = page.locator('.agenda .picks button');
      for (const k of [0, 1, (await list.count()) - 1]) await list.nth(k).tap();
      await look('agenda-picked');
      await page.locator('.stick .main').tap();
    } else if (await has('.night')) {
      await look('night-early');
      while (!(await has('.night .main'))) await page.locator('.night h1').tap();
      await look('night');
      await page.locator('.night .main').tap();
    } else if (await page.getByText('What do you say to them?').count()) {
      await pick(page.locator('.picks:not(.small) button')).tap();
      await page.locator('.picks.small button').nth(1).tap();
      await page.locator('.picks.small button').nth(2).tap();
      await look('campaign');
      await page.locator('.stick .main').tap();
    } else if (await has('.count')) await vote();
    else if (await has('.wrap')) {
      await look(`wrap${Math.min(ended, 3)}`);
      ended += 1;
      await page.locator('.wrap .main').tap();
      if (ended === 2) {
        const before = await page.locator('h1').innerText();
        await page.waitForTimeout(300);
        await page.reload();
        await button('Carry on').tap();
        await page.locator('.start').waitFor({ state: 'detached' });
        if ((await page.locator('h1').innerText()) !== before) problems.add('reload: came back somewhere else');
      }
    } else if (await has('.after')) {
      await look('result');
      await page.locator('.after .main').tap();
    } else if (await has('.duel')) {
      await look(`qp${await page.locator('.echo').count()}`);
      await pick(page.locator('.say button')).tap();
    } else if (await has('.say')) {
      await look(`scene-${await page.locator('h1').innerText().then((t) => t.replace(/[^A-Za-z]+/g, '-').slice(0, 24))}`);
      await pick(page.locator('.say button:not(:disabled)')).tap();
    } else {
      await look(await has('.montage') ? 'desk-montage' : `desk${Math.min(ended, 2)}`);
      const order = page.locator('.desk > .memo.order');
      const item = page.locator('.desk > .phone, .desk > .door, .desk > .memo:not(.order)');
      if (await item.count()) await item.first().tap();
      else if (await order.count()) {
        await order.first().tap();
        if (await has('.billpage')) {
          await look('bill-ready');
          await button('Call the vote').tap();
        }
      } else {
        await once('tour', tour);
        if (ended >= weeks && !called) {
          called = true;
          await tab('House');
          for (const d of await page.locator('summary').all()) await d.tap();
          await look('house-late');
          await page.locator('.billrow').last().tap();
          await look('bill-late');
          await page.locator('.back').tap();
          await button('Rideau Hall').tap();
          await button('Call an election').tap();
          await button('Yes. Do it.').tap();
          continue;
        }
        const rows = page.locator('.asks .ask > button');
        const n = await rows.count();
        let spent = false;
        for (let k = ended % 3; k < n && !spent; k += 1) {
          await rows.nth(k).tap();
          const give = page.locator('.ask .more > button:not(:disabled)');
          if (await give.count()) {
            await look('ask');
            await (ended % 2 && (await give.count()) > 1 ? give.nth(1) : give.first()).tap();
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
  const title = await page.locator('h1').innerText();

  // And the other way in: a winter you survived, opened from its save text, and carried on.
  await button('Start again').tap();
  await button('Go back to your last game').waitFor();
  await button('Skip to April').tap();
  await page.locator('.due, .agenda').first().waitFor();
  const save = execFileSync('npx', ['tsx', 'tools/make-save.ts'], { encoding: 'utf8', maxBuffer: 1e8 });
  const list = page.locator('.agenda .picks button');
  for (const k of [0, 1, 2]) await list.nth(k).tap();
  await page.locator('.stick .main').tap();
  await page.locator('.due').tap();
  await page.locator('summary').tap();
  await page.locator('#save-text').fill(save);
  await button('Open this game').tap();
  await button('Keep governing').waitFor();
  await look('winter-over');
  await button('Keep governing').tap();
  await page.locator('.agenda').waitFor();
  await look('first-season');
  console.log(`Played ${ended} weeks at ${width} wide from ${start}, to "${title}", then carried a winter on into spring. ${seen.size} screens checked.`);
  await close();
} catch (e) {
  await close(e);
}
