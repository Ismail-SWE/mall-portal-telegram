import type { RequestHandler } from "express";
import { messages } from "../../i18n/index.js";
import { floorPlan, floorRooms, type Shape, sizes, starts } from "../../lib/floorPlan.js";
import { heatLevel, heatName } from "../../lib/heat.js";
import { readCategories, readFloors, readStores } from "../../services/contentService.js";
import { statMap } from "../../validators/adminLists.js";
import { analyticsPage, number } from "./analyticsFrame.js";
import { address } from "./lists.js";

const PATH = "/admin/analytics/map";
const LEVELS = ["Tanlanmagan", "Kam", "O'rtacha", "Yuqori", "Eng yuqori"];
// With fewer choices than this for the first store, one more visitor changes all colours.
const FEW = 10;

// The plan of the mall, each store coloured by how often visitors chose it: a way to it was drawn, or it was in a started journey.
// The numbers belong to the store: after a move they stand at its new place. A hidden or deleted store has no place here,
// its numbers are in the list of the stores.
export const showHeatMap: RequestHandler = async (req, res) => {
  const t = messages.uz;
  const asked = statMap.parse(req.query);
  const [{ stats, channel, chosen, link, page }, stores, categories, floors] = await Promise.all([
    analyticsPage(req, PATH, { kept: { floor: asked.floor, store: asked.store } }),
    readStores(),
    readCategories(),
    readFloors(),
  ]);

  const counted = new Map(stats.stores.map(({ id, numbers }) => [id, numbers]));
  const categoryNames = new Map(categories.map(({ _id, name }) => [String(_id), name.uz]));
  const all = stores
    .filter(({ isActive }) => isActive)
    .map(({ slug, name, zoneId, floorId, categoryId }) => {
      const { opens = 0, routes = 0, contacts = 0, journeys = 0 } = counted.get(slug) ?? {};
      return { slug, name: name.uz, zoneId, floorId: String(floorId), category: categoryNames.get(String(categoryId)), opens, routes, contacts, journeys, choices: routes + journeys };
    });
  const most = Math.max(0, ...all.map(({ choices }) => choices));

  const floor = floors.find((one) => String(one.number) === asked.floor) ?? floors[0];
  const here = all.filter(({ floorId }) => floorId === String(floor?._id));
  // Without a choice, or with a store of the other floor: the first of this floor.
  const shown = here.find(({ slug }) => slug === asked.store) ?? here.toSorted((a, b) => b.choices - a.choices || a.name.localeCompare(b.name))[0];

  const draw = (key: NonNullable<typeof floor>["svgKey"], shape: Shape) => {
    const phone = shape === "phone";
    return {
      shape,
      phone,
      ...sizes[shape],
      begin: starts[shape][key].map(({ x }, index) => ({
        x,
        // On a phone the escalators stand beside the passage, not in it.
        hall: index ? -140 : 140,
        name: (floor === floors[0] ? t.map.entranceNumber : t.map.escalatorNumber).replace("{n}", String(index + 1)),
      })),
      rooms: floorRooms(key, t.map.rooms, shape),
      places: floorPlan(key, shape).map((place) => {
        const store = here.find(({ zoneId }) => zoneId === place.zoneId);
        if (!store) return place;
        const level = heatLevel(store.choices, most);
        return {
          ...place,
          store,
          level,
          name: heatName(store.name, place.width),
          count: number.format(store.choices),
          spoken: `${store.name}: ${number.format(store.choices)} ta tanlov, ${LEVELS[level]!.toLowerCase()}`,
          url: `${PATH}?${address({ ...chosen, floor: floor?.number, store: store.slug })}#store`,
          selected: store === shown,
        };
      }),
    };
  };

  res.render("admin/analytics-map", {
    ...page,
    t,
    // A chat has no map: the bot opens it in the Mini App, which is counted there.
    bot: channel === "bot",
    ground: floor === floors[0],
    planName: t.map.plan.replace("{floor}", floor?.name.uz ?? ""),
    floors: floors.map((one) => ({ name: one.name.uz, url: `${PATH}?${address({ ...chosen, floor: one.number })}#plan`, selected: one === floor })),
    drawings: floor ? [draw(floor.svgKey, "wide"), draw(floor.svgKey, "phone")] : [],
    levels: LEVELS.map((name, level) => ({ name, level })),
    none: most === 0,
    few: most > 0 && most < FEW,
    shown: shown && {
      name: shown.name,
      where: [shown.category, floor?.name.uz].filter(Boolean).join(", "),
      url: link(`/admin/analytics/stores/${shown.slug}`),
      rows: [
        ["Jami tanlov", shown.choices],
        ["Marshrut", shown.routes],
        ["Journey'ga qo'shilgan", shown.journeys],
        ["Kartochka ochilgan", shown.opens],
        ["Aloqa bosilgan", shown.contacts],
      ].map(([name, count]) => ({ name, count: number.format(Number(count)) })),
    },
  });
};
