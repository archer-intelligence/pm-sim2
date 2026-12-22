import { describe, expect, it } from 'vitest';
import { HOUSE } from '../src/engine/config/tuning';
import { openAsks } from '../src/engine/storylines/week';
import { content } from '../src/game';
import { play, survived, type BotName } from '../tools/bots/bots';

const share = (bot: BotName, games: number): number => Array.from({ length: games }, (_, i) => survived(play(bot, `test-${i}`))).filter(Boolean).length / games;

describe('difficulty', () => {
  it('punishes doing nothing', () => expect(share('idle', 30)).toBe(0));
  it('punishes tapping at random, most of the time', () => {
    const r = share('random', 120);
    expect(r).toBeGreaterThan(0.03);
    expect(r).toBeLessThan(0.25);
  }, 30_000);
  it('rewards paying attention', () => expect(share('careful', 14)).toBeGreaterThan(0.5), 60_000);
});

describe('five hundred weeks', () => {
  it('stay in range, and always ask for more than you can give', () => {
    let asks = 0;
    let weeks = 0;
    for (let i = 0; i < 50; i += 1) {
      let week = 0;
      play('random', `range-${i}`, (s) => {
        expect(Number.isFinite(s.support) && s.support >= 12 && s.support <= 60).toBe(true);
        expect(s.capital).toBeGreaterThanOrEqual(0);
        expect(s.capital).toBeLessThanOrEqual(100);
        if (s.phase === 'week' && s.week !== week) {
          week = s.week;
          weeks += 1;
          asks += openAsks(s, content).length + (s.qp ? 1 : 0);
        }
        if (s.vote) expect(s.vote.yeas + s.vote.nays + s.vote.absent).toBe(HOUSE.seats - HOUSE.vacant - HOUSE.speakerFromGovernment);
      });
    }
    expect(asks / weeks).toBeGreaterThan(6);
  }, 60_000);
});
