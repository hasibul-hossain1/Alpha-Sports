"use client";

import { useRef, useState } from "react";
import { gsap } from "@/lib/gsap";
import { cn } from "@/lib/utils";
import { Player } from "../field/Player";
import { getTeam, type Place } from "./places";

type BoardProps = {
  players: (Place & { name: string })[];
  isRunning: boolean;
  onMove: (index: number, place: Place) => void;
  onSwitch: (index: number) => void;
  "aria-describedby": string;
};

const arrows: Record<string, [x: number, y: number]> = {
  ArrowLeft: [-0.04, 0],
  ArrowRight: [0.04, 0],
  ArrowUp: [0, -0.04],
  ArrowDown: [0, 0.04],
};

const clamp = gsap.utils.clamp(0, 1);

// The field from above. A player can be dragged, moved with the arrow keys, or sent to the other team with a press.
export function Board({ players, isRunning, onMove, onSwitch, "aria-describedby": hintId }: BoardProps) {
  const field = useRef<HTMLUListElement>(null);
  const start = useRef({ x: 0, y: 0 });
  const wasDragged = useRef(false);
  const [held, setHeld] = useState<number | null>(null);
  // The player who was touched last stands in front of the others.
  const [front, setFront] = useState<number | null>(null);

  // The field lies down on a computer and stands upright on a phone, where "along" means down the screen.
  const turn = (x: number, y: number) =>
    field.current!.offsetWidth > field.current!.offsetHeight ? { along: x, across: y } : { along: y, across: x };

  const drag = (event: React.PointerEvent, index: number) => {
    if (!event.currentTarget.hasPointerCapture(event.pointerId)) return;
    // A finger never keeps perfectly still, so a few pixels are still a press.
    if (Math.hypot(event.clientX - start.current.x, event.clientY - start.current.y) > 6) wasDragged.current = true;
    if (!wasDragged.current) return;
    const box = field.current!.getBoundingClientRect();
    setHeld(index);
    onMove(index, turn(clamp((event.clientX - box.left) / box.width), clamp((event.clientY - box.top) / box.height)));
  };

  const step = (event: React.KeyboardEvent, index: number) => {
    const arrow = arrows[event.key];
    if (!arrow) return;
    event.preventDefault();
    const { along, across } = turn(...arrow);
    onMove(index, { along: clamp(players[index].along + along), across: clamp(players[index].across + across) });
  };

  const reds = players.filter((player) => getTeam(player) === "red").length;

  return (
    <div className="rounded-xl bg-wall p-2 shadow-xl shadow-wall/25 sm:p-3">
      <div className="relative isolate aspect-2/3 overflow-hidden rounded-md bg-[url(/grass.webp)] bg-size-[12rem] text-chalk [container-type:size] md:aspect-3/2">
        <Lines />
        <p role="status" className="absolute top-1/2 left-1/2 -translate-1/2 font-stencil text-4xl font-extrabold tabular-nums">
          {reds} v {players.length - reds}
        </p>
        <ul ref={field} aria-label="Players" className="absolute inset-0">
          {players.map((player, index) => {
            const team = getTeam(player);
            return (
              <li
                key={index}
                style={{ "--along": player.along, "--across": player.across } as React.CSSProperties}
                className={cn(
                  "absolute top-0 left-0 w-18 [--x:var(--across)] [--y:var(--along)] md:w-22 md:[--x:var(--along)] md:[--y:var(--across)]",
                  "translate-x-[calc(clamp(2.25rem,var(--x)*100cqw,100cqw-2.25rem)-50%)] translate-y-[calc(clamp(2.5rem,var(--y)*100cqh,100cqh-2.5rem)-50%)] md:translate-x-[calc(clamp(2.75rem,var(--x)*100cqw,100cqw-2.75rem)-50%)] md:translate-y-[calc(clamp(3rem,var(--y)*100cqh,100cqh-3rem)-50%)]",
                  held !== index && "transition-[translate] duration-700 ease-[cubic-bezier(0.3,1.2,0.5,1)] motion-reduce:transition-none",
                  front === index && "z-10",
                )}
              >
                <button
                  type="button"
                  aria-label={`${player.name}, ${team === "red" ? "Red" : "Blue"} team`}
                  aria-describedby={hintId}
                  onFocus={() => setFront(index)}
                  onPointerDown={(event) => {
                    setFront(index);
                    start.current = { x: event.clientX, y: event.clientY };
                    wasDragged.current = false;
                    event.currentTarget.setPointerCapture(event.pointerId);
                  }}
                  onPointerMove={(event) => drag(event, index)}
                  onLostPointerCapture={() => setHeld(null)}
                  onKeyDown={(event) => step(event, index)}
                  onClick={(event) => {
                    // A key press has no clicks to count. After a drag the browser may send a click as well.
                    if (event.detail === 0 || !wasDragged.current) onSwitch(index);
                  }}
                  className={cn(
                    "flex w-full touch-none animate-in flex-col items-center rounded-md outline-none duration-300 select-none zoom-in-50 focus-visible:ring-3 focus-visible:ring-lit motion-reduce:animate-none",
                    held === index ? "scale-115 cursor-grabbing" : "cursor-grab transition-[scale]",
                    isRunning && "running",
                  )}
                >
                  <span className="h-12 w-7 drop-shadow-[0_5px_3px_rgb(0_0_0/0.45)] md:h-17 md:w-10">
                    <Player team={team} />
                  </span>
                  <span className="max-w-full truncate rounded-sm bg-wall/80 px-1.5 text-xs leading-5 font-medium md:text-sm">
                    {player.name}
                  </span>
                </button>
              </li>
            );
          })}
        </ul>
      </div>
    </div>
  );
}

// The chalk lines and the stripes, drawn for a field that lies down. On a phone the drawing is turned.
function Lines() {
  const stripes = [0, 1, 2, 3, 4, 5].map((index) => `M${index * 50} 0h25v200h-25z`).join("");
  const word =
    "absolute left-1/2 -translate-1/2 font-stencil text-[6.5rem] leading-none font-extrabold text-chalk/25 uppercase md:top-1/2 lg:text-[7rem]";
  return (
    <div aria-hidden="true" className="absolute inset-0 -z-10">
      <svg
        viewBox="0 0 300 200"
        fill="none"
        strokeWidth="1.2"
        className="absolute top-1/2 left-1/2 h-[100cqw] w-[100cqh] -translate-1/2 rotate-90 stroke-chalk/75 md:size-full md:rotate-0"
      >
        <path d={stripes} fill="black" stroke="none" opacity="0.16" />
        <path d="M7 7H293V193H7zM150 7V193M7 58H42V142H7M293 58H258V142H293" />
        <circle cx="150" cy="100" r="27" />
      </svg>
      <span className={cn(word, "top-[23%] md:left-[26%]")}>Red</span>
      <span className={cn(word, "top-[77%] md:left-[74%]")}>Blue</span>
    </div>
  );
}
