import type { Point } from "./rules";

// The back of the net, a little smaller than the mouth of the goal because it is further away.
const back = { left: 94, right: 546, top: 106, bottom: 292 };
const columns = 28;
const rows = 11;

const line = (points: string[]) => `M${points.join("L")}`;
const count = (length: number) => Array.from({ length }, (_, index) => index);

// Draws the threads as one path. The ball pulls the threads near it towards itself: 0 is a still net, 1 the strongest pull.
export function weave(ball: Point = { x: 0, y: 0 }, pull = 0): string {
  const at = (column: number, row: number) => {
    const x = back.left + (column / columns) * (back.right - back.left);
    const y = back.top + (row / rows) * (back.bottom - back.top);
    const pulled = pull * Math.exp(-((x - ball.x) ** 2 + (y - ball.y) ** 2) / 3600);
    return `${(x + (ball.x - x) * pulled).toFixed(1)} ${(y + (ball.y - y) * pulled).toFixed(1)}`;
  };
  const across = count(rows + 1).map((row) => line(count(columns + 1).map((column) => at(column, row))));
  const down = count(columns + 1).map((column) => line(count(rows + 1).map((row) => at(column, row))));
  return [...across, ...down].join("");
}

// The short threads that join the back of the net to the posts and the bar.
export const netSides = [
  ...count(rows + 1).flatMap((row) => {
    const near = 90 + (row / rows) * 210;
    const far = back.top + (row / rows) * (back.bottom - back.top);
    return [`M60 ${near}L${back.left} ${far}`, `M580 ${near}L${back.right} ${far}`];
  }),
  ...count(columns + 1).map((column) => {
    const share = column / columns;
    return `M${60 + share * 520} 90L${back.left + share * (back.right - back.left)} ${back.top}`;
  }),
].join("");
