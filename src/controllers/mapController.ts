import type { RequestHandler } from "express";
import { publicBaseUrl } from "../config/env.js";
import type { Lang, messages } from "../i18n/index.js";
import { floorPlan, floorRooms, nearest, placeName, type Point, roomSpots, route, type Shape, sizes, starts } from "../lib/floorPlan.js";
import { findPoint } from "../lib/navPoints.js";
import { floorNumber, isOnPlan, type Journey, planJourney, roomPlace, type Stop } from "../lib/journeyPlan.js";
import { doNotKeep } from "../middleware/pageCache.js";
import { type findMall, listFloorPlans } from "../services/mallService.js";
import { withCoupons } from "../services/couponService.js";
import { findActivePromotions } from "../services/promotionService.js";
import { searchStores } from "../services/searchService.js";
import { findActiveStore } from "../services/storeService.js";
import { mapQuery } from "../validators/searchQuery.js";
import { phoneText, storeCards } from "./present.js";

// The map opens with this store chosen, so that a visitor sees at once what it can do: the way, the pin and the details.
// If it closes or moves to another floor, the map simply opens with nothing chosen.
const FIRST_STORE = "prada";

// Corner by corner, as an SVG line wants it.
const line = (points: Point[]) => points.map(({ x, y }) => `${x},${y}`).join(" ");

// The map of one floor. The server draws everything, so the page also works without JavaScript:
// each place is a link to the same page with that store chosen. public/js/map.js only makes it quicker and adds zoom.
export const showMap: RequestHandler = async (req, res) => {
  const lang = res.locals.lang as Lang;
  const t = res.locals.t as (typeof messages)["uz"];
  const query = mapQuery.parse(req.query);
  // "I am here" and the QR codes have one switch (QR_NAV). While it is off, the map knows nothing about the visitor's place.
  const qrNav = Boolean(req.app.locals.qrNav);
  if (!qrNav) query.at = query.pick = query.first = undefined;

  const [floors, wanted] = await Promise.all([listFloorPlans(), query.store ? findActiveStore(query.store) : null]);
  const missing = query.store !== "" && !wanted;

  // Where the visitor stands, if they have shown it. It is only in the address: never saved, never counted.
  const standing = floors.find(({ svgKey }) => query.at && floorNumber(query.at) === svgKey.slice("floor-".length));
  const here: Stop | undefined = standing && isOnPlan({ floor: standing.svgKey, zoneId: query.at! }) ? { slug: "", floor: standing.svgKey, zoneId: query.at! } : undefined;

  // Only when the address asks for no place at all: after a wrong link another store would be misleading.
  const opening = query.store === "" && query.room === undefined && !here && query.pick === undefined;
  const chosenSlug = wanted?.slug ?? (opening ? FIRST_STORE : undefined);

  // The place to go to. The floor where the store really is wins over the floor in the address.
  const number = wanted?.floorId.number ?? query.floor;
  const goalFloor = floors.find((item) => item.number === number) ?? (here && number === undefined ? standing : floors[0]);
  const goalRoom = query.store === "" && goalFloor ? roomSpots(goalFloor.svgKey).find(({ id }) => id === query.room) : undefined;
  const goal = goalFloor && (wanted ? { slug: wanted.slug, floor: goalFloor.svgKey, zoneId: wanted.zoneId } : goalRoom && { slug: "", floor: goalFloor.svgKey, zoneId: roomPlace(goalFloor.svgKey, goalRoom.id) });
  const goalGo = wanted ? `store=${wanted.slug}` : goalRoom && `floor=${goalFloor!.number}&room=${goalRoom.id}`;

  // Two reasons to show another floor than that of the goal: the visitor looks for the place where they stand, or walks to the escalators there.
  const picked = floors.find((item) => item.number === query.pick);
  const picking = picked !== undefined;
  const first = !picking && query.first && here && goal && isOnPlan(goal) && here.floor !== goal.floor ? planJourney([goal], here) : undefined;
  const floor = picked ?? (first ? standing : goalFloor);

  const [records, neighbours, promotions] = await Promise.all([
    floor ? searchStores({ q: "", floor: floor.number, lang }) : [],
    // For the name of the store beside the visitor.
    here && standing !== floor ? searchStores({ q: "", floor: standing!.number, lang }) : undefined,
    findActivePromotions(),
  ]);
  const mall = res.locals.mallRecord as Awaited<ReturnType<typeof findMall>>;
  const cards = storeCards(records, promotions, lang, await withCoupons(promotions));
  const stores = records.map((record, index) => ({
    ...cards[index]!,
    slug: record.slug,
    zoneId: record.zoneId,
    label: floor?.zones.find((zone) => zone.zoneId === record.zoneId)?.label ?? "",
    workingHours: (record.workingHours ?? mall?.workingHours)?.[lang],
    phone: record.phone,
    phoneText: phoneText(record.phone),
    telegramUrl: record.telegramUrl,
    selected: record.slug === chosenSlug,
  }));

  const ground = floor?.number === floors[0]?.number;
  const hallName = (hall: number) => t.map.escalatorNumber.replace("{n}", String(hall + 1));
  const point = here && findPoint(here.zoneId);
  const hereName = () => {
    if (point) return t.qr.points[point.id as keyof typeof t.qr.points].short;
    const room = here && roomSpots(here.floor).find(({ id }) => roomPlace(here.floor, id) === here.zoneId)?.room;
    if (room) return t.map.rooms[room];
    const label = standing!.zones.find(({ zoneId }) => zoneId === here!.zoneId)?.label ?? "";
    return (neighbours ?? records).find(({ zoneId }) => zoneId === here!.zoneId)?.name[lang] ?? t.map.place.replace("{n}", label);
  };

  // The end of every address: where the way begins.
  const start = here ? `&at=${here.zoneId}` : query.from ? `&from=${query.from}` : "";
  const address = (go: string, end = start) => `/${lang}/map?${go}${end}`;
  // From where the visitor stands to each place of this floor, for both drawings at once.
  const fromHere = new Map<string, Journey>();
  const journeyTo = (zoneId: string) => {
    if (!fromHere.has(zoneId)) fromHere.set(zoneId, planJourney([{ slug: "", floor: floor!.svgKey, zoneId }], here!));
    return fromHere.get(zoneId)!;
  };
  // Everything in the drawing of the floor. It is drawn twice, wide and high for a phone; CSS shows one of the two.
  const draw = (floor: (typeof floors)[number], shape: Shape) => {
    const key = floor.svgKey;
    const way = (place: Parameters<typeof route>[1], from: 0 | 1) => line(route(key, place, from, shape));
    // All ways to a place, for map.js, and the one that is shown now: from the visitor, from the chosen entrance or from the nearer one.
    const ways = (place: Parameters<typeof route>[1], spot: string) => {
      const near = nearest(place, shape);
      const journey = here && journeyTo(spot);
      // At the opening the way begins at the first entrance, though the second one is nearer to that store
      // (docs/decisions.md, 2026-12-25).
      const from = journey ? 2 : query.from ? (query.from === "1" ? 0 : 1) : opening ? 0 : near;
      const all = [way(place, 0), way(place, 1), ...(journey ? [line(journey.legs[shape].at(-1)!.points)] : [])];
      return { spot, near, from, routes: all.join("|"), route: all[from]!, hall: journey && journey.hall !== null ? journey.hall + 1 : undefined };
    };
    // While the visitor shows where they stand, a place is a link to the same goal from there.
    const open = (go: string, spot: string) => (picking ? address(goalGo ?? `floor=${floor.number}`, `&at=${spot}${goalGo && goalFloor !== floor ? "&first=1" : ""}`) : address(go));
    const places = floorPlan(key, shape).map((place) => {
      const store = stores.find((item) => item.zoneId === place.zoneId);
      return {
        ...place,
        ...ways(place, place.zoneId),
        url: store && open(`store=${store.slug}`, place.zoneId),
        label: floor.zones.find((zone) => zone.zoneId === place.zoneId)?.label ?? "",
        store,
        name: store && (shape === "phone" ? placeName(store.name, place.width + 10, 0) : placeName(store.name, place.width)),
        spoken: store && [store.name, t.map.place.replace("{n}", store.label), store.promotion, store.coupon].filter(Boolean).join(", "),
      };
    });
    const rooms = floorRooms(key, t.map.rooms, shape).map((room) => {
      const go = `floor=${floor.number}&room=${room.id}`;
      const spot = roomPlace(key, room.id);
      return { ...room, ...ways(room, spot), go, url: open(go, spot), selected: floor === goalFloor && goalRoom?.id === room.id };
    });
    const target = places.find((place) => place.store?.selected) ?? rooms.find((room) => room.selected);
    const startsAt = here ? undefined : (target?.from ?? (query.from && Number(query.from) - 1));
    // The address of what is chosen now, for the links that change only the start of the way.
    const go = goalGo ?? (target ? ("go" in target ? target.go : `store=${target.store!.slug}`) : `floor=${floor.number}`);
    // The first part of the way ends at the escalators.
    const toHall = first?.legs[shape][0]!.points;
    const shownWay = toHall ? { route: line(toHall), pin: toHall.at(-1)! } : target;
    const [x, y] = shownWay?.route.split(/[ ,]/) ?? [];
    // Two entrances, or upstairs two pairs of escalators at the same places.
    const begin = starts[shape][key].map((point, index) => ({
      ...point,
      // On a phone the escalators stand beside the passage, not in it.
      hall: index ? -140 : 140,
      number: index + 1,
      name: (ground ? t.map.entranceNumber : t.map.escalatorNumber).replace("{n}", String(index + 1)),
      url: address(go, `&from=${index + 1}`),
      selected: startsAt === index,
    }));
    return {
      shape,
      phone: shape === "phone",
      ...sizes[shape],
      places,
      rooms,
      target,
      go,
      way: shownWay,
      begin,
      // The circle stands where the drawn way begins.
      start: x ? { x, y } : begin[startsAt || 0],
      here: standing === floor && here && (point?.spot[shape] ?? [...places, ...rooms].find(({ spot }) => spot === here.zoneId)?.pin),
    };
  };
  const drawings = floor ? [draw(floor, "wide"), draw(floor, "phone")] : [];
  const rooms = drawings[0]?.rooms ?? [];

  if (missing) {
    doNotKeep(res);
    res.status(404);
  }
  const chosenRoom = rooms.find((room) => room.selected);
  const go = drawings[0]?.go ?? "";
  const hall = first?.hall ?? (drawings[0]?.target?.hall ? drawings[0].target.hall - 1 : undefined);
  const goalName = goalFloor?.name[lang] ?? "";
  res.render("map", {
    title: `${t.map.title} | ${t.site.name}`,
    description: t.map.description,
    planName: t.map.plan.replace("{floor}", floor?.name[lang] ?? ""),
    // The entrance is on the ground floor only.
    ground,
    floors: floors.map((item) => ({ number: item.number, url: picking ? address(`${goalGo ? `${goalGo}&` : ""}pick=${item.number}`) : address(`floor=${item.number}`), name: item.name[lang], selected: item === floor })),
    missing,
    drawings,
    rooms,
    // A floor can have two toilets; the list under the map names them once.
    services: rooms.filter((room, index) => rooms.findIndex((item) => item.name === room.name) === index),
    // The lists under the map lead to the same addresses as the drawing.
    stores: stores.map((store) => ({ ...store, link: drawings[0]?.places.find((place) => place.store === store)?.url ?? store.mapUrl })),
    chosen: stores.find((store) => store.selected),
    chosenRoom,
    floorName: floor?.name[lang],
    begin: drawings[0]?.begin,
    withCoupons: stores.some((store) => store.coupon),
    from: query.from,
    way: drawings[0]?.way,
    at: here?.zoneId,
    // A QR code is the place itself, not something beside it.
    atName: here && (point ? hereName() : t.map.near.replace("{place}", () => hereName())),
    // The journey through several stores begins at the same place.
    journeyUrl: `/${lang}/journey${qrNav && here ? `?at=${here.zoneId}` : ""}`,
    site: publicBaseUrl(),
    onThisFloor: here && standing === floor,
    picking,
    // The store of the opening is only an example: nobody has chosen to go there.
    example: opening && chosenSlug !== undefined && stores.some((store) => store.selected),
    pickUrl: address(`${goalGo ? `${goalGo}&` : ""}pick=${floor?.number}`),
    cancelUrl: address(go),
    // The goal, while another floor is shown.
    elsewhere: floor !== goalFloor && goalGo,
    // The visitor stands on another floor: first to the escalators there, then up or down.
    change: {
      hidden: picking || hall === undefined,
      template: here && t.map.firstTo.replace("{floor}", standing!.name[lang]),
      halls: [0, 1].map(hallName).join("|"),
      text: hall !== undefined && (first ? t.map.changeTo.replace("{floor}", goalName) : t.map.firstTo.replace("{floor}", standing!.name[lang])).replace("{hall}", hallName(hall)),
      url: first ? address(go) : address(go, `${start}&first=1`),
      link: first ? goalName : t.map.showFirst,
    },
    goalName: first && (wanted?.name[lang] ?? (goalRoom && t.map.rooms[goalRoom.room])),
    goalFloor: goalName,
  });
};
