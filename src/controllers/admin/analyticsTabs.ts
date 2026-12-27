import type { RequestHandler } from "express";
import type { Aim } from "../../lib/forYou.js";
import { HttpError } from "../../lib/httpError.js";
import { readCategories, readFloors, readStores } from "../../services/contentService.js";
import { wasCounted } from "../../services/statsReport.js";
import { statStores } from "../../validators/adminLists.js";
import { analyticsPage, bars, chartOf, number, percent, twoParts } from "./analyticsFrame.js";
import { address, column, matcher, options, sorted } from "./lists.js";

const HOME = "/admin/analytics";
const AIMS: Record<Aim, string> = { shopping: "Xarid qilish", discounts: "Chegirmalarni ko'rish", gifts: "Sovg'a topish", explore: "Do'konlarni o'rganish" };
const DEVICES: Record<string, string> = { phone: "Telefon", desktop: "Kompyuter", tablet: "Planshet" };
const GONE = "O'chirilgan do'konlar";
const TOP = 10;

const figure = (name: string, count: number, plain?: string) => ({ name, number: number.format(count), plain });

// Who comes: only sums, never one person.
export const showAudience: RequestHandler = async (req, res) => {
  const [{ stats, channel, page }, categories] = await Promise.all([analyticsPage(req, `${HOME}/audience`), readCategories()]);
  const { total } = stats;
  const [visits, again] = [total.visits ?? 0, total.visitsAgain ?? 0];
  const [shown, answered, skipped] = [total.questions ?? 0, total.questionsAnswered ?? 0, total.questionsSkipped ?? 0];
  const names = new Map(categories.map(({ slug, name }) => [slug, name.uz]));
  const wishes = stats.categories.flatMap(({ id, numbers }): [string, number][] => (numbers.wishes ? [[names.get(id) ?? id, numbers.wishes]] : []));

  res.render("admin/analytics-audience", {
    ...page,
    // The bot knows only the language of the chat.
    bot: channel === "bot",
    visits: twoParts(["Birinchi", visits - again], ["Takroriy", again]),
    languages: twoParts(["O'zbekcha", stats.languages.uz ?? 0], ["Ruscha", stats.languages.ru ?? 0]),
    devices: bars(Object.entries(DEVICES).map(([device, name]) => [name, stats.devices[device] ?? 0]), visits),
    questions: shown > 0 || answered + skipped > 0 ? { shown: number.format(shown), parts: twoParts(["Javob berdi", answered], ["O'tkazib yubordi", skipped]) } : undefined,
    aims: answered > 0 && bars(Object.entries(AIMS).map(([aim, name]) => [name, stats.aims[aim] ?? 0]), answered),
    wishes: wishes.length > 0 && bars(wishes, answered),
  });
};

type Row = { slug: string; name: string; floor?: string; opens: number; searches: number; routes: number; contacts: number; journeys: number };
const COLUMNS = { name: "Do'kon", opens: "Ochilgan", searches: "Qidirilgan", routes: "Marshrut", contacts: "Aloqa", journeys: "Journey" };
type Column = keyof typeof COLUMNS;

export const showStoreStats: RequestHandler = async (req, res) => {
  const path = `${HOME}/stores`;
  const { q, sort } = statStores.parse(req.query);
  const [{ stats, channel, chosen, link, page }, stores, categories, floors] = await Promise.all([analyticsPage(req, path, { kept: { q, sort } }), readStores(), readCategories(), readFloors()]);
  const bot = channel === "bot";

  const counted = new Map(stats.stores.map(({ id, numbers }) => [id, numbers]));
  const row = (slug: string, name: string, floor?: string): Row => {
    const { opens = 0, searches = 0, routes = 0, contacts = 0, journeys = 0 } = counted.get(slug) ?? {};
    return { slug, name, floor, opens, searches, routes, contacts, journeys };
  };
  const known = new Set(stores.map(({ slug }) => slug));
  const all = [
    // Zero is an answer too: nobody looks at this store. A hidden store is there only with numbers.
    ...stores.filter(({ slug, isActive }) => isActive || counted.has(slug)).map(({ slug, name, floorId }) => row(slug, name.uz, String(floorId))),
    // Deleted meanwhile: only its old address is left as a name.
    ...stats.stores.filter(({ id }) => !known.has(id)).map(({ id }) => row(id, id)),
  ];

  const sorts = Object.fromEntries((Object.keys(COLUMNS) as Column[]).filter((key) => !bot || !["routes", "contacts", "journeys"].includes(key)).map((key) => [key === "name" ? key : `-${key}`, key === "name" ? "Nomi" : COLUMNS[key]]));
  // A heading that was pressed twice: the choice has to stand in the list too, or the next search would sort by another one.
  sorts[sort] ??= `${COLUMNS[sort.replace("-", "") as Column]} (${sort.startsWith("-") ? "teskari" : "kamidan"})`;

  const most = Math.max(1, ...all.map(({ opens }) => opens));
  const fits = matcher(q);
  // Equal numbers stand in the order of the alphabet.
  const rows = sorted(sorted(all.filter(({ name, slug }) => !fits || fits(name, slug)), "name", { name: ({ name }) => name }), sort, Object.fromEntries((Object.keys(COLUMNS) as Column[]).map((key) => [key, (one: Row) => one[key]])));

  const perFloor = new Map<string, number>(floors.map(({ name }) => [name.uz, 0]));
  const floorNames = new Map(floors.map(({ _id, name }) => [String(_id), name.uz]));
  for (const { floor, opens, routes } of all) {
    if (opens + routes === 0) continue;
    const name = floorNames.get(floor ?? "") ?? GONE;
    perFloor.set(name, (perFloor.get(name) ?? 0) + opens + routes);
  }
  const interest = [...perFloor.values()].reduce((sum, count) => sum + count, 0);

  const categoryNames = new Map(categories.map(({ slug, name }) => [slug, name.uz]));
  const listed = (group: typeof stats.stores, what: string, names: Map<string, string>) =>
    bars(group.flatMap(({ id, numbers }): [string, number][] => (numbers[what] ? [[names.get(id) ?? id, numbers[what]]] : [])));
  const [searches, empty] = [stats.total.searches ?? 0, stats.total.searchesEmpty ?? 0];
  const params = { ...chosen, q, sort };
  const { searchesFixed: fixed = 0, searchesAsked: asked = 0, hintsUsed: used = 0 } = stats.total;

  res.render("admin/analytics-stores", {
    ...page,
    q,
    kept: Object.entries(chosen).flatMap(([name, value]) => (value ? [{ name, value }] : [])),
    clear: link(path, { sort }),
    filtered: Boolean(fits),
    bot,
    // The list has no headings to press on a phone.
    sorts: options(sorts, sort),
    // The first press on a number shows the largest first.
    columns: Object.fromEntries((Object.keys(COLUMNS) as Column[]).map((key) => [key, key !== "name" && sort.replace("-", "") !== key ? { ...column(params, key, COLUMNS[key]), url: `?${address({ ...params, sort: `-${key}` })}` } : column(params, key, COLUMNS[key])])),
    total: all.length,
    rows: rows.map((one) => ({ ...one, url: link(`${path}/${one.slug}`), bar: Math.round((one.opens / most) * 100) })),
    floors: interest > 0 && bars([...perFloor], interest),
    searches: searches > 0 && { parts: twoParts(["Natija bor", searches - empty], ["Natijasiz", empty]), total: number.format(searches) },
    // In the bot one list can be used several times, so the share is never shown above 100%.
    help: fixed + asked > 0 && { fixed: number.format(fixed), asked: number.format(asked), used: number.format(used), share: percent(Math.min(used, fixed + asked), fixed + asked) },
    categorySearches: listed(stats.categories, "searches", categoryNames),
    categoryOpens: listed(stats.categories, "opens", categoryNames),
  });
};

// One store. The address of a store that was deleted meanwhile still opens while there are numbers of it.
export const showOneStore: RequestHandler = async (req, res) => {
  const slug = String(req.params.slug);
  const stores = await readStores();
  const store = stores.find((one) => one.slug === slug);
  // Before the numbers are read: they are asked for by this name.
  if (!/^[a-z0-9-]{1,50}$/.test(slug)) throw new HttpError(404, "No such store");
  const { stats, channel, link, page, today, to } = await analyticsPage(req, `${HOME}/stores/${slug}`, { tab: `${HOME}/stores`, store: slug, together: "pairs" });
  const numbers = stats.stores.find(({ id }) => id === slug)?.numbers;
  // Deleted, and without numbers in just these days: the page says zero instead of breaking under the hand.
  if (!store && !numbers && !(await wasCounted(slug))) throw new HttpError(404, "No such store");

  const names = new Map(stores.map((one) => [one.slug, one.name.uz]));
  const together = Object.entries(stats.pairs).flatMap(([pair, count]): [string, number][] => {
    const both = pair.split("+");
    const other = both.find((one) => one !== slug);
    return both.includes(slug) && other ? [[names.get(other) ?? other, count]] : [];
  });
  // Equal numbers share a place.
  const place = 1 + stats.stores.filter((one) => (one.numbers.opens ?? 0) > (numbers?.opens ?? 0)).length;
  res.render("admin/analytics-store", {
    ...page,
    title: store?.name.uz ?? slug,
    back: link(`${HOME}/stores`),
    figures: [
      figure("Ochilgan", numbers?.opens ?? 0, numbers?.opens ? `Barcha do'konlar orasida ${place}-o'rin` : undefined),
      figure("Qidirilgan", numbers?.searches ?? 0),
      ...(channel === "bot" ? [] : [figure("Marshrut", numbers?.routes ?? 0), figure("Aloqa bosishlar", numbers?.contacts ?? 0), figure("Journey'ga qo'shilgan", numbers?.journeys ?? 0)]),
    ],
    chart: chartOf(stats, "Do'kon sahifasi ochilishi, kunma-kun", to === today),
    together: bars(together).slice(0, TOP),
    bot: channel === "bot",
  });
};

export const showJourneyStats: RequestHandler = async (req, res) => {
  const [{ stats, channel, page }, stores] = await Promise.all([analyticsPage(req, `${HOME}/journeys`, { together: "sets" }), readStores()]);
  const { journeys = 0, journeysDone = 0, journeysStopped = 0, journeysTwoFloors = 0, journeysSuggested = 0 } = stats.total;
  const names = new Map(stores.map(({ slug, name }) => [slug, name.uz]));
  const named = (sums: Record<string, number>) =>
    bars(Object.entries(sums).map(([ids, count]) => [ids.split("+").map((id) => names.get(id) ?? id).join(", "), count])).slice(0, TOP);
  const chosen = stats.stores.reduce((sum, { numbers }) => sum + (numbers.journeys ?? 0), 0);

  // One that was stopped and then finished after all is in both, and one from yesterday may end today: then a share would only confuse.
  const share = (count: number) => (journeys > 0 && journeysDone + journeysStopped <= journeys ? `Boshlanganlarga nisbatan ${percent(count, journeys)}` : undefined);

  res.render("admin/analytics-journeys", {
    ...page,
    bot: channel === "bot",
    started: journeys > 0 || journeysDone + journeysStopped > 0,
    figures: [
      figure("Boshlangan", journeys),
      figure("Oxirigacha yurilgan", journeysDone, share(journeysDone)),
      figure("Erta yakunlangan", journeysStopped, share(journeysStopped)),
      { name: "O'rtacha do'konlar soni", number: journeys ? new Intl.NumberFormat("ru", { maximumFractionDigits: 1 }).format(chosen / journeys) : "–", plain: "Yurish boshlangan paytda" },
      figure("\"Siz uchun\" orqali", journeysSuggested, journeys ? `Boshlanganlarga nisbatan ${percent(journeysSuggested, journeys)}` : undefined),
    ],
    floors: twoParts(["Bir qavatda", journeys - journeysTwoFloors], ["Ikki qavatda", journeysTwoFloors]),
    pairs: named(stats.pairs),
    sets: named(stats.sets),
  });
};
