const kits = { red: "var(--spray-red)", blue: "var(--spray-blue)" };

export function Player({ team }: { team: keyof typeof kits }) {
  return (
    <svg viewBox="0 0 60 100" className="size-full overflow-visible">
      <PlayerShape team={team} />
    </svg>
  );
}

// A small player seen from the front, 60 wide and 100 high. Flipping the legs over makes the next step of a run.
export function PlayerShape({ team }: { team: keyof typeof kits }) {
  const kit = kits[team];
  const skin = "#b98563";
  return (
    <g fill="none" strokeLinecap="round" strokeLinejoin="round">
      <g data-legs>
        <path d="M25 58 23 74" stroke={skin} strokeWidth="7" />
        <path d="M23 74 23 90" stroke={kit} strokeWidth="7" />
        <path d="M20 95h6" stroke="var(--wall)" strokeWidth="7" />
        <path d="M35 58 39 70" stroke={skin} strokeWidth="7" />
        <path d="M39 70 36 80" stroke={kit} strokeWidth="7" />
        <path d="M34 84h5" stroke="var(--wall)" strokeWidth="6" />
        <path d="M21 29 13 40 19 48" stroke={skin} strokeWidth="5.5" />
        <path d="M39 29 48 38 43 28" stroke={skin} strokeWidth="5.5" />
      </g>
      <path d="M23 49h14l2.5 11h-8L30 56l-1.5 4h-8z" fill="var(--chalk)" stroke="var(--chalk)" strokeWidth="2" />
      <path d="M22 26q8-4 16 0l7 8-5 5-3-3 1 14H22l1-14-3 3-5-5z" fill={kit} stroke={kit} strokeWidth="2" />
      <circle cx="30" cy="13" r="8.5" fill={skin} />
      <path d="M21.5 13a8.5 8.5 0 0 1 17 0q-3-5-8.5-5t-8.5 5z" fill="var(--wall)" stroke="var(--wall)" strokeWidth="1.5" />
    </g>
  );
}
