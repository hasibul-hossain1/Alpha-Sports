export const maxPlayers = 14;

// A place on the field, both from 0 to 1: along it from the red goal to the blue goal, and across it.
export type Place = { along: number; across: number };

// Whoever stands in the red half plays for the red team.
export const getTeam = ({ along }: Place) => (along < 0.5 ? "red" : "blue");

// The field is half as long again as it is wide.
const lengthPerWidth = 1.5;

// How a team of one to seven stands, from its own goal to the halfway line.
const formations = [[1], [1, 1], [1, 2], [1, 2, 1], [1, 2, 2], [1, 2, 3], [1, 3, 3]];

function lineUpTeam(size: number): Place[] {
  const rows = formations[size - 1] ?? [];
  return rows.flatMap((players, row) =>
    Array.from({ length: players }, (_, index) => ({
      along: 0.085 + (0.3 * row) / Math.max(1, rows.length - 1),
      across: (index + 0.5) / players,
    })),
  );
}

// Places for everyone: the first player is red, the second is blue, and so on.
export function lineUp(count: number): Place[] {
  const red = lineUpTeam(Math.ceil(count / 2));
  const blue = lineUpTeam(Math.floor(count / 2)).map(({ along, across }) => ({ along: 1 - along, across }));
  return Array.from({ length: count }, (_, index) => (index % 2 === 0 ? red : blue)[Math.floor(index / 2)]);
}

// Everyone in a circle in the middle of the field. "turn" moves them around it, from 0 to 1.
export function huddle(count: number, turn: number): Place[] {
  return Array.from({ length: count }, (_, index) => {
    const angle = 2 * Math.PI * (index / count + turn);
    return { along: 0.5 + 0.17 * Math.cos(angle), across: 0.5 + 0.17 * lengthPerWidth * Math.sin(angle) };
  });
}

// The spot in the other half that is farthest from everybody else.
export function findSpotInOtherHalf(places: Place[], index: number): Place {
  const others = places.filter((_, other) => other !== index);
  const getRoom = (spot: Place) =>
    Math.min(
      ...others.map((other) => Math.hypot((other.along - spot.along) * lengthPerWidth, other.across - spot.across)),
    );
  const spots = [0.6, 0.7, 0.8, 0.9].flatMap((along) =>
    [0.14, 0.32, 0.5, 0.68, 0.86].map((across) => ({
      along: getTeam(places[index]) === "red" ? along : 1 - along,
      across,
    })),
  );
  return spots.reduce((best, spot) => (getRoom(spot) > getRoom(best) ? spot : best));
}
