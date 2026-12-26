// Tashkent is always UTC+5: Uzbekistan has no summer time.
const OFFSET_MS = 5 * 60 * 60 * 1000;
const DAY_MS = 24 * 60 * 60 * 1000;

// The moment a Tashkent calendar day ("2026-12-27") starts, 00:00 local time.
export function startOfDay(day: string): Date {
  const start = new Date(`${day}T00:00:00+05:00`);
  // JavaScript turns 30 February into 2 March; converting back reveals it.
  if (Number.isNaN(start.getTime()) || tashkentDay(start) !== day) throw new Error(`Invalid date: "${day}"`);
  return start;
}

// The Tashkent calendar day at the given moment.
export function tashkentDay(moment: Date): string {
  return new Date(moment.getTime() + OFFSET_MS).toISOString().slice(0, 10);
}

// Tashkent midnights between two moments: 0 on the same day, 1 when the second is tomorrow.
export function daysBetween(from: Date, to: Date): number {
  return (startOfDay(tashkentDay(to)).getTime() - startOfDay(tashkentDay(from)).getTime()) / DAY_MS;
}

export function addDays(day: string, days: number): string {
  return tashkentDay(new Date(startOfDay(day).getTime() + days * DAY_MS));
}

// The Tashkent hour at the given moment, 0 to 23.
export function tashkentHour(moment: Date): number {
  return new Date(moment.getTime() + OFFSET_MS).getUTCHours();
}
