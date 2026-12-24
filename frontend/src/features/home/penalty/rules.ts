// The rules of the penalty game. The picture is 640 wide and 560 high, and "y" grows downwards.
export type Point = { x: number; y: number };
export type Result = "goal" | "saved" | "post" | "missed";

export const goalMouth = { left: 60, right: 580, top: 90, ground: 300 };
export const ballSpot = { x: 320, y: 488 };

const postWidth = 11;
// How near the keeper's hands must come to the ball.
const reach = 34;

const spread = (size: number) => (Math.random() - 0.5) * size;

// Nobody hits the exact spot. The ball lands a little beside it, so a shot at the post is a risk.
export function strike(aim: Point): Point {
  return { x: aim.x + spread(44), y: Math.min(aim.y + spread(34), goalMouth.ground - 14) };
}

// The goal has three columns: 0 is left, 1 is the middle, 2 is right.
export function getColumn({ x }: Point): number {
  const width = (goalMouth.right - goalMouth.left) / 3;
  return Math.min(2, Math.max(0, Math.floor((x - goalMouth.left) / width)));
}

// The keeper draws a ticket to decide where to dive. Each earlier shot adds two tickets for its column, so a visitor
// who always uses the same side gets caught.
export function chooseColumn(earlier: number[]): number {
  const tickets = [0, 1, 2, ...earlier, ...earlier];
  return tickets[Math.floor(Math.random() * tickets.length)];
}

// Where the keeper's hands end up. In the right column they get to most balls, but often miss the top corners.
export function defend(ball: Point, earlier: number[]): Point {
  const column = chooseColumn(earlier);
  if (column !== getColumn(ball)) {
    return { x: goalMouth.left + ((column + 0.5) * (goalMouth.right - goalMouth.left)) / 3, y: 175 + spread(90) };
  }
  const isTopCorner = column !== 1 && ball.y < 160;
  const isReached = Math.random() < (isTopCorner ? 0.45 : 0.85);
  return isReached ? ball : { x: ball.x + (320 - ball.x) * 0.3, y: ball.y + 55 };
}

export function judge(ball: Point, hands: Point): Result {
  const { left, right, top } = goalMouth;
  const nearestEdge = Math.min(ball.x - left, right - ball.x, ball.y - top);
  if (nearestEdge < -postWidth) return "missed";
  if (nearestEdge < postWidth) return "post";
  return Math.hypot(ball.x - hands.x, ball.y - hands.y) < reach ? "saved" : "goal";
}
