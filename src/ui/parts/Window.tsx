// The view from the office. It's the same window all along; the light, the snow and the river change.
import { monthOf } from '../../engine/core/calendar';
import { monday } from '../../engine/storylines/week';

interface Light { top: string; low: string; ink: string; snow: number }
const NIGHT: Light = { top: '#1b1638', low: '#6b4a78', ink: '#120d20', snow: 46 };
const LIGHTS: Light[] = [
  NIGHT,
  { top: '#1a1a3c', low: '#4d5488', ink: '#0f0f22', snow: 60 },
  { top: '#241a3f', low: '#7c4f77', ink: '#150e22', snow: 30 },
  { top: '#141a33', low: '#3f5478', ink: '#0c111f', snow: 80 },
  { top: '#2d2350', low: '#b0647a', ink: '#1a1228', snow: 14 },
  { top: '#1c1c3a', low: '#5b5a86', ink: '#101020', snow: 70 },
  { top: '#33305e', low: '#c47f7c', ink: '#1d1830', snow: 20 },
  { top: '#3a3f6e', low: '#d99b80', ink: '#211d36', snow: 8 },
  { top: '#4a5a8a', low: '#eab58f', ink: '#2a2742', snow: 0 },
  { top: '#54709f', low: '#f3cf9f', ink: '#312e4a', snow: 0 },
];

/** After the first winter, the light goes by the month. January first. */
const MONTHS: Light[] = [
  { top: '#1b1638', low: '#5c4676', ink: '#120d20', snow: 64 }, { top: '#1f1c42', low: '#6a5484', ink: '#131026', snow: 50 }, { top: '#33305e', low: '#b77880', ink: '#1d1830', snow: 16 },
  { top: '#3f5386', low: '#e0a98c', ink: '#262440', snow: 0 }, { top: '#4d76a8', low: '#f0cfa0', ink: '#2b3350', snow: 0 }, { top: '#5689bd', low: '#ffe0a6', ink: '#2f3c58', snow: 0 },
  { top: '#4f83bb', low: '#ffd593', ink: '#2c3854', snow: 0 }, { top: '#5a78a6', low: '#f7b77c', ink: '#2f3048', snow: 0 }, { top: '#4c5c92', low: '#e8935f', ink: '#2a2440', snow: 0 },
  { top: '#3a3d70', low: '#c9694a', ink: '#221a30', snow: 0 }, { top: '#25254a', low: '#7a5668', ink: '#17132a', snow: 8 }, { top: '#1a1737', low: '#57487c', ink: '#110e20', snow: 54 },
];

export function Window({ week }: { week: number }) {
  const l = (week > LIGHTS.length ? MONTHS[monthOf(monday(week)) - 1] : LIGHTS[week - 1]) ?? NIGHT;
  const flakes = Array.from({ length: l.snow }, (_, i) => <circle key={i} cx={(i * 83 + 17) % 390} cy={(i * 47 + 9) % 176} r={1 + (i % 3) * 0.5} />);
  return (
    <svg className="scene" viewBox="0 0 390 200" preserveAspectRatio="xMidYMax slice" aria-hidden="true">
      <defs>
        <linearGradient id="sky" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor={l.top} /><stop offset="1" stopColor={l.low} /></linearGradient>
        <linearGradient id="cone" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor="#ffd48a" stopOpacity=".7" /><stop offset="1" stopColor="#ffb866" stopOpacity=".22" /></linearGradient>
      </defs>
      <path fill="url(#sky)" d="M0 0h390v200H0z" />
      <g fill={l.ink}>
        <path d="M0 200v-38h40v-10l14-14 14 14v10h54v-9l12-16 12 16v9h18V76l5-6V56l9-34 9 34v14l5 6v86h16v-9l12-16 12 16v9h46v-10l13-14 13 14v10h96v38z" />
        <path d="M298 162V52h4v110zM262 56h92v4h-92zM300 40l-34 16h70zM344 60v26h2V60z" opacity=".85" />
      </g>
      <circle cx="178" cy="92" r="7.5" fill="#fff3cf" /><path d="M178 87v5l3.5 2" stroke={l.ink} strokeWidth="1.5" fill="none" />
      <path fill="#ffd98a" d="M16 172h5v9h-5zM30 172h5v9h-5zM84 170h5v9h-5zM100 170h5v9h-5zM142 172h5v9h-5zM212 172h5v9h-5zM236 170h5v9h-5zM250 170h5v9h-5z" />
      <g fill="#fff" opacity=".75">{flakes}</g>
      <path d="M126 0h7v200h-7zM258 0h7v200h-7zM0 0h390v7H0z" fill="#2b1c20" /><path d="M0 188h390v12H0z" fill="#3c272b" />
      <path d="M290 122l-74 78h174v-60l-28-18z" fill="url(#cone)" />
      <path d="M352 188h30v7h-30zM365 108h5v82h-5z" fill="#a98a5b" /><path d="M296 122l16-32h42l16 32z" fill="#e7d3a4" /><path d="M296 122h74v4h-74z" fill="#fff6dd" />
    </svg>
  );
}
