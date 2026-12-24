import { PlayerShape } from "../field/Player";
import { spread } from "../spread";

const count = (length: number) => Array.from({ length }, (_, index) => index);

// The hall stands in the middle, at 720. The city and the sky go on far to both sides for wide screens.
const city = count(42).map((index) => ({
  x: -900 + index * 78,
  width: 56 + spread(index, Math.E) * 50,
  height: 130 + spread(index, Math.SQRT2) * 220,
}));
const stars = count(150).map((index) => ({
  x: -900 + spread(index, Math.SQRT2) * 3240,
  y: spread(index, Math.E) * 330,
  size: 0.8 + spread(index, Math.PI) * 1.4,
}));
const trees = [[214, 44], [262, 32], [1176, 38], [1228, 48], [20, 36], [1420, 34], [-190, 46], [1650, 44], [-420, 34], [1860, 38]];
const lamps = [470, 595, 720, 845, 970];
// The bands of the grass run towards a point behind the far wall.
const bands = [-5, -3, -1, 1, 3].map((band) => {
  const [near, far] = [82, 39];
  return `M${720 + band * near} 520L${720 + band * far} 446H${720 + (band + 1) * far}L${720 + (band + 1) * near} 520z`;
});
const game = [
  { x: 548, y: 452, size: 0.5, team: "red" },
  { x: 640, y: 434, size: 0.4, team: "blue" },
  { x: 770, y: 450, size: 0.5, team: "red" },
  { x: 868, y: 436, size: 0.42, team: "blue" },
] as const;

const glow = { opacity: "var(--night)" };

// The turf from outside. The day passes over it, but behind the open front it is always bright.
// "isPlaying" puts players on the field, for a time that is taken.
export function Hall({ isPlaying }: { isPlaying: boolean }) {
  return (
    <svg viewBox="330 0 780 640" preserveAspectRatio="xMidYMax meet" aria-hidden="true" className="absolute inset-0 size-full overflow-visible">
      <defs>
        <radialGradient id="day-light">
          <stop stopColor="#fff1cf" stopOpacity="0.95" />
          <stop offset="0.3" stopColor="#ffe9b8" stopOpacity="0.35" />
          <stop offset="1" stopColor="#ffe9b8" stopOpacity="0" />
        </radialGradient>
        <radialGradient id="day-red">
          <stop stopColor="var(--spray-red)" stopOpacity="0.85" />
          <stop offset="1" stopColor="var(--spray-red)" stopOpacity="0" />
        </radialGradient>
        <radialGradient id="day-blue">
          <stop stopColor="var(--spray-blue)" stopOpacity="0.9" />
          <stop offset="1" stopColor="var(--spray-blue)" stopOpacity="0" />
        </radialGradient>
        <linearGradient id="day-spill" x2="0" y2="1">
          <stop stopColor="#fff1cf" stopOpacity="0.55" />
          <stop offset="1" stopColor="#fff1cf" stopOpacity="0" />
        </linearGradient>
        <pattern id="day-windows" width="26" height="30" patternUnits="userSpaceOnUse">
          <path d="M5 7h7v10H5zM18 7h5v10h-5z" fill="#ffd98a" />
        </pattern>
        <pattern id="day-bricks" width="24" height="12" patternUnits="userSpaceOnUse">
          <path d="M0 0H24M0 6H24M6 0V6M18 6V12" stroke="#000" strokeOpacity="0.22" />
        </pattern>
        <pattern id="day-roof" width="14" height="10" patternUnits="userSpaceOnUse">
          <path d="M0 0V10" stroke="#000" strokeOpacity="0.28" strokeWidth="3" />
        </pattern>
      </defs>

      <g style={glow} fill="#fff">
        {stars.map(({ x, y, size }) => (
          <circle key={x} cx={x} cy={y} r={size} />
        ))}
      </g>
      <g style={{ transform: "var(--sun)" }}>
        <circle r="170" fill="url(#day-light)" opacity="0.75" />
        <circle r="38" fill="#fff3cf" />
      </g>
      <g style={{ transform: "var(--moon)" }}>
        <circle r="110" fill="url(#day-light)" opacity="0.3" />
        <circle r="27" fill="#f3f1e4" />
        <path d="M-8-14a5 5 0 1 0 1 0zM10 4a7 7 0 1 0 1 0zM-10 12a3 3 0 1 0 1 0z" fill="#d6d3c2" />
      </g>
      <g style={{ transform: "var(--clouds)", opacity: "calc(0.85 - var(--night) * 0.75)" }} fill="#fff">
        <path d="M150 150a34 34 0 0 1 60-22a44 44 0 0 1 78 14a28 28 0 0 1 12 54H156a24 24 0 0 1-6-46z" />
        <path d="M1010 96a26 26 0 0 1 46-16a34 34 0 0 1 60 10a22 22 0 0 1 10 42H1016a18 18 0 0 1-6-36z" opacity="0.8" />
        <path d="M-330 130a34 34 0 0 1 60-22a44 44 0 0 1 78 14a28 28 0 0 1 12 54H-324a24 24 0 0 1-6-46zM1560 170a34 34 0 0 1 60-22a44 44 0 0 1 78 14a28 28 0 0 1 12 54H1566a24 24 0 0 1-6-46z" opacity="0.8" />
        <path d="M620 190a18 18 0 0 1 32-12a24 24 0 0 1 42 8a15 15 0 0 1 6 29H624a12 12 0 0 1-4-25z" opacity="0.7" />
      </g>

      {city.map(({ x, width, height }) => (
        <g key={x}>
          <path d={`M${x} 520V${520 - height}H${x + width}V520zM${x + 10} ${520 - height}v-16h20v16z`} fill="var(--city)" />
          <rect x={x + 6} y={530 - height} width={width - 12} height={height - 20} fill="url(#day-windows)" style={{ opacity: "calc(var(--night) * 0.55)" }} />
        </g>
      ))}

      <path d="M320 336H1120V520H320z" fill="#4a3c38" />
      <path d="M320 336H1120V520H320z" fill="url(#day-bricks)" />
      <path d="M296 340 720 214 1144 340z" fill="#5d4d47" />
      <path d="M296 340 720 214 1144 340z" fill="url(#day-roof)" />
      <path d="M286 344 720 212 1154 344" fill="none" stroke="#2f2624" strokeWidth="10" strokeLinejoin="round" />
      <text x="720" y="332" textAnchor="middle" className="fill-chalk font-stencil text-[62px] font-extrabold tracking-wide uppercase">
        Alpha Sports
      </text>

      <path d="M392 366H1048V520H392z" fill="#1f1817" />
      <ellipse cx="500" cy="420" rx="150" ry="62" fill="url(#day-red)" />
      <ellipse cx="940" cy="416" rx="160" ry="62" fill="url(#day-blue)" />
      <path d="M392 446H1048V520H392z" fill="#4f8a2b" />
      <path d={bands.join("")} fill="#000" opacity="0.16" />
      <g fill="none" stroke="var(--chalk)" strokeWidth="2.5">
        <path d="M426 452H1014M392 511H1048M720 452V511M426 452 392 474M1014 452 1048 474" />
        <ellipse cx="720" cy="479" rx="58" ry="13" />
        <path d="M428 496V462L446 449V476M1012 496V462L994 449V476" strokeWidth="4" />
      </g>
      {isPlaying &&
        game.map(({ x, y, size, team }) => (
          <g key={x} transform={`translate(${x} ${y})`}>
            <g className="jog running" style={{ animationDelay: `${-x / 200}s` }}>
              <g transform={`scale(${size})`}>
                <PlayerShape team={team} />
              </g>
            </g>
          </g>
        ))}
      {lamps.map((x) => (
        <g key={x}>
          <circle cx={x} cy="378" r="66" fill="url(#day-light)" opacity="0.6" />
          <rect x={x - 17} y="372" width="34" height="9" rx="2" fill="#fff6dc" />
        </g>
      ))}
      <path d="M392 366H1048V520H392z" fill="none" stroke="#2f2624" strokeWidth="8" />

      <path d="M-1600 520H3040V640H-1600z" className="fill-wall" />
      <path d="M392 520H1048L1230 640H210z" fill="url(#day-spill)" style={{ opacity: "calc(0.2 + var(--night) * 0.8)" }} />
      {trees.map(([x, size]) => (
        <g key={x}>
          <path d={`M${x} 524v-${size * 1.6}`} stroke="#3b2c22" strokeWidth="7" />
          <circle cx={x} cy={524 - size * 2.1} r={size} fill="color-mix(in oklab, #4c7a2c, #0d1512 calc(var(--night) * 88%))" />
        </g>
      ))}
    </svg>
  );
}
