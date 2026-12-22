import { useState } from 'react';
import { allowed, dealDone } from '../../engine/core/step';
import { textOf } from '../../engine/core/effects';
import { ndpVote, whipSheet, type Standing } from '../../engine/parliament/house';
import { nextSlots } from '../../engine/storylines/week';
import type { GameState, Mp } from '../../engine/types';
import { knownMemories } from '../../engine/memory/memory';
import { content } from '../../game';
import { ago, cx, nameOf, plural, T, quoted } from '../parts/bits';
import { Lamps } from '../parts/Lamps';
import { MenuButton } from '../parts/MenuButton';
import { useGame, useUi } from '../store';

const WORD: Record<Standing | 'home', string> = { solid: 'Solid', leaning: 'Leaning yes', wobbling: 'Wobbling', lost: 'Lost', home: 'Staying home' };
const ORDER = ['wobbling', 'leaning', 'lost', 'home', 'solid'];

export function House() {
  const s = useGame();
  const w = whipSheet(s, content);
  const rows = [...w.rows].sort((a, b) => ORDER.indexOf(a.standing) - ORDER.indexOf(b.standing));
  const [open, setOpen] = useState<string | null>(rows[0]?.mp.id ?? null);
  return (
    <main className="page chamber">
      <header><h1>The Transit Homes Act<span>Final vote Thursday, March 25. <T t="thirdReading">Third reading</T></span></h1><MenuButton /></header>
      <div className="big"><b>{w.solid}</b><span>solid.<br /><T t="need">You need {w.need}.</T></span></div>
      <Lamps sheet={w} />
      <p className="key">
        <span><i className="k solid" />Solid {w.solid}</span><span><i className="k leaning" />Leaning {w.leaning}</span><span><i className="k wobbling" />Wobbling {w.wobbling}</span><span><i className="k lost" />Lost {w.lost}</span>
      </p>
      {w.restless > 0 && <p className="warn">{plural(w.restless, 'quiet backbencher')} from close ridings {w.restless === 1 ? 'has' : 'have'} read the polls and stopped returning Odile’s calls. They come back if your numbers do.</p>}
      <p className="quiet">This is <T t="solid">Odile’s best guess</T>. A day on the phones makes it a better one. The closer the vote gets, the louder their ridings are, so anyone you leave alone slips a little each week.</p>

      <section className="mps">{rows.map((r) => <MpRow key={r.mp.id} s={s} mp={r.mp} standing={r.standing} open={open === r.mp.id} toggle={() => setOpen(open === r.mp.id ? null : r.mp.id)} />)}</section>

      <section className="bill">
        <h2>The bill, as it stands</h2>
        <ul>{billLines(s).map((l) => <li key={l}>{l}</li>)}</ul>
        <p className="quiet"><T t="confidence">What’s a confidence vote?</T> <T t="density">What’s the density rule?</T> <T t="tie">What if it’s a tie?</T></p>
      </section>
    </main>
  );
}

function billLines(s: GameState): string[] {
  const f = s.flags;
  return [
    f.pulled ? 'You’ve pulled it. There won’t be a vote.' : f.confidence ? 'It’s a confidence vote. Lose it, and the government falls.' : 'It’s a free vote now. Lose it, and the government survives. You might not.',
    f.density === 'towns' ? 'Towns under 30,000 don’t have to follow the density rule.' : f.density === 'low' ? 'Four storeys near transit, not six.' : 'Six storeys near transit, in every town that takes the money.',
    f.published ? 'The full costing is out: $18.7 billion over ten years.' : f.costing === 'owned' ? 'You’ve said it costs $19 billion. Nobody has seen the pages.' : 'You’ve said $9.4 billion. A leaked memo says $19 billion.',
    f.rentCap ? `The rent cap is in, so the NDP will ${ndpVote(s) === 'yes' ? 'vote yes' : 'stay in their seats'}.` : f.ndp ? 'You’ve promised the NDP a rent cap. It isn’t in the text yet, so they aren’t on the sheet.' : 'The other parties are voting no.',
  ];
}

function MpRow({ s, mp, standing, open, toggle }: { s: GameState; mp: Mp; standing: Standing | 'home'; open: boolean; toggle: () => void }) {
  const act = useUi((u) => u.act);
  const out = s.flags[`out.${mp.id}`] === true;
  const deals = out || standing === 'home' ? [] : mp.deals.filter((d) => !dealDone(s, mp.id, d.id) && (!d.when || d.when(s)));
  const m = knownMemories(s, mp.id)[0];
  return (
    <div className={cx('mp', open && 'on')}>
      <button type="button" aria-expanded={open} onClick={toggle}><i className={cx('k', standing === 'home' ? 'lost' : standing)} /><span><b>{nameOf(mp.id)}</b><small>{mp.riding}. {out ? 'Sitting as an independent' : WORD[standing]}</small></span></button>
      {open && (
        <div className="more">
          <p>{out ? 'Left your side of the House. Voting no.' : textOf(mp.reason, s)}</p>
          {m && <p className="recall"><b>Remembers {ago(s, m.week)}:</b> “{quoted(m.note)}”</p>}
          {deals.map((d) => {
            const room = !d.block || nextSlots(s, 1) !== null;
            const poor = !allowed(s, d);
            return (
              <button key={d.id} type="button" disabled={!room || poor} onClick={() => act({ type: 'deal', mp: mp.id, deal: d.id })}>
                <b>{d.label}</b><span>{d.hint}</span>
                {(d.capital || !room) && <small>{!room ? 'No days left this week' : poor ? `Needs ${d.capital} political capital. You have ${s.capital}.` : `Costs ${d.capital} of your ${s.capital} political capital`}</small>}
              </button>
            );
          })}
          {deals.length === 0 && !out && <p className="quiet">Nothing left to offer. It’s down to how you treat {mp.id === 'carol' || mp.id === 'lucille' || mp.id === 'simone' ? 'her' : 'him'}.</p>}
        </div>
      )}
    </div>
  );
}
