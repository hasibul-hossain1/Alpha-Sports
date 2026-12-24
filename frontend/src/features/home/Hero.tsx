"use client";

import Image from "next/image";
import { useRef } from "react";
import { gsap, ScrollTrigger, useGSAP } from "@/lib/gsap";

// The photo is three times as wide as it is tall, and at least 57rem wide.
const photo = { src: "/turf.jpg", sizes: "max(100vw, 57rem)" };

// Where the floodlights hang in the photo, in percent of its size. The far ones come on first.
const lamps = [
  { left: "46.6%", top: "42.8%", width: "14%" },
  { left: "62.3%", top: "41.7%", width: "14%" },
  { left: "81.9%", top: "40.5%", width: "14%" },
  { left: "31.6%", top: "23.5%", width: "26%" },
  { left: "88.2%", top: "17%", width: "26%" },
];

// In seconds: from one lamp to the next, and until a lamp has reached its full light.
const lampGap = 0.6;
const lampGlow = 1;

// The page opens in the dark. The floodlights come on one after another, and then the headline is painted on the grass.
// This happens again each time the visitor comes back to this section.
// The "opening" classes set the dark start. Without scripts or with reduced motion, everything is lit from the start.
export function Hero() {
  const hero = useRef<HTMLElement>(null);

  useGSAP(
    () => {
      gsap.matchMedia(hero).add("(prefers-reduced-motion: no-preference) and (scripting: enabled)", () => {
        const opening = gsap.timeline({ delay: 0.2 });
        lamps.forEach((_, index) => {
          const at = index * lampGap;
          const darkness = 0.75 * (1 - (index + 1) / lamps.length);
          opening
            .to(`[data-lamp="${index}"]`, { opacity: 1, duration: lampGlow, ease: "power1.inOut" }, at)
            .to("[data-night]", { opacity: darkness, duration: lampGlow, ease: "power1.inOut" }, at);
        });
        opening
          .to("[data-lamp]", { opacity: 0.5, duration: 1 })
          .to("h1", { clipPath: "inset(-10% 0% -10% 0%)", duration: 1.1, ease: "power1.inOut" }, "<-0.3");

        // The lights go off while nobody can see them. They come on again when the section fills 40% of the screen.
        ScrollTrigger.create({ trigger: hero.current, end: "bottom top", onLeave: () => opening.pause(0) });
        ScrollTrigger.create({ trigger: hero.current, end: "bottom 40%", onEnterBack: () => opening.play() });
      });
    },
    { scope: hero },
  );

  return (
    <section ref={hero} className="relative isolate overflow-hidden bg-wall text-chalk">
      {/* Phones show the right side of the photo, with the ball. */}
      <div className="relative h-[max(19rem,33.34vw)]">
        <div className="absolute inset-y-0 right-0 aspect-[3/1]">
          <Image
            {...photo}
            alt="The indoor turf under floodlights, with a goal, a football, and two players painted on the wall"
            fill
            preload
            fetchPriority="high"
          />
          {/* The ball once more, above the enlarged grass, which would otherwise cover its lower part. */}
          <Image
            {...photo}
            alt=""
            fill
            loading="eager"
            className="z-1 [mask-image:radial-gradient(9%_26.7%_at_84.9%_73.3%,black_80%,transparent)]"
          />
          {lamps.map((lamp, index) => (
            <span
              key={index}
              data-lamp={index}
              aria-hidden="true"
              style={lamp}
              className="absolute z-20 aspect-square -translate-1/2 rounded-full bg-[radial-gradient(closest-side,rgb(255_244_214/0.95),rgb(255_236_190/0.35)_22%,rgb(255_236_190/0.1)_52%,transparent)] opacity-50 mix-blend-screen opening:opacity-0"
            />
          ))}
        </div>
      </div>
      {/* The same photo again, cut to its grass and enlarged, so that the field goes on towards the visitor. */}
      <div
        aria-hidden="true"
        className="relative -mt-[max(4rem,5vw)] h-60 md:h-[max(11rem,17vw)] overflow-hidden [mask-image:linear-gradient(transparent,black_max(4rem,5vw))]"
      >
        <div className="absolute bottom-0 left-0 aspect-[3/1] h-[520%] -translate-x-[28%]">
          <Image {...photo} alt="" fill loading="eager" />
        </div>
      </div>
      <div className="absolute inset-x-0 bottom-0 flex justify-center pb-[max(1.5rem,2.4vw)] [perspective-origin:50%_-20%] [perspective:max(30rem,62vw)]">
        <h1 className="origin-bottom rotate-x-48 text-center font-stencil text-[28vw]/[0.86] font-extrabold tracking-[0.01em] text-chalk/90 uppercase md:text-[15.5vw]/[0.8] opening:[clip-path:inset(-10%_100%_-10%_0%)]">
          Book <br className="md:hidden" />
          the turf
        </h1>
      </div>
      <div aria-hidden="true" data-night className="absolute inset-0 z-10 bg-[#0b0908] opacity-0 opening:opacity-90" />
    </section>
  );
}
