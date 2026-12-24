import { gsap } from "@/lib/gsap";

// The sky over Dhaka through the day. "night" goes from 0 to 1 and lights the stars, the windows, and the lamps.
const times = [
  { hour: 5, top: "#1b2346", bottom: "#7a5a72", city: "#23263f", night: 0.8 },
  { hour: 6.5, top: "#7d9fc0", bottom: "#f7cf9b", city: "#8a8c9c", night: 0.1 },
  { hour: 9, top: "#5b9fd0", bottom: "#dcecf2", city: "#93a8b5", night: 0 },
  { hour: 13, top: "#3f8fcf", bottom: "#d5ecf7", city: "#8fa9ba", night: 0 },
  { hour: 16, top: "#5b93c4", bottom: "#f4dfb4", city: "#94929a", night: 0 },
  { hour: 17.5, top: "#4d4a80", bottom: "#f28f56", city: "#4b3f5c", night: 0.4 },
  { hour: 19, top: "#171a3c", bottom: "#5b3a5e", city: "#1f1d38", night: 0.9 },
  { hour: 21, top: "#0a0d20", bottom: "#1d2242", city: "#12142a", night: 1 },
];

const sunrise = 6;
const sunset = 17.75;

// Where the sun or the moon is on its way across the sky: from left to right, and highest in the middle.
const follow = (share: number, halfWidth: number) => ({
  x: 720 + (share - 0.5) * 2 * halfWidth,
  y: 500 - Math.sin(Math.PI * share) * 410,
});

// Colours the scene for one moment. The drawing reads these CSS variables.
export function paintSky(scene: HTMLElement, hour: number) {
  const next = Math.max(1, times.findIndex((time) => time.hour > hour));
  const from = hour >= times.at(-1)!.hour ? times.at(-1)! : times[next - 1];
  const to = hour >= times.at(-1)!.hour ? from : times[next];
  const share = to === from ? 0 : gsap.utils.clamp(0, 1, (hour - from.hour) / (to.hour - from.hour));
  const { top, bottom, city, night } = gsap.utils.interpolate(from, to, share);

  // The drawing is 640 high, and wide screens show more of it at the sides, so the way across the sky is longer there.
  const halfWidth = (scene.clientWidth / scene.clientHeight) * 320 * 0.86;
  const sun = follow((hour - sunrise) / (sunset - sunrise), halfWidth);
  const moon = follow((hour - sunset + 0.5) / 12, halfWidth);

  const look = {
    "--sky-top": top,
    "--sky-bottom": bottom,
    "--city": city,
    "--night": night,
    "--sun": `translate(${sun.x}px, ${sun.y}px)`,
    "--moon": `translate(${moon.x}px, ${moon.y}px)`,
    "--clouds": `translate(${(hour - 12) * 26}px, 0)`,
  };
  for (const [name, value] of Object.entries(look)) scene.style.setProperty(name, String(value));
}
