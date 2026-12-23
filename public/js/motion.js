// Smooth entrances. The page is complete without this file: it hides only what the visitor has not seen yet,
// and shows it when it comes into view. Elements to animate are the children of [data-reveal].
const calm = matchMedia("(prefers-reduced-motion: reduce)").matches;
// Weak phones and data saving mode get the page at once. A browser that does not tell counts as strong.
const weak = navigator.deviceMemory <= 2 || navigator.hardwareConcurrency <= 2 || navigator.connection?.saveData;

if (window.gsap && !calm && !weak) {
  const hidden = { opacity: 0, y: 28 };
  // clearProps removes the inline styles afterwards, so the hover effects in main.css work as before.
  const shown = { opacity: 1, y: 0, duration: 0.6, ease: "power3.out", stagger: 0.07, clearProps: "opacity,transform" };

  // If the page is already on the screen, hiding what the visitor sees would look like a blink.
  const painted = performance.getEntriesByName("first-contentful-paint").length > 0;
  const waiting = [...document.querySelectorAll("[data-reveal] > *")].filter(
    (element) => !painted || element.getBoundingClientRect().top > innerHeight,
  );
  gsap.set(waiting, hidden);

  const observer = new IntersectionObserver((entries) => {
    const arrived = entries.filter((entry) => entry.isIntersecting).map((entry) => entry.target);
    if (!arrived.length) return;
    for (const element of arrived) observer.unobserve(element);
    gsap.to(arrived, shown);
  });
  for (const element of waiting) observer.observe(element);

  // search.js has put new cards on the page. Shorter than an entrance: the visitor is typing and waits for them.
  document.addEventListener("stores:shown", (event) => {
    gsap.fromTo(
      event.target.querySelectorAll(".card"),
      { opacity: 0, y: 10 },
      { ...shown, duration: 0.3, stagger: { amount: 0.15 } },
    );
  });
}
