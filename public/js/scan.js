// Reads a QR code of the building with the camera. journey.js loads this file only when the visitor presses "scan".
// The text of a code is never opened as an address: only the number of one of our places is taken out of it.
const LOOK_EVERY_MS = 150;
// The part of the picture that our own reader looks at.
const SIDE = 480;

// "https://our-site/q/1-03" → { id: "1-03" }. Everything else gets the name of its message.
export function meaningOf(text, sites) {
  let url;
  try {
    url = new URL(text);
  } catch {
    return { problem: "foreign" };
  }
  if (!sites.includes(url.origin)) return { problem: "foreign" };
  if (url.pathname === "/cashier") return { problem: "coupon" };
  const id = /^\/q\/(\d-\d{2})$/.exec(url.pathname)?.[1];
  return id ? { id } : { problem: "foreign" };
}

// Telegram on a phone has its own scanner; inside its window an iPhone may refuse the camera to a page.
const telegram = () => {
  const app = window.Telegram?.WebApp;
  return app && ["ios", "android", "android_x"].includes(app.platform) && app.isVersionAtLeast("6.4") ? app : null;
};

// Android's own reader is quicker; an iPhone has none, there our file does it. It is loaded only then.
async function makeReader() {
  if ("BarcodeDetector" in window && (await BarcodeDetector.getSupportedFormats().catch(() => [])).includes("qr_code")) {
    const detector = new BarcodeDetector({ formats: ["qr_code"] });
    return async (video) => (await detector.detect(video))[0]?.rawValue;
  }
  const { default: decode } = await import("../vendor/qr-0.7.2/decode.js");
  const canvas = document.createElement("canvas");
  canvas.width = canvas.height = SIDE;
  const context = canvas.getContext("2d", { willReadFrequently: true });
  return (video) => {
    // The middle square, as the visitor sees it.
    const side = Math.min(video.videoWidth, video.videoHeight);
    context.drawImage(video, (video.videoWidth - side) / 2, (video.videoHeight - side) / 2, side, side, 0, 0, SIDE, SIDE);
    try {
      return decode(context.getImageData(0, 0, SIDE, SIDE));
    } catch {
      return undefined; // No code in this picture.
    }
  };
}

// "found" gets the number of the place; "say" a message that has to be shown on the page itself.
export async function scan(dialog, found, say) {
  const sites = [location.origin, dialog.dataset.site];
  const app = telegram();
  if (app) {
    app.showScanQrPopup({ text: dialog.querySelector("h2").textContent }, (text) => {
      const { id, problem } = meaningOf(text, sites);
      if (id) found(id);
      else say(dialog.dataset[problem]);
      return true; // Closes the scanner: it has no place for our message.
    });
    return;
  }

  const video = dialog.querySelector("video");
  const line = dialog.querySelector(".qr-problem");
  const problem = (text) => {
    // The same words again would be read aloud again.
    if (line.textContent !== text) line.textContent = text;
    line.hidden = !text;
  };
  let stream;
  let open = true;
  const hide = () => document.hidden && dialog.close();
  const stop = () => {
    open = false;
    stream?.getTracks().forEach((track) => track.stop());
    video.srcObject = null;
    document.removeEventListener("visibilitychange", hide);
  };
  problem("");
  dialog.addEventListener("close", stop, { once: true });
  document.addEventListener("visibilitychange", hide);
  dialog.showModal();
  try {
    stream = await navigator.mediaDevices.getUserMedia({ video: { facingMode: "environment", width: { ideal: 1280 }, height: { ideal: 720 } } });
    // Closed while the browser was still asking.
    if (!open || !dialog.open) return stop();
    video.srcObject = stream;
    await video.play();
    const read = await makeReader();
    while (open) {
      const text = video.readyState >= 2 ? await read(video) : undefined;
      if (!open) return;
      if (!dialog.isConnected) return stop();
      if (text) {
        const meaning = meaningOf(text, sites);
        if (meaning.id) {
          dialog.close();
          return found(meaning.id);
        }
        problem(dialog.dataset[meaning.problem]);
      }
      await new Promise((done) => setTimeout(done, LOOK_EVERY_MS));
    }
  } catch {
    if (!open) return;
    // The window stays and says why; the list is behind it.
    stream?.getTracks().forEach((track) => track.stop());
    open = false;
    problem(dialog.dataset.noCamera);
  }
}
