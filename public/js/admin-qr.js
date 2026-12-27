// The QR signs of the admin panel: a PNG of one code, and the print. The code itself is drawn by the server (qrController.ts).
const PIXELS_PER_SQUARE = 40;

// Whole pixels for every square, so the edges stay sharp in any size of print.
async function savePng(id) {
  const drawing = document.querySelector(`[data-code="${id}"]`);
  const size = drawing.viewBox.baseVal.width;
  const canvas = document.createElement("canvas");
  canvas.width = canvas.height = size * PIXELS_PER_SQUARE;
  const context = canvas.getContext("2d");
  context.fillStyle = "#ffffff";
  context.fillRect(0, 0, canvas.width, canvas.height);
  context.scale(PIXELS_PER_SQUARE, PIXELS_PER_SQUARE);
  context.fillStyle = "#000000";
  context.fill(new Path2D(drawing.querySelector("path").getAttribute("d")));
  const file = await new Promise((done) => canvas.toBlob(done, "image/png"));
  const link = document.createElement("a");
  link.href = URL.createObjectURL(file);
  link.download = `qr-${id}.png`;
  link.click();
  // Not at once: the browser may still be reading it.
  setTimeout(() => URL.revokeObjectURL(link.href), 60_000);
}

for (const button of document.querySelectorAll("[data-png]")) {
  button.hidden = false;
  button.addEventListener("click", () => savePng(button.dataset.png));
}
const print = document.querySelector("[data-print]");
if (print) {
  print.hidden = false;
  print.addEventListener("click", () => window.print());
}
