import type { RequestHandler } from "express";
import type { Lang, messages } from "../i18n/index.js";
import { floorPlan, floorRooms, nearest, PLAN, placeName, route, starts } from "../lib/floorPlan.js";
import { doNotKeep } from "../middleware/pageCache.js";
import { type findMall, listFloorPlans } from "../services/mallService.js";
import { findActivePromotions } from "../services/promotionService.js";
import { searchStores } from "../services/searchService.js";
import { findActiveStore } from "../services/storeService.js";
import { mapQuery } from "../validators/searchQuery.js";
import { phoneText, storeCards } from "./present.js";

// The map opens with this store chosen, so that a visitor sees at once what it can do: the way, the pin and the details.
// If it closes or moves to another floor, the map simply opens with nothing chosen.
const FIRST_STORE = "dior";

// The map of one floor. The server draws everything, so the page also works without JavaScript:
// each place is a link to the same page with that store chosen. public/js/map.js only makes it quicker and adds zoom.
export const showMap: RequestHandler = async (req, res) => {
  const lang = res.locals.lang as Lang;
  const t = res.locals.t as (typeof messages)["uz"];
  const query = mapQuery.parse(req.query);

  const [floors, wanted] = await Promise.all([listFloorPlans(), query.store ? findActiveStore(query.store) : null]);
  const missing = query.store !== "" && !wanted;
  // Only when the address asks for no place at all: after a wrong link another store would be misleading.
  const shown = wanted?.slug ?? (query.store === "" && query.room === undefined ? FIRST_STORE : undefined);
  // The floor where the store really is wins over the floor in the address.
  const number = wanted?.floorId.number ?? query.floor;
  const floor = floors.find((item) => item.number === number) ?? floors[0];

  const [records, promotions] = await Promise.all([
    floor ? searchStores({ q: "", floor: floor.number, lang }) : [],
    findActivePromotions(),
  ]);
  const mall = res.locals.mallRecord as Awaited<ReturnType<typeof findMall>>;
  const cards = storeCards(records, promotions, lang);
  const stores = records.map((record, index) => ({
    ...cards[index]!,
    slug: record.slug,
    zoneId: record.zoneId,
    label: floor?.zones.find((zone) => zone.zoneId === record.zoneId)?.label ?? "",
    workingHours: (record.workingHours ?? mall?.workingHours)?.[lang],
    phone: record.phone,
    phoneText: phoneText(record.phone),
    telegramUrl: record.telegramUrl,
    selected: record.slug === shown,
  }));

  // Corner by corner, as an SVG line wants it.
  const way = (key: Parameters<typeof route>[0], place: Parameters<typeof route>[1], from: 0 | 1) =>
    route(key, place, from).map(({ x, y }) => `${x},${y}`).join(" ");
  // Both ways to a place, for map.js, and the one that is shown now: from the chosen entrance or from the nearer one.
  const ways = (key: Parameters<typeof route>[0], place: Parameters<typeof route>[1]) => {
    const near = nearest(place);
    const from = query.from ? (query.from === "1" ? 0 : 1) : near;
    const both = [way(key, place, 0), way(key, place, 1)] as const;
    return { near, from, routes: both.join("|"), route: both[from] };
  };
  const places = floor
    ? floorPlan(floor.svgKey).map((place) => {
        const store = stores.find((item) => item.zoneId === place.zoneId);
        return {
          ...place,
          ...ways(floor.svgKey, place),
          label: floor.zones.find((zone) => zone.zoneId === place.zoneId)?.label ?? "",
          store,
          name: store && placeName(store.name, place.width),
          spoken: store && [store.name, t.map.place.replace("{n}", store.label), store.promotion].filter(Boolean).join(", "),
        };
      })
    : [];

  const rooms = floor
    ? floorRooms(floor.svgKey, t.map.rooms).map((room) => ({
        ...room,
        ...ways(floor.svgKey, room),
        go: `floor=${floor.number}&room=${room.id}`,
        // A store in the address wins.
        selected: query.store === "" && query.room === room.id,
      }))
    : [];

  if (missing) {
    doNotKeep(res);
    res.status(404);
  }
  const chosenRoom = rooms.find((room) => room.selected);
  const target = places.find((place) => place.store?.selected) ?? chosenRoom;
  const ground = floor?.number === floors[0]?.number;
  const startsAt = target?.from ?? (query.from && Number(query.from) - 1);
  // The address of what is chosen now, for the links that change only the start of the way.
  const go = target ? ("go" in target ? target.go : `store=${target.store!.slug}`) : `floor=${floor?.number}`;
  const begin = (floor ? starts[floor.svgKey] : []).map((point, index) => ({
    ...point,
    number: index + 1,
    name: (ground ? t.map.entranceNumber : t.map.escalatorNumber).replace("{n}", String(index + 1)),
    url: `/${lang}/map?${go}&from=${index + 1}`,
    selected: startsAt === index,
  }));
  res.render("map", {
    title: `${t.map.title} | ${t.site.name}`,
    description: t.map.description,
    plan: PLAN,
    planName: t.map.plan.replace("{floor}", floor?.name[lang] ?? ""),
    // The entrance is on the ground floor only.
    ground,
    floors: floors.map((item) => ({ url: `/${lang}/map?floor=${item.number}${query.from ? `&from=${query.from}` : ""}`, name: item.name[lang], selected: item === floor })),
    missing,
    places,
    rooms,
    // A floor can have two toilets; the list under the map names them once.
    services: rooms.filter((room, index) => rooms.findIndex((item) => item.name === room.name) === index),
    stores,
    chosen: stores.find((store) => store.selected),
    chosenRoom,
    floorName: floor?.name[lang],
    // Two entrances, or upstairs two pairs of escalators at the same places.
    begin,
    from: query.from,
    // The circle stands where the drawn way begins. Without a chosen place a phone shows the left entrance.
    start: begin[startsAt || 0],
    target,
  });
};
