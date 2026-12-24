// Public profile (/u/?h=handle) and the owner's sharing controls on "My progress".
// The public view comes from the public_profile() database function: only skills marked
// Demonstrated with an https evidence link, and completed projects with a link.
import { careers, projects, technologies } from '../data.js';
import { careerHref, esc, externalLink, pageHref, projectHref, techHref } from '../lib/html.js';
import { roleReadiness } from '../lib/progress.js';
import { HANDLE_PATTERN, cleanHandle, profileProgress } from '../lib/profile-data.js';
import { getBase } from '../lib/routes.js';
import { state } from '../state.js';
import { cloud } from '../sync.js';
import { brand, signedIn } from './layout.js';
import { icon, readinessRing, roundel } from './patch.js';

export { HANDLE_PATTERN, cleanHandle, profileProgress };

/** The public address of a profile. */
export const profileUrl = (handle) => `${location.origin}${getBase()}u/?h=${encodeURIComponent(handle)}`;

function shell(content) {
  return `<div class="shell profile-shell">
  <header class="topbar"><div class="topbar-inner">${brand()}
    <div class="top-actions"><a class="primary-btn on-dark" href="${pageHref('home')}">Make your own</a></div>
  </div></header>
  <main id="main" tabindex="-1" class="profile-main">${content}</main>
  <footer class="profile-foot"><p>DevPath is a free DevOps roadmap that only counts a skill once there is work to show for it. <a href="${pageHref('roadmap')}">See the roadmap</a>.</p></footer>
</div>`;
}

const message = (title, text) =>
  shell(`<div class="profile-message"><h1>${title}</h1><p class="lede">${text}</p><a class="outline-btn" href="${pageHref('roadmap')}">Open the roadmap${icon('arrow', 16)}</a></div>`);

export function publicProfilePage() {
  const view = state.publicProfile;
  if (!cloud) return message('Profiles aren’t available here', 'This copy of DevPath isn’t connected to the server that stores public profiles.');
  if (!view.handle) return message('No profile chosen', 'A profile address ends with ?h= and the learner’s handle.');
  if (view.status === 'loading' || view.status === 'idle') return shell(`<div class="profile-message" aria-busy="true"><h1>Loading @${esc(view.handle)}…</h1></div>`);
  if (view.status === 'error') return message('Couldn’t load this profile', 'Check your connection and reload the page.');
  if (view.status === 'missing' || !view.data) return message('Profile not found', `Nobody has published a DevPath profile as @${esc(view.handle)}. It may have been unpublished.`);

  const data = view.data;
  const progress = profileProgress(data);
  const career = careers.find((item) => item.id === data.targetCareer) || null;
  const known = new Map(technologies.map((tech) => [tech.name, tech]));
  const skills = data.skills.filter((skill) => known.has(skill.name) && /^https:\/\//.test(skill.evidence));
  const done = data.projects.map((record) => ({ record, project: projects.find((item) => item.id === record.id) })).filter((item) => item.project);
  const readiness = career ? roleReadiness(progress, projects, career) : null;

  const skillItems = skills.length
    ? `<ul class="proof-skills">${skills
        .map((skill) => `<li>${roundel('demonstrated', { size: 32, evidenced: true })}<div><a class="proof-skill-name" href="${techHref(skill.name)}">${esc(skill.name)}</a>${externalLink(skill.evidence, linkLabel(skill.evidence))}</div></li>`)
        .join('')}</ul>`
    : `<p class="muted">No skills with evidence yet. They appear here once @${esc(data.handle)} marks a skill Demonstrated and links the work.</p>`;
  const projectItems = done.length
    ? `<section class="profile-section" aria-labelledby="pp-projects"><h2 id="pp-projects">Finished projects</h2><ul class="proof-projects">${done
        .map(({ record, project }) => `<li><a href="${projectHref(project.id)}">${esc(project.title)}</a><span class="muted"> · ${esc(project.level)}</span><div class="proof-links">${/^https:\/\//.test(record.repository) ? externalLink(record.repository, 'Repository') : ''}${/^https:\/\//.test(record.deployment) ? externalLink(record.deployment, 'Live deployment') : ''}</div></li>`)
        .join('')}</ul></section>`
    : '';
  const role = readiness
    ? `<section class="panel profile-role" aria-labelledby="pp-role"><div class="ready-row">${readinessRing(readiness.ready, readiness.total, { size: 72 })}<div><h2 id="pp-role">${esc(career.title)}</h2><p><strong>${readiness.ready} of ${readiness.total}</strong> core requirements backed by linked work. <a href="${careerHref(career.id)}">What the role needs</a></p></div></div></section>`
    : '';

  return shell(`<div class="profile-head">
      <h1>${esc(data.name)}</h1>
      <p class="profile-handle">@${esc(data.handle)} · learning DevOps on DevPath since ${esc(formatDate(data.since))}</p>
      <p class="lede"><strong>${skills.length}</strong> ${skills.length === 1 ? 'skill' : 'skills'} proven with linked work${done.length ? `, <strong>${done.length}</strong> finished ${done.length === 1 ? 'project' : 'projects'}` : ''}.</p>
    </div>
    ${role}
    <section class="profile-section" aria-labelledby="pp-skills"><h2 id="pp-skills">Proven skills</h2>${skillItems}</section>
    ${projectItems}
    <p class="fine-print profile-note">Each skill links to the work offered as proof. DevPath doesn’t grade the work: open the links to judge it. Updated ${esc(formatDate(data.updated))}.</p>`);
}

function linkLabel(url) {
  try {
    const parsed = new URL(url);
    const path = parsed.pathname.replace(/\/+$/, '');
    return `${parsed.hostname.replace(/^www\./, '')}${path.length > 1 ? path : ''}`.slice(0, 60);
  } catch {
    return 'Evidence';
  }
}

function formatDate(iso) {
  const date = new Date(`${iso}T00:00:00`);
  return Number.isNaN(date.getTime()) ? '' : date.toLocaleDateString('en-GB', { month: 'long', year: 'numeric' });
}

/* ---------- Owner controls on "My progress" ---------- */

/** The "Share your progress" section: progress card, and the public profile for signed-in learners. */
export function shareSection(defaultName) {
  const own = state.ownProfile;
  let profile;
  if (!cloud) profile = '<p class="muted">Public profiles need the hosted version of DevPath.</p>';
  else if (!signedIn()) profile = `<p class="muted">A public profile lists the skills you’ve proven, each with its link, at an address you can share. It needs a free account so the page stays up to date.</p><div class="button-row"><button class="outline-btn" data-action="auth" data-mode="sign_up">Create a free account</button></div>`;
  else if (own.status === 'loading' || own.status === 'idle') profile = '<p class="muted" aria-busy="true">Checking your public profile…</p>';
  else if (own.status === 'error') profile = '<p class="muted">Couldn’t check your public profile. Reload the page to try again.</p>';
  else profile = profileForm(own.data, defaultName);
  return `<section class="panel section-block share-panel" id="share" aria-labelledby="share-title">
    <div class="panel-head"><h2 id="share-title">Share your progress</h2></div>
    <div class="share-grid">
      <div class="share-card-block">
        <h3>Progress card</h3>
        <p class="muted">An image of your readiness and proven skills, sized for LinkedIn and X posts.</p>
        <button class="outline-btn" data-action="download-card">Download image</button>
      </div>
      <div class="share-profile-block">
        <h3>Public profile</h3>
        ${profile}
      </div>
    </div>
  </section>`;
}

function profileForm(data, defaultName) {
  const fields = `<label><span class="label-text">Handle <span class="field-hint">(3–30 lower-case letters, numbers or hyphens)</span></span><input name="handle" required minlength="3" maxlength="30" pattern="${HANDLE_PATTERN}" autocomplete="off" autocapitalize="none" spellcheck="false" value="${esc(data?.handle || '')}"></label>
    <label><span class="label-text">Name shown</span><input name="display_name" required maxlength="60" autocomplete="name" value="${esc(data?.display_name || defaultName || '')}"></label>`;
  if (!data) {
    return `<p class="muted">Off until you publish it. It shows the name and handle you choose, your target role, and only the skills you’ve marked Demonstrated with an evidence link. Your email, notes and everything else stay private.</p>
      <form class="stack-form" data-form="public-profile">${fields}<div class="button-row"><button class="primary-btn" type="submit">Publish profile</button></div></form>`;
  }
  const url = profileUrl(data.handle);
  const badgeUrl = badgeImageUrl(data.handle);
  const badge = `[![DevPath: skills proven](${badgeUrl})](${url})`;
  return `<p class="share-live">Live at <a href="${esc(url)}">${esc(url.replace(/^https?:\/\//, ''))}</a></p>
    <div class="button-row">
      <button class="outline-btn" data-action="copy-text" data-text="${esc(url)}" data-done="Profile link copied">Copy link</button>
      <a class="outline-btn" href="https://www.linkedin.com/sharing/share-offsite/?url=${encodeURIComponent(url)}" target="_blank" rel="noopener noreferrer">Share on LinkedIn</a>
      ${badgeUrl ? `<button class="outline-btn" data-action="copy-text" data-text="${esc(badge)}" data-done="Badge Markdown copied: paste it into your GitHub README">Copy README badge</button>` : ''}
    </div>
    <details class="share-edit" data-keep="share-edit"${state.openDetails.has('share-edit') ? ' open' : ''}><summary>Change or unpublish</summary>
      <form class="stack-form" data-form="public-profile">${fields}<div class="button-row"><button class="primary-btn" type="submit">Save changes</button><button class="danger-btn" type="button" data-action="unpublish-profile">Unpublish</button></div></form>
    </details>`;
}

/** A shields.io badge that reads the live count from the profile_badge() database function. */
export function badgeImageUrl(handle) {
  const config = window.DEVPATH_SUPABASE_CONFIG || {};
  if (!config.url || !config.anonKey) return '';
  const endpoint = `${config.url}/rest/v1/rpc/profile_badge?h=${encodeURIComponent(handle)}&apikey=${encodeURIComponent(config.anonKey)}`;
  return `https://img.shields.io/endpoint?url=${encodeURIComponent(endpoint)}`;
}
