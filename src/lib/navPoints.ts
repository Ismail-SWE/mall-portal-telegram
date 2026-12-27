import { type FloorKey, type Point, passages, type Shape, starts } from "./floorPlan.js";

// The places in the building where a QR code hangs. The code holds only the address /q/<id>, so an id that was printed once must
// never get another place. The names are texts in "qr.points" of the language files.
// They stand here and not in the database, because they belong to the drawing: beside a wrong number the way would go through a wall.
// ASSUMPTION: chosen for the demo plan, the client has not sent a real one.
type NavPoint = { id: string; floor: FloorKey; spot: Record<Shape, Point> };

const beside = (id: string, floor: FloorKey, place: FloorKey, side: 0 | 1): NavPoint => ({ id, floor, spot: { wide: starts.wide[place][side], phone: starts.phone[place][side] } });
const entrance = (id: string, side: 0 | 1) => beside(id, "floor-1", "floor-1", side);
// The escalators and the lift stand at the same place on both floors.
const hall = (id: string, floor: FloorKey, side: 0 | 1) => beside(id, floor, "floor-2", side);
// In the middle of the upper passage: in front of the bank, upstairs in front of the playground.
const corridor = (id: string, floor: FloorKey): NavPoint => ({ id, floor, spot: { wide: { x: 1000, y: passages.wide.across[0]! }, phone: { x: 622, y: passages.phone.across[0]! } } });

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
