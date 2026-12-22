// Storylines: arcs that run for weeks and remember which way you turned. A beat is an ordinary event, and
// its choices line up the next one. This file starts them, spaces them out, and closes them.
import { PACE } from '../config/term';
import { withStream } from '../core/rng';
import type { Content, GameState, Storyline } from '../types';

export const running = (s: GameState, c: Content): Storyline[] => c.term.stories.filter((q) => { const t = s.term?.stories[q.id]; return t !== undefined && t.end === null; });
export const storyById = (c: Content, id: string): Storyline | undefined => c.term.stories.find((q) => q.id === id);

/** Every so often, if there's room, something starts. */
export function startStories(s: GameState, c: Content): void {
  const t = s.term;
  if (!t || running(s, c).length >= PACE.storiesAtOnce) return;
  const last = Math.max(t.began - 1, ...Object.values(t.stories).map((q) => q.start));
  if (s.week - last < PACE.storyGap) return;
  const ready = c.term.stories.filter((q) => !t.stories[q.id] && q.when(s));
  if (ready.length === 0) return;
  const pick = withStream(s.rng, 'events', (r) => (r.chance(0.3) ? r.pick(ready) : null));
  if (!pick) return;
  t.stories[pick.id] = { start: s.week, end: null, ended: 0 };
  s.later.push({ event: pick.first, week: s.week });
}
