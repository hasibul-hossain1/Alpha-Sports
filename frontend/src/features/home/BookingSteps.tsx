"use client";

import { useRef } from "react";
import { stripes } from "@/components/Pitch";
import { useGetPaymentInfoQuery } from "@/features/payment/paymentApi";
import { gsap, useGSAP } from "@/lib/gsap";
import { formatMoney } from "@/lib/money";
import { Football } from "./Football";

// A ball rolls along the touchline while the visitor scrolls. Each number lights up when the ball reaches it.
// The touchline lies across the page on a computer and runs down it on a phone.
export function BookingSteps() {
  const track = useRef<HTMLDivElement>(null);
  const { data: info } = useGetPaymentInfoQuery();
  const advance = info ? formatMoney(info.advanceAmount) : "the advance";
  const steps = [
    { title: "Pick a time", text: "Choose a day up to a week ahead. Green means the field is free." },
    {
      title: "Pay the advance",
      text: `Pay ${advance} online by card or mobile banking. Your time is held for 10 minutes while you do.`,
    },
    { title: "Play", text: "Bring your team, pay the rest in cash at the turf, and kick off." },
  ];

  useGSAP(
    () => {
      const roll = (axis: "x" | "y") => {
        const line = track.current!;
        const ball = line.querySelector<HTMLElement>("[data-ball]")!;
        const getDistance = () =>
          axis === "x" ? line.offsetWidth - ball.offsetWidth : line.offsetHeight - ball.offsetHeight;
        // A ball that rolls without slipping turns once for every circumference it covers.
        const getTurn = () => (getDistance() / (Math.PI * ball.offsetWidth)) * 360;

        const rolling = gsap.timeline({
          defaults: { ease: "none" },
          scrollTrigger: { trigger: line, start: "top 70%", end: "bottom 65%", scrub: true, invalidateOnRefresh: true },
        });
        rolling
          .fromTo(ball, { [axis]: 0 }, { [axis]: getDistance, duration: 1 }, 0)
          // Without "force3D" the browser draws the ball anew at every angle, so its lines stay sharp.
          .fromTo("[data-ball] svg", { rotation: 0 }, { rotation: getTurn, duration: 1, force3D: false }, 0);

        for (const number of gsap.utils.toArray<HTMLElement>("[data-number]")) {
          const step = number.closest("li")!;
          const reachedAt = (axis === "x" ? step.offsetLeft : step.offsetTop) / getDistance();
          rolling.from(number, { color: "rgba(243, 246, 238, 0.6)", duration: 0.04 }, reachedAt);
        }
      };

      const media = gsap.matchMedia(track);
      media.add("(min-width: 48rem) and (prefers-reduced-motion: no-preference)", () => roll("x"));
      media.add("(max-width: 47.99rem) and (prefers-reduced-motion: no-preference)", () => roll("y"));
    },
    { scope: track },
  );

  return (
    <section style={stripes} className="overflow-hidden bg-turf text-chalk [--ball:3.5rem] md:[--ball:4.5rem]">
      <div className="mx-auto flex w-full max-w-6xl flex-col gap-12 px-5 py-16 sm:px-8 md:gap-16 md:py-24">
        <h2 className="text-3xl sm:text-4xl">How to book</h2>
        <div ref={track} className="relative">
          <span
            aria-hidden="true"
            className="absolute bg-chalk/85 max-md:top-0 max-md:-bottom-24 max-md:left-[calc(var(--ball)/2-2px)] max-md:w-1 md:-inset-x-[50vw] md:top-[calc(var(--ball)/2-2px)] md:h-1"
          />
          <ol className="grid gap-14 md:grid-cols-3 md:gap-12">
            {steps.map(({ title, text }, index) => (
              <li
                key={title}
                className="relative flex flex-col gap-2 before:absolute before:bg-chalk/85 max-md:pl-24 max-md:before:top-9 max-md:before:left-[calc(var(--ball)/2)] max-md:before:h-1 max-md:before:w-9 md:pt-36 md:before:top-[calc(var(--ball)/2)] md:before:left-[calc(var(--ball)/2-2px)] md:before:h-18 md:before:w-1"
              >
                <span data-number className="font-stencil text-7xl leading-none font-extrabold text-lit md:text-8xl">
                  {index + 1}
                </span>
                <h3 className="text-xl sm:text-2xl">{title}</h3>
                <p className="max-w-xs">{text}</p>
              </li>
            ))}
          </ol>
          <span data-ball aria-hidden="true" className="absolute top-0 left-0 size-(--ball)">
            <span className="absolute inset-x-1 -bottom-1.5 h-3 rounded-full bg-black/40 blur-xs" />
            <Football className="relative size-full" />
          </span>
        </div>
      </div>
    </section>
  );
}
