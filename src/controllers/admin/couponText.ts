import { daysBetween } from "../../lib/tashkentTime.js";

const zone = { timeZone: "Asia/Tashkent" } as const;
const day = new Intl.DateTimeFormat("uz", { day: "numeric", month: "long", year: "numeric", ...zone });
const short = new Intl.DateTimeFormat("uz", { day: "numeric", month: "long", ...zone });
const time = new Intl.DateTimeFormat("ru", { timeStyle: "short", ...zone });

export const dayText = (moment: Date) => day.format(moment);

// "Bugun, 14:32", "Kecha, 9:05", "24-dekabr, 10:00"
export function momentText(moment: Date, now = new Date()): string {
  const ago = daysBetween(moment, now);
  return `${ago === 0 ? "Bugun" : ago === 1 ? "Kecha" : short.format(moment)}, ${time.format(moment)}`;
}

// 340 of 1200: "28,3%"
export const percent = (part: number, all: number) => `${((part / all) * 100).toFixed(1).replace(".", ",").replace(/,0$/, "")}%`;
