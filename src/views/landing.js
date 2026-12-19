import { careers, stages, technologies } from '../data.js';
import { careerHref, esc } from '../lib/html.js';
import { normalizeProgress } from '../lib/progress.js';
import { cloud } from '../sync.js';
import { brand } from './layout.js';
import { curriculumStats, roadmapMap } from './map.js';
import { icon, roundel } from './patch.js';

/** Synthetic progress for the preview map. Labelled as an example wherever it is shown. */
const SAMPLE = normalizeProgress({
  skills: {
    'Computer systems': { status: 'demonstrated', evidence: '' },
    Linux: { status: 'demonstrated', evidence: 'https://example.com/linux-server' },
    'Command line': { status: 'practising' },
    'Terminal editors': { status: 'learning' },
    'Git & GitHub': { status: 'demonstrated', evidence: 'https://example.com/repo' },
    Networking: { status: 'practising' },
    SSH: { status: 'exploring' },
  },
});

export function landing() {
  const stats = curriculumStats(normalizeProgress({}));
  // A pick-one group counts once: learners need one cloud provider, not three.
  const tierCount = (tier) => new Set(technologies.filter((tech) => tech.tier === tier).map((tech) => tech.choiceGroup || tech.name)).size;
  const examples = (tier) =>
    technologies
      .filter((tech) => tech.tier === tier)
      .slice(0, 4)
      .map((tech) => esc(tech.name))
      .join(', ');
  const progressCopy = cloud
    ? 'Your progress is saved in this browser. Create an account to keep it in sync across devices.'
    : 'Your progress is saved in this browser.';
  return `<div class="shell">
  <header class="topbar"><div class="topbar-inner">${brand}
    <nav class="top-links" aria-label="Site">
      <a class="text-link" href="#roadmap">Roadmap</a>
      <button class="text-link" data-action="scroll-to" data-target="how">How it works</button>
      <button class="text-link" data-action="scroll-to" data-target="tiers">What to learn</button>
    </nav>
    <div class="top-actions">
      <button class="text-btn" data-action="auth" data-mode="sign_in">${cloud ? 'Sign in' : 'Local preview'}</button>
      <button class="primary-btn on-dark" data-action="auth" data-mode="sign_up">Get started</button>
    </div>
  </div></header>
  <main>
    <section class="hero"><div class="hero-inner">
      <div class="hero-copy">
        <h1>Earn every skill on the way to DevOps.</h1>
        <p class="hero-lede">DevPath maps ${stats.total} technologies across ${stats.stages} stages, from Linux to Kubernetes. It shows what’s a must-have, what’s good to have and what’s optional, and it only counts a skill once you can prove it.</p>
        <div class="button-row">
          <button class="primary-btn btn-lg on-dark" data-action="auth">Start learning${icon('arrow', 18)}</button>
          <a class="outline-btn btn-lg on-dark" href="#roadmap">Explore the roadmap</a>
        </div>
        <p class="hero-note">Made for students and beginners. ${progressCopy}</p>
      </div>
      <figure class="hero-map">
        <figcaption><span class="sample-tag">Example progress</span>The start of the roadmap, as a learner a few weeks in might see it.</figcaption>
        ${roadmapMap(SAMPLE, ['core', 'recommended', 'optional'], { only: [0, 1], label: 'Example: first two roadmap stages' })}
      </figure>
    </div></section>

    <section class="section" id="how" aria-labelledby="how-title">
      <h2 id="how-title">A skill counts when it’s earned.</h2>
      <p class="section-intro">Every technology is a patch. Its border is stitched as you go, and it’s only filled in when you have something to show for it.</p>
      <ol class="how-steps">
        <li>${roundel('not_started', { size: 56 })}<h3>Follow the thread</h3><p>Start at the top of the map. Each patch shows what it builds on, so you always know why it comes where it does.</p></li>
        <li>${roundel('learning', { size: 56 })}<h3>Practise and record</h3><p>Mark a skill as exploring, learning or practising. The ring stitches closed as you move along.</p></li>
        <li>${roundel('demonstrated', { size: 56, evidenced: true })}<h3>Prove it</h3><p>Attach a repository, a deployment or a finished project. Role readiness only counts skills backed by evidence.</p></li>
      </ol>
    </section>

    <section class="section tiers-section" id="tiers" aria-labelledby="tiers-title">
      <h2 id="tiers-title">Know what’s essential, and what can wait.</h2>
      <p class="section-intro">Not every tool deserves the same attention. DevPath sorts the whole field into three tiers. For the cloud you pick one provider and go deep, so AWS, Azure and Google Cloud count as a single must-have.</p>
      <div class="tier-columns">
        <article class="tier-card tier-core"><h3>Must have <span class="tier-count">${tierCount('core')} topics</span></h3><p>The foundations most DevOps and cloud roles expect: ${examples('core')} and more.</p></article>
        <article class="tier-card tier-recommended"><h3>Good to have <span class="tier-count">${tierCount('recommended')} topics</span></h3><p>Depth that makes you stand out once the basics are solid: ${examples('recommended')} and more.</p></article>
        <article class="tier-card tier-optional"><h3>Optional <span class="tier-count">${tierCount('optional')} topics</span></h3><p>Useful when a team or role asks for them: ${examples('optional')} and more.</p></article>
      </div>
    </section>

    <section class="section" aria-labelledby="roles-title">
      <h2 id="roles-title">One foundation, three directions.</h2>
      <ul class="role-list">${careers
        .map((career) => `<li><a href="${careerHref(career.id)}"><strong>${esc(career.title)}</strong><span>${esc(career.summary)}</span><span class="role-count">${career.requirements.length} core requirements${icon('arrow', 16)}</span></a></li>`)
        .join('')}</ul>
    </section>

    <section class="cta-band" aria-labelledby="cta-title"><h2 id="cta-title">Start with the foundations.</h2><p>${esc(stages[0].name)} first: ${esc(stages[0].items.slice(0, 3).join(', '))} and the rest of stage one.</p><button class="primary-btn btn-lg on-dark" data-action="auth">Create your learning space${icon('arrow', 18)}</button></section>
  </main>
  <footer class="footer"><span>© ${new Date().getFullYear()} DevPath</span><span>Curriculum written for DevPath. Links point to official documentation.</span></footer>
</div>`;
}

/** Shown while Supabase finishes an email-confirmation sign-in. */
export function authCallback() {
  return `<div class="shell"><header class="topbar"><div class="topbar-inner">${brand}</div></header><main class="section"><h1 class="callback-title">Finishing sign-in…</h1><p class="section-intro">Hold on while we confirm your account and load your progress.</p></main></div>`;
}
