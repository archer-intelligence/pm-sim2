import type { Sheet } from '../../engine/parliament/house';

/** Every seat on your side of the House, as a lit or unlit desk lamp. */
export function Lamps({ sheet }: { sheet: Sheet }) {
  const own = sheet.solid - sheet.ndp;
  const kinds = [
    ...Array<string>(own).fill('solid'), ...Array<string>(sheet.leaning).fill('leaning'), ...Array<string>(sheet.wobbling).fill('wobbling'),
    ...Array<string>(sheet.restless).fill('wobbling'), ...Array<string>(sheet.lost + sheet.home).fill('lost'),
  ];
  return (
    <svg className="lamps" viewBox="0 0 354 58" role="img" aria-label={`${kinds.length} government desks: ${own} solid, ${sheet.leaning} leaning, ${sheet.wobbling} wobbling, ${sheet.lost} lost`}>
      {kinds.map((k, i) => <rect key={i} className={k} x={Math.floor(i / 5) * 10 + 3} y={(i % 5) * 11 + 3} width="7" height="8" rx="1.5" />)}
    </svg>
  );
}
