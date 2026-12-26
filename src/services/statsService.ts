import mongoose from "mongoose";
import { requireDb } from "../db.js";
import type { Lang } from "../i18n/index.js";
import { type BotEvent, type Known, tally, withHour } from "../lib/statTally.js";
import { startOfDay, tashkentDay, tashkentHour } from "../lib/tashkentTime.js";
import { Category, Promotion, StatDay, StatReceipt, Store } from "../models/index.js";
import type { StatEvent } from "../validators/statBatch.js";

export type Source = { channel: "site" | "miniapp" | "bot"; lang: Lang; device: "phone" | "tablet" | "desktop" | "none" };

const KEEP_MONTHS = 13;
// Different choices of stores in one record. There are millions of possible ones, and the record must not grow without end.
export const MOST_SETS = 50;
// Under many parcels at the same moment MongoDB makes some of them wait and try again. After this the parcel is given up.
const TIME_MS = 8000;

// Adds the events to the sums of this day. The number of the parcel and the sums are one transaction: both are saved or neither.
// So a parcel that arrives twice is counted once, and one that failed halfway can be sent again. Returns false when nothing was counted.
export async function countEvents(id: string, source: Source, events: (StatEvent | BotEvent)[], now = new Date()): Promise<boolean> {
  await requireDb();
  await prepare();
  const sums = tally(events, await knownNames());
  if (sums.size === 0) return false;

  const { channel, lang, device } = source;
  const day = tashkentDay(now);
  const expiresAt = startOfDay(day);
  expiresAt.setUTCMonth(expiresAt.getUTCMonth() + KEEP_MONTHS);

  const session = await mongoose.startSession({ defaultTimeoutMS: TIME_MS });
  try {
    await session.withTransaction(async () => {
      await StatReceipt.collection.insertOne({ _id: id as never, at: now }, { session });
      const record = { _id: `${day}|${channel}|${lang}|${device}` as never };
      const counted = new Map(sums);
      const dropped: Record<string, ""> = {};
      const sets = [...sums.keys()].filter((name) => name.startsWith("sets."));
      if (sets.length > 0) {
        const kept: Record<string, number> = (await StatDay.collection.findOne(record, { projection: { sets: 1 }, session }))?.sets ?? {};
        const left = sets.map((name) => name.slice("sets.".length)).filter((id) => !kept[id]);
        const full = Object.keys(kept).length + left.length - MOST_SETS;
        if (full > 0) {
          // One that came only once makes room, so that a choice many people make is not kept out by the first ones of the day.
          const once = Object.keys(kept).filter((id) => kept[id] === 1 && !sums.has(`sets.${id}`)).slice(0, full);
          for (const id of once) dropped[`sets.${id}`] = "";
          for (const id of left.slice(left.length - (full - once.length))) counted.delete(`sets.${id}`);
        }
      }
      await StatDay.collection.updateOne(
        record,
        { $inc: withHour(counted, tashkentHour(now)), $setOnInsert: { day, channel, lang, device, expiresAt }, ...(Object.keys(dropped).length > 0 && { $unset: dropped }) },
        { upsert: true, session },
      );
    });
    return true;
  } catch (error) {
    if (isRepeated(error)) return false;
    throw error;
  } finally {
    await session.endSession();
  }
}

// Only the number of the parcel means "counted already". The same error about the record of the day would be a real fault.
function isRepeated(error: unknown): boolean {
  const { code, message } = (error ?? {}) as { code?: number; message?: string };
  return code === 11000 && Boolean(message?.includes(StatReceipt.collection.collectionName));
}

// The indexes that delete old records have to exist before the first record.
let ready: Promise<unknown> | null = null;
function prepare(): Promise<unknown> {
  ready ??= Promise.all([StatDay.createIndexes(), StatReceipt.createIndexes()]).catch((error: unknown) => {
    ready = null;
    throw error;
  });
  return ready;
}

// Asked at most once a minute: the names change rarely, and parcels arrive with every page.
const NAMES_MS = 60_000;
let names: { until: number; known: Promise<Known> } | null = null;

function knownNames(): Promise<Known> {
  if (!names || names.until < Date.now()) {
    const known = readNames();
    names = { until: Date.now() + NAMES_MS, known };
    known.catch(() => (names = null));
  }
  return names.known;
}

// Hidden ones too: a page that was opened a minute ago may still show them.
async function readNames(): Promise<Known> {
  const [stores, categories, promotions] = await Promise.all([
    Store.find().select("slug floorId").lean(),
    Category.find().select("slug").lean(),
    Promotion.find().select("_id").lean(),
  ]);
  return {
    stores: new Set(stores.map(({ slug }) => slug)),
    floors: new Map(stores.map(({ slug, floorId }) => [slug, String(floorId)])),
    categories: new Set(categories.map(({ slug }) => slug)),
    promotions: new Set(promotions.map(({ _id }) => _id.toString())),
  };
}

// For the tests, which change the database under our feet.
export const forgetNames = () => void (names = null);
