// Roadmap advisor and job-requirement analysis.
import { careers, jobBoards, projects, technologies } from '../data.js';
import { careerHref, esc, externalLink, projectHref, safeHttpUrl, techHref } from '../lib/html.js';
import { hasEvidence, recommendNextSteps, skillStatus } from '../lib/progress.js';
import { state } from '../state.js';
import * as store from '../store.js';
import { cloud } from '../sync.js';
import { frame, pageHeader, signedIn, targetCareer } from './layout.js';
import { icon, requirementLabel, roundel, skillRoundel, statusName } from './patch.js';

export const ADVISOR_MONTHLY_LIMIT = 25;

export function advisorPage() {
  const progress = store.getProgress();
  const career = targetCareer();
  const suggested = recommendNextSteps(progress, technologies, career, 3);
  const suggestedProjects = projects.filter((project) => career.projects.includes(project.id) && progress.projects[project.id]?.status !== 'completed').slice(0, 2);

  const aiPanel = signedIn()
    ? `<p class="muted">Your question is sent with this role’s requirements and your self-reported skill statuses. Repository URLs and your email are not included.</p>
       <form data-form="advisor"><label class="advisor-question-label">Your question<textarea name="message" rows="3" minlength="2" maxlength="1200" required placeholder="What should I focus on next for this role?">${esc(state.advisorQuestion)}</textarea></label>
       <button class="primary-btn" type="submit" ${state.advisorLoading ? 'disabled aria-busy="true"' : ''}>${state.advisorLoading ? '<span class="spinner" aria-hidden="true"></span>Thinking…' : `Ask the advisor${icon('arrow', 16)}`}</button></form>
       <div aria-live="polite">${state.advisorAnswer ? `<div class="advisor-answer">${esc(state.advisorAnswer)}</div>` : ''}</div>`
    : `<p class="muted">The rules-based recommendations above work now. To enable conversational AI, configure Supabase Auth, deploy the protected roadmap-advisor function, and give it a model provider (OpenAI, Ollama, Groq, OpenRouter or any OpenAI-compatible API) through server-side secrets. Hosted models may incur API charges.</p>
       ${cloud ? '<button class="outline-btn" data-action="auth" data-mode="sign_in">Sign in to your account</button>' : '<span class="tier-tag tier-optional">AI service not configured</span>'}`;

  return frame(`<div class="content">
    ${pageHeader('Roadmap advisor', 'Next steps from your saved progress and target role. The milestones are rules-based; the AI advisor below answers questions once your account is connected.')}
    <section class="panel target-panel"><div><h2><span class="next-label">Target role:</span> ${esc(career.title)}</h2><p>${esc(career.summary)}</p></div>
      <label>Change target<select data-change="career">${careers.map((item) => `<option value="${esc(item.id)}" ${item.id === career.id ? 'selected' : ''}>${esc(item.title)}</option>`).join('')}</select></label></section>
    <div class="advisor-layout">
      <section class="panel"><div class="panel-head"><h2>Recommended milestones</h2><span class="panel-note">From this role’s skill map</span></div>
        ${suggested.length ? `<ol class="milestones">${suggested.map((item) => `<li class="milestone">${skillRoundel(progress, projects, item.name, { size: 32 })}<div><h3><a href="${techHref(item.name)}">${esc(item.name)}</a></h3><p>${esc(item.reason)}</p></div></li>`).join('')}</ol>` : '<p class="muted">You have demonstrated every mapped skill for this path. Pick a project below to build stronger evidence.</p>'}</section>
      <section class="panel"><div class="panel-head"><h2>Projects to consider</h2></div>
        ${suggestedProjects.length ? `<ul class="link-list">${suggestedProjects.map((project) => `<li><a href="${projectHref(project.id)}">${icon('projects', 18)}<span><strong>${esc(project.title)}</strong><small>${esc(project.level)} project</small></span>${icon('arrow', 16)}</a></li>`).join('')}</ul>` : '<p class="muted">Every mapped project is marked complete. Strengthen your evidence or try an innovation brief.</p>'}</section>
    </div>
    <section class="panel ai-advisor-panel"><div class="panel-head"><h2>Ask the AI roadmap advisor</h2><span class="panel-note">${signedIn() ? `${ADVISOR_MONTHLY_LIMIT} requests per month` : 'Needs sign-in and service setup'}</span></div>${aiPanel}</section>
    <p class="fine-print">Suggestions are guidance, not a job-readiness guarantee. Check external resources and practise in real projects.</p>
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
  const boards = jobBoards.map((board) => externalLink(board.url, `${board.label} · ${board.region}`, 'skill-chip')).join('');
  return frame(`<div class="content">
    ${pageHeader('Job analysis', 'Paste a job description you found. DevPath maps the skills it recognises to your progress.')}
    <div class="panel">
      <div class="notice">This does not fetch or verify live vacancies. Add the original source link and the date you viewed it. The description is analyzed in your browser and isn’t stored; the role title, source link and detected skills are kept in your last five analyses.</div>
      <form class="record-form job-form" data-form="job">
        <label>Role title<input name="title" required maxlength="120" placeholder="e.g. Junior Cloud Engineer"></label>
        <label>Source link<input name="source" type="url" placeholder="https://…"></label>
        <label>Date you viewed the posting<input name="retrieved" type="date" value="${new Date().toISOString().slice(0, 10)}" required></label>
        <label>Job description<textarea name="description" rows="9" required maxlength="20000" placeholder="Paste the responsibilities and requirements from the vacancy…"></textarea></label>
        <button class="primary-btn" type="submit">Map requirements to my skills${icon('arrow', 16)}</button>
      </form>
    </div>
    ${last ? jobResult(last) : ''}
    <section class="panel section-block"><div class="panel-head"><h2>Find current openings</h2><span class="panel-note">Search on the source site</span></div>
      <p class="muted">Find real listings on these boards, then paste one above for a skill-gap comparison.</p>
      <div class="chip-row">${boards}</div></section>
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
  return `<section class="panel section-block" aria-live="polite"><div class="panel-head"><h2>Requirement match · ${esc(analysis.title)}</h2><span class="panel-note">Viewed ${esc(analysis.retrieved)}</span></div>
    ${source ? `<p class="muted">Source: ${externalLink(source, source)}</p>` : '<p class="notice">No source link was given. Check the posting before relying on it.</p>'}
    <p class="muted">Recognised ${analysis.skills.length} roadmap skills in the text. This is a keyword match, so read the original requirements carefully.</p>
    <div class="job-result-grid">
      <section><h3 class="sub-head">Skills detected</h3>${rows.length ? `<ul class="requirement-list">${rows.map((row) => `<li class="requirement-row"><a href="${techHref(row.name)}">${roundel(row.status, { size: 22, evidenced: row.evidence })}<span>${esc(requirementLabel(progress, row.name))}</span></a><span class="requirement-status ${row.evidence ? 'evidenced' : ''}">${row.evidence ? 'Evidence added' : esc(statusName(row.status))}</span></li>`).join('')}</ul>` : '<p class="muted">No roadmap skills were recognised. Paste a fuller requirements section or check the wording.</p>'}</section>
      <section><h3 class="sub-head">Related career paths</h3>${roleScores.length ? `<ul class="requirement-list">${roleScores.map((item) => `<li class="requirement-row"><a href="${careerHref(item.career.id)}">${icon('careers', 18)}<span>${esc(item.career.title)}</span></a><span class="requirement-status">${item.matched} matching skills</span></li>`).join('')}</ul>` : '<p class="muted">No career path had a direct skill match.</p>'}</section>
    </div>
    ${relatedProjects.length ? `<h3 class="sub-head">Projects that build these skills</h3><div class="chip-row">${relatedProjects.map((project) => `<a class="skill-chip" href="${projectHref(project.id)}">${icon('projects', 16)}${esc(project.title)}</a>`).join('')}</div>` : ''}
  </section>`;
}
