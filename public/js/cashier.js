// The panel of the tills works without this file too: the code is typed and the forms are sent by the browser. Here are the camera
// and the answers without reloading the page, so the camera needs to be allowed only once and a lost connection loses nothing.

const COUPON = /\/cashier#([0-9A-Z]{8}\d{4})$/;
const WAIT_MS = 10_000;
const LOOK_EVERY_MS = 150;

const find = (selector) => document.querySelector(selector);

function say(text) {
  const problem = find("[data-problem]");
  if (!problem) return;
  problem.querySelector("span").textContent = text;
  problem.hidden = !text;
}

/* Pages */

let busy = false;

// The ticket in the form carries the number of the operation, so sending the same form again is safe (src/services/couponService.ts).
async function open(url, options = {}) {
  if (busy) return;
  busy = true;
  const main = find("main");
  main.setAttribute("aria-busy", "true");
  say("");
  try {
    const answer = await fetch(url, { ...options, signal: AbortSignal.timeout(WAIT_MS) });
    const page = new DOMParser().parseFromString(await answer.text(), "text/html");
    // Not a page of the panel, for example an error of the network between.
    if (!page.querySelector("body.till main")) throw new Error(`Status ${answer.status}`);
    closeCamera();
    document.body.replaceWith(document.adoptNode(page.body));
    // A refresh must show the first page, not send the form again.
    history.replaceState(null, "", new URL(answer.url).pathname === "/cashier/login" ? "/cashier/login" : "/cashier");
    scrollTo(0, 0);
    start();
  } catch {
    main.removeAttribute("aria-busy");
    if (main.isConnected) {
      say(main.dataset.offline);
      find(":popover-open")?.hidePopover();
    }
  } finally {
    busy = false;
  }
}

document.addEventListener("submit", (event) => {
  const form = event.target;
  // Coming in and going out changes the cookie: a whole new page is simpler and surer.
  if (/\/log(in|out)$/.test(form.action)) return;
  event.preventDefault();
  open(form.action, { method: "POST", body: new URLSearchParams(new FormData(form)) });
});

document.addEventListener("click", (event) => {
  const link = event.target.closest?.('main a[href="/cashier"]');
  if (!link || event.metaKey || event.ctrlKey) return;
  event.preventDefault();
  open(link.href);
});

function check(code) {
  const form = find("[data-check]");
  form.elements.code.value = code;
  form.requestSubmit();
}

/* Camera */

let stream;
let allowed = false;
let closeCamera = () => {};

// Android's own reader is quicker; an iPhone has none, there our file does it. It is loaded only then.
async function makeReader() {
  if ("BarcodeDetector" in window && (await BarcodeDetector.getSupportedFormats().catch(() => [])).includes("qr_code")) {
    const detector = new BarcodeDetector({ formats: ["qr_code"] });
    return async (video) => (await detector.detect(video))[0]?.rawValue;
  }
  const { default: decode } = await import("/vendor/qr-0.7.2/decode.js");
  const canvas = document.createElement("canvas");
  canvas.width = canvas.height = 480;
  const context = canvas.getContext("2d", { willReadFrequently: true });
  return (video) => {
    // The middle square, as the cashier sees it.
    const side = Math.min(video.videoWidth, video.videoHeight);
    context.drawImage(video, (video.videoWidth - side) / 2, (video.videoHeight - side) / 2, side, side, 0, 0, 480, 480);
    try {
      return decode(context.getImageData(0, 0, 480, 480));
    } catch {
      return undefined; // No code in this picture.
    }
  };
}

async function openCamera(section) {
  const video = section.querySelector("video");
  const button = section.querySelector("button");
  let open = true;
  closeCamera = () => {
    open = false;
    stream?.getTracks().forEach((track) => track.stop());
    stream = undefined;
  };
  button.hidden = true;
  try {
    const opened = await navigator.mediaDevices.getUserMedia({ video: { facingMode: "environment", width: { ideal: 1280 }, height: { ideal: 720 } } });
    // Meanwhile a typed code was sent, or the page left.
    if (!open) return opened.getTracks().forEach((track) => track.stop());
    stream = opened;
    allowed = true;
    video.srcObject = stream;
    await video.play();
    const read = await makeReader();
    while (open) {
      const text = video.readyState >= 2 && !busy ? await read(video) : undefined;
      if (!open) return;
      const code = COUPON.exec(text ?? "")?.[1];
      if (code) check(code);
      else if (text) say(section.dataset.foreign);
      await new Promise((done) => setTimeout(done, code ? 1500 : LOOK_EVERY_MS));
    }
  } catch {
    if (!open) return;
    closeCamera();
    button.hidden = false;
    say(section.dataset.noCamera);
  }
}

// Another app in front: the camera is let go, and comes back with the page.
document.addEventListener("visibilitychange", () => {
  const section = find("[data-camera]");
  if (!section || !allowed) return;
  if (document.hidden) closeCamera();
  else if (!stream) openCamera(section);
});

async function start() {
  const section = find("[data-camera]");
  if (!section) return;
  // The phone's own camera app read the coupon and opened this address.
  const code = COUPON.exec(location.href)?.[1];
  if (code) {
    history.replaceState(null, "", "/cashier");
    return check(code);
  }
  if (!navigator.mediaDevices?.getUserMedia) return;
  section.hidden = false;
  section.querySelector("button").addEventListener("click", () => openCamera(section));
  // Asks nothing by itself: only when the cashier has allowed it before.
  const known = await navigator.permissions?.query({ name: "camera" }).catch(() => null);
  if ((allowed || known?.state === "granted") && section.isConnected && !stream) openCamera(section);
}

addEventListener("hashchange", start);
start();
