import { type FloorKey, type Point, passages, type Shape, starts } from "./floorPlan.js";

// The places in the building where a QR code hangs. The code holds only the address /q/<id>, so an id that was printed once must
// never get another place. The names are texts in "qr.points" of the language files.
// They stand here and not in the database, because they belong to the drawing: beside a wrong number the way would go through a wall.
// ASSUMPTION: chosen for the demo plan, the client has not sent a real one.
// "spot" is where the ways begin; "mark" is where the sign of the place is drawn, so that it covers no text and no number.
type NavPoint = { id: string; floor: FloorKey; spot: Record<Shape, Point>; mark: Record<Shape, Point> };

const moved = ({ x, y }: Point, right: number, down: number) => ({ x: x + right, y: y + down });
const entrance = (id: string, side: 0 | 1): NavPoint => {
  const [wide, phone] = [starts.wide["floor-1"][side], starts.phone["floor-1"][side]];
  return { id, floor: "floor-1", spot: { wide, phone }, mark: { wide, phone: moved(phone, 0, -42) } };
};
// The escalators and the lift stand at the same place on both floors.
const hall = (id: string, floor: FloorKey, side: 0 | 1): NavPoint => {
  const [wide, phone] = [starts.wide["floor-2"][side], starts.phone["floor-2"][side]];
  return { id, floor, spot: { wide, phone }, mark: { wide: moved(wide, 0, 42), phone: moved(phone, side ? -48 : 48, 0) } };
};
// In the middle of the upper passage: in front of the bank, upstairs in front of the playground.
const corridor = (id: string, floor: FloorKey): NavPoint => {
  const spot = { wide: { x: 1000, y: passages.wide.across[0]! }, phone: { x: 622, y: passages.phone.across[0]! } };
  return { id, floor, spot, mark: spot };
};

export const navPoints: readonly NavPoint[] = [
  entrance("1-01", 0),
  entrance("1-02", 1),
  hall("1-03", "floor-1", 0),
  hall("1-04", "floor-1", 1),
  corridor("1-05", "floor-1"),
  hall("2-01", "floor-2", 0),
  hall("2-02", "floor-2", 1),
  corridor("2-03", "floor-2"),
];

export const findPoint = (id: string | undefined) => navPoints.find((point) => point.id === id);
