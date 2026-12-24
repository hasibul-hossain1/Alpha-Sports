"use client";

import Link from "next/link";
import { useRef, useState } from "react";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import { formatTimeRange } from "@/features/booking/slotTime";
import type { AvailableSlot } from "@/features/booking/types";
import { useNextFreeDay } from "@/features/booking/useNextFreeDay";
import { formatLongDate, formatTime, getHour } from "@/lib/date";
import { gsap, useGSAP } from "@/lib/gsap";
import { formatMoney } from "@/lib/money";
import { useNow } from "@/lib/useNow";
import { cn } from "@/lib/utils";
import { Football } from "../Football";
import { Hall } from "./Hall";
import { paintSky } from "./sky";

// The visitor pulls a ball through the day. Every stop is a real slot, with its price and whether it is free.
export function DayScene() {
  const { date, isTomorrow, slots, error } = useNextFreeDay();

  // The list of free times further up already shows the error and lets the visitor try again.
  if (error && !slots) return null;
  if (!slots) return <DaySceneSkeleton />;
  if (slots.length < 2) return null;
  return <Day key={date} date={date} dayName={isTomorrow ? "Tomorrow" : "Today"} slots={slots} />;
}

function Day({ date, dayName, slots }: { date: string; dayName: string; slots: AvailableSlot[] }) {
  const sky = useRef<HTMLDivElement>(null);
  const shownHour = useRef<number>(null);
  const now = useNow(60_000);
  const firstFree = slots.findIndex((slot) => slot.isAvailable);
  const [index, setIndex] = useState(Math.max(0, firstFree));

  const slot = slots[index];
  const hour = getHour(slot.startAt);
  // A field that is open past midnight has slots that belong to the next morning.
  const hourOfDay = hour < getHour(slots[0].startAt) ? hour + 24 : hour;
  const hasStarted = Date.parse(slot.startAt) <= now;
  const state = slot.isAvailable ? "Free" : hasStarted ? "Already started" : "Taken";
  const nextFree = slots.findIndex((other, position) => position > index && other.isAvailable);
  const suggestion = nextFree === -1 ? firstFree : nextFree;

  useGSAP(
    () => {
      const view = { hour: shownHour.current ?? hourOfDay };
      const isCalm = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
      gsap.to(view, {
        hour: hourOfDay,
        duration: isCalm || view.hour === hourOfDay ? 0 : 0.9,
        ease: "power2.out",
        onUpdate: () => {
          shownHour.current = view.hour;
          paintSky(sky.current!, view.hour);
        },
      });
    },
    { dependencies: [hourOfDay] },
  );

  const share = index / (slots.length - 1);
  // The middle of the ball is on the stop, so the line starts and ends half a ball inside.
  const place = (part: number) => `calc(var(--ball) / 2 + (100% - var(--ball)) * ${part})`;

  return (
    <section data-day className="flex flex-col">
      <Heading />
      <div
        ref={sky}
        data-sky
        className="relative h-[clamp(20rem,28vw,44rem)] overflow-hidden bg-linear-to-b from-(--sky-top) to-(--sky-bottom)"
      >
        <Hall isPlaying={!slot.isAvailable && !hasStarted} />
      </div>

      <div className="relative -mt-px bg-wall text-chalk">
        <div className="mx-auto flex w-full max-w-6xl flex-col gap-8 px-5 pb-14 sm:px-8 md:gap-4 md:pb-12">
          <div className="relative -mt-7 h-(--ball) [--ball:3.5rem]">
            <span aria-hidden="true" className="absolute inset-x-[calc(var(--ball)/2)] top-1/2 h-1 -translate-y-1/2 bg-chalk/80" />
            {slots.map(({ slotId, startAt, isAvailable }, position) => (
              <span
                key={slotId}
                aria-hidden="true"
                style={{ left: place(position / (slots.length - 1)) }}
                className="absolute top-1/2 -translate-1/2"
              >
                <span className={cn("block size-4 rounded-full border-2 border-chalk bg-wall", isAvailable && "border-lit bg-lit")} />
                {position !== index && (
                  <span className="absolute top-8 left-1/2 -translate-x-1/2 text-xs whitespace-nowrap text-chalk/75 tabular-nums max-md:hidden">
                    {formatTime(startAt)}
                  </span>
                )}
              </span>
            ))}
            <input
              type="range"
              aria-label="Time of day"
              aria-valuetext={`${formatTimeRange(slot)}, ${state.toLowerCase()}, ${formatMoney(slot.price)}`}
              min={0}
              max={slots.length - 1}
              value={index}
              onChange={(event) => setIndex(event.target.valueAsNumber)}
              className="peer absolute inset-0 size-full cursor-grab touch-pan-y appearance-none bg-transparent outline-none active:cursor-grabbing [&::-moz-range-thumb]:size-(--ball) [&::-moz-range-thumb]:border-0 [&::-moz-range-thumb]:bg-transparent [&::-webkit-slider-thumb]:size-(--ball) [&::-webkit-slider-thumb]:appearance-none"
            />
            <span
              aria-hidden="true"
              style={{ left: place(share) }}
              className="pointer-events-none absolute top-0 size-(--ball) -translate-x-1/2 rounded-full shadow-[0_6px_14px_rgb(0_0_0/0.45)] transition-[left] duration-300 ease-out peer-focus-visible:outline-3 peer-focus-visible:outline-offset-4 peer-focus-visible:outline-lit motion-reduce:transition-none"
            >
              <span style={{ rotate: `${share * 1440}deg` }} className="block size-full transition-[rotate] duration-300 ease-out motion-reduce:transition-none">
                <Football className="size-full" />
              </span>
            </span>
          </div>

          <div className="grid gap-x-12 gap-y-6 md:mt-8 md:grid-cols-[1fr_auto] md:items-end">
            <div className="flex flex-col gap-2">
              <p className="text-chalk/80">
                {dayName}, {formatLongDate(date)}
              </p>
              <p className="font-stencil text-7xl leading-[0.85] font-extrabold whitespace-nowrap tabular-nums md:text-8xl">{formatTime(slot.startAt)}</p>
              <p className="text-lg">
                to {formatTime(slot.endAt)}, {formatMoney(slot.price)} for the whole field
              </p>
            </div>
            <div className="flex flex-col items-start justify-end gap-4 md:items-end">
              <p className={cn("text-2xl font-semibold", slot.isAvailable ? "text-lit" : "text-chalk/80")}>{state}</p>
              <div className="flex flex-wrap items-center gap-x-5 gap-y-3">
                {slot.isAvailable && (
                  <Button asChild size="lg" className="bg-lit text-wall hover:bg-lit/85">
                    <Link href={`/book/${slot.slotId}?date=${date}`}>Book this time</Link>
                  </Button>
                )}
                {!slot.isAvailable && suggestion !== -1 && (
                  <Button size="lg" onClick={() => setIndex(suggestion)} className="border-chalk/50 bg-transparent text-chalk hover:bg-chalk/10">
                    Go to {formatTime(slots[suggestion].startAt)}
                  </Button>
                )}
                <Link href="/book" className="py-2 font-medium underline underline-offset-4">
                  See the whole week
                </Link>
              </div>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}

function Heading() {
  return (
    <div className="mx-auto flex w-full max-w-6xl flex-col gap-2 px-5 pt-16 pb-8 sm:px-8">
      <h2 className="text-3xl sm:text-4xl">Roll through the day</h2>
      <p className="text-lg text-pretty text-muted-foreground">
        Pull the ball along the line. When the field is empty, the time is yours to take.
      </p>
    </div>
  );
}

export function DaySceneSkeleton() {
  return (
    <div aria-hidden="true">
      <Heading />
      <Skeleton className="h-[clamp(20rem,28vw,44rem)] rounded-none" />
      <div className="h-90 bg-wall" />
    </div>
  );
}
