import { gsap } from "@/lib/gsap";

const gravity = 0.6;
// The grass slows the ball down in every step, until it lies still.
const friction = 0.982;

// A ball that rolls, bounces, and stays between the two sides of the stage. Its button moves along with it.
export function createBall(button: HTMLElement, stage: HTMLElement) {
  const picture = button.querySelector("svg");
  const radius = button.offsetWidth / 2;
  // A phone has less room, so the ball is slower there.
  const topSpeed = 9 + Math.min(stage.clientWidth, 1400) / 130;
  const ball = { x: -radius, lift: 0, turn: 0, speed: 0, rise: 0 };

  return {
    getX: () => ball.x,
    radius,

    // Rolls in from the left and stops at about a third of the way.
    rollIn() {
      ball.speed = (stage.clientWidth * 0.36 + radius) * (1 - friction);
    },

    // "side" runs from -1, to the left, to 1, to the right.
    kick(side: number) {
      ball.speed = side * topSpeed * 0.7;
      ball.rise = topSpeed * 0.7;
    },

    // A hand that moves against the ball takes it along, and up as well.
    push(x: number, y: number, moveX: number, moveY: number) {
      const middle = stage.clientHeight - radius - ball.lift;
      if (Math.hypot(x - ball.x, y - middle) > radius * 1.2) return;
      ball.speed = gsap.utils.clamp(-topSpeed, topSpeed, ball.speed + moveX * 0.35);
      if (moveY < -4) ball.rise = Math.min(topSpeed * 0.7, -moveY * 0.5);
    },

    step() {
      ball.rise -= gravity;
      ball.lift += ball.rise;
      if (ball.lift <= 0) {
        ball.lift = 0;
        ball.rise = ball.rise < -2 ? ball.rise * -0.55 : 0;
        ball.speed *= friction;
      }
      ball.x += ball.speed;
      const edge = ball.speed < 0 ? radius : stage.clientWidth - radius;
      if (ball.speed < 0 ? ball.x < edge : ball.x > edge) {
        ball.x = edge;
        ball.speed *= -0.7;
      }
      ball.turn += (ball.speed / radius) * (180 / Math.PI);
      gsap.set(button, { x: ball.x - radius, y: -ball.lift });
      gsap.set(picture, { rotation: ball.turn });
    },
  };
}
