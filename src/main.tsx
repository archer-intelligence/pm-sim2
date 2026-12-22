import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import { parseSave } from './persistence/saves';
import { warmCloud } from './persistence/cloud';
import { App } from './ui/App';
import { useUi } from './ui/store';
import './ui/styles/base.css';
import './ui/styles/objects.css';
import './ui/styles/screens.css';
import './ui/styles/term.css';

/** The Claude viewer reloads open pages when a new build arrives; this carries the game across. */
interface Hot { snapshot(fn: () => unknown): void; ready?(fn: (data: unknown) => void): void; data?: unknown }
const hot = (globalThis as { claude?: { hot?: Hot } }).claude?.hot;

function start(data: unknown): void {
  const kept = (data as { game?: unknown } | null | undefined)?.game;
  const parsed = kept ? parseSave(kept) : null;
  void useUi.getState().boot(parsed?.ok ? parsed.state : null);
}

hot?.snapshot(() => {
  const { game, playing } = useUi.getState();
  return playing && game ? { game } : {};
});
if (hot?.ready) hot.ready(start);
else start(hot?.data);
warmCloud();

const root = document.getElementById('root');
if (!root) throw new Error('Missing #root');
createRoot(root).render(<StrictMode><App /></StrictMode>);
