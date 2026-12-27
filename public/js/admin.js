// The admin panel works without this file: forms are sent, filters have a button, menus and questions are opened by the
// browser itself. Here only what makes it quicker. No library, and only addresses of this site (see adminSession.ts).

// The files of one release have the same "?v=...".
const version = new URL(document.querySelector('link[rel="stylesheet"]').href).search;
const icon = (id) => `<svg class="icon" aria-hidden="true"><use href="/img/admin-icons.svg${version}#${id}"></use></svg>`;

function button(name, id, press) {
  const made = document.createElement("button");
  made.type = "button";
  made.className = "icon-button";
  made.setAttribute("aria-label", name);
  made.innerHTML = icon(id);
  made.addEventListener("click", press);
  return made;
}

/* The message after a change: can be closed, goes away by itself, and does not come back after a refresh. */
const toast = document.querySelector(".toast");
if (toast) {
  toast.append(button("Xabarni yopish", "close", () => toast.remove()));
  let timer;
  const wait = () => (timer = setTimeout(() => toast.remove(), 9000));
  toast.addEventListener("pointerenter", () => clearTimeout(timer));
  toast.addEventListener("pointerleave", wait);
  wait();
  const address = new URL(location.href);
  address.searchParams.delete("done");
  history.replaceState(null, "", address);
}

// The forms beside the changed part carry the other choices along (statistics): they have to be the new ones too.
function renew(page) {
  const choices = page.querySelector(".choices");
  if (choices) document.querySelector(".choices")?.replaceWith(choices);
  for (const form of document.querySelectorAll(".dates, .filters")) {
    const fresh = page.querySelector(`.${form.classList[0]}`);
    if (!fresh) continue;
    for (const old of form.querySelectorAll("input[type=hidden]")) old.remove();
    form.prepend(...fresh.querySelectorAll("input[type=hidden]"));
  }
}

/* The list follows the search and the filters. The server draws it, so the rules are only there. */
const filters = document.querySelector(".filters");
if (filters) {
  let timer;
  let last;
  // The list follows by itself, so the button is not needed (admin.css).
  filters.classList.add("live");
  const show = async () => {
    clearTimeout(timer);
    last?.abort();
    last = new AbortController();
    const given = [...new FormData(filters)].filter(([, value]) => value !== "");
    const address = `${filters.getAttribute("action")}?${new URLSearchParams(given)}`;
    const list = document.querySelector("#list");
    list.setAttribute("aria-busy", "true");
    try {
      const answer = await fetch(address, { signal: last.signal });
      const page = new DOMParser().parseFromString(await answer.text(), "text/html");
      const fresh = page.querySelector("#list");
      // Logged out meanwhile, or an error: the page itself tells more.
      if (!answer.ok || !fresh) return location.assign(address);
      list.replaceWith(fresh);
      // The links to another time keep the search (statistics).
      renew(page);
      history.replaceState(null, "", address);
    } catch (error) {
      if (error.name !== "AbortError") location.assign(address);
    }
  };
  filters.addEventListener("submit", (event) => {
    event.preventDefault();
    show();
  });
  filters.addEventListener("input", (event) => {
    clearTimeout(timer);
    timer = setTimeout(show, event.target.name === "q" ? 250 : 0);
  });
}

/* The chosen picture is shown large, and the list opens at it. */
const pictures = document.querySelector(".pictures");
if (pictures) {
  const now = pictures.querySelector(".picture-now img");
  pictures.addEventListener("change", (event) => {
    const picture = event.target.closest("label").querySelector("img");
    now.hidden = !picture;
    if (picture) now.src = picture.src;
  });
  const chosen = pictures.querySelector(".picture-list :checked");
  if (chosen) pictures.querySelector(".picture-scroll").scrollTop = chosen.closest("label").offsetTop - 48;
}

/* A second press on the same button must not send the form twice. */
document.addEventListener("submit", (event) => {
  if (event.defaultPrevented) return;
  if (event.target.dataset.sent) return event.preventDefault();
  event.target.dataset.sent = "true";
  // When the admin stops a slow save, the page stays and must work again.
  setTimeout(() => delete event.target.dataset.sent, 10_000);
});
// The page can come back from the memory of the browser, with the form as it was left.
window.addEventListener("pageshow", () => {
  for (const form of document.querySelectorAll("[data-sent]")) delete form.dataset.sent;
});

/* Shows the password while it is typed. */
const password = document.querySelector("#password");
if (password) {
  password.parentElement.classList.add("password");
  const eye = button("Parolni ko'rsatish", "show", () => {
    const seen = password.type === "text";
    password.type = seen ? "password" : "text";
    eye.setAttribute("aria-label", seen ? "Parolni ko'rsatish" : "Parolni yashirish");
    eye.innerHTML = icon(seen ? "show" : "hide");
  });
  password.after(eye);
}

/* On a narrow phone the open tab of the statistics may lie behind the edge. */
document.querySelector(".tabs [aria-current]")?.scrollIntoView({ block: "nearest", inline: "nearest" });

/* By the hour, day, week or month: only this chart changes, the page stays where it is. */
document.addEventListener("click", async (event) => {
  const link = event.target.closest?.(".box .choice a");
  if (!link || event.metaKey || event.ctrlKey || event.shiftKey) return;
  event.preventDefault();
  const box = link.closest(".box");
  box.setAttribute("aria-busy", "true");
  try {
    const answer = await fetch(link.href);
    const page = new DOMParser().parseFromString(await answer.text(), "text/html");
    const fresh = page.getElementById(box.id);
    if (!answer.ok || !fresh) return location.assign(link.href);
    box.replaceWith(fresh);
    fresh.querySelector(".choice [aria-current]").focus({ preventScroll: true });
    renew(page);
    history.replaceState(null, "", link.href.split("#")[0]);
  } catch {
    location.assign(link.href);
  }
});
