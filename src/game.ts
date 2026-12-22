// The realistic game: the engine with the base content plugged in.
import { base } from './content/base';
import { newGame as create } from './engine/core/newGame';
import { step as run } from './engine/core/step';
import type { Command, DomainEvent, GameState } from './engine/types';

export const content = base;
export const newGame = (seed: string): GameState => create(seed, base);
export const step = (s: GameState, command: Command): { state: GameState; events: DomainEvent[] } => run(s, command, base);
