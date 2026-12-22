const BARS = Array.from({ length: 52 }, (_, i) => 6 + Math.abs(Math.sin(i * 1.7) * 17 + Math.sin(i * 0.6) * 12));

/** The other end of a phone line. */
export function Wave() {
  return <svg className="wave" viewBox="0 0 358 48" aria-hidden="true">{BARS.map((h, i) => <rect key={i} x={i * 6.9 + 1} y={24 - h / 2} width="3.4" height={h} rx="1.7" style={{ animationDelay: `${(i % 9) * 0.11}s` }} />)}</svg>;
}
