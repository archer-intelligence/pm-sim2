# Ottawa: Prime Minister (v2): working rules

The design is in `README.md`. Where the build stands is in `PROGRESS.md`. The rules below are README section 15; if the two ever differ, the README wins.

## Rules

**Working with the owner**
- The owner builds and tests **from a phone**. Keep messages short and in plain language. No walls of code in chat.
- One phase at a time. Start with a plan of 10 lines or less and wait for an OK. After that, work through without stopping for small choices. Make them and note them in `PROGRESS.md`.
- If the owner asks for something that would weaken the pillars in section 2, say so once, briefly, and offer an alternative. Then do what they decide.
- End each phase with: the play link, what changed in three to five bullets, what to try by hand, and the balance report.

**Building**
- Read `README.md` and `PROGRESS.md` first, then only the files you need. Don't read `legacy/` unless porting something specific.
- Depth before breadth. Finish one system properly before starting the next. No stubs, no "coming soon".
- Write tests with the engine code. Fix failures, and never delete or loosen a test to pass.
- Tuning numbers go in `config`. Content goes in `content`.
- Look at your own work at 390 × 844 before saying it's done. Check that buttons respond to taps.
- Don't use `viewport-fit=cover`. It was the suspected cause of v1's dead bottom bar inside the Claude app.
- Keep dependencies few. Ask before adding one.

**Quality bar**
- If a choice is obvious, it isn't finished.
- If text could appear in any political game, it isn't finished.
- If a number changes without a reason the player can find, that's a bug.
- If this spec is wrong about Canadian procedure or law, say so and propose the accurate version.

**Safety rails**
- Follow section 8 without exception.
- Commit often with clear messages. Push at the end of every session, even if a phase isn't finished.
- Never overwrite the v1 artifact or the `v1-final` tag.

## Where things are

- **v2 play link:** https://claude.ai/artifact/Qqaa1GHQXPkpSs4rT8P9Pw (slug `c10a93ea-92d8-42ca-80d9-2865ae0e7d32`). Publish every build here.
- **v1 play link, never publish to it:** https://claude.ai/artifact/BL9DgrqvV2FCqcUFX2WCoC (slug `53a7954d-5c3f-42c8-b3fe-fa8d97a9e95b`).
- **v1 code** is in a separate **private** repo, `archer-intelligence/pm-sim`. This repo is **public**. The owner agreed (2026-12-22) to reuse v1 pieces here: bring over only what's used, not v1 as a whole or its docs.
- **Look:** Night. Styles in `src/ui/styles/`, original in `design/directions/night.*`.
- **Writing:** the winter in `src/content/base/`, everything after it in `src/content/term/`. Bots in `tools/bots/`.
- **After the winter** (`state.term` is set): engine in `src/engine/{term,parliament,people,elections}/`, screens in `src/ui/term/`, numbers in `src/engine/config/term.ts`.

## Commands

- `npm test`: unit tests and source rules (engine purity, 400-line limit, no `viewport-fit`)
- `npm run build`, then `npm run size`: type check, build, first-load limit
- `npm run phone`: after a build, plays the winter and the mandate by tapping at 390 and 360 wide, tests reload, and saves pictures to `shots/`. Needs a Claude Code cloud session, so it isn't in CI
- `npm run balance -- 100`: plays games with each bot and prints who survives. `npx tsx tools/diagnose.ts careful 20` shows the averages behind it
- `npm run balance:mandate -- 24`: the same from April to the election. Add `hung` for the minority start
- `npm run audit`: tries every choice in many games, about 90 seconds, and flags ones that are nearly always right. `npm run audit -- budget cards` checks only those scenes

## Deploying

Build, run the checks above, then use `publish_files` with every file in `dist/`, the v2 slug, the live `base_version`, and `mode: "replace"`. There is no other hosting. The artifact declares `db` and `user` for cloud saves; keep both.
