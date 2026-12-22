// Who joins the story once the first winter is over. Everyone is invented. Holders of offices that few
// people hold are `recognizable`, and never get scandal or misconduct (README 8).
import type { FactionId, Id, NamedSeat, Person, Portfolio, TermContent, Traits } from '../../engine/types';

const minister = (id: Id, name: string, role: string, base: number, about: string, want: string, o: Partial<Person> = {}): Person => ({ id, name, role, group: 'ministers', core: false, base, about, want, ...o });
const outside = (id: Id, name: string, role: string, base: number, about: string, want: string): Person => ({ id, name, role, group: 'outside', core: false, recognizable: true, base, about, want });

export const newPeople: Person[] = [
  minister('winifred', 'Winifred Osei-Laing', 'Minister of Health', 3, 'Family doctor from Winnipeg. Still sees patients on the second Friday of the month, and doesn’t move it for you.', 'One licence for every doctor and nurse in the country.'),
  minister('raymond', 'Raymond Kwan-Fairley', 'Minister of International Trade', 1, 'Sold auto parts to Ohio for twenty years. Knows which congressmen have a plant in their district, and who runs it.', 'A trade deal with his initials on it.'),
  minister('bronagh', 'Bronagh Tullis', 'Minister of Energy', 2, 'Petroleum engineer from Edmonton with a thesis on carbon. Both sides think she’s a spy for the other one.', 'To build one large thing before she dies.'),
  minister('etienne', 'Étienne Marchessault', 'Minister of Justice', 0, 'Crown prosecutor from Laval. Never lost his temper in court, and has been saving it.', 'The Supreme Court. Not to argue in front of it. To sit on it.'),
  minister('harleen', 'Harleen Sekhon', 'Minister of Immigration', 1, 'Thirty-eight, from Surrey. Best communicator in the cabinet. The cabinet has noticed, and so has she.', 'Finance next. Then the one after that.'),
  minister('lionel', 'Lionel Strand', 'Minister of Foreign Affairs', 5, 'Seventy-one. Has been to every state funeral since 1994. Falls asleep on planes and nowhere else.', 'To leave at the top, and to be asked not to.'),
  minister('marguerite', 'Marguerite Laroque', 'Minister of Crown–Indigenous Relations', 2, 'Métis lawyer from Prince Albert. Spent fifteen years across the table from the job she now has.', 'For Ottawa to show up before the decision, not after.', { recognizable: true }),
  minister('desmond', 'Desmond Pike', 'Government House Leader', 6, 'From Bonavista. Has the Standing Orders by heart and does voices for them.', 'A House that works. He’d settle for one that sits.'),
  { id: 'rowan', name: 'Rowan Achebe-Lund', role: 'Policy Director', group: 'staff', core: false, base: 2, about: 'Took over Anjali’s office and hasn’t taken down her whiteboard.', want: 'To find out what the whiteboard means.' },
  { id: 'pat', name: 'Pat Doucette', role: 'Chief of Staff', group: 'staff', core: false, base: 2, about: 'Ran Bernie’s phones for six years. Knows every number and who lies.', want: 'To hear “fine” said in that voice.' },
  outside('desrosiers', 'Luc-Olivier Desrosiers-Paquin', 'Bloc Québécois House Leader', -2, 'Polite, funny and immovable. Has never voted for anything he couldn’t explain in Rimouski.', 'Quebec’s share, with no strings, in writing.'),
  outside('renshaw', 'Philippa Renshaw', 'The Green MP', 1, 'A caucus of one. Reads every bill to the end, and will tell you what’s on page 212.', 'One amendment that survives.'),
  outside('archambault', 'Simon Archambault', 'Premier of Quebec', -4, 'Won last October on a promise to hold a referendum. Has a date in mind and won’t say it.', 'For Ottawa to say no to something, loudly.'),
  outside('delaney', 'Frank Delaney', 'Premier of Ontario', -1, 'Answers his own phone. Calls everybody “folks”, including you, when you’re alone.', 'A tunnel. Don’t ask where.'),
  outside('kessler', 'Rhonda Kessler', 'Premier of Alberta', -5, 'Quick, prepared, and always half a step from the microphone. Enjoys you more than she lets on.', 'A pipeline, or a fight about a pipeline.'),
  outside('thorburn', 'Neil Thorburn', 'Premier of British Columbia', -3, 'Conservative, new since November. Says he didn’t expect to win, and governs like a man who did.', 'Faster permits and fewer federal letters.'),
  outside('spence', 'Jordan Spence', 'Premier of Manitoba', 1, 'A New Democrat everyone likes, which other premiers find suspicious.', 'Nurses.'),
  outside('holtby', 'Brent Holtby', 'Premier of Saskatchewan', -3, 'A farmer’s son with a long list of federal rules and a pen.', 'To be left alone, with funding.'),
  outside('comeau', 'Anne-Marie Comeau', 'Premier of New Brunswick', 2, 'Runs two languages, three hospitals’ worth of shortage and one tight budget, cheerfully.', 'Family doctors, in either language.'),
  outside('pardy', 'Wade Pardy', 'Premier of Newfoundland and Labrador', 0, 'Used to be a mayor. Still asks how your roads are.', 'His hospital open and the lights cheaper.'),
  outside('maclure', 'Colin MacLure', 'Premier of Prince Edward Island', 1, 'Runs a province the size of a school board, and knows most of it by name.', 'Houses. And for you to stop saying “tiny”.'),
  outside('qammaniq', 'Joanasie Qammaniq', 'Premier of Nunavut', 1, 'Speaks softly and last. The room has learned to wait.', 'Four hundred homes, before the ones they have fall down.'),
  { id: 'class', name: 'Mr. Oduya’s Grade 11 class', role: 'Red Deer, Alberta', group: 'outside', core: false, base: 0, about: 'Twenty-six people, none of whom can vote.', want: 'A straight answer.' },
  { id: 'senator', name: 'Senator Agathe Thibodeau-Wynn', role: 'Government Representative in the Senate', group: 'outside', core: false, base: 2, about: 'Carries your bills into a chamber that doesn’t work for you. Reminds you of that, kindly.', want: 'Bills that arrive finished.' },
];

const t = (skill: number, loyalty: number, ambition: number, wing: Traits['wing'], woman: boolean, french: boolean, region: Traits['region']): Traits => ({ skill, loyalty, ambition, wing, woman, french, region });
export const traits: Record<Id, Traits> = {
  odile: t(0.85, 0.85, 0.2, 'centre', true, true, 'ON'), farida: t(0.75, 0.6, 0.3, 'left', true, false, 'ON'), julian: t(0.85, 0.25, 0.97, 'right', false, true, 'ON'), solange: t(0.7, 0.75, 0.35, 'left', true, true, 'QC'),
  winifred: t(0.8, 0.6, 0.25, 'left', true, false, 'MBSK'), raymond: t(0.7, 0.55, 0.55, 'right', false, false, 'ON'), bronagh: t(0.75, 0.55, 0.5, 'centre', true, false, 'AB'), etienne: t(0.8, 0.5, 0.65, 'centre', false, true, 'QC'),
  harleen: t(0.6, 0.4, 0.92, 'left', true, false, 'BC'), lionel: t(0.85, 0.8, 0.08, 'centre', false, true, 'BC'), marguerite: t(0.85, 0.55, 0.3, 'left', true, true, 'MBSK'), desmond: t(0.85, 0.9, 0.12, 'centre', false, false, 'ATL'),
  carol: t(0.8, 0.45, 0.2, 'centre', true, false, 'ON'), devon: t(0.7, 0.5, 0.85, 'left', false, false, 'BC'), lucille: t(0.55, 0.5, 0.3, 'centre', true, true, 'QC'), grant: t(0.85, 0.3, 0.3, 'right', false, false, 'AB'),
  marc: t(0.7, 0.5, 0.3, 'centre', false, true, 'QC'), wes: t(0.45, 0.25, 0.2, 'right', false, false, 'MBSK'), hugh: t(0.5, 0.5, 0.4, 'centre', false, false, 'ATL'), simone: t(0.75, 0.4, 0.8, 'left', true, false, 'ON'), brent: t(0.55, 0.45, 0.45, 'right', false, false, 'BC'),
};

export const cabinet: Record<Portfolio, Id> = { finance: 'julian', housing: 'solange', health: 'winifred', trade: 'raymond', energy: 'bronagh', justice: 'etienne', immigration: 'harleen', labour: 'farida', foreign: 'lionel', indigenous: 'marguerite', house: 'desmond', whip: 'odile' };

const seat = (id: Id, riding: string, province: string, party: NamedSeat['party'], margin: number, kind?: NamedSeat['kind']): NamedSeat => ({ id, riding, province, party, margin, ...(kind ? { kind } : {}) });
export const seats: NamedSeat[] = [
  seat('carol', 'Marten Lake–Kinross', 'ON', 'LPC', 1, 'rural'), seat('devon', 'Port Renfield', 'BC', 'LPC', 8, 'suburban'), seat('lucille', 'Baie-des-Vents', 'QC', 'LPC', 4, 'rural'), seat('grant', 'Foothills North', 'AB', 'LPC', 2, 'urban'),
  seat('marc', 'Lac-des-Loups', 'QC', 'LPC', 9, 'smalltown'), seat('wes', 'Assiniboine Flats', 'MB', 'LPC', 3, 'suburban'), seat('hugh', 'South Fundy', 'NS', 'LPC', 5, 'rural'), seat('simone', 'Don Ravine', 'ON', 'LPC', 20, 'urban'), seat('brent', 'Peace Junction', 'BC', 'LPC', 2, 'smalltown'),
  seat('odile', 'Prescott–Sainte-Anne', 'ON', 'LPC', 16, 'smalltown'), seat('farida', 'Humber Flats', 'ON', 'LPC', 24, 'urban'), seat('julian', 'Rosebank', 'ON', 'LPC', 30, 'urban'), seat('solange', 'Baie-Sainte-Odile', 'QC', 'LPC', 7, 'rural'),
  seat('winifred', 'Seven Oaks–Riverbend', 'MB', 'LPC', 12, 'urban'), seat('raymond', 'Unionville North', 'ON', 'LPC', 10, 'suburban'), seat('bronagh', 'Strathcona Flats', 'AB', 'LPC', 3, 'urban'), seat('etienne', 'Laval–Rive-Nord', 'QC', 'LPC', 15, 'suburban'),
  seat('harleen', 'Newton–Bear Creek', 'BC', 'LPC', 14, 'suburban'), seat('lionel', 'Saanich Arm', 'BC', 'LPC', 11, 'suburban'), seat('marguerite', 'North Battle River', 'SK', 'LPC', 2), seat('desmond', 'Bonavista Head', 'NL', 'LPC', 9),
  seat('pm', 'Ottawa–Rideau Locks', 'ON', 'LPC', 28, 'urban'), seat('speaker', 'Chaleur', 'NB', 'LPC', 22),
  seat('stroud', 'Bow Valley', 'AB', 'CPC', 45, 'rural'), seat('oakes', 'Powell Sound', 'BC', 'NDP', 6), seat('desrosiers', 'Rimouski–Les Îlets', 'QC', 'BQ', 15), seat('renshaw', 'Gulf Passage', 'BC', 'GPC', 5),
];

export const chairs: Record<FactionId, Id> = { sunday: 'devon', ledger: 'grant', dirt: 'carol' };

/** What each of them is afraid of, and the thing they'd only tell someone they trusted. */
export const fears: TermContent['fears'] = {
  bernie: { fear: 'That she’ll miss her daughter’s wedding for a budget.', secret: 'She wrote your resignation letter the week you won. It’s in the bottom drawer. It’s kind.' },
  teo: { fear: 'A quiet phone.', secret: 'He applied to law school in the fall. He got in. He hasn’t answered.' },
  anjali: { fear: 'Being right too late.', secret: 'The density rule came from a student’s essay. She wrote to thank him. He’s a landlord now.' },
  hollis: { fear: 'A shortcut that works once.', secret: 'They’ve kept a private list of every prime minister’s best day. You’re on it.' },
  odile: { fear: 'A surprise.', secret: 'She lost a vote once, in 2011, by one. She’s never told anyone it was her own brother-in-law.' },
  farida: { fear: 'That both sides will stop picking up.', secret: 'She still has her arbitrator’s licence renewed every January. Just in case.' },
  julian: { fear: 'Being remembered as the one who came second.', secret: 'He demanded a recount of the 212 ballots. It came back 209. He never told you.' },
  solange: { fear: 'The frozen food aisle.', secret: 'She’s been asked to run for premier someday. She said she’d think about it. She has.' },
  winifred: { fear: 'Becoming an administrator.', secret: 'A hospital in Vancouver has offered her its top job. The offer’s good until Christmas.' },
  raymond: { fear: 'A plant closing while he’s in the air.', secret: 'His old company moved to Ohio the year he was elected. He signed the paper.' },
  bronagh: { fear: 'Ribbon-cuttings with nothing behind the ribbon.', secret: 'She voted for the other side, twice, in her twenties. She’d like you to hear it from her.' },
  etienne: { fear: 'Being overturned.', secret: 'He writes judgments in his spare time, for cases that never happened. Some are excellent.' },
  harleen: { fear: 'Turning forty in the same job.', secret: 'She has a team. It meets on Tuesdays. It has a logo.' },
  lionel: { fear: 'A room where nobody recognizes him.', secret: 'He doesn’t hear well on the left side any more. He seats people accordingly.' },
  marguerite: { fear: 'Being the reason her own people stop talking to Ottawa.', secret: 'She has a letter of resignation dated and unsigned. It has nothing in it about you.' },
  desmond: { fear: 'An empty chamber.', secret: 'He could have been Speaker. He let it go because you asked for a House Leader who was funny.' },
  carol: { fear: 'Being handled.', secret: 'The notebook has a page for herself, too. It’s the hardest one.' },
  devon: { fear: 'Peaking.', secret: 'He practises losing speeches. He says it takes the edge off.' },
};

/** What a minister does without being asked. */
export const habits: TermContent['habits'] = {
  julian: { good: 'Julian Prowse talked the bond people down on a Sunday and only mentioned it twice.', bad: 'Julian Prowse gave a speech called “After the Easy Part”. Nobody had cleared it.' },
  solange: { good: 'Solange Ferland got four mayors to sign the same page.', bad: 'Solange Ferland told a radio host in Rimouski she was “waiting to be asked”.' },
  winifred: { good: 'Winifred Osei-Laing found two hundred nurses the paperwork had lost.', bad: 'Winifred Osei-Laing told a room full of doctors that the Prime Minister’s Office “doesn’t return pages”.' },
  raymond: { good: 'Raymond Kwan-Fairley had dinner in Dayton, and a border inspection quietly went away.', bad: 'Raymond Kwan-Fairley announced a trade mission nobody in your office had heard of.' },
  bronagh: { good: 'Bronagh Tullis got two companies and a First Nation to agree on a map.', bad: 'Bronagh Tullis said on a panel that Ottawa “studies things to death”, and then looked at the camera.' },
  etienne: { good: 'Étienne Marchessault settled a lawsuit that had been running since before he could vote.', bad: 'Étienne Marchessault was asked if he had confidence in the agenda. He asked which one.' },
  harleen: { good: 'Harleen Sekhon cleared nine thousand files and let the department have the credit.', bad: 'Harleen Sekhon did a magazine cover. The word “next” is on it.' },
  farida: { good: 'Farida Osman stopped a port strike before anybody knew there was one.', bad: 'Farida Osman skipped a cabinet dinner. She had a prior engagement with a sandwich.' },
  lionel: { good: 'Lionel Strand fell asleep on a plane beside the right ambassador.', bad: 'Lionel Strand told a reporter, off the record, that he’s “seen better winters”. It got on the record.' },
  marguerite: { good: 'Marguerite Laroque drove six hours to a meeting nobody from Ottawa had ever driven to.', bad: 'Marguerite Laroque cancelled a joint announcement. The other side of the table agreed with her.' },
  desmond: { good: 'Desmond Pike got all five parties to agree on a lunch hour.', bad: 'Desmond Pike has stopped doing the voices.' },
  odile: { good: 'Odile Kerr talked someone out of a speech. She won’t say who.', bad: 'Odile Kerr is counting twice, and not telling you the first number.' },
  carol: { good: 'Carol Haldane ran a department meeting in nineteen minutes.', bad: 'Carol Haldane has started a new page in the notebook.' },
  devon: { good: 'Devon Achterberg finished a report early and bound it.', bad: 'Devon Achterberg had coffee with a columnist. Just coffee.' },
  grant: { good: 'Grant Wexler found forty million dollars in an annex.', bad: 'Grant Wexler asked, in writing, for the annex.' },
  simone: { good: 'Simone Okpara filled a hall in Scarborough on a Tuesday.', bad: 'Simone Okpara’s assistant says she’s “between calls”. She’s been between calls since Monday.' },
};

export const premiers: Id[] = ['mosher', 'archambault', 'delaney', 'kessler', 'thorburn', 'spence', 'holtby', 'comeau', 'pardy', 'maclure', 'qammaniq'];
