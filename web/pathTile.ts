import cornerImage from "../assets/arrowCornerSquare.png";
import crossingImage from "../assets/arrowCrossing.png";
import endImage from "../assets/arrowEnd.png";
import splitImage from "../assets/arrowSplit.png";
import straightImage from "../assets/arrowStraight.png";

// Sides in clockwise order, so turning a tile 90° clockwise moves each side one step along.
const sides = [
  [-1, 0], // up
  [0, 1], // right
  [1, 0], // down
  [0, -1], // left
] as const;

// Which sides each asset connects when it isn't rotated, as [up, right, down, left].
const shapes = [
  { image: endImage, connects: [false, false, true, false] },
  { image: straightImage, connects: [true, false, true, false] },
  { image: cornerImage, connects: [true, true, false, false] },
  { image: splitImage, connects: [true, true, true, false] },
  { image: crossingImage, connects: [true, true, true, true] },
];

/** Picks the image and clockwise rotation for the path tile at (row, col) from its neighboring paths. */
export function pathTile(rows: string[], row: number, col: number): { image: string; rotation: number } {
  const neighbors = sides.map(([dr, dc]) => rows[row + dr]?.[col + dc] === "#");
  for (const { image, connects } of shapes) {
    for (let turns = 0; turns < 4; turns++) {
      // After `turns` quarter turns, side i shows what was on side i - turns.
      if (neighbors.every((has, i) => has === connects[(i - turns + 4) % 4])) {
        return { image, rotation: turns * 90 };
      }
    }
  }
  return { image: straightImage, rotation: 0 }; // a lone path tile
}
