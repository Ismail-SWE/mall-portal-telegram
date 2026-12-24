// The banner video. The picture stays under it, so a visitor sees the building at once, and still sees it if
// nothing may move: reduced motion, data saving, a weak phone or a very slow network.
import { mayMove, paused } from "./live.js";

const box = document.querySelector("[data-video]");
const button = box.querySelector("[data-pause]");
// "3g" is not here: Chrome also says it about ordinary home internet with a long delay.
const slow = /2g/.test(navigator.connection?.effectiveType ?? "");
// A browser that refuses to start a video often agrees after the visitor touches the page.
const GESTURES = ["touchend", "click", "keydown"];

function addVideo() {
  const video = document.createElement("video");
  let onScreen = false;
  let moving; // The animated picture, only when the video was refused or is broken.

  // Off the screen it only uses the battery.
  const update = () => {
    const wanted = onScreen && !paused && !document.hidden;
    if (moving) moving.hidden = paused;
    // The attribute and play() ask for the same thing: some in-app browsers listen to only one of them.
    video.autoplay = wanted;
    if (!wanted) video.pause();
    // Our own pause() also rejects a waiting play(), with AbortError. Only a real refusal needs the picture.
    else video.play().catch((error) => error.name === "NotAllowedError" && showMoving());
  };

  // Phones in battery saving mode and some in-app browsers refuse even a silent video. An animated picture
  // needs no permission. It is as heavy as the video, so nobody else downloads it.
  function showMoving() {
    if (moving) return;
    moving = new Image();
    moving.alt = "";
    moving.className = "moving";
    moving.hidden = paused;
    // Shown when it is complete, so it never opens in strips over the still picture.
    moving.addEventListener("load", () => {
      if (!video.classList.contains("playing")) box.querySelector("img").after(moving);
    });
    // Nothing moves in the banner, so there is nothing to pause.
    moving.addEventListener("error", () => (button.hidden = true));
    moving.src = box.dataset.video.replace(".mp4", ".webp");
  }

  // Browsers let only a silent video start by itself; iPhones would open it full screen without playsinline.
  // Some in-app browsers read the attributes and not the properties, so both are set, before the address.
  video.muted = true;
  for (const name of ["muted", "playsinline", "loop"]) video.setAttribute(name, "");
  video.setAttribute("aria-hidden", "true");
  // The phone layout ends at 40rem. A phone needs fewer pixels, and mobile internet is slower.
  video.src = matchMedia("(max-width: 39.99rem)").matches ? box.dataset.videoSmall : box.dataset.video;

  video.addEventListener("canplay", update, { once: true });
  video.addEventListener(
    "playing",
    () => {
      video.classList.add("playing");
      button.hidden = false;
      for (const name of GESTURES) removeEventListener(name, update);
    },
    { once: true },
  );
  // The video has fully covered the animated picture: it is not needed any more.
  video.addEventListener("transitionend", () => moving?.remove());
  video.addEventListener("error", () => {
    video.remove();
    showMoving();
  });
  box.querySelector("img").after(video);

  for (const name of GESTURES) addEventListener(name, update, { passive: true });
  addEventListener("scroll", update, { passive: true, once: true });
  document.addEventListener("visibilitychange", update);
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
