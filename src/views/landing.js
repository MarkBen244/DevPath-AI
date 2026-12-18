import { stages } from '../data.js';
import { esc } from '../lib/html.js';
import { cloud } from '../sync.js';
import { brand } from './layout.js';

export function landing() {
  const progressCopy = cloud
    ? 'Keep a record of what you’ve explored and completed. Sign in to keep it in sync across your devices.'
    : 'Keep a record of what you’ve explored and completed. Your progress stays with you in this browser.';
  return `<div class="shell">
  <header class="topbar">${brand}
    <nav class="top-links" aria-label="Page sections">
      <button class="text-link" data-action="scroll-to" data-target="features">The approach</button>
      <button class="text-link" data-action="scroll-to" data-target="roadmap-preview">Learning path</button>
      <button class="text-link" data-action="scroll-to" data-target="about">About</button>
    </nav>
    <div class="top-actions">
      <button class="text-btn" data-action="auth" data-mode="sign_in">${cloud ? 'Sign in' : 'Local preview'}</button>
      <button class="primary-btn" data-action="auth" data-mode="sign_up">Get started <span aria-hidden="true">↗</span></button>
    </div>
  </header>
  <main>
    <section class="hero">
      <div>
        <div class="eyebrow">A better way into engineering</div>
        <h1>Build skills.<br>Find your <em>way.</em></h1>
        <p class="hero-copy">A clear path from the fundamentals to real engineering confidence. Learn how the pieces fit, practise what matters, and keep moving forward.</p>
        <div class="hero-buttons">
          <button class="primary-btn" data-action="auth">Start learning <span aria-hidden="true">↗</span></button>
          <button class="outline-btn" data-action="scroll-to" data-target="roadmap-preview">Explore the path</button>
        </div>
        <div class="hero-note">Made for curious beginners <span aria-hidden="true">•</span> Learn at your own pace</div>
      </div>
      <div class="preview-wrap" id="roadmap-preview">
        <div class="preview-card">
          <div class="preview-head"><div><div class="preview-title">Your learning path</div><div class="preview-sub">DevOps & cloud engineering · ${stages.length} stages</div></div><span class="live-tag">YOUR STARTING POINT</span></div>
          <ol class="mini-road">${stages
            .slice(0, 5)
            .map((stage, index) => `<li class="mini-step ${index === 0 ? 'current' : ''}"><span class="step-name">${esc(stage.name)}</span><span class="step-label ${index === 0 ? 'active' : ''}">${index === 0 ? 'START HERE' : index < 2 ? 'UP NEXT' : 'AHEAD'}</span></li>`)
            .join('')}</ol>
          <div class="preview-footer"><span>From first steps to cloud deployment</span><strong>01 / ${String(stages.length).padStart(2, '0')}</strong></div>
        </div>
        <div class="float-note"><strong>LEARN → PRACTISE</strong><br>One connected step at a time</div>
      </div>
    </section>
    <div class="value-strip"><span><i></i> A guided, connected roadmap</span><span><i></i> Learn by building</span><span><i></i> See your progress clearly</span></div>
    <section class="section" id="features">
      <div class="eyebrow">A more complete way to learn</div>
      <h2>Understand the work<br>behind the tools.</h2>
      <p class="section-intro">Engineering is more than a list of technologies. Build a foundation, see how each skill connects, and learn by putting it to work.</p>
      <div class="feature-grid">
        <article class="feature"><div class="feature-icon" aria-hidden="true">01</div><h3>A path with a purpose</h3><p>See how the fundamentals connect to the systems engineers build and operate. Know where you are and what comes next.</p></article>
        <article class="feature"><div class="feature-icon" aria-hidden="true">02</div><h3>Learn by doing</h3><p>Every technology introduces practical concepts and a first step you can try. Build understanding as well as familiarity.</p></article>
        <article class="feature"><div class="feature-icon" aria-hidden="true">03</div><h3>Progress you can see</h3><p>${progressCopy}</p></article>
      </div>
    </section>
    <section class="cta-band" id="about"><h2>Start with the foundations.</h2><p>Pick up a skill, follow a path, and make it your own.</p><button class="primary-btn" data-action="auth">Create your learning space <span aria-hidden="true">↗</span></button></section>
  </main>
  <footer class="footer"><span>© ${new Date().getFullYear()} DevPath · Learn thoughtfully. Build confidently.</span><span>Learning starts with curiosity.</span></footer>
</div>`;
}

/** Shown while Supabase finishes an email-confirmation sign-in. */
export function authCallback() {
  return `<div class="shell"><header class="topbar">${brand}</header><main class="section"><div class="eyebrow">ACCOUNT</div><h1 class="callback-title">Finishing sign-in…</h1><p class="section-intro">Hold on while we confirm your account and load your progress.</p></main></div>`;
}
