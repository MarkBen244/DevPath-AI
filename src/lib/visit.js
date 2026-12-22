// Where a visit came from, reduced to what analytics needs: the referring site's host (never the
// page path or query) and the utm_source tag, if the link had one.

const clip = (value, max) => (value ? String(value).slice(0, max) : null);

export function visitSource(referrer, search, ownHost) {
  let host = null;
  try {
    const url = new URL(referrer);
    if (/^https?:$/.test(url.protocol) && url.hostname !== ownHost) host = url.hostname.replace(/^www\./, '');
  } catch {
    // No referrer, or not a URL.
  }
  const utm = new URLSearchParams(search || '').get('utm_source');
  return { referrer: clip(host, 100), utm_source: clip(utm && utm.trim().toLowerCase(), 60) };
}
