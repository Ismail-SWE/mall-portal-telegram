// The banner video. The picture stays under it, so a visitor sees the building at once, and still sees it if
// the video is not loaded: reduced motion, data saving, a weak phone, a very slow network or an error.
import { mayMove, paused } from "./live.js";

const box = document.querySelector("[data-video]");
const button = box.querySelector("[data-pause]");
// "3g" is not here: Chrome also says it about ordinary home internet with a long delay.
const slow = /2g/.test(navigator.connection?.effectiveType ?? "");

function addVideo() {
  const video = document.createElement("video");
  // Browsers let only a silent video start by itself; iPhones would open it full screen without playsInline.
  Object.assign(video, { src: box.dataset.video, muted: true, loop: true, playsInline: true });
  video.setAttribute("aria-hidden", "true");
  video.addEventListener("playing", () => video.classList.add("playing"), { once: true });
  video.addEventListener("error", () => {
    video.remove();
    button.hidden = true;
  });
  box.querySelector("img").after(video);

  // Off the screen it only uses the battery. A refused play() leaves the picture in place.
  let onScreen = false;
  const update = () => (onScreen && !paused ? video.play().catch(() => {}) : video.pause());
  document.addEventListener("pause:changed", update);
  new IntersectionObserver(([entry]) => {
    onScreen = entry.isIntersecting;
    update();
  }).observe(box);
}

if (mayMove && !slow) {
  // After everything else on the page, so the video never delays the text, the pictures or the search.
  if (document.readyState === "complete") addVideo();
  else addEventListener("load", addVideo);
} else {
  button.hidden = true;
}
