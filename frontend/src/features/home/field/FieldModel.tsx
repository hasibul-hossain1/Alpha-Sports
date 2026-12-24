import { cn } from "@/lib/utils";
import { Football } from "../Football";
import { spread } from "../spread";
import { Player } from "./Player";

// A model of the turf, made of flat elements that CSS lays down or stands up in 3D. No 3D library is involved.
// It is measured in pixels: the floor is 1400 by 920, and the field on it is 1200 by 720. "z" points up.
const strips = Array.from({ length: 10 }, (_, index) => index * 140);

// One line around the field and across the middle. The marking machine follows it.
const outline = "M700 100H1300V820H100V100H700V820";
const markings = [
  "M700 350a110 110 0 0 1 0 220a110 110 0 0 1 0-220",
  "M100 270a190 190 0 0 1 0 380",
  "M1300 270a190 190 0 0 0 0 380",
];

const lineUp = [
  { id: "red-1", team: "red", x: 150, y: 460 },
  { id: "red-2", team: "red", x: 430, y: 240 },
  { id: "red-3", team: "red", x: 430, y: 690 },
  { id: "red-4", team: "red", x: 600, y: 600 },
  { id: "red-5", team: "red", x: 668, y: 455 },
  { id: "blue-1", team: "blue", x: 1268, y: 460 },
  { id: "blue-2", team: "blue", x: 1010, y: 280 },
  { id: "blue-3", team: "blue", x: 1010, y: 640 },
  { id: "blue-4", team: "blue", x: 850, y: 380 },
  { id: "blue-5", team: "blue", x: 860, y: 580 },
] as const;

// Paper that flies up when red scores, with fewer pieces on phones: where each piece ends, seen from the goal, and its colour.
const confetti = Array.from({ length: 48 }, (_, index) => ({
  x: spread(index, Math.SQRT2) * 420 - 330,
  y: spread(index, Math.E) * 460 - 230,
  z: spread(index, Math.PI) * 230 + 50,
  turn: spread(index, Math.LN2) * 360,
  colour: ["bg-spray-red", "bg-lit", "bg-chalk"][index % 3],
}));

export function FieldModel() {
  return (
    <>
      <div className="absolute h-[920px] w-[1400px] bg-[#1b1615] bg-[radial-gradient(closest-side,rgb(255_255_255/0.07),transparent)]" />
      {strips.map((left, index) => (
        <GrassStrip key={left} index={index} data-strip />
      ))}
      {/* The same grass in one piece. On phones it takes over when the strips are rolled out, because one picture is less work than ten. */}
      <div data-floor className="invisible absolute hidden pointer-coarse:block h-[920px] w-[1400px]">
        {strips.map((left, index) => (
          <GrassStrip key={left} index={index} />
        ))}
      </div>
      <svg viewBox="0 0 1400 920" fill="none" strokeWidth="7" className="absolute h-[920px] w-[1400px] translate-z-px stroke-chalk/90">
        <path data-line data-outline d={outline} />
        {markings.map((d) => (
          <path key={d} data-line d={d} />
        ))}
        <g data-marker className="invisible opacity-0" stroke="none">
          <rect x="-34" y="-20" width="58" height="40" rx="7" className="fill-lit" />
          <rect x="-26" y="-12" width="30" height="24" rx="4" className="fill-wall" />
          <rect x="-46" y="-28" width="16" height="12" rx="4" className="fill-wall" />
          <rect x="-46" y="16" width="16" height="12" rx="4" className="fill-wall" />
          <circle cx="34" r="10" className="fill-chalk" />
        </g>
      </svg>
      <div className="absolute top-[460px] left-[700px] size-0 translate-z-[2px] max-md:rotate-90">
        <span
          data-goal-word
          className="absolute -translate-1/2 font-stencil text-[400px] leading-[0.85] font-extrabold tracking-wide text-chalk/85 uppercase invisible opacity-0 max-md:text-[310px]"
        >
          Goal
        </span>
      </div>
      <div data-dusk className="absolute h-[920px] w-[1400px] translate-z-[3px] bg-[#0b0908] invisible opacity-0" />
      <div
        data-pools
        className="absolute h-[920px] w-[1400px] translate-z-[4px] bg-[radial-gradient(420px_300px_at_330px_300px,rgb(255_244_214/0.2),transparent),radial-gradient(420px_300px_at_1070px_300px,rgb(255_244_214/0.2),transparent),radial-gradient(620px_340px_at_700px_560px,rgb(255_244_214/0.16),transparent)]"
      />
      {strips.map((left) => (
        <div
          key={left}
          data-roll
          style={{ left }}
          className="absolute h-12 w-[140px] bg-linear-to-b from-[#10180a] via-[#6b9a3f] via-45% to-[#0d1408] invisible opacity-0"
        />
      ))}

      <Wall className="top-[-240px] left-0 w-[1400px] rotate-x-[-90deg]" lamps={5}>
        <span className="font-stencil text-[150px] leading-none font-extrabold tracking-wide text-chalk/85 uppercase">
          Alpha Sports
        </span>
      </Wall>
      <Wall className="top-[220px] -left-[460px] w-[920px] rotate-z-[-90deg] rotate-x-[-90deg]" lamps={2} />
      <Wall className="top-[220px] left-[940px] w-[920px] rotate-z-90 rotate-x-[-90deg]" lamps={2} />

      <Goal className="left-[100px]" />
      <Goal className="left-[1300px] rotate-z-180" />

      {lineUp.map(({ id, team, x, y }) => (
        <div key={id} data-player={id} style={{ left: x, top: y }} className="absolute size-0 transform-3d">
          <span className="absolute -top-3 -left-7 h-6 w-14 translate-z-[5px] bg-[radial-gradient(closest-side,rgb(0_0_0/0.55),transparent)]" />
          <span data-camera className="camera facing absolute bottom-0 -left-[29px] h-[96px] w-[58px]">
            <Player team={team} />
          </span>
        </div>
      ))}
      <div data-match-ball className="absolute top-[460px] left-[700px] size-0 transform-3d">
        <span className="absolute -top-2 -left-4 h-4 w-8 translate-z-[5px] bg-[radial-gradient(closest-side,rgb(0_0_0/0.6),transparent)]" />
        <span data-match-ball-height className="absolute size-0 transform-3d">
          <span data-camera className="camera facing absolute bottom-0 -left-[13px] size-[26px]">
            <Football className="size-full" />
          </span>
        </span>
      </div>
      <div className="absolute top-[425px] left-[1300px] size-0 transform-3d">
        {confetti.map(({ x, y, z, turn, colour }, index) => (
          <span
            key={index}
            data-confetti
            data-end={JSON.stringify({ x, y, z, rotationX: turn, rotationY: turn * 2 })}
            className={cn("invisible absolute h-3 w-2 opacity-0", colour, index >= 16 && "pointer-coarse:hidden")}
          />
        ))}
      </div>
    </>
  );
}

function GrassStrip({ index, ...props }: { index: number } & React.ComponentProps<"div">) {
  return (
    <div
      style={{
        left: strips[index],
        // Every second strip is a little darker, like the bands that a mower leaves.
        backgroundImage: `linear-gradient(rgb(0 0 0 / ${index % 2 ? 0.2 : 0}) 0 0), url(/grass.webp)`,
      }}
      className="absolute h-[920px] w-[141px] bg-size-[240px]"
      {...props}
    />
  );
}

// A painted wall. It is only drawn when its inside faces the visitor, so it never blocks the view.
function Wall({ className, lamps, children }: { className: string; lamps: number; children?: React.ReactNode }) {
  return (
    <div
      className={cn(
        "absolute flex h-[240px] origin-bottom items-center justify-center backface-hidden",
        "bg-[#2f2725] bg-[radial-gradient(360px_260px_at_14%_70%,rgb(194_48_48/0.65),transparent),radial-gradient(420px_260px_at_86%_60%,rgb(34_113_159/0.7),transparent),repeating-linear-gradient(transparent_0_16px,rgb(0_0_0/0.28)_16px_18px)]",
        className,
      )}
    >
      {children}
      <span className="absolute inset-x-0 -top-4 flex justify-around">
        {Array.from({ length: lamps }, (_, index) => (
          <span key={index} data-floodlight className="relative h-9 w-24 rounded-xs bg-[#fff6dc]">
            <span className="absolute top-1/2 left-1/2 size-[420px] pointer-coarse:size-[280px] -translate-1/2 rounded-full bg-[radial-gradient(closest-side,rgb(255_244_214/0.75),rgb(255_236_190/0.18)_35%,transparent)]" />
          </span>
        ))}
      </span>
    </div>
  );
}

const net = {
  backgroundImage:
    "repeating-linear-gradient(rgb(243 246 238 / 0.55) 0 1.5px, transparent 1.5px 11px), repeating-linear-gradient(90deg, rgb(243 246 238 / 0.55) 0 1.5px, transparent 1.5px 11px)",
};

// Drawn for the left end: the mouth stands on the goal line, and the net slopes down to the floor behind it.
function Goal({ className }: { className: string }) {
  const side = { ...net, clipPath: "polygon(0 100%, 100% 0, 100% 100%)" };
  return (
    <div className={cn("absolute top-[460px] size-0 transform-3d", className)}>
      <div className="absolute size-0 transform-3d [transform:scale3d(1,1,var(--rise,1))]">
        <span style={net} className="absolute bottom-0 -left-[90px] h-[100px] w-[180px] origin-bottom [transform:translateX(-60px)_rotateZ(90deg)_rotateX(calc(-53deg-var(--pull,0deg)))]" />
        <span style={side} className="absolute bottom-0 -left-[60px] h-[80px] w-[60px] origin-bottom [transform:translateY(90px)_rotateX(-90deg)]" />
        <span style={side} className="absolute bottom-0 -left-[60px] h-[80px] w-[60px] origin-bottom [transform:translateY(-90px)_rotateX(-90deg)]" />
        <span className="absolute bottom-0 -left-[90px] h-[80px] w-[180px] origin-bottom rotate-z-90 rotate-x-[-90deg] border-[7px] border-b-0 border-chalk" />
      </div>
    </div>
  );
}
