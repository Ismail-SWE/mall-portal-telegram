// @vitest-environment happy-dom
import { beforeEach, expect, it, vi } from "vitest";
import { meaningOf, scan } from "../../public/js/scan.js";

const SITES = ["https://mall.example", undefined];
const DIALOG = `<dialog data-foreign="foreign!" data-coupon="coupon!" data-no-camera="no camera!" data-site="https://mall.example">
  <h2>Aim</h2><video></video><p class="qr-problem" hidden></p></dialog>`;
let dialog;
let track;

beforeEach(() => {
  document.body.innerHTML = DIALOG;
  dialog = document.querySelector("dialog");
  track = { stop: vi.fn() };
  const video = dialog.querySelector("video");
  video.play = async () => {};
  Object.defineProperty(video, "readyState", { value: 4 });
  Object.defineProperty(video, "srcObject", { value: null, writable: true });
  Object.defineProperty(navigator, "mediaDevices", { configurable: true, value: { getUserMedia: vi.fn(async () => ({ getTracks: () => [track] })) } });
  delete window.Telegram;
});
// What the camera sees, one text after another.
const camera = (...texts) => {
  globalThis.BarcodeDetector = window.BarcodeDetector = class {
    static getSupportedFormats = async () => ["qr_code"];
    detect = async () => [{ rawValue: texts.length > 1 ? texts.shift() : texts[0] }].filter(({ rawValue }) => rawValue);
  };
};

it("takes only the number of a place out of a code of our own site", () => {
  expect(meaningOf("https://mall.example/q/1-03", SITES)).toEqual({ id: "1-03" });
  expect(meaningOf("https://mall.example/cashier#ABCD23451234", SITES)).toEqual({ problem: "coupon" });
  for (const text of ["", "1-03", "https://evil.example/q/1-03", "https://mall.example.evil.example/q/1-03", "https://mall.example@evil.example/q/1-03", "http://mall.example/q/1-03", "https://mall.example/q/1-03/x", "https://mall.example/q/z-1-02", "https://mall.example/uz/admin", "javascript:alert(1)", "undefined", "null", "data:text/html,/q/1-03"]) {
    expect(meaningOf(text, SITES), text).toEqual({ problem: "foreign" });
  }
});

it("tells about a wrong code, waits for the right one, then lets the camera go", async () => {
  camera(undefined, "https://evil.example/q/1-01", "https://mall.example/q/2-02");
  const found = vi.fn();
  const words = [];
  new MutationObserver(() => words.push(dialog.querySelector(".qr-problem").textContent)).observe(dialog.querySelector(".qr-problem"), { childList: true });
  await scan(dialog, found);
  expect(found.mock.calls).toEqual([["2-02"]]);
  expect(words).toContain("foreign!");
  expect(track.stop).toHaveBeenCalled();
  expect(dialog.open).toBe(false);
});

it("closing the window stops the camera, also while the browser still asks for permission", async () => {
  let allow;
  navigator.mediaDevices.getUserMedia = () => new Promise((done) => (allow = () => done({ getTracks: () => [track] })));
  const found = vi.fn();
  const scanning = scan(dialog, found);
  dialog.close();
  allow();
  await scanning;
  expect(track.stop).toHaveBeenCalled();
  expect(found).not.toHaveBeenCalled();
});

it("without permission the window says what to do", async () => {
  navigator.mediaDevices.getUserMedia = async () => {
    throw new Error("NotAllowedError");
  };
  await scan(dialog, vi.fn());
  expect(dialog.querySelector(".qr-problem").textContent).toBe("no camera!");
  expect(dialog.open).toBe(true);
});

it("inside Telegram on a phone its own scanner is used", async () => {
  let answer;
  window.Telegram = { WebApp: { platform: "ios", isVersionAtLeast: () => true, showScanQrPopup: ({ text }, back) => ((answer = back), expect(text).toBe("Aim")) } };
  const [found, say] = [vi.fn(), vi.fn()];
  await scan(dialog, found, say);
  expect(navigator.mediaDevices.getUserMedia).not.toHaveBeenCalled();
  expect(answer("https://mall.example/cashier#ABCD23451234")).toBe(true);
  expect(say).toHaveBeenCalledWith("coupon!");
  expect(answer("https://mall.example/q/1-05")).toBe(true);
  expect(found.mock.calls).toEqual([["1-05"]]);
});
