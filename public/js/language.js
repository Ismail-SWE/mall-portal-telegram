// The language switch slides over while the page in the other language is on its way. Without this file it is an ordinary link.
const box = document.querySelector(".language");

box?.querySelector("a").addEventListener("click", (event) => {
  // A new tab or window: this page stays in its language.
  if (event.ctrlKey || event.metaKey || event.shiftKey || event.altKey) return;
  box.dataset.moving = "";
});

// "Back" can bring this page from the browser's memory as it was left.
addEventListener("pageshow", () => delete box?.dataset.moving);
