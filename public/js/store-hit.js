// A copy of the slim store row (views/partials/store-hit.hbs) filled with one store of /api/search.
// textContent never runs HTML, so a store name cannot inject code.
export function makeHit(row, store) {
  const item = row.cloneNode(true);
  item.querySelector("a").href = store.url;
  for (const field of item.querySelectorAll("[data-field]")) field.textContent = store[field.dataset.field];
  const image = item.querySelector("img");
  if (store.imageUrl) image.src = store.imageUrl;
  else image.remove();
  return item;
}
