// What the map and the journey share around the scanner. scan.js itself is loaded only when somebody presses the button.

// A short message over the page, for a few seconds.
export function say(text) {
  document.querySelector(".qr-toast")?.remove();
  const toast = document.createElement("p");
  toast.className = "qr-toast";
  toast.setAttribute("role", "status");
  document.body.append(toast);
  toast.textContent = text;
  setTimeout(() => toast.remove(), 5000);
}

// Only on a phone or a tablet: nobody carries a computer to the wall.
export function showScanButtons(root) {
  const possible = matchMedia("(pointer: coarse)").matches && (navigator.mediaDevices?.getUserMedia || window.Telegram?.WebApp);
  for (const button of root.querySelectorAll("[data-scan]")) button.hidden = !possible;
}
