# Progress

**Now:** Phases 1 to 4 are built and playable: the ten weeks, then up to two and a half years of governing, ending in an election. **Next:** the owner plays it. Then Phase 5, Voters.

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
- [ ] **2. Open-ended engine and bots** (owner asked for 3 and 4 on 2026-12-22. Both need 2 underneath, so all three were built together)
  - [x] Seasons with three priorities each, weeks that fold when nothing needs you, political capital with a reason on every line
  - [x] 343 seats, each with a riding and an MP. Yours have jobs, margins, loyalties and a table they eat at
  - [ ] Generated senators. The Senate is one written senator for now
  - [x] Storylines that branch, remember and end
  - [x] Five bots, `npm run balance:mandate`, `npm run audit`
- [x] **3. Parliament**
  - [x] Write a bill from 32 measures, then drafters, second reading, committee, third reading, Senate, Royal Assent, and months until anyone feels it
  - [x] Whip count per MP with a reason, free votes, confidence votes, cutting off debate, amendments
  - [x] Money votes on the real dates, minority deals, opposition days, private members' bills, prorogation, calling an election
  - [x] The ferry papers, and votes at sixteen
- [x] **4. People**
  - [x] Shuffle twelve cabinet jobs, send a minister in your place, three caucus groups, a rival who plots, MPs who cross
  - [x] Four advisors who are each right about some things, with their record shown next to what they say
  - [x] The long lunch (a leadership plot), and the far side of the aisle (a floor-crossing)
- [ ] **Owner playtest of 2 to 4**
- [ ] **5. Voters**
- [ ] **6. Media**
- [ ] **7. Money**
- [ ] **8. Country and world**
- [ ] **9. Trouble**
- [ ] **10. Elections and starts**
- [ ] **11. Empire mode**
- [ ] **12. Finish**

## Waiting on the owner

1. **Play it** and answer: Which decision made you stop and think? What did you skip reading? Did you want one more week?
2. **Merge to `main`?** Phases 2 to 4 are on `claude/sharp-albattani-lwt3bc` only. Phase 1 is merged.

## Balance report, Phases 2 to 4

`npm run balance:mandate -- 32`, April 2027 to election day, starting from a slim majority. "Still PM" means winning the election.

| Bot | Still PM | Target (README 12.1) |
|---|---|---|
| Idle | 0% (toppled by caucus every time) | 0-5% |
| Random | 0% | 5-20% |
| Advisor: does what the Chief of Staff says | 41% | 30-45% |
| Careful: reads hints like a person, often wrong about size | 84% | none |
| Skilled | 88% | 65-85%, and 25 points over Advisor |

From a hung Parliament (24 games): idle 0, random 13, advisor 4, careful 0, skilled 75. It's the hard start, and the screen says so. Careful's zero is worth a look in Phase 5: it survives the House but loses too many bills.

`npm run audit -- 8`: 54 scenes judged. 8 still have one choice that wins more than 70% of the time (17 before this pass), and 2 make no lasting difference. Eight games per scene is a small sample, so a scene can drift on or off the list. The last ones: budget (nudged since), c.noor, empty, ohio, sixteen.eve, smoke.after, stroud-pair, water. The final pass is Phase 12.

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
| 2026-12-22 | The winter is now the first chapter. Survive the vote and you can keep governing, with every memory carried over | It's the same game, so nothing you did should be forgotten |
| 2026-12-22 | You can also start in April or in a hung Parliament | So testing the later game doesn't take a winter first |
| 2026-12-22 | The election is short: one message, two regions, one night. The game ends there | The full campaign is Phase 10 |
| 2026-12-22 | How a gamble turns out is fixed when it lands on your desk | The advisors need something true to be right or wrong about |
| 2026-12-22 | A confidence vote pulls your own MPs into line, and small parties that fear an election stay in their seats | That's how it works in Ottawa |
| 2026-12-22 | Losing a money vote always means an election or the door | Procedure. There's no way to undo it |

## Known issues and spec notes

- **Winning a vote rarely takes exactly 172.** The Speaker votes only on ties and vacant seats don't vote. With the README's seat count (one vacancy) and everyone present, 341 MPs vote and 171 wins. If the Speaker comes from the government side, 175 government MPs vote, so the bill survives four rebels voting against and falls on the fifth. The whip sheet should work out the number needed each time.
- **The 2027 sitting calendar isn't confirmed.** The House's own site can't be reached from here. January 25 as the return date comes from a news report; the break weeks (February 15, March 15, and two around Easter) follow the usual pattern.
- **Later sitting weeks are an estimate.** The House publishes its calendar a year at a time. Weeks after 2027 follow the usual pattern. The supply dates and October 15, 2029 are from the rules and the law.
- **The winter is one fixed situation.** Every game opens on the same Monday. Events, questions, polls and the vote vary by seed. Different starts are Phase 10.

## Owner playtests

None yet.
