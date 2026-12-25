// Shared by everything that moves by itself: may it move at all, and has the visitor paused it?
export const calm = matchMedia("(prefers-reduced-motion: reduce)").matches;
// Weak phones and data saving mode. A browser that does not tell counts as strong.
export const weak = navigator.deviceMemory <= 2 || navigator.hardwareConcurrency <= 2 || Boolean(navigator.connection?.saveData);
export const mayMove = !calm && !weak;

// One pause for the whole site, remembered until the tab is closed.
export let paused = sessionStorage.getItem("paused") === "yes";
const buttons = document.querySelectorAll("[data-pause]");

function label() {
  // For movements that are written in the CSS: "on", "paused", or nothing on a weak phone.
  if (mayMove) document.documentElement.dataset.motion = paused ? "paused" : "on";
  for (const button of buttons) {
    button.hidden = !mayMove;
    button.setAttribute("aria-label", paused ? button.dataset.play : button.dataset.pause);
    const [pause, play] = button.children;
    pause.toggleAttribute("hidden", paused);
    play.toggleAttribute("hidden", !paused);
  }
}

for (const button of buttons) {
  button.addEventListener("click", () => {
    paused = !paused;
    sessionStorage.setItem("paused", paused ? "yes" : "no");
    label();
    document.dispatchEvent(new Event("pause:changed"));
  });
}
label();
