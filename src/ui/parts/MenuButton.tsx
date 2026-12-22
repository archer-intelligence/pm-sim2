import { useGame, useUi } from '../store';
import { plural } from './bits';

/** The one header button: promises, capital, saves and help. */
export function MenuButton() {
  const s = useGame();
  const open = useUi((u) => u.open);
  const due = s.commitments.filter((p) => p.status === 'open' && p.due <= s.week + 1).length;
  const all = s.commitments.filter((p) => p.status === 'open').length;
  return <button type="button" className="due" onClick={() => open({ kind: 'menu' })}>{due > 0 ? `${plural(due, 'promise')} due` : plural(all, 'promise')}</button>;
}
