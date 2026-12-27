import type { RequestHandler } from "express";
import encodeQR from "qr";
import { publicBaseUrl } from "../../config/env.js";
import { messages } from "../../i18n/index.js";
import { findPoint, navPoints } from "../../lib/navPoints.js";
import { notFound } from "../../middleware/errors.js";
import { readFloors } from "../../services/contentService.js";

// One path for all dark squares, so that the page, the PNG and the print show exactly the same code. Its own white edge of four squares
// belongs to it: without the edge a camera does not find the code. A quarter of it may be scratched or dirty.
function drawCode(text: string) {
  const rows = encodeQR(text, "raw", { ecc: "quartile", border: 4 });
  const path = rows.map((row, y) => row.map((dark, x) => (dark ? `M${x} ${y}h1v1h-1z` : "")).join("")).join("");
  return { size: rows.length, path };
}

type Id = keyof typeof messages.uz.qr.points;

async function signs(base: string, points = navPoints) {
  const floors = await readFloors();
  return points.map(({ id, floor, spot }) => {
    const address = `${base}/q/${id}`;
    const { uz, ru } = floors.find(({ svgKey }) => svgKey === floor)!.name;
    return {
      id, address, floor, floorUz: uz, floorRu: ru,
      uz: messages.uz.qr.points[id as Id].name,
      ru: messages.ru.qr.points[id as Id].name,
      spot: `${spot.wide.x}, ${spot.wide.y}`,
      code: drawCode(address),
      // The address without "https://", for a person who types it.
      short: address.replace(/^https:\/\//, ""),
    };
  });
}

// Only to look at, download and print: the points themselves are in src/lib/navPoints.ts, because a point is also a place in the net of ways.
export const showPoints: RequestHandler = async (req, res, next) => {
  if (!req.app.locals.qrNav) return notFound(req, res, next);
  const base = publicBaseUrl();
  const all = base ? await signs(base) : [];
  const names = [...new Set(all.map(({ floorUz }) => floorUz))];
  res.render("admin/qr", {
    layout: "admin",
    title: "QR Navigation",
    section: { qr: true },
    base,
    floors: names.map((name) => ({ name, signs: all.filter(({ floorUz }) => floorUz === name) })),
  });
};

// A sheet of A4 for every point, or for one. The browser prints it or saves it as a PDF.
export const printPoints: RequestHandler = async (req, res, next) => {
  const base = publicBaseUrl();
  const { id } = req.query;
  const point = id === undefined ? undefined : findPoint(String(id));
  if (!req.app.locals.qrNav || !base || (id !== undefined && !point)) return notFound(req, res, next);
  const chosen = await signs(base, point ? [point] : navPoints);
  res.render("admin/qr-print", { layout: false, signs: chosen, title: point ? `qr-${point.id}` : "qr-mohir-mall" });
};
