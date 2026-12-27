import type { RequestHandler } from "express";
import type { Lang, messages } from "../i18n/index.js";
import { type FloorKey, floorPlan, floorRooms, placeName, type Point, roomSpots, type Shape, sizes, starts } from "../lib/floorPlan.js";
import { floorNumber, isOnPlan, MAX_STOPS, planJourney, roomPlace, type Stop } from "../lib/journeyPlan.js";
import { publicBaseUrl } from "../config/env.js";
import { findPoint, navPoints } from "../lib/navPoints.js";
import { storesWithCoupons } from "../services/couponService.js";
import { listCategories, listFloorPlans } from "../services/mallService.js";
import { searchStores } from "../services/searchService.js";
import { journeyQuery } from "../validators/searchQuery.js";
import { categoryIcon } from "./present.js";

type StoreRecord = Awaited<ReturnType<typeof searchStores>>[number];
type State = { stores: string[]; done: string[]; from?: 1 | 2; at?: string; floor?: number; edit?: "1"; end?: "1"; where?: "1" | "map" };
// Where the visitor has marked that they stand.
type Here = { stop: Stop; name: string; short: string; mark: Record<Shape, Point> };

// The street in front of the building is not needed here: the drawing for a phone ends under its doors.
const PHONE_HEIGHT = 1355;

const line = (points: Point[]) => points.map(({ x, y }) => `${x},${y}`).join(" ");

// Shopping Journey: the visitor chooses stores and gets one way through all of them. Everything is in the address, nothing in the
// database: the chosen stores, the visited ones and the entrance. So each button is a link to the next address, the way is planned
// again for each of them, and the page works without JavaScript. public/js/journey.js only makes it quicker.
export const showJourney: RequestHandler = async (req, res) => {
  const lang = res.locals.lang as Lang;
  const t = res.locals.t as (typeof messages)["uz"];
  const query = journeyQuery.parse(req.query);
  // The menu shows where the visitor is: at the map.
  res.locals.section = { map: true };

  const [records, floors, categories, coupons] = await Promise.all([searchStores({ q: "", lang }), listFloorPlans(), listCategories(), storesWithCoupons()]);
  const floorOf = (number: number) => floors.find((floor) => floor.number === number);
  const stopOf = (store: StoreRecord): Stop => ({ slug: store.slug, zoneId: store.zoneId, floor: floorOf(store.floorId.number)!.svgKey });
  // Hidden stores are not in the list at all. One without a place in the drawing cannot be walked to.
  const open = new Map(records.filter((store) => floorOf(store.floorId.number) && isOnPlan(stopOf(store))).map((store) => [store.slug, store]));

  const found = query.stores.filter((slug) => open.has(slug));
  const stores = found.slice(0, MAX_STOPS);
  const done = query.done.filter((slug) => stores.includes(slug));
  const left = stores.filter((slug) => !done.includes(slug));
  const notices = [found.length < query.stores.length && t.journey.gone, found.length > MAX_STOPS && t.journey.tooMany.replace("{n}", String(MAX_STOPS))].filter(Boolean);

  // The marked place: one of the QR codes, or a store that is open. Nothing else is believed.
  const qrNav = Boolean(req.app.locals.qrNav);
  const findHere = (id: string): Here | undefined => {
    const point = findPoint(id);
    if (point) return { stop: { slug: "", floor: point.floor, zoneId: point.id }, ...t.qr.points[point.id as keyof typeof t.qr.points], mark: point.mark };
    const inRoom = floors.find(({ svgKey }) => svgKey === `floor-${floorNumber(id)}`)?.svgKey;
    const room = (shape: Shape) => (inRoom ? roomSpots(inRoom, shape).find((spot) => roomPlace(inRoom, spot.id) === id) : undefined);
    if (inRoom && room("wide")) {
      const name = t.map.rooms[room("wide")!.room];
      return { stop: { slug: "", floor: inRoom, zoneId: id }, name: t.qr.near.replace("{store}", name), short: name, mark: { wide: room("wide")!.pin, phone: room("phone")!.pin } };
    }
    const store = [...open.values()].find(({ zoneId }) => zoneId === id);
    if (!store) return undefined;
    const stop = stopOf(store);
    const pin = (shape: Shape) => floorPlan(stop.floor, shape).find(({ zoneId }) => zoneId === id)!.pin;
    return { stop, name: t.qr.near.replace("{store}", () => store.name[lang]), short: store.name[lang], mark: { wide: pin("wide"), phone: pin("phone") } };
  };
  const here = qrNav && query.at ? findHere(query.at) : undefined;
  const lost = qrNav && query.at !== undefined && !here;
  if (lost) notices.push(t.qr.unknown);

  const address = (state: State) => {
    const parts = [
      state.stores.length && `stores=${state.stores.join(",")}`,
      state.done.length && `done=${state.done.join(",")}`,
      state.from && `from=${state.from}`,
      state.at && `at=${state.at}`,
      state.floor && `floor=${state.floor}`,
      state.edit && "edit=1",
      state.end && "end=1",
      state.where && `where=${state.where}`,
    ].filter(Boolean);
    return `/${lang}/journey?${parts.join("&")}`;
  };
  // What the visitor has said so far. "from" is named only when they chose an entrance.
  const said: State = { stores, done, from: query.from && (Number(query.from) as 1 | 2), at: here?.stop.zoneId };
  const page = {
    title: `${t.journey.title} | ${t.site.name}`,
    description: t.journey.description,
    notices,
    max: MAX_STOPS,
    limit: t.journey.limit.replace("{n}", String(MAX_STOPS)),
    map: `/${lang}/map`,
    start: `/${lang}/journey`,
    // The question "where are you now?": in a window over the map, or as a page of its own.
    // The printed codes carry this address, which may differ from the one of this page (a preview, a phone in the local network).
    site: publicBaseUrl(),
    where: qrNav && {
      floors: floors.map(({ name, svgKey }) => ({
        name: name[lang],
        points: navPoints.filter(({ floor }) => floor === svgKey).map(({ id }) => ({ id, name: t.qr.points[id as keyof typeof t.qr.points].name, url: address({ ...said, at: id }), selected: id === said.at })),
      })),
      mapUrl: address({ ...said, where: "map" }),
    },
  };

  if (qrNav && (query.where === "1" || (lost && stores.length === 0 && !query.where))) {
    res.render("journey", { ...page, asking: true, back: address(said) });
    return;
  }
  const pointing = qrNav && query.where === "map";
  if (!pointing && (query.edit || (stores.length === 0 && !here))) {
    const order = categories.map(({ slug }) => slug);
    const place = (slug: string) => (order.includes(slug) ? order.indexOf(slug) : order.length);
    const groups = new Map<string, { icon: string; name: string; stores: object[] }>();
    for (const store of [...open.values()].sort((a, b) => place(a.categoryId.slug) - place(b.categoryId.slug))) {
      const { slug, name } = store.categoryId;
      if (!groups.has(slug)) groups.set(slug, { icon: categoryIcon(slug), name: name[lang], stores: [] });
      groups.get(slug)!.stores.push({ slug: store.slug, name: store.name[lang], floor: store.floorId.name[lang], chosen: stores.includes(store.slug), visited: done.includes(store.slug), coupon: coupons.has(store.slug) });
    }
    res.render("journey", {
      ...page,
      choosing: true,
      groups: [...groups.values()],
      done: done.join(","),
      from: query.from,
      at: said.at,
      chosenText: t.journey.chosen.replace("{n}", String(stores.length)),
      editing: stores.length > 0,
    });
    return;
  }

  const last = done.at(-1);
  const stops = left.map((slug) => stopOf(open.get(slug)!));
  // From the marked place, else from the last visited store. Until the visitor says at which entrance they are, the one with the shorter way.
  const plans = here ? [planJourney(stops, here.stop)] : last ? [planJourney(stops, stopOf(open.get(last)!))] : ([0, 1] as const).map((side) => planJourney(stops, side));
  const from = said.from ?? (!here && !last && plans[1]!.length < plans[0]!.length ? 2 : 1);
  const journey = here || last ? plans[0]! : plans[from - 1]!;
  const state: State = { ...said, from: here ? said.from : from };
  // Without "from" the first page would change its entrance after a store is added; so each link names it.
  const step = (change: Partial<State>) => address({ ...state, ...change });

  if (!pointing && (query.end || (left.length === 0 && stores.length > 0))) {
    res.render("journey", {
      ...page,
      ended: true,
      summary: t.journey.endedText.replace("{n}", String(done.length)).replace("{all}", String(stores.length)),
      visited: done.map((slug) => open.get(slug)!.name[lang]),
      back: step(left.length ? {} : { done: done.slice(0, -1) }),
    });
    return;
  }

  // None while only the place is marked, or while the visitor shows it in the drawing.
  const next = pointing ? undefined : open.get(journey.order[0]?.slug ?? "");
  const numberOf = (slug: string) => (done.includes(slug) ? done.indexOf(slug) : done.length + journey.order.findIndex((stop) => stop.slug === slug)) + 1;
  // Where the visitor stands now, and where the next store is.
  const standing = here?.stop.floor ?? (next ? journey.legs.wide[0]!.floor : floors[0]!.svgKey);
  const shown = floors.find(({ number }) => number === query.floor) ?? floors.find(({ svgKey }) => svgKey === standing)!;
  // The shown floor stays among them also when its last store was taken out: otherwise nothing would lead away from it.
  const used = !next ? floors : floors.filter(({ svgKey, number }) => number === shown.number || journey.legs.wide.some((leg) => leg.floor === svgKey) || stores.some((slug) => open.get(slug)!.floorId.number === number));
  const hallName = t.map.escalatorNumber.replace("{n}", String((journey.hall ?? 0) + 1));
  const changeTo = (text: string, floor: string) => text.replace("{hall}", hallName).replace("{floor}", floor);
  const nextFloor = next && floorOf(next.floorId.number)!;
  const upstairs = nextFloor && nextFloor.svgKey !== standing && shown !== nextFloor && nextFloor;

  // A click of the mouse on a store in the drawing adds it to the journey or takes it out. For a finger the stores are too small (journey.css).
  const toggle = (slug: string, floor: number) => {
    if (done.includes(slug)) return undefined;
    if (stores.includes(slug)) return step({ floor, stores: stores.filter((item) => item !== slug) });
    return stores.length < MAX_STOPS ? step({ floor, stores: [...stores, slug] }) : undefined;
  };

  const draw = (floor: (typeof floors)[number], shape: Shape) => {
    const key: FloorKey = floor.svgKey;
    const phone = shape === "phone";
    const legs = pointing ? [] : journey.legs[shape].filter((leg) => leg.floor === key);
    const now = legs.filter((leg) => leg.to === next?.slug);
    const places = floorPlan(key, shape).map((place) => {
      const store = [...open.values()].find(({ zoneId, floorId }) => zoneId === place.zoneId && floorId.number === floor.number);
      const stop = !pointing && store && stores.includes(store.slug);
      return {
        ...place,
        stop,
        visited: store && done.includes(store.slug),
        next: store && store === next,
        number: stop && numberOf(store.slug),
        // On a phone only the stores of the journey have names; a mouse in a narrow window sees the others too.
        quiet: phone && store && !stop && !pointing,
        // Showing where they stand: every store is a place then.
        at: pointing && store && place.zoneId,
        url: store && (pointing ? address({ ...said, at: place.zoneId }) : toggle(store.slug, floor.number)),
        name: store && placeName(store.name[lang], phone ? place.width + 10 : place.width, phone ? 0 : 12),
      };
    });
    const ground = floor === floors[0];
    const mark = here && !pointing && here.stop.floor === key && here.mark[shape];
    // Under the sign, but above an entrance, and never over the edge of the drawing.
    const [width, below] = [phone ? 420 : 330, mark && mark.y < 1000];
    const flag = mark && !next && { x: Math.min(Math.max(mark.x, width / 2 + 12), sizes[shape].width - width / 2 - 12) - width / 2, y: mark.y + (below ? 48 : -122), width, middle: width / 2, text: t.qr.marked };
    const other = !pointing && used.length > 1 && used.find((item) => item !== floor);
    return {
      shape,
      phone,
      ...sizes[shape],
      ...(phone && { height: PHONE_HEIGHT }),
      places,
      rooms: floorRooms(key, t.map.rooms, shape),
      // The next store last, so that its number stands over the others.
      marks: places.filter(({ stop }) => stop).sort((a, b) => Number(a.next) - Number(b.next)),
      now: now.map(({ points }) => line(points)),
      rest: legs.filter((leg) => !now.includes(leg)).map(({ points }) => line(points)),
      // The sign of the marked place stands there already.
      position: !here && now[0]?.points[0],
      here: mark && { ...mark, size: phone ? 1.5 : 1.1, flag },
      // The way goes on upstairs from here.
      change: now.length > 0 && now[0]!.floor !== nextFloor?.svgKey && now[0]!.points.at(-1),
      begin: starts[shape][key].map((point, index) => ({
        ...point,
        hall: index ? -140 : 140,
        ground,
        used: journey.hall === index,
        name: (ground ? t.map.entranceNumber : t.map.escalatorNumber).replace("{n}", String(index + 1)),
        hallName: t.map.escalatorNumber.replace("{n}", String(index + 1)),
        // For the mouse: an entrance is a beginning, an escalator leads to the other floor.
        fromUrl: ground && !last && !pointing && step({ from: index ? 2 : 1, at: undefined, floor: floor.number }),
        hallUrl: other && step({ floor: other.number }),
      })),
    };
  };

  const label = (store: StoreRecord) => {
    const zone = floorOf(store.floorId.number)!.zones.find(({ zoneId }) => zoneId === store.zoneId)?.label;
    return [store.floorId.name[lang], zone && t.map.place.replace("{n}", zone)].filter(Boolean).join(", ");
  };
  let floorNow = standing;
  const started = here ?? (last ? { name: open.get(last)!.name[lang], short: open.get(last)!.name[lang] } : undefined);
  res.render("journey", {
    ...page,
    ...(pointing ? { pointing } : { walking: true }),
    back: pointing && address({ ...said, where: "1" }),
    planName: t.journey.plan.replace("{floor}", shown.name[lang]),
    floors: used.length > 1 && used.map((floor) => ({ url: step({ floor: floor.number, ...(pointing && { where: "map" }) }), name: floor.name[lang], selected: floor === shown })),
    // Once the journey has begun, its beginning is the last visited store.
    entrances: !last && !here && !pointing && [1, 2].map((number) => ({ url: step({ from: number as 1 | 2 }), name: t.map.entranceNumber.replace("{n}", String(number)), selected: number === from })),
    // The place where the way begins, and the way to change it.
    place: qrNav && !pointing && { ...started, floor: floors.find(({ svgKey }) => svgKey === standing)!.name[lang], url: step({ where: "1" }), text: started && t.qr.change.replace("{place}", () => started.name) },
    chooseUrl: !next && step({ edit: "1" }),
    drawings: [draw(shown, "wide"), draw(shown, "phone")],
    next: next && {
      number: numberOf(next.slug),
      name: next.name[lang],
      place: label(next),
      url: `/${lang}/stores/${next.slug}`,
      change: upstairs && changeTo(t.journey.goUp, upstairs.name[lang]),
      // First to the other floor; there the button says "visited".
      floorUrl: upstairs && step({ floor: upstairs.number }),
      floorText: upstairs && t.journey.showFloor.replace("{floor}", upstairs.name[lang]),
      // The visitor stands at this store then, and no longer at the marked place.
      doneUrl: step({ done: [...done, next.slug], at: undefined }),
    },
    stops: [...done.map((slug) => ({ slug, visited: true })), ...journey.order.map(({ slug }) => ({ slug, visited: false }))].map(({ slug, visited }) => {
      const store = open.get(slug)!;
      const floor = floorOf(store.floorId.number)!;
      const change = !visited && floor.svgKey !== floorNow && changeTo(t.journey.change, floor.name[lang]);
      if (!visited) floorNow = floor.svgKey;
      return {
        visited,
        change,
        next: store === next,
        number: numberOf(slug),
        name: store.name[lang],
        place: label(store),
        coupon: !visited && coupons.has(slug),
        url: `/${lang}/stores/${slug}`,
        markUrl: step(visited ? { done: done.filter((item) => item !== slug) } : { done: [...done, slug], at: undefined }),
        markText: (visited ? t.journey.markNotVisited : t.journey.markVisited).replace("{store}", () => store.name[lang]),
        removeUrl: !visited && step({ stores: stores.filter((item) => item !== slug) }),
        removeText: t.journey.remove.replace("{store}", () => store.name[lang]),
      };
    }),
    editUrl: step({ edit: "1" }),
    endUrl: step({ end: "1" }),
  });
};
