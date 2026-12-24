// "My progress" page, including reset and account deletion.
import { careers, projects, stages, technologies } from '../data.js';
import { careerHref, esc, pageHref, techHref } from '../lib/html.js';
import { roleReadiness, skillStatus } from '../lib/progress.js';
import * as store from '../store.js';
import { readinessLine } from './careers.js';
import { sashStrip } from './learning.js';
import { frame, pageHeader, signedIn, storageLabel } from './layout.js';
import { icon, skillState, roundel, statusName } from './patch.js';
import { curriculumStats, stageProgress } from './map.js';
import { shareSection } from './profile.js';

export function progressPage() {
  const progress = store.getProgress();
  const stats = curriculumStats(progress);
  const demonstrated = technologies.filter((tech) => skillStatus(progress, tech.name) === 'demonstrated').length;
  const stageBlocks = stages
    .map((stage) => {
      const result = stageProgress(progress, stage);
      const items = stage.items
        .map((name) => {
          const { status, evidenced } = skillState(progress, projects, name);
          return `<li><a href="${techHref(name)}">${roundel(status, { size: 20, evidenced })}<span class="pg-name">${esc(name)}</span><span class="pg-status status-${esc(status)}">${evidenced ? 'Evidence added' : esc(statusName(status))}</span></a></li>`;
        })
        .join('');
      return `<section class="progress-stage" aria-label="${esc(stage.name)}"><div class="panel-head"><h3>${esc(stage.name)}</h3><span class="panel-note">${result.done} of ${result.total} must-haves</span></div><ul class="pg-list">${items}</ul></section>`;
    })
    .join('');
  const careerCards = careers
    .map((career) => {
      const result = roleReadiness(progress, projects, career);
      return `<article class="panel career-card"><div class="panel-head"><h3><a href="${careerHref(career.id)}">${esc(career.title)}</a></h3></div>
        ${readinessLine(result)}
        ${sashStrip(progress, career.requirements)}</article>`;
    })
    .join('');
  const account = signedIn()
    ? `<section class="panel danger-zone section-block" aria-labelledby="account-title"><div class="panel-head"><h2 id="account-title">Your account and data</h2></div>
        <p class="muted">Reset clears your recorded progress on every device signed in to this account. Deleting your account permanently removes your sign-in, saved progress and advisor usage records.</p>
        <div class="button-row"><button class="outline-btn" data-action="reset">Reset progress and project records</button><button class="danger-btn" data-action="delete-account">Delete account and data</button></div></section>`
    : `<section class="panel danger-zone section-block" aria-labelledby="account-title"><div class="panel-head"><h2 id="account-title">Your data</h2></div>
        <p class="muted">Everything you record is saved in this browser only.</p>
        <div class="button-row"><button class="outline-btn" data-action="reset">Reset progress saved in this browser</button></div></section>`;

  return frame(`<div class="content">
    ${pageHeader('My progress', `${demonstrated} of ${technologies.length} technologies demonstrated, including ${stats.coreDone} of ${stats.coreTotal} must-haves. A Demonstrated status is your own assessment; readiness also checks for evidence.`, `<span class="panel-note">${storageLabel()}</span>`)}
    <div class="panel progress-panel"><h2 class="visually-hidden">Progress by stage</h2>${stageBlocks}</div>
    <div class="panel-head section-block"><h2>Readiness by role</h2><a class="quiet-link" href="${pageHref('readiness')}">All roles${icon('arrow', 16)}</a></div>
    <div class="career-grid">${careerCards}</div>
    ${shareSection(store.getProfile()?.name)}
    ${account}
  </div>`);
}
