// "My progress" page, including reset and account deletion.
import { careers, projects, stages, technologies } from '../data.js';
import { careerHref, esc, techHref } from '../lib/html.js';
import { STATUS_NAMES, isDemonstrated, isStarted, roleReadiness, skillStatus } from '../lib/progress.js';
import * as store from '../store.js';
import { frame, pageHeader, signedIn, storageLabel } from './layout.js';

export function progressPage() {
  const progress = store.getProgress();
  const demonstrated = technologies.filter((tech) => isDemonstrated(progress, tech.name)).length;
  const stageRows = stages
    .map(
      (stage) => `<div class="progress-stage"><div class="stage-top"><h3>${esc(stage.name)}</h3><small>${stage.items.filter((name) => isDemonstrated(progress, name)).length} / ${stage.items.length} demonstrated</small></div>
      <div class="tech-chips">${stage.items
        .map((name) => `<a class="tech-chip ${isDemonstrated(progress, name) ? 'mastered' : isStarted(progress, name) ? 'in-progress' : ''}" href="${techHref(name)}">${esc(name)} <span>${esc(STATUS_NAMES[skillStatus(progress, name)])}</span></a>`)
        .join('')}</div></div>`,
    )
    .join('');
  const careerCards = careers
    .map((career) => {
      const result = roleReadiness(progress, projects, career);
      return `<article class="career-card"><div class="eyebrow">ROLE READINESS ESTIMATE</div><h3>${esc(career.title)}</h3>
        <div class="readiness-line"><strong>${result.percent}%</strong><span>${result.ready} of ${result.total} skills demonstrated with evidence</span></div>
        <div class="bar-wrap" role="progressbar" aria-label="${esc(career.title)} readiness" aria-valuemin="0" aria-valuemax="100" aria-valuenow="${result.percent}"><div class="bar-fill" style="--progress:${result.percent}%"></div></div>
        <a class="quiet-link" href="${careerHref(career.id)}">Review requirements <span aria-hidden="true">↗</span></a></article>`;
    })
    .join('');
  const account = signedIn()
    ? `<section class="panel danger-zone section-spacer"><div class="panel-head"><h2>Your account and data</h2></div>
        <p class="body-copy">Reset clears your recorded progress on every device signed in to this account. Deleting your account permanently removes your sign-in, saved progress and advisor usage records.</p>
        <div class="danger-actions"><button class="outline-btn" data-action="reset">Reset progress and project records</button><button class="danger-btn" data-action="delete-account">Delete account and data</button></div></section>`
    : `<button class="outline-btn section-spacer" data-action="reset">Reset progress and project records saved in this browser</button>`;

  return frame(`<div class="content">
    ${pageHeader('YOUR LEARNING RECORD', 'Progress takes practice.', 'Track your current proficiency and attach evidence as you build it.', `<div class="date-chip">${demonstrated} OF ${technologies.length} DEMONSTRATED</div>`)}
    <div class="panel"><div class="panel-head"><h2>Technology proficiency</h2><span class="stat-label">${storageLabel()}</span></div>${stageRows}</div>
    <div class="privacy-note">A “demonstrated” status is your self-assessment. Role readiness separately checks for project or evidence links and is an estimate, not a hiring guarantee.</div>
    <div class="panel-head section-spacer"><h2>Career readiness snapshots</h2><a class="quiet-link" href="#readiness">View all roles <span aria-hidden="true">↗</span></a></div>
    <div class="career-grid">${careerCards}</div>
    ${account}
  </div>`);
}
