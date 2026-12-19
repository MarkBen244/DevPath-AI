// Small, purposeful motion on arrival at a page. Numbers count up from zero once;
// everything already shows its final value, so nothing depends on this running.

const reducedMotion = () => window.matchMedia('(prefers-reduced-motion: reduce)').matches;
const easeOut = (t) => (t === 1 ? 1 : 1 - 2 ** (-10 * t));

function countUp(element, duration = 700) {
  const target = Number(element.dataset.count);
  if (!Number.isFinite(target) || target <= 0) return;
  const start = performance.now();
  const step = (now) => {
    if (!element.isConnected) return;
    const t = Math.min(1, (now - start) / duration);
    element.textContent = String(Math.round(target * easeOut(t)));
    if (t < 1) requestAnimationFrame(step);
  };
  element.textContent = '0';
  requestAnimationFrame(step);
}

/** Run the entrance motion for a freshly rendered route. */
export function playEntrance(root) {
  if (reducedMotion()) return;
  root.querySelectorAll('[data-count]').forEach((element) => countUp(element));
}
