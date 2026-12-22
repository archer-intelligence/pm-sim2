// The realistic game: the engine with the base content plugged in.
import { base } from './content/base';
import { withTerm } from './content/term';
import { newGame as create, newMandate } from './engine/core/newGame';
import { step as run } from './engine/core/step';
import type { Command, DomainEvent, GameState } from './engine/types';

export const content = withTerm(base);
export type Start = 'winter' | 'april' | 'hung';
export const newGame = (seed: string, start: Start = 'winter'): GameState => (start === 'winter' ? create(seed, content) : newMandate(seed, content, start === 'hung'));
export const step = (s: GameState, command: Command): { state: GameState; events: DomainEvent[] } => run(s, command, content);
