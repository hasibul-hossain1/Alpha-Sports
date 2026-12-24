"use client";

import Link from "next/link";
import { Suspense, useRef } from "react";
import { Button } from "@/components/ui/button";
import { useNextFreeDay } from "@/features/booking/useNextFreeDay";
import { formatTime } from "@/lib/date";
import { gsap, ScrollTrigger, useGSAP } from "@/lib/gsap";
import { Football } from "../Football";
import { createBall } from "./ball";
import { plantRow, type Push } from "./blades";

// The physics runs in steps of this length, in milliseconds, so that it is as fast on every screen.
const stepTime = 1000 / 60;

// The end of the page: grass that grows while the visitor scrolls, sways in the wind, and parts for the mouse. A ball
// lies in it, waiting for a kick.
export function GrassScene() {
  const stage = useRef<HTMLDivElement>(null);
  const button = useRef<HTMLButtonElement>(null);
  const ball = useRef<ReturnType<typeof createBall>>(null);
  const pointer = useRef<{ x: number; y: number } | null>(null);

  useGSAP(
    () => {
      const [back, front] = gsap.utils.toArray<HTMLCanvasElement>("canvas");
      const rows = [
        plantRow(back, { shades: ["#a9c653", "#6f9a3c", "#86ab4a", "#5c8a33"], spacing: 3, heights: [0.4, 0.98] }),
        plantRow(front, { shades: ["#3e6b22", "#5f9131", "#2f5419", "#4f8029"], spacing: 2.5, heights: [0.35, 0.95] }),
      ];
      const plantAll = () =>
        rows.forEach((row) => {
          row.plant();
          row.draw(1);
        });
      const size = new ResizeObserver(plantAll);
      size.observe(stage.current!);

      gsap.matchMedia().add("(prefers-reduced-motion: no-preference)", () => {
        const grass = { growth: 0 };
        const rolling = createBall(button.current!, stage.current!);
        ball.current = rolling;

        let waiting = 0;
        const frame = (seconds: number, delta: number) => {
          waiting = Math.min(waiting + delta, 5 * stepTime);
          const pushes: Push[] = [{ x: rolling.getX(), reach: rolling.radius * 1.5, strength: 0.3 }];
          if (pointer.current && pointer.current.y > 0) pushes.push({ x: pointer.current.x, reach: 130, strength: 1.1 });
          for (; waiting >= stepTime; waiting -= stepTime) {
            rolling.step();
            rows.forEach((row) => row.sway(seconds, pushes));
          }
          rows.forEach((row) => row.draw(grass.growth));
        };

        const trigger = stage.current;
        gsap.to(grass, {
          growth: 1,
          ease: "none",
          scrollTrigger: { trigger, start: "top 95%", end: "bottom bottom", scrub: 0.5 },
        });
        ScrollTrigger.create({ trigger, start: "center bottom", once: true, onEnter: rolling.rollIn });
        // Nothing is drawn while the grass is out of sight.
        ScrollTrigger.create({
          trigger,
          onToggle: ({ isActive }) => (isActive ? gsap.ticker.add(frame) : gsap.ticker.remove(frame)),
        });
        return () => gsap.ticker.remove(frame);
      });

      return () => size.disconnect();
    },
    { scope: stage },
  );

  const move = (event: React.PointerEvent) => {
    const box = stage.current!.getBoundingClientRect();
    const next = { x: event.clientX - box.left, y: event.clientY - box.top };
    const last = pointer.current ?? next;
    pointer.current = next;
    ball.current?.push(next.x, next.y, next.x - last.x, next.y - last.y);
  };

  // The ball flies away from the side that was hit. A key press has no side, so chance decides.
  const kick = (event: React.MouseEvent) => {
    const box = event.currentTarget.getBoundingClientRect();
    const hit = (event.clientX - box.left) / box.width;
    ball.current?.kick(event.detail === 0 ? gsap.utils.random([-1, 1]) : 1 - 2 * hit);
  };

  return (
    <section
      data-grass
      onPointerMove={move}
      onPointerLeave={() => {
        pointer.current = null;
      }}
      className="relative touch-pan-y overflow-hidden pt-8 md:pt-12"
    >
      <div className="relative z-10 mx-auto flex max-w-4xl flex-col items-center gap-6 px-5 text-center">
        <h2 className="text-4xl leading-[1.05] sm:text-6xl lg:text-7xl">The grass is ready when you are.</h2>
        <div className="flex min-h-22 flex-col items-center gap-4">
          <Button asChild size="lg">
            <Link href="/book">Book a slot</Link>
          </Button>
          <Suspense>
            <NextFreeTime />
          </Suspense>
        </div>
      </div>
      <div ref={stage} className="relative h-72 md:-mt-4 md:h-[26rem]">
        <canvas aria-hidden="true" className="absolute inset-0 size-full" />
        <button
          ref={button}
          type="button"
          aria-label="Kick the ball"
          onClick={kick}
          className="absolute bottom-1 left-0 size-18 rounded-full outline-offset-4 outline-ring select-none focus-visible:outline-3 motion-reduce:hidden md:size-24"
        >
          <Football className="size-full" />
        </button>
        <Football className="absolute bottom-1 left-1/4 hidden size-18 motion-reduce:block md:size-24" />
        <canvas aria-hidden="true" className="pointer-events-none absolute inset-x-0 bottom-0 h-1/4 w-full" />
      </div>
    </section>
  );
}

function NextFreeTime() {
  const { date, isTomorrow, slots } = useNextFreeDay();
  const next = slots?.find((slot) => slot.isAvailable);
  if (!next) return null;
  return (
    <Link href={`/book/${next.slotId}?date=${date}`} className="py-1 font-medium underline underline-offset-4">
      Next free time: {isTomorrow ? "tomorrow" : "today"} at {formatTime(next.startAt)}
    </Link>
  );
}
