"use client";

import { Eraser } from "lucide-react";
import { useRef, useState } from "react";
import { Button } from "@/components/ui/button";
import { gsap, useGSAP } from "@/lib/gsap";
import { createSpray, type Point } from "./spray";

const cans = [
  { name: "Red", color: "--spray-red" },
  { name: "Blue", color: "--spray-blue" },
  { name: "Green", color: "--lit" },
  { name: "White", color: "--chalk" },
];

// What the can draws by itself: a goal, a ball, and a shot into the top corner.
const drawing = [
  { color: "--chalk", d: "M90 325V70H450V325" },
  { color: "--lit", d: "M655 318a24 24 0 1 1-48 0a24 24 0 1 1 48 0" },
  { color: "--spray-red", d: "M590 300C500 290 440 210 350 150S190 80 128 112" },
  { color: "--spray-red", d: "M172 76 126 113 178 142" },
];

// A wall that visitors can spray. A can shows how it works when the wall first comes into view.
export function SprayWall({ children }: { children: React.ReactNode }) {
  const wall = useRef<HTMLElement>(null);
  const canvas = useRef<HTMLCanvasElement>(null);
  const can = useRef<HTMLSpanElement>(null);
  const spray = useRef<ReturnType<typeof createSpray>>(null);
  const demo = useRef<gsap.core.Timeline>(null);
  const [color, setColor] = useState(cans[0].color);

  // From a point on the screen to the same point on the wall.
  const locate = (x: number, y: number): Point => {
    const box = canvas.current!.getBoundingClientRect();
    return { x: x - box.left, y: y - box.top };
  };
  const holdCan = (point: Point) => gsap.set(can.current, { ...point, opacity: 1 });
  const putCanAway = () => gsap.to(can.current, { opacity: 0, duration: 0.2 });

  useGSAP(
    () => {
      spray.current = createSpray(canvas.current!);

      gsap.matchMedia().add("(prefers-reduced-motion: no-preference)", () => {
        const timeline = gsap.timeline({ scrollTrigger: { trigger: "[data-free]", start: "center 70%", once: true } });
        gsap.utils.toArray<SVGPathElement>("[data-free] path").forEach((path, index) => {
          const hand = { at: 0 };
          const length = path.getTotalLength();
          const getPoint = () => {
            const { x, y } = path.getPointAtLength(length * hand.at).matrixTransform(path.getScreenCTM()!);
            return locate(x, y);
          };
          timeline
            .call(() => {
              setColor(drawing[index].color);
              spray.current!.press(getPoint(), drawing[index].color);
            }, undefined, "+=0.2")
            .to(hand, {
              at: 1,
              duration: length / 850,
              ease: "sine.inOut",
              onUpdate: () => {
                holdCan(getPoint());
                spray.current!.move(getPoint());
              },
            })
            .call(() => spray.current!.release());
        });
        timeline.call(putCanAway);
        demo.current = timeline;
      });

      // Next.js keeps this page while another one is open, so a can that is still spraying has to stop.
      return () => spray.current!.release();
    },
    { scope: wall },
  );

  const press = (event: React.PointerEvent) => {
    if (event.button !== 0 || (event.target as Element).closest("[data-cans]")) return;
    demo.current?.kill();
    event.currentTarget.setPointerCapture(event.pointerId);
    const point = locate(event.clientX, event.clientY);
    holdCan(point);
    spray.current!.press(point, color);
  };
  const move = (event: React.PointerEvent) => {
    const isPressed = event.currentTarget.hasPointerCapture(event.pointerId);
    if (!isPressed && (event.target as Element).closest("[data-cans]")) return putCanAway();
    if (demo.current?.isActive()) return;
    const point = locate(event.clientX, event.clientY);
    holdCan(point);
    spray.current!.move(point);
  };
  const clean = () => {
    demo.current?.kill();
    putCanAway();
    spray.current!.clean();
  };

  return (
    // A finger that moves up or down still scrolls the page. One that starts sideways paints.
    <section
      ref={wall}
      data-wall
      onPointerDown={press}
      onPointerMove={move}
      onPointerLeave={putCanAway}
      onLostPointerCapture={() => spray.current!.release()}
      className="relative isolate cursor-crosshair touch-pan-y overflow-hidden bg-wall text-chalk select-none [text-shadow:0_0_0.3em_var(--wall)]"
    >
      <canvas ref={canvas} aria-hidden="true" className="absolute inset-0 -z-10 size-full" />
      {children}
      <div className="mx-auto flex w-full max-w-6xl flex-col gap-6 px-5 pb-12 sm:px-8 md:pb-16">
        <div className="flex flex-col gap-2 border-t border-chalk/25 pt-8 md:flex-row md:items-end md:justify-between md:gap-10">
          <h2 className="shrink-0 text-3xl sm:text-4xl">Leave your mark</h2>
          <p className="max-w-md text-lg text-pretty text-sidebar-foreground">
            Press and drag to spray this wall. Stay in one place, and the paint starts to run.
          </p>
        </div>
        <svg data-free viewBox="0 0 700 360" aria-hidden="true" fill="none" className="h-72 w-full sm:h-96 md:h-[28rem]">
          {drawing.map(({ d }) => (
            <path key={d} d={d} />
          ))}
        </svg>
        <div data-cans className="flex cursor-auto flex-wrap items-end justify-between gap-x-10 gap-y-5">
          <fieldset className="flex gap-3">
            <legend className="sr-only">Paint colour</legend>
            {cans.map(({ name, color: canColor }) => (
              <label key={name} style={{ color: `var(${canColor})` }} className="relative px-2 pt-4">
                <input
                  type="radio"
                  name="paint"
                  aria-label={name}
                  checked={canColor === color}
                  onChange={() => setColor(canColor)}
                  className="peer sr-only"
                />
                <Can className="h-24 w-10 rounded-md opacity-80 outline-offset-4 outline-lit transition-transform duration-200 peer-checked:-translate-y-4 peer-checked:opacity-100 peer-focus-visible:outline-3 hover:-translate-y-2 motion-reduce:transition-none" />
              </label>
            ))}
          </fieldset>
          <Button size="lg" onClick={clean} className="border-chalk/50 bg-wall text-chalk hover:bg-sidebar-accent">
            <Eraser aria-hidden="true" />
            Clean the wall
          </Button>
        </div>
      </div>
      <span
        ref={can}
        aria-hidden="true"
        style={{ color: `var(${color})` }}
        className="pointer-events-none absolute top-0 left-0 opacity-0"
      >
        <Can className="absolute -top-3 left-3 h-24 w-10 origin-top-left -rotate-20 drop-shadow-lg" />
      </span>
    </section>
  );
}

function Can({ className }: { className: string }) {
  return (
    <svg viewBox="0 0 40 96" aria-hidden="true" className={className}>
      <path d="M15 2h10v10H15z" className="fill-chalk" />
      <path d="M12 12h16l7 13H5z" fill="#8f8a83" />
      <path d="M5 25h30v65a4 4 0 0 1-4 4H9a4 4 0 0 1-4-4z" fill="currentColor" />
      <path d="M5 25h30v5H5zM5 84h30v4H5z" fill="black" opacity="0.25" />
      <path d="M11 34v46" stroke="white" strokeWidth="3" strokeLinecap="round" opacity="0.45" />
      <circle cx="22" cy="57" r="8" fill="none" stroke="black" strokeWidth="2" opacity="0.35" />
    </svg>
  );
}
