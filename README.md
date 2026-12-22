# pm-sim2
# Ottawa: Prime Minister (v2)

A single-player political simulation you play in a phone browser. You are the Prime Minister of Canada. You have a caucus that remembers what you promised it, a House that can throw you out, and never enough hours in the week.

This file is the design and build spec for **version 2, a ground-up remake**. It replaces the v1 `SPEC.md` and `PLAN.md`.

**Status:** Phases 1 to 4 are built and waiting on the owner's playtest. See `PROGRESS.md`.

---

## Contents

1. [Why a remake](#1-why-a-remake)
2. [The four pillars](#2-the-four-pillars)
3. [What a week feels like](#3-what-a-week-feels-like)
4. [Time, blocks and capital](#4-time-blocks-and-capital)
5. [Memory: the core system](#5-memory-the-core-system)
6. [Systems](#6-systems)
7. [Storylines and events](#7-storylines-and-events)
8. [The world and the fictional-analogue rules](#8-the-world-and-the-fictional-analogue-rules)
9. [Starts, difficulty and modes](#9-starts-difficulty-and-modes)
10. [Interface](#10-interface)
11. [Architecture](#11-architecture)
12. [Balance targets and automated tests](#12-balance-targets-and-automated-tests)
13. [What to keep from v1](#13-what-to-keep-from-v1)
14. [Build phases](#14-build-phases)
15. [Rules for Claude Code](#15-rules-for-claude-code)
16. [Prompts to paste](#16-prompts-to-paste)

---

## 1. Why a remake

v1 is big and technically solid: 343 MPs, a full bill path, 191 events, 359 passing tests. Its problem is that **the player's choices don't matter enough**. Measured on v1 with its own headless sim, first election, 12 seeds per cell:

| Who is playing | Present Day | Hung Parliament |
|---|---|---|
| Nobody (idle bot) | 0 of 12 keep power | 0 of 12 |
| Random clicks | **11 of 12 keep power** | 6 of 12 win a majority |
| Follows the PMO's advice | **12 of 12 win a majority** | **12 of 12 win a majority** |

A game that random clicking can win isn't asking for decisions. A game that you always win by taking its advice is just asking you to tap the recommended button. The causes, and what v2 does about each:

| v1 problem | v2 answer |
|---|---|
| One option is marked "recommended", and it's right | Advisors disagree, each has a bias, and none is marked correct (6.2) |
| Good effects stack up, bad ones wash out | Goodwill fades fast and grievances fade slowly, so governing wears you down (6.3) |
| MPs, ministers and premiers are mostly meters | People keep a record of what you did to them and act on it (5) |
| "Four things decide it. Get them green." | No checklist. You read the situation from people, papers and polls |
| 7 tabs with about 20 sub-tabs, long scrolling cards | 4 tabs. The week comes to you as documents and people (10) |
| Autopilot plays the game for you | Quiet weeks fold together. Nothing important is ever automated |
| Events are one-off cards | Multi-week storylines with state, where early choices come back (7) |
| Scandals and courts never got built | They're part of the core loop, not an add-on (6.8) |

**The test for every feature in v2:** does it create a decision where a smart player would hesitate? If not, cut it or make it background.

## 2. The four pillars

1. **Every yes is a no.** Time, House hours, money and trust are all scarce. Saying yes to someone means someone specific, with a name, hears no.
2. **People remember.** Every promise, snub, rescue and betrayal is stored, and gets quoted back to you months later.
3. **You never fully know.** Polls are noisy, costings are wrong, advisors have agendas, and the whip's count is an estimate. Judgment matters because certainty isn't for sale.
4. **It's real Ottawa.** Procedure, institutions and constitutional limits work as they do in real life. The drama comes *from* the rules, not in spite of them.

**Tone:** dry, tense, human, sometimes funny. Closer to a good political drama than a spreadsheet. Never a cartoon, and never a lecture.

**Not goals:** real-time play, multiplayer, 3D, a campaign for any real party, or simulating every department.

## 3. What a week feels like

Build toward this. If a week in the build doesn't resemble it, something is wrong.

> **Monday, 7:10 a.m.** Three things are on the desk. The *Canadian Standard* leads with a leaked costing of your housing bill. There's a two-page PCO memo on a rail strike that starts Friday. And your whip has texted: *"Thursday's vote. I have 170 solid. Need 172. Call me."*
>
> You have five blocks this week. The whip wants one, to work the phones. The Labour Minister wants one, to sit down with the rail unions. You promised the Premier of Nova Scotia a visit in October, and he has told a reporter he's still waiting.
>
> You open the whip sheet. Two MPs are wobbling. One is a rural backbencher whose riding lost its passport office on your watch. She asked you about it in the fall and you said you'd "look into it". The game remembers you said that, and so does she. You can fix the office (money, plus a precedent), offer her a parliamentary secretary job (annoys the MP you half-promised it to), or tell her to vote with the government or sit as an independent.
>
> You fix the office. She votes yes. The bill passes by one.
>
> **Friday.** The trains stop. You never met the unions. The Premier cancels his joint announcement. The Leader of the Opposition holds up a photo of the reopened passport office and asks which other ridings are for sale.

The parts that make it work: **a hard limit on attention, a named person with a specific grievance, a fix that creates a new problem, and a consequence for what you *didn't* do.**

## 4. Time, blocks and capital

### 4.1 Three clocks

| Clock | Length | What the player decides |
|---|---|---|
| **Week** (a turn) | 2–4 minutes of play | Where the PM's five blocks go, and 1–3 decisions |
| **Season** (fall, winter, spring sittings; summer) | about 8–14 weeks | The **agenda**: exactly three priorities |
| **Mandate** | up to about 4 years | Promises, legacy, when to call the election |

- **Season agenda.** At the start of each season, pick three priorities, such as "pass the housing bill", "land a health deal with Ontario" or "win back Atlantic Canada". Priorities get cheaper actions and more House time. Everything else gets worse on its own. Dropping one midway costs capital and is a news story.
- **Quiet weeks fold.** If nothing needs the PM, consecutive weeks play as one short montage with headlines and what changed. The engine still simulates each week. A full mandate should take 5–8 hours.

### 4.2 The PM's five blocks

Each week has **five blocks**, Monday to Friday. One block does one thing: work the phones before a vote, meet a premier, visit a riding, prep for Question Period, sit down with a minister, travel. A foreign trip takes three to five.

- In sitting weeks, Wednesday is Question Period. You can skip it, and the opposition will count how often you do.
- **Requests always exceed blocks.** Aim for 7–9 credible claims on a normal week.
- **Unmet requests have consequences**, scaled to who was refused and how often. The week's wrap-up names them: *"You didn't call Premier Mosher. That's three times."*
- **Delegation** sends a minister instead. The result depends on their skill, their relationship with the other side, and their ambition. An ambitious minister who succeeds takes the credit.

### 4.3 Political capital

Capital is a number from 0 to 100, the measure of how much people will do because you asked.

- It is **earned only by winning things**: votes, deals, elections, crises handled well, good polls. There is no weekly allowance.
- It **decays above 60**. Hoarding is a mistake.
- It is spent on forcing outcomes: whipping a reluctant caucus, closure, firing a popular minister, overruling cabinet.
- Below 15, people stop returning calls. Ministers freelance and leaks increase.

## 5. Memory: the core system

This is the biggest difference from v1. Build it early, and make everything else feed it.

### 5.1 What gets remembered

Every meaningful interaction writes a **memory** to the people it affected:

```ts
interface Memory {
  id: Id;
  week: number;
  who: Id;                 // the person who remembers
  about: Id;               // usually the PM
  kind: 'promiseMade' | 'promiseKept' | 'promiseBroken' | 'snub' | 'favour'
      | 'publicPraise' | 'publicHumiliation' | 'overruled' | 'defended' | 'abandoned' | 'lied';
  weight: number;          // -10 to +10 when it happened
  halfLifeWeeks: number;   // broken promises last years, small favours a month or two
  facts: Record<string, string | number>;  // riding, bill, dollar figure, exact words used
  public: boolean;         // could a journalist or opponent use it?
}
```

- A **relationship score is never stored**. It's computed from the person's memories, traits and current interests, so the game can always answer "why does she hate me?" with real reasons.
- Memories are **quotable**. Templates pull the week and facts: *"In October you told me you'd look into it. It's February."*
- Tapping any person shows what they remember about you, as far as you'd plausibly know. Some grudges stay hidden until they cost you.

### 5.2 Commitments

Any time the player says "yes, later", the game creates a **commitment** with a person, a deadline and a clear test for whether it was kept.

- Sources: whip deals, premier requests, platform promises, press-conference answers, confidence-and-supply agreements, cabinet offers.
- The commitments list is always one tap away, sorted by what's about to come due.
- **Conflicting commitments are allowed.** The game doesn't warn you that you've promised the same job to two people. Your Chief of Staff might, if they're good.
- Public commitments also go on the **record**, which opponents and reporters search when they write questions.

### 5.3 The record

The record is every public statement and position the PM has taken: issue, position, week, exact line. It drives:

- **Question Period and press conferences.** Questions are built from real contradictions and broken promises in *this* playthrough.
- **Attack ads** in the election, made from your own lines.
- **Flip-flops.** Changing position is allowed. It costs less if you explain it first and more if someone else reveals it.

## 6. Systems

Each system lists what the player feels, how it works, and what to keep simple. Numbers are starting points. All of them go in `config`.

### 6.1 Parliament

**The player feels:** passing a law is a campaign with a body count.

- **Full bill path:** Memorandum to Cabinet → cabinet committee → drafting → notice (48 hours) → first reading → second reading → committee → report stage → third reading → the Senate's stages → amendments back and forth if needed → Royal Assent → in force after regulations.
- **The player touches it at four moments only:** designing the bill, the second-reading vote, the committee deal, and whatever goes wrong. The rest moves by itself on the Order Paper.
- **Drafting:** pick 1–4 measures. Each shows who wins, who loses, cost as a range, which provinces object, and legal risk in words. Adding measures builds a broader coalition but gives every opponent something to hate.
- **House hours are the bottleneck.** A session fits about 8–12 government bills. Time allocation and closure buy hours, at a price in media and opposition goodwill.
- **Votes are computed MP by MP.** For each government MP:

  ```
  dissent = conscience clash + riding pressure × (1 / margin) + grievances
          − loyalty − party discipline − capital spent on whipping
  ```

  Dissent should be **rare, specific and traceable to a reason the player could have known**.
- **The whip sheet** is the signature screen: solid, leaning, wobbling and lost, with names. Tap a name for their reason and your options: persuade, trade, threaten, or let them go. The count is an estimate that improves with a better whip.
- **Confidence:** the budget, Throne Speech, supply, and anything you declare. Lose one and you resign or ask for an election.
- **Minority play:** each opposition party has a price list that changes with its polling, its finances and how badly it wants an election. Deals are commitments (5.2).
- **The Senate** is mostly independent. It rarely kills bills. It amends and delays the rushed and legally shaky ones.
- **Also:** opposition days, private members' bills, committee probes, prorogation, dissolution requests, and the Governor General's real reserve powers.

**Procedure facts to get right** (checked during v1; keep them):

- 343 seats, 172 for a majority. The Speaker votes only to break ties, by convention for further debate or the status quo.
- A party needs 12 MPs for recognized status in the House.
- Supply periods end June 23, December 10 and March 26. There are 22 opposition days a year.
- Money bills need a Royal Recommendation and must start in the House. Tax bills need a Ways and Means motion first.
- The main budget is tabled in the **fall**, with a spring update.
- The next fixed election date is **15 October 2029**.
- An incumbent PM who comes second has the right to meet the House first.
- Section 33 (the notwithstanding clause) covers only s. 2 and ss. 7–15, and lasts five years. It can't fix a federal/provincial jurisdiction loss, and it doesn't reach s. 35.
- Reform Act leadership reviews apply only if a caucus opts in.

### 6.2 Cabinet, caucus and the PMO

**The player feels:** surrounded by talented people who want things.

- **About 25 people matter** at any time, and they get real writing: a voice, a want, a fear and a secret. That's roughly 10 ministers, 5 staff, 5 backbenchers and your rivals. Everyone else is generated and light, and gets promoted into the core cast when the story needs them.
- **Every core character has a want they are pursuing:** a job, a policy, a riding project, revenge, your job. They make moves on their own each month.
- **Cabinet building** is a puzzle: region, gender, language, competence, loyalty, factions, and people owed something. There is no perfect cabinet.
- **Shuffles** create winners and enemies. Whoever you demote stays in caucus with a memory.
- **Four advisors speak on big decisions:** Chief of Staff (survival), Policy Director (legacy), Communications Director (the next headline), Clerk of the Privy Council (what will actually work).
  - They give short, in-character arguments, and they often disagree.
  - **Nothing is labelled "recommended".**
  - Each has a hidden skill and a bias. The game keeps their track record, so the player learns whom to trust on what.
- **Leadership threat** is a person, not a meter. A rival quietly gathers support, and the signs show up in the papers, in who attends which dinner, and in who stops texting back.

### 6.3 Voters

**The player feels:** holding a coalition together while it slowly comes apart.

- **10 voter blocs** across 7 regions, weighted into all 343 ridings.
- **Each riding's vote:**

  ```
  utility(party) = ln(baseline share) + national + region + Σ(bloc weight × bloc feeling) + local
  share(party)   = exp(utility) / Σ exp(utility)
  ```

- **The cost of governing.** For each bloc, the government has goodwill and grievances. They decay at different speeds:

  | | Half-life |
  |---|---|
  | Ordinary goodwill (announcements, good weeks) | about 10 weeks |
  | Delivered results people notice in their own lives | about 60 weeks |
  | Ordinary grievances | about 40 weeks |
  | Broken promises and betrayals of a bloc | about 100 weeks |

  Announcements are cheap and evaporate. Delivery is slow and lasts. Pleasing everyone a little loses to pleasing the right coalition a lot. This asymmetry is the heart of the difficulty.
- **Salience and ownership.** Voters weigh issues by how much they're talked about. Each party is trusted more or less on each issue, and that trust **moves** with performance. In v1 it was a fixed table.
- **Turnout.** Disappointed supporters stay home before they switch.
- **Polls are all the player sees.** Five fictional pollsters with house effects, noise and different schedules. True opinion is never shown, except in the dev panel and after the game ends.

### 6.4 Media and Question Period

**The player feels:** always half a step behind the story.

- **Front pages, not feeds.** Each week shows one front page, with the lead story written by an outlet with a point of view. Others are one tap away.
- **Stories have a life:** break, develop, peak, fade. You can get ahead of one, feed it, bury it under something bigger, or let it run. Burying a true story means it returns stronger.
- **Six core reporters** with beats, styles and memories. Freeze one out and they find other sources.
- **Question Period** is a three-exchange duel each Wednesday:
  - The question comes from your record. The opposition leader has a plan for the season and builds toward it.
  - You choose a stance: **answer, attack, pivot, concede, or stonewall**. What works depends on the facts, the question and your past answers.
  - **Denying something the record shows is true** can lead to accusations of misleading the House, which is serious.
  - Prep reveals the likely topic and one good line.
- **Press conferences** use the same engine, and are optional and riskier. An answer can create a commitment.

### 6.5 Economy and budget

**The player feels:** steering something heavy, with a delay on the wheel.

- **Eight indicators:** growth, unemployment, inflation, housing costs, wages, interest rate, the dollar, oil. Published on realistic dates with lags and revisions.
- **Policy lags of 3 to 18 months.** Good choices are often rewarded after you needed them. Say so in the writing.
- **The Bank of Canada is independent.** Leaning on it publicly backfires.
- **The budget is the biggest set piece of the year.** Ministers pitch for a fixed pool of money, the pitches add up to about twice the pool, and every rejected minister remembers. Then comes the lockup, the vote (confidence), and the Parliamentary Budget Officer's costing.
- **Keep it simple:** about 6 revenue lines and 8 spending lines. The player picks a fiscal stance and trades off priorities. They don't fill in a spreadsheet.
- **No ideology wins by default.** Left, centre and right programs each have real gains, real costs and a workable path to re-election (tested in section 12).

### 6.6 The federation and stakeholders

- **Thirteen premiers** with their own politics, elections and memories. Each has a public position and a private bottom line.
- **Set pieces:** First Ministers' Meetings, health and housing deals, equalization fights, a Quebec sovereignty track, and an Alberta independence track. Both referendum paths follow the Clarity Act.
- **Indigenous relations:** First Nations, Inuit and Métis organizations with distinct priorities. The duty to consult is a legal obligation, not a bonus. Rushing it risks losing in court. Rights holders are the Nations themselves, and views within and between Nations differ.
- **About 12 interest groups**, fewer than v1 and deeper. Each can help, hurt, sue, strike or buy ads.

### 6.7 The world

- **The United States is the main relationship.** A volatile, transactional president, tariffs as leverage, and the CUSMA review.
- **Trade talks are a negotiation**, not a slider: you set red lines in private, trade concessions over several rounds, and each concession has a victim at home. You don't know their bottom line.
- **Six other partners**, summits on a realistic calendar, NATO commitments, Arctic sovereignty, foreign interference, consular cases.
- Foreign affairs should regularly collide with a domestic vote in the same week.

### 6.8 Scandals and courts

**Scandals** have two hidden numbers: **truth** (how bad it really is) and **exposure** (how much is known).

- The player usually learns part of the story before the public does, and has to act on incomplete facts.
- Options: disclose, investigate quietly, stand by the person, cut them loose, or cover up. A cover-up lowers exposure now, raises truth, and adds a person who knows.
- Watchdogs work at their own pace: the Ethics Commissioner, Auditor General, Lobbying Commissioner and Information Commissioner.
- Scandals only ever attach to fully invented characters (section 8).

**Courts** move slowly, which is the point.

- A law with legal risk may be challenged one to three years later, often at the worst time.
- Outcomes: upheld, struck down, or struck down with a suspended declaration (commonly around 12 months) to fix it.
- Tools: a Supreme Court reference before you legislate, a rewrite, or section 33 with its limits and its price.

### 6.9 Elections

- **You choose when.** Go early for an advantage and answer for it, or wait and take your chances.
- **A campaign lasts 37 to 51 days**, played as 5–7 bigger turns. Pick a story about the government, target regions, and respond as things go wrong.
- **Your record is the campaign.** Opponents' ads quote real things you did in this playthrough. Kept promises are your best material.
- **Leaders' debates** in English and French use the Question Period engine with higher stakes.
- **Election night** is a showpiece: results riding by riding from east to west, seats flipping, named MPs you know losing. Build it with real suspense. The player shouldn't be able to tell early in a close race.
- **After a minority:** negotiate, meet the House, or resign.

### 6.10 Endings

Defeat, caucus revolt, resignation on your own terms, or retirement after a long run. Each one produces an **epilogue built from the memory log**: what you passed, who you betrayed, what lasted, what your successor repealed, and how each core character remembers you. This is the screen people will screenshot. Make it good.

## 7. Storylines and events

### 7.1 Three layers

| Layer | Target for v2.0 | What it is |
|---|---|---|
| **Storylines** | 14 | Multi-week arcs of 4–10 beats with state, branches and at least three endings |
| **Events** | 120 | Single decisions tied to the current situation |
| **Moments** | 60 | Short and human, sometimes with no choice: a letter, a funeral, a joke in the elevator |

**Quality beats count.** Forty excellent events are better than two hundred filler ones. v1 events are raw material. Rewrite the good ones to the standard below and drop the rest.

**Storyline ideas:** a rail strike · a minister's quiet leadership bid · a pipeline and the Nations along its route · a Quebec referendum · an Alberta petition · the CUSMA endgame · a procurement contract that smells wrong · a housing program that is failing slowly · a wildfire summer · a hung vote on a conscience issue · a hostage case abroad · a backbencher who might cross the floor · a leak inside the PMO · a Supreme Court ruling with a deadline.

### 7.2 Event rules

- **Triggers read the actual game.** An event names a specific riding, bill, promise or person from this playthrough whenever it can.
- **2–4 choices, all defensible.** If a smart player would always pick the same one, rewrite it.
- **At least one consequence arrives later**, and at least one person remembers.
- **Show direction, not numbers.** Before choosing, the player sees who will be pleased, who will be angry and what's uncertain. Never "+2.3 approval".
- **Doing nothing is a real option** with its own result.
- **No repeats within a mandate** unless the event is designed to recur.

### 7.3 Writing standard

Write like someone who has worked on the Hill. Specific, short, dry. People want things and talk like it.

**Bad:**
> A premier is unhappy with your government. How do you respond?
> A) Be nice (+5 relations) B) Be firm (−5 relations, +2 approval) C) Ignore

**Good:**
> **Premier Mosher, on the phone, not hiding that he's driving**
> "I stood beside you in October. I said nice things. My mother saw it. And now I read in the *paper* that the port money's going to Quebec City?"
>
> - **"The decision isn't final."** *(It is. Finance booked it Tuesday.)*
> - **Tell him the truth, and offer the naval contract early.** *Defence isn't ready to announce. Defence will be furious.*
> - **"Ian, you got your hospital."** *He'll hang up. He may also respect it.*

Rules: no filler text, no "Event 1", no exclamation marks from officials, no speeches where one line would do. PCO memos sound like PCO. Texts sound like texts. Give Quebec characters natural French where it fits, with the meaning clear from context.

### 7.4 Event format

```ts
{
  id: 'premier-port-money',
  storyline: null,
  when: (s) => broke(s, { to: 'premier.NS', topic: 'port' }),   // pure selector
  weight: 8,
  medium: 'phone',            // phone | text | memo | newspaper | inPerson | letter | qp
  speaker: 'premier.NS',
  body: '...',                // may use facts from memories: {memory.week}, {riding}
  choices: [
    {
      id: 'stall',
      label: '"The decision isn\'t final."',
      hint: 'It is. Finance booked it Tuesday.',
      effects: [ /* serializable */ ],
      remembers: [{ who: 'premier.NS', kind: 'lied', weight: -8, public: false }],
      later: [{ inWeeks: [3, 8], event: 'premier-finds-out' }],
    },
  ],
  ifIgnored: { /* same shape as a choice */ },
}
```

`when` is code and lives in the content file. **Everything stored in the game state is plain data**, so saves always work.

## 8. The world and the fictional-analogue rules

These rules are strict and carry over from v1.

- **Every person is fictional.** Real offices are filled by invented people with invented names and biographies. An analogue may mirror the office-holder's role, region, party, publicly known positions and general style.
- **Never use the real name, likeness or private details** of any living politician, journalist or private person, in the game, code, comments or test data.
- **Recognizable analogues never get scandals, crimes or personal misconduct.** That covers party leaders, premiers, foreign leaders, the Governor General, the Bank Governor, and MPs from any group small enough to identify someone. They carry `recognizable: true`, the engine refuses, and a test proves it. Scandals go only to fully generated people.
- **Institutions are real:** the Commons, Senate, Supreme Court, Bank of Canada, PBO, Auditor General, provinces, and real constitutional law.
- **Party names are real by default**, with a setting for fictional names. Outlets, companies, unions and lobby groups get invented names.
- **Riding names are invented**, with real per-province seat counts. The three territories keep their own names.
- **Political neutrality.** Each side argues with the strongest version of its real case. The game never tells the player which ideology is right.
- **No graphic content.** Tragedy is handled with restraint.

### Facts for the "Present Day" start

Checked 21 December 2026. **Verify again when you build Phase 1**, and record the source and date next to the data.

| Item | Value | Change from v1 |
|---|---|---|
| House, after the 7 December by-elections | Liberal 176, Conservative 137, Bloc 21, NDP 7, Green 1, vacant 1 (total 343) | v1 has 173 / 136 / 21 / 5 / 1 / 7 |
| Quebec | Parti Québécois government since October 2026 | v1 guessed this correctly. Remove the VERIFY note |
| British Columbia | **Conservative** government since November 2026 | v1 still has an NDP premier. Write a new analogue |
| Green Party | **New leader** since November 2026. The former leader still leads in the House | v1 has the old leader. Write a new analogue and confirm whether the leader has a seat |
| Governor General | **New appointee** since June 2026 | v1's biography mirrors the previous one. Rewrite it |
| NDP leader | Has no seat in the House | Same as v1 |
| Start date | Late January 2027, when the House returns | Confirm against the House calendar |

## 9. Starts, difficulty and modes

**Scenarios**

1. **Present Day** *(default)*. A slim majority, a trade war, a sovereigntist government in Quebec City.
2. **Hung Parliament.** Three seats short. Every vote is a negotiation.
3. **New Leader.** You won the leadership mid-mandate, and the person you beat sits in your cabinet.
4. **Opposition to Power.** You start 37 days before an election you have to win.
5. **Custom.** Governing party, PM name, pronouns and home province, seats (presets or sliders that must total 343), economy, U.S. relationship, difficulty. The Bloc runs only in Quebec's 78 ridings, so it can't form a government. Say so on screen.

**PM background.** Pick one of six (prosecutor, small-town mayor, economist, union organizer, broadcaster, career backbencher). Each opens some options and closes others.

**Difficulty** changes how much you know and how forgiving people are. It never secretly changes dice.

- **Backbencher:** clearer hints, slower grievances
- **Minister:** the intended game
- **Prime Minister:** noisier polls, longer memories, sharper rivals, one autosave and no reloading

**Empire mode** (Phase 11). v1's unrealistic sandbox stays: territories, Greenland, a Moon base, provinces in the Caribbean. It's a separate choice on the start screen, clearly labelled as fantasy, and it **never touches the realistic game's code paths or balance**. It lives in its own content pack.

## 10. Interface

### 10.1 Principles

- **Phone first.** Design at 390 × 844, one hand, thumb reach. Tablet and desktop are a bonus.
- **The week comes to you.** The main screen is a short stack of things needing attention, not a dashboard.
- **Information arrives as objects:** a newspaper front page, a PCO memo, a text thread, a whip sheet, an Order Paper. Each has its own look, so you know what you're reading at a glance.
- **One screen, one decision.** Never two competing primary buttons.
- **Two taps** to anything important.
- **Words before numbers.** Tap for the detail.
- **Everything explains itself.** Tap any term (*supply*, *Royal Recommendation*, *salience*) for a one-sentence explanation.

### 10.2 Four tabs

| Tab | What's in it |
|---|---|
| **Today** | This week's stack, the five blocks, "End week" |
| **House** | Order Paper, whip sheet, seating chart, bill drafting |
| **People** | Cabinet, caucus, staff, premiers, foreign leaders, and what they remember |
| **Country** | Polls, seat map, economy, the front pages |

Commitments, saves and settings sit behind one icon in the header. There is no fifth tab.

### 10.3 Look and feel

- **Don't reuse v1's style** (beige background, rounded white cards, all-caps grey labels). It reads as a generic dashboard.
- In Phase 1, build **three different visual directions** as static screens and let the owner choose. Starting points:
  - *Briefing binder:* tabs, stamps, typed memos, paper clips
  - *Late night at the PMO:* dark, lamplit, documents as the bright objects
  - *Front page:* bold newspaper typography, ink and one accent colour
- Party colours appear only where they mean a party. Never use colour alone to carry meaning.
- **Motion with purpose:** a vote counting up, a seat flipping, a paper landing. Under 300 ms, except for set pieces such as election night. Respect reduced-motion settings.
- **Sound:** optional, off by default, a few subtle cues.

### 10.4 Teaching

No tutorial wall. The first four weeks are a scripted opening that introduces one system at a time through real situations. Skippable. Returning players start at full speed.

## 11. Architecture

### 11.1 Stack

TypeScript (strict), Vite, React, Zustand for UI state, Zod for content and imported saves, Vitest, Playwright for phone-size checks. No backend. Static files only.

### 11.2 The one rule that matters

**The engine is a pure function.**

```ts
step(state: GameState, command: Command): { state: GameState; events: DomainEvent[] }
```

- `src/engine` never imports React, touches the DOM, reads the clock or calls `Math.random`.
- Randomness comes from a seeded generator stored in the state, with **separate streams per system**, so adding an event doesn't change the election.
- The same seed and the same commands always give the same game. Bug reports become replayable.
- Systems talk through **domain events** (`BillPassed`, `PromiseBroken`, `MinisterFired`), not by calling into each other. Memory, media and voters all listen.
- Every change to a number the player can see carries a **reason**.

### 11.3 Layout

```
README.md            this file: the design
CLAUDE.md            short working rules (section 15)
PROGRESS.md          phase checklist, decisions, known issues
docs/v1/             the old SPEC.md and PLAN.md, for reference
src/
  engine/
    core/            step, rng, calendar, effects, scheduler
    memory/          memories, commitments, the record
    parliament/  people/  voters/  media/  economy/
    federation/  world/  scandals/  courts/  elections/
    storylines/      the runner for arcs and events
    config/          every tuning number, one file per system
  content/           typed data only
    base/            people, ridings, policies, outlets, events, storylines
    empire/          separate pack, loaded on demand
  ui/
    today/  house/  people/  country/  shared/
  persistence/       autosave, slots, cloud, export and import, migrations
tools/
  bots/              idle, random, advisor, skilled, and ideology bots
  balance.ts         runs many games and prints the report in section 12
  audit-choices.ts   finds dominant choices
tests/
```

**File limits:** aim for under 300 lines, and split anything over 400. v1 has files over 1,000 lines, which are slow and error-prone to edit.

### 11.4 Saves

- Autosave after every week, plus three slots, in IndexedDB. Handle storage being unavailable.
- Cloud save through the artifact's storage. v1's `src/persistence/cloud.ts` already solves chunking and interrupted saves, so **port it**.
- Export and import as a file or pasted text.
- A `schemaVersion` with tested migrations from Phase 1 on. v1 saves are not supported.

### 11.5 Performance

- First load under 350 KB compressed. Load Empire mode and big set pieces only when needed. (v1 is a single script of about 450 KB compressed, 1.5 MB raw.)
- Ending a week takes under 100 ms on a mid-range phone.
- A 146-week headless game runs in under 2 seconds.

## 12. Balance targets and automated tests

**Difficulty is a tested feature.** Without this section, v2 will drift back into v1's problem.

### 12.1 Bots

| Bot | How it plays | Keeps power at the first election, Present Day, normal difficulty |
|---|---|---|
| **Idle** | Never acts | 0–5% |
| **Random** | Random legal choices | 5–20% |
| **Advisor** | Always follows the Chief of Staff | 30–45% |
| **Skilled** | Looks ahead using only information a player could see | 65–85% |

Keeping power means still being PM after the election, by majority or minority. Skilled should beat Advisor by **at least 25 points**. That gap is the proof that thinking pays off.

### 12.2 Fairness

Run **left, centre and right** versions of the skilled bot. Their success rates should be **within 12 points** of each other, and each should win with a visibly different coalition.

### 12.3 Choice audit

`npm run audit` takes each event, puts it in many different game states, tries every choice, and plays forward 26 weeks. It flags:

- **Dominant choices:** one option comes out best on nearly everything in more than 70% of states
- **Dead choices:** one option is almost never best on anything
- **Fake choices:** two options lead to nearly the same place

Flagged events get rewritten, not re-tuned by a point or two.

### 12.4 Always-on checks

- No crashes, NaN, out-of-range values or stuck bills over 500 weeks and 20 seeds
- The same seed and commands give an identical final state
- Save, load and continue matches never having saved
- Every event can fire, and every choice resolves
- `recognizable` people never receive scandals
- Party seats plus vacancies always total 343
- A blocklist test for real names in content

### 12.5 The human test

Bots can't tell you if it's fun. After each phase, the owner plays 20 minutes and answers three questions, recorded in `PROGRESS.md`:

1. Which decision made you stop and think?
2. What did you skip reading?
3. Did you want to play one more week?

If the answer to 1 is "none", the next phase waits.

## 13. What to keep from v1

Rewrite the engine and the interface. **Don't throw away the research and content.**

| From v1 | Do this |
|---|---|
| `data/ridings.json` (343 ridings, regional baselines) | Keep |
| Name pools and the real-name blocklist | Keep, and update the blocklist |
| Calendar logic, sitting weeks, fixed dates | Port, keep the tests |
| Procedure and "Realism notes" in `PLAN.md` | Keep as reference in `docs/v1` |
| Policy measures (70) | Keep the facts, rewrite the text, add who wins and loses |
| Events (191) | Use as a source. Rewrite the best, drop the rest |
| Cloud saves | Port |
| Hex map and seating chart logic | Port the layout maths, restyle |
| Vote and swing maths | Rebuild to 6.3. Use v1 as a comparison |
| Advisor, autopilot, scorecard | Drop |
| All screens and CSS | Drop |
| Empire mode content | Park until Phase 11 |

## 14. Build phases

Each phase is sized for one or two sessions and ends with something playable. **Order matters:** prove the week is fun before building breadth.

### Phase 0: Set up
- [x] Tag the current code `v1-final` and push the tag
- [ ] Create branch `v2`. Move `SPEC.md` and `PLAN.md` to `docs/v1/`
- [x] Write the new `CLAUDE.md` from section 15, and `PROGRESS.md`
- [ ] Move v1 source to `legacy/`, outside the build. Fresh project skeleton, continuous integration, deploy
- [x] Publish to a **new** artifact so v1 stays playable

**Done when:** a blank v2 page opens on the owner's phone and v1 still works at its old link.

### Phase 1: Ten Weeks *(the most important phase)*
A small, complete, *good* game: ten scripted-but-reactive weeks ending in a confidence vote.
- [x] Three visual directions as static screens (built). Night was chosen
- [x] `step()`, seeded random streams, calendar, autosave
- [x] Memory, commitments and the record (section 5), working for real
- [x] The five blocks, with more requests than time
- [x] 12 fully written characters: 4 staff, 4 ministers, 2 backbenchers, 1 premier, the opposition leader
- [x] One bill, one whip sheet, one Question Period duel, one storyline (the rail strike), about 12 events
- [x] At least four different endings to the final vote

**Done when:** two playthroughs go differently for reasons the owner can explain, and the answer to "one more week?" is yes. **Do not start Phase 2 until then.**

### Phase 2: The open-ended engine and bots
- [x] Seasons, agendas, folded quiet weeks, capital
- [x] Full 343-seat House and generated MPs, premiers
- [ ] Generated senators (for now the Senate speaks through one written senator)
- [x] Storyline runner with state and branching
- [x] All bots, `npm run balance`, `npm run audit`

### Phase 3: Parliament
- [x] Full bill path, drafting, House hours, committees, the Senate, supply, confidence
- [x] Minority deals, opposition days, private members' bills, prorogation
- [x] Two storylines (the ferry papers, votes at sixteen)

### Phase 4: People
- [x] Cabinet building, shuffles, delegation, factions, rivals with plans, floor-crossing
- [x] Four advisors with bias, skill and a track record
- [x] Two storylines (the long lunch, the far side of the aisle)

### Phase 5: Voters
- [ ] Blocs, ridings, goodwill and grievance decay, moving issue ownership, turnout
- [ ] Pollsters, projection, map, plus a simple election at the end
- [ ] **First full balance pass against section 12**

### Phase 6: Media
- [ ] Front pages, story life cycle, reporters, press conferences, full Question Period with a season plan for the opposition

### Phase 7: Money
- [ ] Economy, Bank of Canada, budget set piece, PBO
- [ ] Two storylines

### Phase 8: Country and world
- [ ] Premiers, stakeholders, Indigenous relations, both referendum tracks
- [ ] U.S. relations, trade negotiation, partners, summits
- [ ] Four storylines

### Phase 9: Trouble
- [ ] Scandals, watchdogs, courts, references, section 33
- [ ] Three storylines

### Phase 10: Elections and starts
- [ ] Campaign, debates, election night, minority negotiation, epilogues
- [ ] All five scenarios, PM backgrounds, difficulty levels
- [ ] **Second full balance pass**

### Phase 11: Empire mode
- [ ] Port as a separate content pack. Confirm the realistic game's balance report is unchanged

### Phase 12: Finish
- [ ] Scripted opening, glossary, accessibility, sound, performance
- [ ] Content up to the targets in 7.1, and a full read-through for quality
- [ ] **Final balance pass and choice audit**

### Later, only if wanted
- Playing on as Leader of the Opposition after a defeat
- French interface
- Optional AI-written questions and headlines with the player's own API key. Off by default, wording only, never outcomes, and the game must be complete without it

## 15. Rules for Claude Code

*Copy this section into `CLAUDE.md`.*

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

## 16. Prompts to paste

**First session**

```
Read README.md fully. This is a ground-up remake. Do Phase 0 now.
Then give me a short plan for Phase 1 and wait for my OK.
```

**Start of every later session**

```
Read CLAUDE.md, README.md and PROGRESS.md, and check git log.
Tell me where we are in 3 lines, then plan the next unchecked phase and wait for my OK.
```

**After playing a build**

```
I played 20 minutes. Decision that made me think: ___. What I skipped: ___.
One more week, yes or no: ___. Fix the biggest problem before moving on.
```

**When it feels too easy or too hard**

```
Run npm run balance and npm run audit. Compare with README section 12.
Explain in plain words what's off, then propose the smallest fix.
```

**When the writing feels flat**

```
Reread README section 7.3. Pick the 10 weakest events, show me 2 rewritten, and wait for my OK before doing the rest.
```
