"use client";

import { X } from "lucide-react";
import Link from "next/link";
import { useRef, useState } from "react";
import { Button } from "@/components/ui/button";
import { gsap, useGSAP } from "@/lib/gsap";
import { cn } from "@/lib/utils";
import { Football, FootballShape } from "../Football";
import { hips, lookAt, playShot, setUp, swayKeeper } from "./animation";
import { Keeper } from "./Keeper";
import { netSides, weave } from "./net";
import { ballSpot, defend, getColumn, goalMouth, judge, type Point, type Result, strike } from "./rules";

const shotsPerRound = 5;

const words: Record<Result, { shout: string; label: string }> = {
  goal: { shout: "Goal!", label: "Goal" },
  saved: { shout: "Saved!", label: "Saved" },
  post: { shout: "The post!", label: "Off the post" },
  missed: { shout: "Wide!", label: "Missed" },
};

const places = ["Top left", "Top middle", "Top right", "Low left", "Low middle", "Low right"];

const width = goalMouth.right - goalMouth.left;
const height = goalMouth.ground - goalMouth.top;

function getVerdict(goals: number): string {
  if (goals === shotsPerRound) return "The keeper wants a rematch.";
  return goals >= 3 ? "Now do that with your team." : "The keeper won this one. Try the corners.";
}

// Five penalties. The visitor picks a spot in the goal, and the keeper guesses where the ball will go.
export function PenaltyGame() {
  const game = useRef<HTMLElement>(null);
  const goal = useRef<HTMLDivElement>(null);
  const target = useRef<SVGGElement>(null);
  const columns = useRef<number[]>([]);
  const [results, setResults] = useState<Result[]>([]);
  const [isFlying, setIsFlying] = useState(false);

  const last = results.at(-1);
  const goals = results.filter((result) => result === "goal").length;
  const isOver = results.length === shotsPerRound && !isFlying;

  useGSAP(
    () => {
      setUp(game.current!);
      gsap.matchMedia().add("(prefers-reduced-motion: no-preference)", () => swayKeeper(game.current!));
    },
    { scope: game },
  );

  const shoot = (aim: Point) => {
    if (isFlying || isOver) return;
    const ball = strike(aim);
    const hands = defend(ball, columns.current);
    const result = judge(ball, hands);
    columns.current.push(getColumn(ball));
    setIsFlying(true);
    playShot(game.current!, {
      ball,
      hands,
      result,
      onArrive: () => setResults((earlier) => [...earlier, result]),
      onReady: () => setIsFlying(false),
    });
  };

  // The place in the goal under the mouse or the finger.
  const locate = (event: React.MouseEvent): Point => {
    const box = goal.current!.getBoundingClientRect();
    return {
      x: goalMouth.left + ((event.clientX - box.left) / box.width) * width,
      y: goalMouth.top + ((event.clientY - box.top) / box.height) * height,
    };
  };

  const moveTarget = (event: React.PointerEvent) => {
    const { x, y } = locate(event);
    gsap.set(target.current, { x, y, opacity: isFlying || isOver ? 0 : 1 });
    lookAt(game.current!, { x, y });
  };
  const hideTarget = () => gsap.set(target.current, { opacity: 0 });

  const press = (event: React.MouseEvent, place: number) => {
    // A key press has no position, so it aims at the middle of the place.
    const isKey = event.detail === 0;
    const middle = {
      x: goalMouth.left + (((place % 3) + 0.5) * width) / 3,
      y: goalMouth.top + ((Math.floor(place / 3) + 0.5) * height) / 2,
    };
    hideTarget();
    shoot(isKey ? middle : locate(event));
  };

  const startAgain = () => {
    columns.current = [];
    setResults([]);
    goal.current?.querySelector("button")?.focus({ preventScroll: true });
  };

  return (
    <section
      ref={game}
      data-penalty
      data-state={isFlying ? "flying" : isOver ? "over" : "aiming"}
      className="overflow-hidden bg-[#14100f] text-chalk"
    >
      <div className="mx-auto flex w-full max-w-6xl flex-wrap items-end justify-between gap-x-10 gap-y-6 px-5 pt-16 pb-8 sm:px-8 md:pt-24">
        <div className="flex flex-col gap-2">
          <h2 className="text-3xl sm:text-4xl">Take a penalty</h2>
          <p className="max-w-md text-lg text-chalk/80">
            You have five shots. Press the spot in the goal you want to hit. The keeper remembers your favourite side.
          </p>
        </div>
        <ol aria-label="Your shots" className="flex gap-2">
          {Array.from({ length: shotsPerRound }, (_, index) => {
            const result = results[index];
            return (
              <li
                key={index}
                className={cn("grid size-11 place-items-center rounded-full border-2 border-chalk/30", result && "border-transparent")}
              >
                {result === "goal" && <Football className="size-11" />}
                {result && result !== "goal" && <X aria-hidden="true" className="size-7 text-[#ff8a80]" />}
                <span className="sr-only">{result ? words[result].label : "Not taken"}</span>
              </li>
            );
          })}
        </ol>
      </div>
      <p role="status" className="sr-only">
        {last && `${words[last].label}. ${goals} of ${results.length} scored.`}
        {isOver && ` ${goals} out of five. ${getVerdict(goals)}`}
      </p>

      <div className="relative h-[min(87.5vw,42rem)]">
        <Wall />
        <div className="absolute inset-x-0 top-[53.8%] bottom-0 overflow-hidden perspective-[30rem] perspective-origin-[50%_-20%] [--band:min(13vw,8.5rem)]">
          <div className="absolute top-0 -left-full h-[60rem] w-[300%] origin-top rotate-x-58 bg-[repeating-linear-gradient(90deg,rgb(0_0_0/0.22)_0_var(--band),transparent_var(--band)_calc(2*var(--band))),url(/grass.webp)] bg-size-[auto,16rem] bg-position-[50%_0]" />
          <div className="absolute inset-0 bg-[radial-gradient(60%_90%_at_50%_30%,transparent,rgb(11_9_8/0.65))]" />
        </div>
        <div data-flash className="absolute inset-0 bg-[radial-gradient(closest-side,rgb(255_244_214/0.45),transparent)] opacity-0" />

        <div className="absolute inset-y-0 left-1/2 aspect-[640/560] -translate-x-1/2">
          <svg viewBox="0 0 640 560" aria-hidden="true" className="size-full overflow-visible" fill="none">
            <g className="stroke-chalk/80" strokeWidth="4">
              <path d="M-1400 302H2040M-40 302L-130 384H770L680 302" />
            </g>
            <ellipse cx={ballSpot.x} cy="522" rx="16" ry="5" className="fill-chalk/80" />
            <path d={netSides} className="stroke-chalk/25" strokeWidth="1" />
            <path data-net d={weave()} className="stroke-chalk/50" strokeWidth="1.2" />
            <ellipse cx={hips.x} cy="303" rx="58" ry="7" fill="black" opacity="0.35" />
            <g transform={`translate(${hips.x} ${hips.y})`}>
              <g data-keeper="sway">
                <g data-keeper="body">
                  <Keeper />
                </g>
              </g>
            </g>
            <path data-frame d="M60 304V90H580V304" strokeWidth="11" strokeLinejoin="round" className="stroke-chalk" />
            <g ref={target} className="stroke-lit opacity-0" strokeWidth="3">
              <circle r="17" />
              <path d="M-26 0H-10M10 0H26M0-26V-10M0 10V26" />
            </g>
            <ellipse data-shot-shadow cx={ballSpot.x} cy="524" rx="34" ry="8" fill="black" opacity="0.45" />
            <g transform={`translate(${ballSpot.x} ${ballSpot.y})`}>
              <g data-shot-ball>
                <g transform="translate(-36 -36) scale(1.125)">
                  <FootballShape />
                </g>
              </g>
            </g>
          </svg>
          <div
            ref={goal}
            onPointerMove={moveTarget}
            onPointerLeave={hideTarget}
            className="absolute top-[16.07%] left-[9.375%] grid h-[37.5%] w-[81.25%] cursor-crosshair grid-cols-3 grid-rows-2"
          >
            {places.map((place, index) => (
              <button
                key={place}
                type="button"
                aria-label={place}
                aria-disabled={isFlying || isOver}
                onClick={(event) => press(event, index)}
                className="cursor-crosshair outline-none focus-visible:ring-4 focus-visible:ring-lit focus-visible:ring-inset"
              />
            ))}
          </div>
          <p
            data-shout
            aria-hidden="true"
            className="pointer-events-none absolute inset-x-0 top-[58%] text-center font-stencil text-[max(4.5rem,min(20vw,9rem))] leading-none font-extrabold text-lit uppercase opacity-0"
          >
            {last && words[last].shout}
          </p>
        </div>

        {isOver && (
          <div className="absolute inset-0 grid animate-in place-items-center bg-[#0b0908]/80 px-5 text-center duration-300 fade-in">
            <div className="flex flex-col items-center gap-3">
              <p className="font-stencil text-7xl leading-none font-extrabold text-lit sm:text-9xl">
                {goals}
                <span className="sr-only"> out of five</span>
                <span aria-hidden="true">/{shotsPerRound}</span>
              </p>
              <p className="max-w-xs text-lg text-balance sm:text-xl">{getVerdict(goals)}</p>
              <div className="mt-2 flex flex-wrap justify-center gap-3">
                <Button asChild size="lg" className="bg-lit text-wall hover:bg-lit/85">
                  <Link href="/book">Book a slot</Link>
                </Button>
                <Button size="lg" onClick={startAgain} className="border-chalk/50 bg-transparent text-chalk hover:bg-chalk/10">
                  Shoot again
                </Button>
              </div>
            </div>
          </div>
        )}
      </div>
    </section>
  );
}

// The painted wall behind the goal, with the lamps on top of it.
function Wall() {
  return (
    <div
      aria-hidden="true"
      className="absolute inset-x-0 top-0 h-[53.8%] bg-[#2a2321] bg-[radial-gradient(45%_110%_at_8%_70%,rgb(194_48_48/0.75),transparent),radial-gradient(45%_110%_at_92%_60%,rgb(34_113_159/0.8),transparent),repeating-linear-gradient(transparent_0_18px,rgb(0_0_0/0.25)_18px_20px)]"
    >
      <span className="absolute inset-y-0 left-0 flex w-[calc(50%-min(40vw,20rem))] items-center justify-center font-stencil text-[min(9vw,9.5rem)] font-extrabold text-chalk/85 uppercase max-md:hidden">
        Alpha
      </span>
      <span className="absolute inset-y-0 right-0 flex w-[calc(50%-min(40vw,20rem))] items-center justify-center font-stencil text-[min(9vw,9.5rem)] font-extrabold text-chalk/85 uppercase max-md:hidden">
        Sports
      </span>
      <span className="absolute inset-x-0 -top-2 flex justify-around">
        {[1, 2, 3, 4].map((lamp) => (
          <span key={lamp} className="relative h-4 w-14 rounded-xs bg-[#fff6dc] sm:h-6 sm:w-24">
            <span className="absolute top-1/2 left-1/2 size-60 -translate-1/2 rounded-full bg-[radial-gradient(closest-side,rgb(255_244_214/0.6),rgb(255_236_190/0.14)_38%,transparent)] sm:size-96" />
          </span>
        ))}
      </span>
    </div>
  );
}
