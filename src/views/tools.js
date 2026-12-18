// Roadmap advisor and job-requirement analysis.
import { careers, jobBoards, projects, technologies } from '../data.js';
import { careerHref, esc, externalLink, projectHref, safeHttpUrl, techHref } from '../lib/html.js';
import { STATUS_NAMES, hasEvidence, recommendNextSteps, skillStatus } from '../lib/progress.js';
import { state } from '../state.js';
import * as store from '../store.js';
import { cloud } from '../sync.js';
import { frame, pageHeader, signedIn, targetCareer } from './layout.js';

export const ADVISOR_MONTHLY_LIMIT = 25;

export function advisorPage() {
  const progress = store.getProgress();
  const career = targetCareer();
  const suggested = recommendNextSteps(progress, technologies, career, 3);
  const suggestedProjects = projects.filter((project) => career.projects.includes(project.id) && progress.projects[project.id]?.status !== 'completed').slice(0, 2);

  const aiPanel = signedIn()
    ? `<p class="body-copy">Your question is sent with this role’s requirements and your self-reported skill statuses. Repository URLs and your email are not included.</p>
       <form data-form="advisor"><label class="advisor-question-label">Your question<textarea name="message" rows="3" minlength="2" maxlength="1200" required placeholder="What should I focus on next for this role?">${esc(state.advisorQuestion)}</textarea></label>
       <button class="primary-btn" type="submit" ${state.advisorLoading ? 'disabled aria-busy="true"' : ''}>${state.advisorLoading ? 'Thinking…' : 'Ask advisor <span aria-hidden="true">↗</span>'}</button></form>
       <div aria-live="polite">${state.advisorAnswer ? `<div class="advisor-answer">${esc(state.advisorAnswer)}</div>` : ''}</div>`
    : `<p class="body-copy">The rules-based recommendations above work now. To enable conversational AI, configure Supabase Auth, deploy the protected roadmap-advisor function, and give it a model provider (OpenAI, Ollama, Groq, OpenRouter or any OpenAI-compatible API) through server-side secrets. Hosted models may incur API charges.</p>
       ${cloud ? '<button class="outline-btn" data-action="auth" data-mode="sign_in">Sign in to your account</button>' : '<span class="tag">AI SERVICE NOT CONFIGURED</span>'}`;

  return frame(`<div class="content">
    ${pageHeader('PERSONALIZED ROADMAP GUIDANCE', 'Choose a useful next step.', 'Recommendations use your saved progress and target role. This part is rules-based; ask the AI advisor below when your account is connected.')}
    <section class="panel target-panel"><div><div class="eyebrow">YOUR TARGET ROLE</div><h2>${esc(career.title)}</h2><p>${esc(career.summary)}</p></div>
      <label>Change target<select data-change="career">${careers.map((item) => `<option value="${esc(item.id)}" ${item.id === career.id ? 'selected' : ''}>${esc(item.title)}</option>`).join('')}</select></label></section>
    <div class="advisor-layout">
      <section class="panel"><div class="panel-head"><h2>Recommended milestones</h2><span class="stat-label">Based on this role’s skill map</span></div>
        ${suggested.length ? suggested.map((item, index) => `<article class="recommendation"><span class="recommend-number" aria-hidden="true">0${index + 1}</span><div><h3>${esc(item.name)}</h3><p>${esc(item.reason)}</p></div><a class="quiet-link" href="${techHref(item.name)}">Open reference <span aria-hidden="true">↗</span></a></article>`).join('') : '<p class="body-copy">You have demonstrated all the mapped skills for this path. Choose a project below to build stronger evidence.</p>'}</section>
      <section class="panel"><div class="panel-head"><h2>Projects to consider</h2></div>
        ${suggestedProjects.length ? suggestedProjects.map((project) => `<div class="next-card"><div class="next-icon" aria-hidden="true">◇</div><div class="next-info"><small>${esc(project.level)} PROJECT</small><strong>${esc(project.title)}</strong></div><a class="round-arrow" href="${projectHref(project.id)}" aria-label="Open ${esc(project.title)}">→</a></div>`).join('') : '<p class="body-copy">All mapped projects are marked complete. Consider strengthening your evidence or exploring an innovation brief.</p>'}</section>
    </div>
    <section class="panel ai-advisor-panel"><div class="panel-head"><h2>Ask the AI roadmap advisor</h2><span class="stat-label">${signedIn() ? `${ADVISOR_MONTHLY_LIMIT} requests per month` : 'Sign-in and service setup required'}</span></div>${aiPanel}</section>
    <div class="privacy-note">Roadmap suggestions are guidance, not a job-readiness guarantee. Verify external resources and practise skills in real projects.</div>
  </div>`);
}

/** The context sent to the advisor function: statuses only, never links or email. */
export function advisorContext() {
  const progress = store.getProgress();
  const career = targetCareer();
  return {
    targetRole: career.title,
    requirements: career.requirements,
    skills: career.requirements.map((name) => ({ name, status: skillStatus(progress, name), evidenceRecorded: hasEvidence(progress, projects, name) })),
    projects: career.projects.map((id) => ({
      id,
      status: progress.projects[id]?.status || 'not_started',
      hasPortfolioLink: Boolean(progress.projects[id]?.repository || progress.projects[id]?.deployment),
    })),
  };
}

export function jobAnalysisPage() {
  const last = store.getProgress().jobAnalyses[0];
  const boards = jobBoards.map((board) => externalLink(board.url, `${board.label} · ${board.region}`, 'tech-chip')).join('');
  return frame(`<div class="content">
    ${pageHeader('CAREER INTELLIGENCE · JOB REQUIREMENT MAPPING', 'Compare a real posting to your roadmap.', 'Paste a job description you found. DevPath will map recognized skills to your existing progress.')}
    <div class="panel">
      <div class="privacy-note">This does not fetch or verify live vacancies. Add the original source link and the date you viewed it. The description is analyzed in your browser and isn’t stored; the role title, source link and detected skills are kept in your last five analyses.</div>
      <form class="record-form job-form" data-form="job">
        <label>Role title<input name="title" required maxlength="120" placeholder="e.g. Junior Cloud Engineer"></label>
        <label>Source link<input name="source" type="url" placeholder="https://…"></label>
        <label>Date you viewed the posting<input name="retrieved" type="date" value="${new Date().toISOString().slice(0, 10)}" required></label>
        <label>Job description<textarea name="description" rows="9" required maxlength="20000" placeholder="Paste the responsibilities and requirements from the vacancy…"></textarea></label>
        <button class="primary-btn" type="submit">Map requirements to my skills <span aria-hidden="true">↗</span></button>
      </form>
    </div>
    ${last ? jobResult(last) : ''}
    <div class="panel section-spacer"><div class="panel-head"><h2>Find current openings</h2><span class="stat-label">Search on the source site</span></div>
      <p class="body-copy">Use these job boards to find real listings, then paste a posting above for a skill-gap comparison.</p>
      <div class="tech-chips">${boards}</div></div>
  </div>`);
}

function jobResult(analysis) {
  const progress = store.getProgress();
  const rows = analysis.skills.map((name) => ({ name, status: skillStatus(progress, name), evidence: hasEvidence(progress, projects, name) }));
  const roleScores = careers
    .map((career) => ({ career, matched: analysis.skills.filter((name) => career.requirements.includes(name)).length }))
    .filter((item) => item.matched)
    .sort((a, b) => b.matched - a.matched);
  const source = safeHttpUrl(analysis.source);
  const relatedProjects = projects.filter((project) => project.skills.some((name) => analysis.skills.includes(name))).slice(0, 3);
  return `<section class="panel section-spacer" aria-live="polite"><div class="panel-head"><h2>Requirement match · ${esc(analysis.title)}</h2><span class="stat-label">Viewed ${esc(analysis.retrieved)}</span></div>
    ${source ? `<p class="body-copy">Source: ${externalLink(source, source)}</p>` : '<p class="privacy-note">No source link was provided; verify this posting before relying on it.</p>'}
    <p class="body-copy">Recognized ${analysis.skills.length} roadmap skills in the text. This is a keyword match, so review the original role requirements carefully.</p>
    <div class="job-result-grid">
      <section><h3>Skills detected</h3>${rows.length ? rows.map((row) => `<div class="requirement-row"><a class="quiet-link" href="${techHref(row.name)}">${esc(row.name)}</a><span class="requirement-status ${row.evidence ? 'evidenced' : ''}">${row.evidence ? 'EVIDENCE LINKED' : esc(STATUS_NAMES[row.status] || 'Not started')}</span></div>`).join('') : '<p class="body-copy">No roadmap skills were recognized. Add a fuller requirements section or review the wording.</p>'}</section>
      <section><h3>Potentially related paths</h3>${roleScores.length ? roleScores.map((item) => `<div class="requirement-row"><a class="quiet-link" href="${careerHref(item.career.id)}">${esc(item.career.title)}</a><span class="requirement-status">${item.matched} mapped skills</span></div>`).join('') : '<p class="body-copy">No current career path had a direct skill match.</p>'}</section>
    </div>
    <div class="tech-chips section-spacer">${relatedProjects.map((project) => `<a class="tech-chip" href="${projectHref(project.id)}">Project: ${esc(project.title)} <span aria-hidden="true">↗</span></a>`).join('')}</div>
  </section>`;
}
