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

/** Render an external link that opens in a new tab without leaking the opener. */
export const externalLink = (url, label, className = '') =>
  `<a ${className ? `class="${className}" ` : ''}href="${esc(url)}" target="_blank" rel="noopener noreferrer">${esc(label)} <span aria-hidden="true">↗</span><span class="visually-hidden"> (opens in a new tab)</span></a>`;
