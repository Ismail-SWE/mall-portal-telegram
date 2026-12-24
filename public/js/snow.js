// Winter decoration: snow falls over every page. It never catches a tap, and it does not run with reduced motion,
// on a weak phone, in data saving mode, on a hidden tab or after the visitor pressed pause.
// The switch for the season is SNOW in src/app.ts.
import { mayMove, paused } from "./live.js";

const FRAME = 1000 / 30; // 30 pictures a second look smooth for slow snow and use half the battery of 60.

function addSnow() {
  const canvas = document.createElement("canvas");
  const context = canvas.getContext("2d");
  if (!context) return;
  canvas.className = "snow";
  canvas.setAttribute("aria-hidden", "true");
  document.body.append(canvas);

  // One six-armed flake, drawn once and then only copied. White lines are seen on the dark green and the pictures,
  // and the wider cool lines under them on the almost white page.
  const flake = document.createElement("canvas");
  flake.width = flake.height = 64;
  const pen = flake.getContext("2d");
  pen.translate(32, 32);
  pen.lineCap = "round";
  for (const [color, line] of [["rgb(110 160 178 / 0.75)", 8], ["#fff", 3]]) {
    pen.strokeStyle = color;
    pen.lineWidth = line;
    pen.beginPath();
    for (let arm = 0; arm < 6; arm++) {
      pen.moveTo(0, 0);
      pen.lineTo(0, -27);
      pen.moveTo(-8, -24);
      pen.lineTo(0, -15);
      pen.lineTo(8, -24);
      pen.rotate(Math.PI / 3);
    }
    pen.stroke();
  }

  let width;
  let height;
  let flakes = [];
  let frame = 0;
  let last = 0;

  const newFlake = () => {
    const size = 14 + Math.random() * 13;
    // Large flakes seem closer, so they fall faster. Speeds are in pixels a second.
    return { x: Math.random() * width, y: Math.random() * height, size, fall: size * 2 + Math.random() * 15, sway: Math.random() * 7 };
  };

  function resize() {
    // Phones change the window height when the address bar hides: the flakes on the screen stay.
    width = innerWidth;
    height = innerHeight;
    const sharp = Math.min(devicePixelRatio || 1, 2);
    canvas.width = width * sharp;
    canvas.height = height * sharp;
    context.setTransform(sharp, 0, 0, sharp, 0, 0);
    const count = Math.min(70, Math.round(width / 18));
    flakes = Array.from({ length: count }, (_, index) => flakes[index] ?? newFlake());
  }

  function draw(now) {
    frame = requestAnimationFrame(draw);
    if (now - last < FRAME - 2) return;
    // After a pause the snow goes on from where it stopped instead of jumping.
    const seconds = Math.min(now - last, 100) / 1000;
    last = now;
    context.clearRect(0, 0, width, height);
    for (const one of flakes) {
      one.y += one.fall * seconds;
      one.x += Math.sin(now / 1500 + one.sway) * 12 * seconds;
      if (one.y > height) Object.assign(one, newFlake(), { y: -one.size });
      context.drawImage(flake, one.x, one.y, one.size, one.size);
    }
  }

  function update() {
    cancelAnimationFrame(frame);
    canvas.hidden = paused;
    if (!paused && !document.hidden) frame = requestAnimationFrame(draw);
  }

  resize();
  addEventListener("resize", resize);
  document.addEventListener("visibilitychange", update);
  document.addEventListener("pause:changed", update);
  update();
}

if (mayMove) {
  // After everything else, so the snow never delays the text and the pictures.
  if (document.readyState === "complete") addSnow();
  else addEventListener("load", addSnow);
}
