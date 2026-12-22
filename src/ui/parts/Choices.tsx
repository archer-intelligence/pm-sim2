import { allowed } from '../../engine/core/step';
import type { Choice } from '../../engine/types';
import { useGame } from '../store';

export function Choices({ list, pick }: { list: Choice[]; pick: (id: string) => void }) {
  const s = useGame();
  return (
    <div className="say">
      {list.filter((c) => !c.when || c.when(s)).map((c) => (
        <button key={c.id} type="button" disabled={!allowed(s, c)} onClick={() => pick(c.id)}>
          <b>{c.label}</b>
          <span>{c.hint}</span>
          {c.gamble && <small>Could go either way</small>}
          {c.capital && <small>{allowed(s, c) ? `Costs ${c.capital} of your ${s.capital} political capital` : `Needs ${c.capital} political capital. You have ${s.capital}.`}</small>}
        </button>
      ))}
    </div>
  );
}
