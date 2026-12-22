# Progress

**Now:** Phase 1, the ten-week game, is built and playable. **Next:** the owner plays it. Phase 2 waits for a yes to "one more week?".

**Play:** https://claude.ai/artifact/Qqaa1GHQXPkpSs4rT8P9Pw

## Phases

- [ ] **0. Set up**
  - [x] Tag v1 as `v1-final` (the owner made it, at `29a42d5`)
  - [x] Working branch
  - [ ] v1 `SPEC.md` and `PLAN.md` in `docs/v1/`. Left in the private repo: see decisions
  - [x] `CLAUDE.md` and `PROGRESS.md`
  - [x] Project skeleton, continuous integration, deploy
  - [ ] v1 source in `legacy/`. Left in the private repo: see decisions
  - [x] New artifact, v1's left alone
  - [ ] Owner has opened the v2 page on their phone and tapped the button
- [ ] **1. Ten Weeks** (plan approved 2026-12-22)
  - [x] Three visual directions as static screens: https://claude.ai/artifact/UWQCbAFuo8zhSccJFp7fQd (slug `dec19c4c-5fec-4717-b2c0-0db4bbf30912`, source in `design/directions/`)
  - [x] Look chosen: Night. The owner said "do it all" without naming one, so the recommended one was used. Easy to change: it's three CSS files and one drawing
  - [x] `step()`, seeded random streams, calendar, autosave, three save slots, cloud saves, save text
  - [x] Memory, commitments and the record
  - [x] Five days a week, with about eight claims on them
  - [x] 12 written characters, and 14 smaller ones
  - [x] One bill, one whip sheet, Question Period (18 questions built from what you did and said), the rail strike, 23 events and 36 requests
  - [x] Nine endings to the vote, twelve epilogues, and a line on why each doubtful MP voted as they did
  - [ ] **Owner playtest: the three questions**
- [ ] **2. Open-ended engine and bots** (not before the owner says yes to "one more week?")
- [ ] **3. Parliament**
- [ ] **4. People**
- [ ] **5. Voters**
- [ ] **6. Media**
- [ ] **7. Money**
- [ ] **8. Country and world**
- [ ] **9. Trouble**
- [ ] **10. Elections and starts**
- [ ] **11. Empire mode**
- [ ] **12. Finish**

## Waiting on the owner

1. **Play Phase 1** and answer: Which decision made you stop and think? What did you skip reading? Did you want one more week?
2. **Merge to `main`?** Phase 1 is on `claude/sharp-albattani-lwt3bc` only.

## Balance report, Phase 1

`npm run balance -- 100`. "Still PM" doesn't count trading the job to Julian for his votes.

| Bot | Still PM | Bill passed | Target for the full game (README 12.1) |
|---|---|---|---|
| Idle | 0% | 0% | 0-5% |
| Random | 9% | 19% | 5-20% |
| Careful: reads hints like a person, often wrong about size | 70% | 70% | 65-85% |
| Skilled: knows exactly what each move does to the sheet | 95% | 95% | none, it's the ceiling |

The README's Advisor bot needs the four advisors from Phase 4. `chief` (always takes the first option) stands in for now: 0%.

## Decisions

| Date | Decision | Why |
|---|---|---|
| 2026-12-22 | Work is on the session's branch, `claude/sharp-albattani-lwt3bc`, not one named `v2` | The `v2` branch was meant to keep v2 apart from v1. A separate repo already does that |
| 2026-12-22 | Zustand and Zod are not installed yet | Nothing uses them. They come in with the first code that does |
| 2026-12-22 | Playwright is not a dependency | Cloud sessions have it preinstalled |
| 2026-12-22 | The Phase 0 page has no visual style | The owner picks one of three directions in Phase 1 |
| 2026-12-22 | Phase 0 merged to `main` | Owner approved. New sessions start from `main` |
| 2026-12-22 | No look uses red, blue, orange or green as its accent | Those are party colours, and README 10.3 keeps them for parties |
| 2026-12-22 | Names in the looks were checked against v1's hashed blocklist from outside this repo | The blocklist itself hasn't been copied: it waits on the public/private answer |
| 2026-12-22 | v1 code reused: random streams, calendar, hashed name blocklist, save slots, cloud saves | Owner agreed. Only what's used was brought over. The rest of v1, and its docs, stay in the private repo, because this one is public |
| 2026-12-22 | v2 saves under its own names (`ottawa-pm-2` on the phone, its own artifact's storage in the cloud) | v1 saves can't be touched |
| 2026-12-22 | Doubtful MPs slip a little every week, and the screen says so | Without it, random tapping won every time, which was v1's problem |
| 2026-12-22 | An NDP deal only counts once two days are spent writing it into the bill | It was a free win |
| 2026-12-22 | Trading the job to Julian always delivers his three votes, and ends in "The fall, then" | It costs the job, so it has to work |
| 2026-12-22 | Pulling or losing the bill can still end your leadership | Shelving it was a safe way out |
| 2026-12-22 | Zustand, Zod, tsx and fake-indexeddb added | The first two are in the README's stack. The others run the bots and test saves |

## Known issues and spec notes

- **Winning a vote rarely takes exactly 172.** The Speaker votes only on ties and vacant seats don't vote. With the README's seat count (one vacancy) and everyone present, 341 MPs vote and 171 wins. If the Speaker comes from the government side, 175 government MPs vote, so the bill survives four rebels voting against and falls on the fifth. The whip sheet should work out the number needed each time.
- **The 2027 sitting calendar isn't confirmed.** The House's own site can't be reached from here. January 25 as the return date comes from a news report; the break weeks (February 15, March 15, and two around Easter) follow the usual pattern.
- **Phase 1 is one fixed situation.** Every game opens on the same Monday. Events, questions, polls and the vote vary by seed. Different starts are Phase 10.

## Owner playtests

None yet.
