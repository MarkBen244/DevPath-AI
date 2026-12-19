// Small, dependency-free helpers for building HTML strings safely.

const ESCAPES = { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' };

/** Escape any value for use in HTML text or a quoted attribute. */
export const esc = (value) => String(value ?? '').replace(/[&<>"']/g, (c) => ESCAPES[c]);

/** Return the URL if it is an absolute http(s) URL, otherwise an empty string. */
export function safeHttpUrl(value) {
  try {
    const url = new URL(String(value || ''));
    return ['https:', 'http:'].includes(url.protocol) ? url.href : '';
  } catch {
    return '';
  }
}

export const techHref = (name) => `#tech/${encodeURIComponent(name)}`;
export const projectHref = (id) => `#project/${encodeURIComponent(id)}`;
export const careerHref = (id) => `#career/${encodeURIComponent(id)}`;
/** A technology's position on the roadmap map. */
export const mapHref = (id) => `#roadmap/${encodeURIComponent(id)}`;

const EXTERNAL_ICON =
  '<svg class="icon" width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" focusable="false"><path d="M7 17 17 7M8.5 7H17v8.5"/></svg>';

/** Render an external link that opens in a new tab without leaking the opener. */
export const externalLink = (url, label, className = '') =>
  `<a class="ext-link${className ? ` ${className}` : ''}" href="${esc(url)}" target="_blank" rel="noopener noreferrer">${esc(label)}${EXTERNAL_ICON}<span class="visually-hidden"> (opens in a new tab)</span></a>`;
