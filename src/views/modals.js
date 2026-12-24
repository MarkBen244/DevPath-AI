// Dialog markup. Opened with ui.openModal().
import { esc } from '../lib/html.js';
import { cloud } from '../sync.js';
import { brand } from './layout.js';
import { icon } from './patch.js';

const closeButton = `<button type="button" class="icon-btn auth-close" data-action="close" aria-label="Close">${icon('close')}</button>`;

export function authDialog(mode = 'sign_up') {
  if (!cloud) {
    return `<form class="auth-box" id="auth-form" role="dialog" aria-modal="true" aria-labelledby="auth-title">${closeButton}${brand()}
      <h2 id="auth-title">Start your learning space.</h2>
      <p>Save your roadmap and progress in this browser. This local preview does not create a secure account.</p>
      <label for="learner-name">What should we call you?</label><input id="learner-name" name="name" placeholder="Your name" required maxlength="50" autocomplete="name" autofocus>
      <button class="primary-btn" type="submit">Create local learning space${icon('arrow', 16)}</button>
      <div class="auth-disclaimer">Your progress is saved only on this device. Add Supabase project credentials to enable secure sign-in and cloud sync.</div>
    </form>`;
  }
  const signIn = mode === 'sign_in';
  return `<form class="auth-box" id="auth-form" role="dialog" aria-modal="true" aria-labelledby="auth-title">${closeButton}${brand()}
    <h2 id="auth-title">${signIn ? 'Welcome back.' : 'Create your account.'}</h2>
    <p>Your account saves progress across devices.</p>
    <div class="auth-tabs" role="group" aria-label="Account action">
      <button type="button" data-auth-mode="sign_up" class="${signIn ? '' : 'selected'}" aria-pressed="${!signIn}">Create account</button>
      <button type="button" data-auth-mode="sign_in" class="${signIn ? 'selected' : ''}" aria-pressed="${signIn}">Sign in</button>
    </div>
    ${signIn ? '' : '<label for="learner-name">Your name</label><input id="learner-name" name="name" placeholder="Your name" required maxlength="50" autocomplete="name" autofocus>'}
    <label for="learner-email">Email</label><input id="learner-email" name="email" type="email" placeholder="you@example.com" required autocomplete="email" ${signIn ? 'autofocus' : ''}>
    <label for="learner-password">Password <span class="field-hint">(at least 8 characters)</span></label><input id="learner-password" name="password" type="password" required minlength="8" autocomplete="${signIn ? 'current-password' : 'new-password'}">
    <p class="form-error" id="auth-error" role="alert" hidden></p>
    <button class="primary-btn" type="submit">${signIn ? 'Sign in' : 'Create account'}${icon('arrow', 16)}</button>
    <div class="auth-disclaimer">Your data is protected by account-level database policies. Use an email you can verify.</div>
  </form>`;
}

export function importDialog(email, profile, progress) {
  const skills = Object.keys(progress.skills).length;
  const projectCount = Object.keys(progress.projects).length;
  return `<section class="auth-box" role="dialog" aria-modal="true" aria-labelledby="import-title" aria-describedby="import-desc">
    <h2 id="import-title">Progress found on this device</h2>
    <p id="import-desc">A new account has no saved roadmap data yet. Would you like to transfer this browser’s records to <strong>${esc(email || 'your account')}</strong>?</p>
    <p class="notice">This can include your learner profile${profile.targetCareer ? ' and target career' : ''}, ${skills} technology records, ${projectCount} project records, ${progress.savedIdeas.length} saved explorations and ${progress.jobAnalyses.length} job analyses.</p>
    <div class="import-actions"><button class="primary-btn" data-action="import-local" autofocus>Import local progress</button><button class="outline-btn" data-action="fresh-account">Start with a clean account</button></div>
    <div class="auth-disclaimer">Importing syncs this device’s progress into the account. Starting clean replaces this browser’s copy with an empty account.</div>
  </section>`;
}

export function deleteAccountDialog(email) {
  return `<form class="auth-box" id="delete-form" role="dialog" aria-modal="true" aria-labelledby="delete-title">${closeButton}
    <h2 id="delete-title">Delete your account?</h2>
    <p>This permanently deletes <strong>${esc(email || 'your account')}</strong>, your saved progress, project records and advisor usage. It cannot be undone.</p>
    <label for="delete-confirm">Type <strong>DELETE</strong> to confirm</label>
    <input id="delete-confirm" name="confirm" required autocomplete="off" pattern="DELETE" autofocus>
    <p class="form-error" id="delete-error" role="alert" hidden></p>
    <div class="import-actions"><button class="danger-btn" type="submit">Delete permanently</button><button type="button" class="outline-btn" data-action="close">Keep my account</button></div>
  </form>`;
}
