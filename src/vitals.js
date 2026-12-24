// Real-world page speed: the three Core Web Vitals for the first page of each visit, measured in the
// visitor's browser and sent through the same anonymous analytics (so the same opt-outs apply).
//   LCP  largest contentful paint, ms     (good ≤ 2500)
//   INP  slowest interaction, ms          (good ≤ 200)
//   CLS  cumulative layout shift, ×1000   (good ≤ 100, i.e. 0.1)
// Sent once, when the page is first hidden. Browsers without these APIs send nothing.
import { track } from './analytics.js';

const SESSION_FLAG = 'devpath.vitals-sent';

function deviceClass() {
  const width = window.innerWidth || 0;
  return width < 640 ? 'mobile' : width < 1024 ? 'tablet' : 'desktop';
}

function observe(type, callback, options = {}) {
  try {
    if (!PerformanceObserver.supportedEntryTypes?.includes(type)) return;
    new PerformanceObserver((list) => list.getEntries().forEach(callback)).observe({ type, buffered: true, ...options });
  } catch {
    // Not supported here.
  }
}

export function measureVitals() {
  if (typeof PerformanceObserver === 'undefined') return;
  try {
    if (sessionStorage.getItem(SESSION_FLAG)) return; // the first page of a visit is the one that matters
    sessionStorage.setItem(SESSION_FLAG, '1');
  } catch {
    return;
  }
  let lcp = 0;
  let inp = 0;
  let cls = 0;
  let windowValue = 0;
  let windowStart = 0;
  let windowLast = 0;
  observe('largest-contentful-paint', (entry) => (lcp = entry.startTime));
  observe('event', (entry) => entry.interactionId && (inp = Math.max(inp, entry.duration)), { durationThreshold: 40 });
  observe('layout-shift', (entry) => {
    if (entry.hadRecentInput) return;
    // Shifts within 1 s of each other, over at most 5 s, form one window; CLS is the worst window.
    if (windowValue && entry.startTime - windowLast < 1000 && entry.startTime - windowStart < 5000) windowValue += entry.value;
    else {
      windowValue = entry.value;
      windowStart = entry.startTime;
    }
    windowLast = entry.startTime;
    cls = Math.max(cls, windowValue);
  });
  let sent = false;
  const send = () => {
    if (sent || document.visibilityState !== 'hidden') return;
    sent = true;
    const device = deviceClass();
    if (lcp) track('web_vital', { page: `LCP:${device}`, detail: String(Math.round(lcp)) });
    if (inp) track('web_vital', { page: `INP:${device}`, detail: String(Math.round(inp)) });
    track('web_vital', { page: `CLS:${device}`, detail: String(Math.round(cls * 1000)) });
  };
  // Registered before analytics' own flush-on-hide listener runs, so these join that batch.
  document.addEventListener('visibilitychange', send, { capture: true });
}
