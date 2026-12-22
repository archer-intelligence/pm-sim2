// What's on screen, and the one path by which taps become game moves.
import { create } from 'zustand';
import type { Command, GameState, Id } from '../engine/types';
import type { Term } from '../content/base/glossary';
import { newGame, step } from '../game';
import { cloudLoad, cloudMeta, cloudSave, type CloudMeta } from '../persistence/cloud';
import { listSaves, readSave, writeSave, type SaveMeta, type SlotId } from '../persistence/saves';

export type Tab = 'today' | 'house' | 'people' | 'country';
export type Sheet = { kind: 'event'; id: Id } | { kind: 'menu' } | { kind: 'person'; id: Id } | null;

interface Ui {
  ready: boolean;
  game: GameState | null;
  playing: boolean;
  tab: Tab;
  sheet: Sheet;
  term: Term | null;
  /** False once the browser has refused to store a save. */
  stored: boolean;
  saves: Partial<Record<SlotId, SaveMeta>>;
  cloud: CloudMeta | null;
  message: string;
  boot(resume: GameState | null): Promise<void>;
  start(): void;
  resume(from: SlotId | 'cloud'): Promise<void>;
  adopt(s: GameState): void;
  quit(): void;
  act(c: Command): void;
  go(tab: Tab): void;
  open(sheet: Sheet): void;
  explain(term: Term | null): void;
  save(slot: SlotId): Promise<void>;
}

const freshSeed = (): string => Array.from(crypto.getRandomValues(new Uint32Array(2)), (n) => n.toString(36)).join('');
const top = (): void => window.scrollTo(0, 0);
/** Moves after which the cloud copy is brought up to date. The device's copy is saved on every move. */
const MILESTONES: Command['type'][] = ['endWeek', 'nextWeek', 'afterVote', 'fallen'];

export const useUi = create<Ui>()((set, get) => {
  const enter = (game: GameState): void => {
    set({ game, playing: true, tab: 'today', sheet: null, term: null, message: '' });
    top();
  };
  const autosave = async (game: GameState): Promise<void> => {
    const stored = await writeSave('autosave', game);
    if (stored !== get().stored) set({ stored });
  };

  return {
    ready: false, game: null, playing: false, tab: 'today', sheet: null, term: null, stored: true, saves: {}, cloud: null, message: '',

    boot: async (resume) => {
      if (resume) {
        set({ game: resume, playing: true, ready: true });
        return;
      }
      set({ saves: await listSaves(), ready: true });
      const cloud = await cloudMeta();
      if (cloud) set({ cloud });
    },
    start: () => {
      const game = newGame(freshSeed());
      enter(game);
      void autosave(game);
    },
    resume: async (from) => {
      set({ message: 'Opening…' });
      const r = from === 'cloud' ? await cloudLoad() : await readSave(from).then((state) => (state ? { ok: true as const, state } : { ok: false as const, error: 'That save couldn’t be read.' }));
      if (!r.ok) {
        set({ message: r.error });
        return;
      }
      enter(r.state);
      void autosave(r.state);
    },
    adopt: (s) => {
      enter(s);
      void autosave(s);
    },
    quit: () => {
      set({ playing: false, sheet: null, message: '' });
      top();
      void get().boot(null);
    },
    act: (c) => {
      const before = get().game;
      if (!before) return;
      const { state } = step(before, c);
      if (state === before) return;
      const tab = c.type === 'nextWeek' ? 'today' : get().tab;
      set({ game: state, sheet: null, tab });
      top();
      void autosave(state);
      if (MILESTONES.includes(c.type)) void cloudSave(state).then(async (ok) => { if (ok) set({ cloud: await cloudMeta() }); });
    },
    go: (tab) => {
      set({ tab, sheet: null });
      top();
    },
    open: (sheet) => {
      set({ sheet });
      top();
    },
    explain: (term) => set({ term }),
    save: async (slot) => {
      const { game } = get();
      if (!game) return;
      const ok = await writeSave(slot, game);
      set({ saves: await listSaves(), message: ok ? 'Saved.' : 'This browser won’t store saves. Copy the save text instead.' });
    },
  };
});

/** The game in progress. Only used on screens that can't be reached without one. */
export function useGame(): GameState {
  const game = useUi((u) => u.game);
  if (!game) throw new Error('No game in progress');
  return game;
}
