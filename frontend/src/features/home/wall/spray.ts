import { gsap } from "@/lib/gsap";

export type Point = { x: number; y: number };
type Drip = Point & { left: number; width: number; color: string };

// A spray can for a canvas. The paint keeps coming while the can is pressed, so a slow hand paints a thicker line, and
// a can that stays in one place makes the paint run down the wall.
export function createSpray(canvas: HTMLCanvasElement) {
  const paint = canvas.getContext("2d")!;
  let color = "";
  let reach = 0;
  let last: Point = { x: 0, y: 0 };
  let nozzle: Point | null = null;
  let drips: Drip[] = [];

  // Gives the canvas as many pixels as it covers on the screen. A new size starts with a clean wall.
  const fit = () => {
    // Comes first, because a visitor who returns to this page gets a new can on a canvas that already has its size.
    reach = canvas.clientWidth < 640 ? 15 : 24;
    const sharpness = Math.min(window.devicePixelRatio, 2);
    const width = Math.round(canvas.clientWidth * sharpness);
    const height = Math.round(canvas.clientHeight * sharpness);
    if (canvas.width === width && canvas.height === height) return;
    canvas.width = width;
    canvas.height = height;
    paint.scale(sharpness, sharpness);
  };

  const dot = (x: number, y: number, radius: number) => {
    paint.beginPath();
    paint.arc(x, y, radius, 0, 2 * Math.PI);
    paint.fill();
  };

  // One puff of paint: solid in the middle, with speckles that get rarer further out.
  const puff = (x: number, y: number) => {
    paint.fillStyle = color;
    paint.globalAlpha = 0.3;
    dot(x, y, reach * 0.36);
    paint.globalAlpha = 0.85;
    for (let speckle = 0; speckle < 24; speckle++) {
      const angle = Math.random() * 2 * Math.PI;
      const distance = reach * (0.25 + Math.random() * Math.random() * 1.1);
      dot(x + Math.cos(angle) * distance, y + Math.sin(angle) * distance, 0.4 + Math.random() * 0.8);
    }
  };

  const frame = () => {
    if (nozzle) {
      // Fills the way since the last frame, so that a fast hand leaves a line and not single spots.
      const distance = Math.hypot(nozzle.x - last.x, nozzle.y - last.y);
      const puffs = Math.ceil(distance / 5) || 1;
      for (let index = 1; index <= puffs; index++) {
        const { x, y } = gsap.utils.interpolate(last, nozzle, index / puffs);
        puff(x, y);
      }
      if (distance < 3 && Math.random() < 0.08) {
        drips.push({
          x: nozzle.x + (Math.random() - 0.5) * reach,
          y: nozzle.y,
          left: reach * (1 + Math.random() * 4),
          width: 1 + Math.random() * 1.6,
          color,
        });
      }
      last = nozzle;
    }
    paint.globalAlpha = 1;
    for (const drip of drips) {
      paint.fillStyle = drip.color;
      dot(drip.x, drip.y, drip.width);
      drip.y += 0.9;
      drip.left -= 0.9;
    }
    drips = drips.filter((drip) => drip.left > 0);
    if (!nozzle && drips.length === 0) gsap.ticker.remove(frame);
  };

  return {
    // "colorName" is the name of a colour in globals.css, such as "--spray-red".
    press(point: Point, colorName: string) {
      fit();
      color = getComputedStyle(canvas).getPropertyValue(colorName);
      nozzle = last = point;
      puff(point.x, point.y);
      gsap.ticker.add(frame);
    },
    move(point: Point) {
      if (nozzle) nozzle = point;
    },
    release() {
      nozzle = null;
    },
    clean() {
      nozzle = null;
      drips = [];
      gsap.to(canvas, {
        opacity: 0,
        duration: 0.35,
        onComplete: () => {
          paint.clearRect(0, 0, canvas.width, canvas.height);
          gsap.set(canvas, { opacity: 1 });
        },
      });
    },
  };
}
