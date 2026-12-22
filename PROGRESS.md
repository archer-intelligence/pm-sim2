# Progress

**Now:** Phase 1. Three visual directions are ready and the owner is choosing one. **Next:** the engine, memory and the five blocks, in the chosen look.

**Play:** https://claude.ai/artifact/Qqaa1GHQXPkpSs4rT8P9Pw

## Phases

- [ ] **0. Set up**
  - [ ] Tag v1 as `v1-final`. *Needs the owner: this session was refused permission to push tags to `pm-sim`*
  - [x] Working branch
  - [ ] v1 `SPEC.md` and `PLAN.md` in `docs/v1/`. *Needs the owner: private to public*
  - [x] `CLAUDE.md` and `PROGRESS.md`
  - [x] Project skeleton, continuous integration, deploy
  - [ ] v1 source in `legacy/`. *Needs the owner: private to public*
  - [x] New artifact, v1's left alone
  - [ ] Owner has opened the v2 page on their phone and tapped the button
- [ ] **1. Ten Weeks** (plan approved 2026-12-22)
  - [x] Three visual directions as static screens: https://claude.ai/artifact/UWQCbAFuo8zhSccJFp7fQd (slug `dec19c4c-5fec-4717-b2c0-0db4bbf30912`, source in `design/directions/`)
  - [ ] Owner picks one
  - [ ] `step()`, seeded random streams, calendar, autosave
  - [ ] Memory, commitments and the record
  - [ ] The five blocks, with more requests than time
  - [ ] 12 written characters
  - [ ] One bill, one whip sheet, one Question Period duel, the rail strike, about 12 events
  - [ ] At least four endings to the final vote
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

1. **The `v1-final` tag.** v1's last commit is `29a42d574736f32e1cb7b2f3679fe9555bc63561`, on `main` in `archer-intelligence/pm-sim`.
2. **v1 code and docs.** The README assumed v1 and v2 share a repo. They don't: `pm-sim` is private and this repo is public. Nothing from v1 has been copied here.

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

## Known issues and spec notes

- **Winning a vote rarely takes exactly 172.** The Speaker votes only on ties and vacant seats don't vote. With the README's seat count (one vacancy) and everyone present, 341 MPs vote and 171 wins. If the Speaker comes from the government side, 175 government MPs vote, so the bill survives four rebels voting against and falls on the fifth. The whip sheet should work out the number needed each time.

## Owner playtests

None yet.
