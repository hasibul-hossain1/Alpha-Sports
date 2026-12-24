"use client";

import { MoveHorizontal } from "lucide-react";
import Link from "next/link";
import { useRef } from "react";
import { Button } from "@/components/ui/button";
import { gsap, useGSAP } from "@/lib/gsap";
import { FieldModel } from "./FieldModel";

const parts = [
  { word: "Grass", text: "A full field of it, rolled out under one roof." },
  { word: "Lines", text: "Painted white, so nobody argues about the corner." },
  { word: "Goals", text: "One at each end, with a net behind it." },
  { word: "Lights", text: "Bright from the first whistle to the last." },
  { word: "Players", text: "That part is up to you." },
];

// Where the camera is: over which point of the field, how far it leans, how far it turns, and how close it is.
type View = { x: number; y: number; lean: number; turn: number; zoom: number };
type Layout = { screenWidth: number; views: View[] };

// The field, and the pictures on it that turn back to the visitor. These values do not pass down to other elements (see
// globals.css), so a move of the camera only touches these few and stays light on a phone.
const camera = "[data-camera]";

// Reads where a piece of paper ends from the model.
const end = (key: string) => (_: number, paper: HTMLElement) => JSON.parse(paper.dataset.end!)[key];

// Computers see the field across, phones see it from one end. Each part of the story has its own view.
const wide: Layout = {
  screenWidth: 1440,
  views: [
    { x: 700, y: 480, lean: 64, turn: 0, zoom: 0.95 },
    { x: 700, y: 540, lean: 14, turn: -4, zoom: 0.68 },
    { x: 760, y: 520, lean: 62, turn: -34, zoom: 1 },
    { x: 760, y: 440, lean: 68, turn: -16, zoom: 1 },
    { x: 760, y: 440, lean: 62, turn: -8, zoom: 1.02 },
    { x: 1120, y: 470, lean: 66, turn: -42, zoom: 1.7 },
    { x: 880, y: 500, lean: 58, turn: -18, zoom: 1.08 },
  ],
};
const narrow: Layout = {
  screenWidth: 390,
  views: [
    { x: 700, y: 380, lean: 60, turn: 0, zoom: 0.62 },
    { x: 700, y: 460, lean: 10, turn: -90, zoom: 0.42 },
    { x: 860, y: 460, lean: 60, turn: -58, zoom: 0.6 },
    { x: 760, y: 380, lean: 66, turn: -24, zoom: 0.62 },
    { x: 780, y: 440, lean: 56, turn: -56, zoom: 0.68 },
    { x: 1150, y: 450, lean: 64, turn: -58, zoom: 1.05 },
    { x: 860, y: 460, lean: 48, turn: -74, zoom: 0.56 },
  ],
};

// The field is put together while the visitor scrolls: grass, lines, goals, lights, and then a first attack.
// The section is six screens high, and the picture stays on the screen while they pass.
export function FieldScene() {
  const scene = useRef<HTMLElement>(null);

  useGSAP(
    () => {
      const media = gsap.matchMedia(scene);
      media.add("(min-width: 48rem) and (prefers-reduced-motion: no-preference)", () => play(wide));
      media.add("(max-width: 47.99rem) and (prefers-reduced-motion: no-preference)", () => play(narrow));

      function play({ screenWidth, views }: Layout) {
        // The views are made for one screen size. Other sizes come closer or step back.
        const fit = gsap.utils.clamp(0.5, 1.6, Math.min(window.innerWidth / screenWidth, window.innerHeight / 800));
        const look = (index: number) => {
          const { x, y, lean, turn, zoom } = views[index];
          return { "--field-x": `${-x}px`, "--field-y": `${-y}px`, "--lean": `${lean}deg`, "--turn": `${turn}deg`, "--zoom": zoom * fit };
        };

        const film = gsap.timeline({
          defaults: { ease: "none" },
          scrollTrigger: { trigger: scene.current, start: "top 20%", end: "bottom bottom", scrub: 0.5 },
        });

        // Every part takes one second of the film.
        parts.forEach((_, index) => {
          const caption = `[data-part="${index}"]`;
          film
            .fromTo(caption, { opacity: 0 }, { opacity: 1, duration: 0.08 }, index + 0.06)
            .fromTo(`${caption} [data-word]`, { clipPath: "inset(-10% 100% -10% 0%)" }, { clipPath: "inset(-10% 0% -10% 0%)", duration: 0.25 }, index + 0.06);
          if (index < parts.length - 1) film.to(caption, { opacity: 0, duration: 0.08 }, index + 0.92);
        });

        // "autoAlpha" also hides a part that is fully see-through, so that the phone does not have to draw it.
        film
          // Grass: the rolls run towards the visitor and leave the field behind them.
          .fromTo(camera, look(0), { ...look(0), duration: 0.6 }, 0)
          .fromTo("[data-strip]", { clipPath: "inset(0% 0% 100% 0%)" }, { clipPath: "inset(0% 0% 0% 0%)", duration: 0.6, stagger: 0.035 }, 0)
          .fromTo("[data-roll]", { y: -10, z: 16, scaleY: 1.5, autoAlpha: 1 }, { y: 895, scaleY: 0.4, duration: 0.6, stagger: 0.035 }, 0)
          .to("[data-roll]", { autoAlpha: 0, duration: 0.03, stagger: 0.035 }, 0.6)
          // Lines: the machine drives around the field.
          .to(camera, { ...look(1), duration: 0.35, ease: "sine.inOut" }, 0.85)
          .fromTo("[data-line]", { drawSVG: "0%" }, { drawSVG: "100%", duration: 0.75 }, 1.1)
          .to("[data-marker]", { autoAlpha: 1, duration: 0.03 }, 1.08)
          .fromTo("[data-marker]", { x: 700, y: 100 }, { motionPath: { path: "[data-outline]", autoRotate: true }, duration: 0.75, immediateRender: false }, 1.1)
          .to("[data-marker]", { autoAlpha: 0, duration: 0.03 }, 1.86)
          // Goals: they grow out of the ground.
          .to(camera, { ...look(2), duration: 0.6, ease: "sine.inOut" }, 1.85)
          .fromTo("[data-world]", { "--rise": 0 }, { "--rise": 1, duration: 0.4, ease: "back.out(2)" }, 2.2)
          // Lights: one lamp after another, and the dark goes away.
          .to(camera, { ...look(3), duration: 0.8, ease: "sine.inOut" }, 2.9)
          .fromTo("[data-floodlight]", { opacity: 0.04 }, { opacity: 1, duration: 0.06, stagger: 0.06 }, 3.1)
          .fromTo("[data-dusk]", { autoAlpha: 0.45 }, { autoAlpha: 0, duration: 0.55 }, 3.1)
          .fromTo("[data-pools]", { autoAlpha: 0 }, { autoAlpha: 1, duration: 0.55 }, 3.1)
          // Players: they run in, and red scores.
          .to(camera, { ...look(4), duration: 0.5, ease: "sine.inOut" }, 3.9)
          .from("[data-player^=red]", { x: -420, autoAlpha: 0, duration: 0.4, stagger: 0.03, ease: "power1.out" }, 3.95)
          .from("[data-player^=blue]", { x: 420, autoAlpha: 0, duration: 0.4, stagger: 0.03, ease: "power1.out" }, 3.95)
          .from("[data-match-ball]", { autoAlpha: 0, duration: 0.05 }, 4.1)
          .to(camera, { ...look(5), duration: 0.8, ease: "sine.inOut" }, 4.7)
          .to("[data-match-ball]", { x: 140, y: -240, duration: 0.2 }, 4.6)
          .to("[data-player=red-2]", { x: 390, y: -20, duration: 0.35 }, 4.45)
          .to("[data-player=blue-2]", { x: 40, y: -70, duration: 0.4 }, 4.6)
          .to("[data-match-ball]", { x: 395, y: -270, duration: 0.25 }, 4.8)
          .to("[data-player=red-2]", { x: 640, y: -55, duration: 0.25 }, 4.8)
          .to("[data-player=red-5]", { x: 470, y: 45, duration: 0.55 }, 4.65)
          .to("[data-player=red-4]", { x: 330, y: 60, duration: 0.55 }, 4.65)
          .to("[data-player=blue-3]", { x: 100, y: -120, duration: 0.5 }, 4.7)
          .to("[data-match-ball]", { x: 465, y: 40, duration: 0.2 }, 5.05)
          .to("[data-match-ball-height]", { z: 130, duration: 0.1, ease: "power1.out", yoyo: true, repeat: 1 }, 5.05)
          .to("[data-match-ball]", { x: 632, y: -40, duration: 0.1 }, 5.25)
          .to("[data-match-ball-height]", { z: 46, duration: 0.1 }, 5.25)
          .to("[data-player=blue-1]", { x: -4, y: 52, duration: 0.12 }, 5.24)
          .to("[data-world]", { "--pull": "14deg", duration: 0.04, yoyo: true, repeat: 1 }, 5.33)
          .to("[data-match-ball-height]", { z: 0, duration: 0.12, ease: "bounce.out" }, 5.36)
          .to("[data-confetti]", { autoAlpha: 1, duration: 0.02 }, 5.36)
          .to("[data-confetti]", { x: end("x"), y: end("y"), z: end("z"), rotationX: end("rotationX"), rotationY: end("rotationY"), duration: 0.5, ease: "power2.out" }, 5.36)
          .to("[data-goal-word]", { autoAlpha: 1, duration: 0.01 }, 5.5)
          .fromTo("[data-goal-word]", { clipPath: "inset(-10% 100% -10% 0%)" }, { clipPath: "inset(-10% 0% -10% 0%)", duration: 0.35 }, 5.5)
          .to("[data-player^=red]", { z: 34, duration: 0.07, ease: "power1.out", yoyo: true, repeat: 5, stagger: 0.02 }, 5.4)
          .to("[data-legs]", { scaleX: -1, svgOrigin: "30 60", duration: 0.05, ease: "steps(1)", yoyo: true, repeat: 28 }, 4)
          .to(camera, { ...look(6), duration: 0.4, ease: "sine.inOut" }, 5.6);

        // Phones and tablets: when the grass is rolled out, one picture of it takes over from the ten strips.
        if (window.matchMedia("(pointer: coarse)").matches) {
          film.set("[data-floor]", { visibility: "visible" }, 0.97).set("[data-strip]", { visibility: "hidden" }, 0.97);
        }
      }
    },
    { scope: scene },
  );

  // The field turns a little towards the side where the mouse or the finger is.
  const turn = (event: React.PointerEvent) => {
    const side = event.clientX / window.innerWidth - 0.5;
    gsap.to(camera, { "--spin": `${side * -26}deg`, duration: 1.2, ease: "power2.out", overwrite: "auto" });
  };

  return (
    <section ref={scene} data-scene className="relative bg-[#14100f] text-chalk opening:h-[700svh]">
      <div onPointerMove={turn} className="sticky top-0 h-svh touch-pan-y overflow-hidden">
        <div aria-hidden="true" className="absolute inset-0 perspective-[1300px] perspective-origin-[50%_30%]">
          <div
            data-world
            data-camera
            className="camera absolute top-[42%] left-1/2 size-0 will-change-transform transform-3d [transform:scale3d(var(--zoom),var(--zoom),var(--zoom))_rotateX(var(--lean))_rotateZ(calc(var(--turn)+var(--spin)))_translate(var(--field-x),var(--field-y))]"
          >
            {/* Phones and tablets draw the field at half size and enlarge it. That is a quarter of the pixels to redraw when the camera moves. */}
            <div className="size-0 transform-3d pointer-coarse:[zoom:0.5] pointer-coarse:[transform:scale3d(2,2,2)]">
              <FieldModel />
            </div>
          </div>
        </div>
        <div className="pointer-events-none absolute inset-x-0 bottom-0 bg-linear-to-t from-[#14100f] via-[#14100f]/75 to-transparent pt-28">
          <div className="mx-auto flex w-full max-w-6xl flex-col gap-4 px-5 pb-10 sm:px-8 md:pb-14">
            <div className="flex flex-wrap items-center gap-x-6 gap-y-1">
              <h2 className="text-lg sm:text-xl">Watch the field come together</h2>
              <p className="flex items-center gap-2 text-sm text-chalk/75">
                <MoveHorizontal aria-hidden="true" className="size-4" />
                Move sideways to look around
              </p>
            </div>
            <ol className="grid">
              {parts.map(({ word, text }, index) => (
                <li
                  key={word}
                  data-part={index}
                  className="col-start-1 row-start-1 flex flex-col items-start gap-3 not-last:opacity-0 md:flex-row md:items-end md:gap-8"
                >
                  <span data-word className="font-stencil text-8xl leading-[0.8] font-extrabold uppercase md:text-[min(11rem,24svh)]">
                    {word}
                  </span>
                  <span className="flex flex-col items-start gap-4 md:pb-1">
                    <span className="max-w-xs text-lg text-balance md:text-xl">{text}</span>
                    {index === parts.length - 1 && (
                      <Button asChild size="lg" className="pointer-events-auto bg-lit text-wall hover:bg-lit/85">
                        <Link href="/book">Book a slot</Link>
                      </Button>
                    )}
                  </span>
                </li>
              ))}
            </ol>
          </div>
        </div>
      </div>
    </section>
  );
}
