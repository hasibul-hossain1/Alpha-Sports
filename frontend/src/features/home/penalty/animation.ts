import { gsap } from "@/lib/gsap";
import { prefersLessMotion } from "@/lib/motion";
import { type Dive, planDive, waitingPose } from "./Keeper";
import { weave } from "./net";
import { ballSpot, type Point, type Result } from "./rules";

// Where the keeper's hips are while he waits.
export const hips = { x: 320, y: 222 };

const flightTime = 0.52;
const waiting: Dive = { pose: waitingPose, x: 0, y: 0, rotation: 0 };

// The ball and the keeper turn around their own middle. This has to be set once, before they move.
export function setUp(game: HTMLElement) {
  gsap.set(game.querySelectorAll("[data-shot-ball], [data-keeper=body]"), { svgOrigin: "0 0" });
}

// The keeper steps from side to side while he waits, but only when the game is on the screen.
export function swayKeeper(game: HTMLElement) {
  gsap.fromTo(
    game.querySelector("[data-keeper=sway]"),
    { x: 0 },
    {
      id: "sway",
      keyframes: { x: [0, 13, 0, -13, 0] },
      duration: 2.4,
      ease: "sine.inOut",
      repeat: -1,
      scrollTrigger: { trigger: game, toggleActions: "play pause resume pause" },
    },
  );
}

// He keeps his eyes on the place where the visitor aims.
export function lookAt(game: HTMLElement, { x, y }: Point) {
  gsap.to(game.querySelector("[data-keeper=eyes]"), { x: (x - hips.x) / 65, y: (y - 150) / 45, duration: 0.2, overwrite: true });
}

type Shot = {
  ball: Point;
  hands: Point;
  result: Result;
  // Called when the ball arrives, and when everything is back in its place.
  onArrive: () => void;
  onReady: () => void;
};

export function playShot(game: HTMLElement, { ball, hands, result, onArrive, onReady }: Shot) {
  const find = gsap.utils.selector(game);
  const target = find("[data-shot-ball]");
  const shadow = find("[data-shot-shadow]");
  const shout = find("[data-shout]");
  const dive = planDive({ x: hands.x - hips.x, y: hands.y - hips.y });
  const sway = gsap.getById("sway");
  sway?.pause();

  const moveKeeper = ({ pose, x, y, rotation }: Dive, options: gsap.TweenVars) =>
    gsap
      .timeline({ defaults: options })
      .to(find("[data-keeper=body]"), { x, y, rotation }, 0)
      .to(find("[data-keeper=leftArm]"), { attr: { d: pose.leftArm } }, 0)
      .to(find("[data-keeper=rightArm]"), { attr: { d: pose.rightArm } }, 0)
      .to(find("[data-keeper=leftLeg]"), { attr: { d: pose.leftLeg } }, 0)
      .to(find("[data-keeper=rightLeg]"), { attr: { d: pose.rightLeg } }, 0)
      .to(find("[data-keeper=leftHand]"), { attr: { cx: pose.leftHand.x, cy: pose.leftHand.y } }, 0)
      .to(find("[data-keeper=rightHand]"), { attr: { cx: pose.rightHand.x, cy: pose.rightHand.y } }, 0);

  const shot = gsap
    .timeline()
    .to(find("[data-keeper=sway]"), { x: 0, duration: 0.1 }, 0)
    // Different eases for the two directions bend the path of the ball.
    .to(target, { x: ball.x - ballSpot.x, scale: 0.42, rotation: 480, duration: flightTime, ease: "power1.out" }, 0)
    .to(target, { y: ball.y - ballSpot.y, duration: flightTime, ease: "power2.out" }, 0)
    .to(shadow, { attr: { cx: ball.x, cy: 304, rx: 14, ry: 3 }, duration: flightTime, ease: "power1.out" }, 0)
    .add(moveKeeper(dive, { duration: flightTime - 0.08, ease: "power2.out" }), 0.08)
    .call(onArrive, undefined, flightTime)
    .fromTo(shout, { opacity: 0, scale: 0.4, rotation: -14 }, { opacity: 1, scale: 1, rotation: -4, duration: 0.35, ease: "back.out(2.5)" }, flightTime);

  if (result === "goal") {
    const net = { pull: 0.85 };
    const threads = find("[data-net]")[0];
    shot
      .to(net, { pull: 0, duration: 1, ease: "elastic.out(1, 0.25)", onUpdate: () => threads.setAttribute("d", weave(ball, net.pull)) }, flightTime)
      .to(target, { y: 286 - ballSpot.y, duration: 0.6, ease: "bounce.out" }, flightTime + 0.12)
      .fromTo(find("[data-flash]"), { opacity: 1 }, { opacity: 0, duration: 0.8 }, flightTime);
  } else if (result === "missed") {
    shot.to(target, { y: ball.y - ballSpot.y - 24, scale: 0.3, opacity: 0, duration: 0.3 }, flightTime);
  } else if (result === "post" || dive.rotation !== 0) {
    // The ball comes back into the field. A ball straight at the keeper stays in his hands.
    shot.to(target, { x: (ball.x - ballSpot.x) / 2, y: 420 - ballSpot.y, scale: 0.72, rotation: 240, duration: 0.7, ease: "power1.out" }, flightTime);
  }
  if (dive.rotation !== 0) {
    shot.to(find("[data-keeper=body]"), { y: 48, duration: 0.35, ease: "power2.in" }, flightTime + 0.05);
  }

  // Visitors who prefer less motion see the result at once.
  const isCalm = prefersLessMotion();
  if (isCalm) shot.progress(1);

  gsap
    .timeline({ delay: isCalm ? 1.2 : shot.duration() + 0.2 })
    .to([shout, target], { opacity: 0, duration: 0.18 }, 0)
    .set(target, { x: 0, y: 0, scale: 1, rotation: 0 }, 0.2)
    .set(shadow, { attr: { cx: ballSpot.x, cy: 524, rx: 34, ry: 8 } }, 0.2)
    .to(target, { opacity: 1, duration: 0.2 }, 0.22)
    .add(moveKeeper(waiting, { duration: 0.38, ease: "power1.inOut" }), 0)
    .call(() => {
      sway?.restart();
      onReady();
    });
}
