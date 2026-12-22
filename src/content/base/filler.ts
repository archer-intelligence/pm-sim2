import { plot } from '../../engine/storylines/arcs';
import type { Filler } from '../../engine/types';
import { is, num, onStrike } from './build';

/** Ordinary news, for the space around the big story. */
export const filler: Filler[] = [
  { outlet: 'standard', lead: true, when: (s) => s.week === 10 && !is(s, 'pulled'), text: 'Homes bill goes to final vote Thursday', deck: 'The government says it has the numbers. The government’s own whip says she has a pencil.' },
  { outlet: 'prairie', lead: true, when: (s) => s.week === 9, text: 'MPs head home to hear about it', deck: 'The House is empty for a week. The riding offices aren’t.' },
  { outlet: 'standard', lead: true, when: (s) => s.week === 7, text: 'Four weeks out, and nobody will say how they’re voting', deck: 'The Standard asked nine Liberal MPs. Two said no comment, six said “soon”, and one hid.' },
  { outlet: 'prairie', when: (s) => s.week <= 3, text: 'Rail crews say they’re “past tired”', deck: 'The union wants to talk about rest. The railway wants to talk about pay.' },
  { outlet: 'standard', when: (s) => s.week <= 2, text: 'House returns Monday with one bill on everyone’s mind', deck: 'The Transit Homes Act faces a final vote before Easter, and the government has staked itself on it.' },
  { outlet: 'fleuve', when: (s) => !is(s, 'density', 'towns'), text: '« Six étages, monsieur ? »', deck: 'In the small towns of the Lower St. Lawrence, the homes bill has a nickname, and it isn’t polite.' },
  { outlet: 'standard', when: (s) => plot(s) >= 3, text: 'Who’s dining with whom', deck: 'Three Liberal MPs were seen at the same table twice this month. The Finance Minister was at the head of it.' },
  { outlet: 'harbour', when: (s) => !is(s, 'mosherBacks'), text: 'Mosher: “I’m a patient man”', deck: 'The Premier looked at his watch while he said it.' },
  { outlet: 'prairie', when: onStrike, text: 'Elevators full from Swift Current to Brandon', deck: 'Farmers are storing grain in a curling rink. League night has been moved.' },
  { outlet: 'standard', when: () => true, text: 'Average rent hits another record', deck: 'A one-bedroom now costs more than a car payment, a phone and a dog, combined.' },
  { outlet: 'fleuve', when: () => true, text: 'Québec dit « pas sans nous »', deck: 'The provincial government says any homes money should come with no strings, or with its own.' },
  { outlet: 'standard', when: (s) => s.week >= 6, text: 'Stroud’s party orders new lawn signs', deck: 'A spokesperson says it’s routine. The printer says it’s four hundred thousand.' },
  { outlet: 'prairie', when: (s) => s.week >= 4, text: 'Canal closes early for the season', deck: 'Eleven days of skating this winter. In Winnipeg they’d like it known that theirs is still open.' },
  { outlet: 'standard', when: (s) => num(s, 'qpSkips') >= 2, text: 'Where’s the Prime Minister?', deck: 'An empty chair on Wednesdays now has its own account, with 90,000 followers.' },
  { outlet: 'harbour', when: (s) => s.week >= 8, text: 'Lobster prices up, spirits mixed', deck: 'Nobody in Shelburne asked for a federal election, says everybody in Shelburne.' },
];

export const outlets: Record<string, string> = {
  standard: 'The Canadian Standard',
  fleuve: 'Le Fleuve',
  prairie: 'The Prairie Ledger',
  harbour: 'The Harbour Light',
};
