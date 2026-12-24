// Owner-only usage stats (#stats). Not linked from the navigation. The data comes from the
// analytics_report() database function, which refuses anyone not listed in analytics_admins.
import { esc } from '../lib/html.js';
import { state } from '../state.js';
import { frame, pageHeader } from './layout.js';

const RANGES = [7, 30, 90];

const ACTION_NAMES = {
  sign_up_opened: 'Opened the sign-up form',
  sign_up: 'Created an account',
  sign_in: 'Signed in',
  local_start: 'Started without an account',
  skill_saved: 'Saved skill progress',
  evidence_rejected: 'GitHub link rejected',
  project_saved: 'Saved a project record',
  career_set: 'Chose a target career',
  job_analysis: 'Analysed a job posting',
  advisor_asked: 'Asked the AI advisor',
  idea_saved: 'Saved an innovation idea',
  account_deleted: 'Deleted their account',
  demo_started: 'Tried the readiness check',
  demo_saved: 'Saved the readiness check',
  profile_published: 'Published a public profile',
  card_downloaded: 'Downloaded a progress card',
  goal_set: 'Set a weekly goal',
};

// Core Web Vitals thresholds (web.dev): [good up to, poor above]. CLS is stored × 1000.
const VITALS = {
  LCP: { name: 'Largest contentful paint', unit: (v) => `${(v / 1000).toFixed(1)} s`, good: 2500, poor: 4000 },
  INP: { name: 'Interaction to next paint', unit: (v) => `${v} ms`, good: 200, poor: 500 },
  CLS: { name: 'Cumulative layout shift', unit: (v) => (v / 1000).toFixed(2), good: 100, poor: 250 },
};
const rating = (metric, value) => (value <= VITALS[metric].good ? 'Good' : value <= VITALS[metric].poor ? 'Needs improvement' : 'Poor');

const PAGE_NAMES = {
  landing: 'Landing page',
  dashboard: 'Overview',
  roadmap: 'Roadmap',
  technologies: 'Technologies',
  tech: 'A technology page',
  careers: 'Career paths',
  career: 'A career page',
  projects: 'Projects',
  project: 'A project page',
  progress: 'My progress',
  readiness: 'Role readiness',
  advisor: 'Roadmap advisor',
  'job-analysis': 'Job analysis',
  innovation: 'Innovation explorer',
};

const num = (value) => Number(value || 0).toLocaleString('en');
const pct = (part, whole) => (whole ? `${Math.round((part / whole) * 100)}%` : '–');
const shortDay = (iso) => new Date(`${iso}T00:00:00Z`).toLocaleDateString('en', { month: 'short', day: 'numeric', timeZone: 'UTC' });

function rangeControl() {
  const buttons = RANGES.map(
    (days) => `<button type="button" data-action="stats-days" data-days="${days}" aria-pressed="${state.stats.days === days}">${days} days</button>`,
  ).join('');
  return `<div class="segmented" role="group" aria-label="Time range">${buttons}</div>`;
}

function tile(label, value, note = '') {
  return `<div class="stat-tile"><span class="stat-label">${esc(label)}</span><strong class="stat-value">${esc(value)}</strong>${note ? `<span class="stat-note">${esc(note)}</span>` : ''}</div>`;
}

/** Daily visitors as a single-series bar chart, with a hover label per bar and a table view. */
function dailyChart(daily) {
  const max = Math.max(1, ...daily.map((d) => d.visitors));
  const width = 720;
  const height = 180;
  const gap = 2;
  const barWidth = Math.max(2, (width - gap * (daily.length - 1)) / daily.length);
  const bars = daily
    .map((d, i) => {
      const h = d.visitors ? Math.max(4, (d.visitors / max) * (height - 8)) : 0;
      const x = i * (barWidth + gap);
      const label = `${shortDay(d.day)}: ${num(d.visitors)} visitors, ${num(d.page_views)} page views, ${num(d.sign_ups)} sign-ups`;
      return `<g class="bar"><rect class="hit" x="${x}" y="0" width="${barWidth + gap}" height="${height}"/><path class="mark" d="${barPath(x, height, barWidth, h)}"/><title>${esc(label)}</title></g>`;
    })
    .join('');
  const rows = daily
    .slice()
    .reverse()
    .map((d) => `<tr><th scope="row">${esc(shortDay(d.day))}</th><td>${num(d.visitors)}</td><td>${num(d.page_views)}</td><td>${num(d.sign_ups)}</td></tr>`)
    .join('');
  return `<figure class="stats-chart">
      <div class="chart-scale"><span>${num(max)}</span><span>0</span></div>
      <svg viewBox="0 0 ${width} ${height}" preserveAspectRatio="none" role="img" aria-label="Visitors per day, highest ${num(max)}">${bars}</svg>
      <figcaption class="chart-axis"><span>${esc(shortDay(daily[0].day))}</span><span>${esc(shortDay(daily[daily.length - 1].day))}</span></figcaption>
    </figure>
    <details class="stats-details"><summary>Show as a table</summary>
      <div class="table-wrap"><table class="stats-table"><thead><tr><th scope="col">Day</th><th scope="col">Visitors</th><th scope="col">Page views</th><th scope="col">Sign-ups</th></tr></thead><tbody>${rows}</tbody></table></div>
    </details>`;
}

/** A bar with a 4px rounded top, anchored square on the baseline. */
function barPath(x, base, w, h) {
  if (!h) return '';
  const r = Math.min(4, w / 2, h);
  const top = base - h;
  return `M${x},${base}V${top + r}Q${x},${top} ${x + r},${top}H${x + w - r}Q${x + w},${top} ${x + w},${top + r}V${base}Z`;
}

function funnel(steps) {
  const first = steps[0]?.visitors || 0;
  const rows = steps
    .map((step, i) => {
      const share = first ? (step.visitors / first) * 100 : 0;
      const prev = i ? steps[i - 1].visitors : 0;
      return `<li><div class="funnel-text"><span>${esc(step.step)}</span><span class="funnel-num"><strong>${num(step.visitors)}</strong>${i ? ` · ${pct(step.visitors, prev)} of previous` : ''}</span></div>
        <div class="funnel-track"><div class="funnel-bar" style="width:${share.toFixed(1)}%"></div></div></li>`;
    })
    .join('');
  return `<ol class="funnel">${rows}</ol>`;
}

function table(caption, columns, rows, empty) {
  if (!rows.length) return `<section class="panel"><div class="panel-head"><h2>${esc(caption)}</h2></div><p class="muted">${esc(empty)}</p></section>`;
  const head = columns.map((c, i) => `<th scope="col"${i ? ' class="num"' : ''}>${esc(c)}</th>`).join('');
  const body = rows.map((cells) => `<tr>${cells.map((c, i) => (i ? `<td class="num">${esc(c)}</td>` : `<th scope="row">${esc(c)}</th>`)).join('')}</tr>`).join('');
  return `<section class="panel"><div class="panel-head"><h2>${esc(caption)}</h2></div><div class="table-wrap"><table class="stats-table"><thead><tr>${head}</tr></thead><tbody>${body}</tbody></table></div></section>`;
}

function report(data) {
  const t = data.totals;
  const tiles = [
    tile('Visitors', num(t.visitors)),
    tile('Sessions', num(t.sessions)),
    tile('Page views', num(t.page_views)),
    tile('Returning visitors', num(t.returning), `${pct(t.returning, t.visitors)} came back on another day`),
    tile('New accounts', num(t.sign_ups), `${num(t.accounts)} accounts in total`),
  ].join('');
  return `<div class="stat-tiles">${tiles}</div>
    <div class="stats-grid">
      <section class="panel stats-wide"><div class="panel-head"><h2>Visitors per day</h2><span class="panel-note">Hover a bar for the day’s numbers</span></div>${dailyChart(data.daily)}</section>
      <section class="panel"><div class="panel-head"><h2>From visit to evidence</h2><span class="panel-note">Visitors who reached each step</span></div>${funnel(data.funnel)}</section>
      ${table('Where visitors came from', ['Source', 'Sessions'], data.sources.map((s) => [s.source, num(s.sessions)]), 'No visits yet.')}
      ${table('Most viewed pages', ['Page', 'Views', 'Visitors'], data.pages.map((p) => [PAGE_NAMES[p.page] || p.page, num(p.views), num(p.visitors)]), 'No page views yet.')}
      ${table('Most viewed technologies', ['Technology', 'Views'], data.topics.map((p) => [p.topic, num(p.views)]), 'No technology pages viewed yet.')}
      ${table('What visitors did', ['Action', 'Times', 'Visitors'], data.actions.filter((a) => a.name !== 'web_vital').map((a) => [ACTION_NAMES[a.name] || a.name, num(a.count), num(a.visitors)]), 'No actions yet.')}
      ${table('Page speed for real visitors (75th percentile)', ['Measure', 'Device', 'Value', 'Rating', 'Visits'], (data.vitals || []).filter((v) => VITALS[v.metric]).map((v) => [VITALS[v.metric].name, v.device[0].toUpperCase() + v.device.slice(1), VITALS[v.metric].unit(v.p75), rating(v.metric, v.p75), num(v.samples)]), 'No speed measurements yet. They arrive as visitors leave their first page.')}
      ${table('Devices', ['Device', 'Visitors'], data.devices.map((d) => [d.device[0].toUpperCase() + d.device.slice(1), num(d.visitors)]), 'No visits yet.')}
    </div>
    <p class="muted stats-foot">Anonymous: each browser gets a random id. No emails, account ids, IP addresses or typed text are stored. Visitors with Do Not Track or Global Privacy Control are not counted, and neither is this browser.</p>`;
}

export function statsPage() {
  const { status, days, data } = state.stats;
  const messages = {
    'signed-out': 'Sign in with the owner account to see usage stats.',
    denied: 'This account is not allowed to see usage stats.',
    error: 'Could not load the stats. Check that the analytics migration is applied, then reload.',
    loading: 'Loading…',
    idle: 'Loading…',
  };
  const since = data?.since ? `Since ${new Date(data.since).toLocaleDateString('en', { month: 'long', day: 'numeric', year: 'numeric' })}` : 'Usage of DevPath';
  const body = status === 'ready' && data ? report(data) : `<section class="panel"><p class="muted" role="status">${esc(messages[status] || messages.error)}</p></section>`;
  return frame(`<div class="content stats-page">
    ${pageHeader('Usage stats', esc(since), status === 'ready' ? rangeControl() : '')}
    ${body}
  </div>`);
}
