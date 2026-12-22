import { inParty, partyOf } from '../../engine/people/roster';
import type { BillSheet } from '../../engine/parliament/division';
import type { GameState, PartyId } from '../../engine/types';
import { content } from '../../game';

export const PARTY: Record<PartyId, string> = { LPC: 'Liberal', CPC: 'Conservative', BQ: 'Bloc', NDP: 'New Democrat', GPC: 'Green', IND: 'Independent', VAC: 'Empty' };
/** The party as a group: "the Bloc", not "the Blocs". */
export const THE: Record<PartyId, string> = { LPC: 'the Liberals', CPC: 'the Conservatives', BQ: 'the Bloc', NDP: 'the New Democrats', GPC: 'the Greens', IND: 'the independents', VAC: 'nobody' };
export const The = (p: PartyId): string => THE[p].charAt(0).toUpperCase() + THE[p].slice(1);
const ACROSS: PartyId[] = ['CPC', 'BQ', 'NDP', 'GPC', 'IND', 'VAC'];
const ROWS = 5;

/** All 343 desks: yours along the bottom, theirs across the aisle. With a bill, the lit ones are voting for it. */
export function Chamber({ s, sheet }: { s: GameState; sheet?: BillSheet }) {
  const own = inParty(s, content, 'LPC').length;
  const mine = sheet ? [...fill('solid', own - sheet.leaning - sheet.wobbling - sheet.lost), ...fill('leaning', sheet.leaning), ...fill('wobbling', sheet.wobbling), ...fill('lost', sheet.lost)] : fill('LPC', own);
  const theirs = ACROSS.flatMap((p) => {
    const stance = sheet?.parties.find((q) => q.party === p)?.stance;
    return fill(sheet ? (stance === 'yes' ? 'solid' : `${p} dim${stance === 'abstain' ? ' away' : ''}`) : p, inParty(s, content, p).length);
  });
  const cols = Math.ceil(Math.max(mine.length, theirs.length) / ROWS);
  const step = 356 / cols;
  const desk = (k: string, i: number, y: number): React.ReactNode => <rect key={`${y}-${i}`} className={k} x={Math.floor(i / ROWS) * step + 1} y={y + (i % ROWS) * 10.5} width={step - 2.6} height="7.6" rx="1.4" />;
  const said = sheet ? `${sheet.solid + sheet.yes} desks lit for yes, ${sheet.need} needed` : `${own} of your desks facing ${theirs.length} of theirs`;
  return <svg className="chamber-map" viewBox="0 0 356 122" role="img" aria-label={said}>{theirs.map((k, i) => desk(k, i, 1))}<path d="M0 60.5h356" />{mine.map((k, i) => desk(k, i, 67))}</svg>;
}
const fill = (k: string, n: number): string[] => Array<string>(Math.max(0, n)).fill(k);

export function PartyKey({ s }: { s: GameState }) {
  return <p className="key">{(['LPC', ...ACROSS] as PartyId[]).map((p) => { const n = inParty(s, content, p).length; return n > 0 && <span key={p}><i className={`k p ${p}`} />{PARTY[p]} {n}</span>; })}</p>;
}

/** One bar split by party, always with the numbers written out. */
export function SeatBar({ seats }: { seats: Partial<Record<PartyId, number>> }) {
  const all = (Object.entries(seats) as [PartyId, number][]).filter(([, n]) => n > 0).sort((a, b) => order(a[0]) - order(b[0]));
  return (
    <div className="seatbar"><div aria-hidden="true">{all.map(([p, n]) => <i key={p} className={`p ${p}`} style={{ flexGrow: n }} />)}</div>
      <small>{all.map(([p, n]) => `${PARTY[p]} ${n}`).join(', ')}</small></div>
  );
}
const order = (p: PartyId): number => (['LPC', 'NDP', 'GPC', 'IND', 'VAC', 'BQ', 'CPC'] as PartyId[]).indexOf(p);

export const seatsByRegion = (s: GameState, region: string): Partial<Record<PartyId, number>> => {
  const out: Partial<Record<PartyId, number>> = {};
  for (const p of ['LPC', ...ACROSS] as PartyId[]) for (const m of inParty(s, content, p)) if (m.region === region) out[partyOf(s, m)] = (out[partyOf(s, m)] ?? 0) + 1;
  return out;
};
