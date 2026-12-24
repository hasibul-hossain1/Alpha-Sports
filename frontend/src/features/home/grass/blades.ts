import { gsap } from "@/lib/gsap";

// Something that parts the grass: the mouse, a finger, or the ball. "strength" compares with the length of a blade.
export type Push = { x: number; reach: number; strength: number };

type Blade = { x: number; height: number; width: number; shade: number; rest: number; lean: number; speed: number };

// One row of grass on a canvas. "spacing" is in pixels, and "heights" are shares of the height of the canvas.
export function plantRow(canvas: HTMLCanvasElement, row: { shades: string[]; spacing: number; heights: [number, number] }) {
  const pen = canvas.getContext("2d")!;
  let blades: Blade[] = [];

  return {
    // Plants new blades for the size that the canvas has on the screen now.
    plant() {
      const sharpness = Math.min(window.devicePixelRatio, 2);
      canvas.width = Math.round(canvas.clientWidth * sharpness);
      canvas.height = Math.round(canvas.clientHeight * sharpness);
      pen.scale(sharpness, sharpness);
      blades = Array.from({ length: Math.ceil(canvas.clientWidth / row.spacing) }, (_, index) => {
        const height = canvas.clientHeight * gsap.utils.random(...row.heights);
        const rest = height * gsap.utils.random(-0.22, 0.22);
        return {
          x: (index + Math.random()) * row.spacing,
          height,
          width: gsap.utils.random(2, 4.5),
          shade: index % row.shades.length,
          rest,
          lean: rest,
          speed: 0,
        };
      });
    },

    // One small step in time. Every blade is a spring that swings to its place, a little past it, and back.
    sway(seconds: number, pushes: Push[]) {
      for (const blade of blades) {
        const wind = Math.sin(seconds * 1.1 + blade.x * 0.006) + Math.sin(seconds * 2.6 + blade.x * 0.019) / 2;
        let goal = blade.rest + wind * blade.height * 0.1;
        for (const { x, reach, strength } of pushes) {
          const nearness = 1 - Math.abs(blade.x - x) / reach;
          if (nearness > 0) goal += Math.sign(blade.x - x) * nearness * strength * blade.height;
        }
        blade.speed = (blade.speed + (goal - blade.lean) * 0.05) * 0.85;
        blade.lean += blade.speed;
      }
    },

    // "growth" runs from 0, bare ground, to 1.
    draw(growth: number) {
      const ground = canvas.clientHeight;
      pen.clearRect(0, 0, canvas.clientWidth, ground);
      row.shades.forEach((color, shade) => {
        pen.beginPath();
        for (const blade of blades) {
          if (blade.shade !== shade) continue;
          const height = blade.height * growth;
          const lean = gsap.utils.clamp(-0.95, 0.95, blade.lean / blade.height) * height;
          // A blade keeps its length, so its tip comes down when it leans over.
          const tip = ground - Math.sqrt(height ** 2 - lean ** 2);
          const middle = ground - height * 0.5;
          pen.moveTo(blade.x - blade.width, ground);
          pen.quadraticCurveTo(blade.x - blade.width / 2, middle, blade.x + lean, tip);
          pen.quadraticCurveTo(blade.x + blade.width / 2, middle, blade.x + blade.width, ground);
        }
        pen.fillStyle = color;
        pen.fill();
      });
    },
  };
}
