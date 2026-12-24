// index.html refers to its files with relative URLs (styles.css, src/main.js), which only resolve
// from the site root. A page served at a deeper path (/DevPath-AI/tech/docker/) needs them absolute.

/** Rewrite relative href/src attributes to start at the site's base path ("/" or "/DevPath-AI/"). */
export function absolutizeAssets(html, base) {
  return html.replace(/\b(href|src)="(?![a-z][a-z0-9+.-]*:|\/|#)([^"]+)"/gi, (_, attr, path) => `${attr}="${base}${path}"`);
}
