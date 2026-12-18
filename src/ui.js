// Toasts (announced to screen readers) and an accessible modal dialog.

let toastTimer = 0;

export function toast(message) {
  const region = document.getElementById('toast-region');
  if (!region) return;
  region.replaceChildren();
  const item = document.createElement('div');
  item.className = 'toast';
  item.textContent = message;
  region.append(item);
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => item.remove(), 4000);
}

const FOCUSABLE = 'a[href], button:not([disabled]), input:not([disabled]), select:not([disabled]), textarea:not([disabled]), [tabindex]:not([tabindex="-1"])';
let active = null;

/**
 * Show a dialog. `html` must contain one element with role="dialog".
 * dismissible: whether Escape, the backdrop and close buttons may close it.
 */
export function openModal(html, { dismissible = true, onClose } = {}) {
  const opener = active ? active.opener : document.activeElement;
  closeModal({ restoreFocus: false, silent: true });
  const root = document.getElementById('modal-root');
  root.innerHTML = `<div class="overlay" data-overlay>${html}</div>`;
  const dialog = root.querySelector('[role="dialog"]');
  active = { dismissible, onClose, opener, dialog };
  document.getElementById('app').inert = true;
  const target = dialog.querySelector('[autofocus]') || dialog.querySelector(FOCUSABLE) || dialog;
  target.focus();
}

export function closeModal({ restoreFocus = true, silent = false } = {}) {
  if (!active) return;
  const { opener, onClose } = active;
  active = null;
  document.getElementById('modal-root').innerHTML = '';
  document.getElementById('app').inert = false;
  if (!silent) onClose?.();
  if (restoreFocus && opener?.isConnected) opener.focus();
}

export const isModalOpen = () => Boolean(active);
export const isModalDismissible = () => Boolean(active?.dismissible);

document.addEventListener('keydown', (event) => {
  if (!active) return;
  if (event.key === 'Escape' && active.dismissible) {
    event.preventDefault();
    closeModal();
    return;
  }
  if (event.key !== 'Tab') return;
  const items = [...active.dialog.querySelectorAll(FOCUSABLE)];
  if (!items.length) return;
  const first = items[0];
  const last = items[items.length - 1];
  if (event.shiftKey && document.activeElement === first) {
    event.preventDefault();
    last.focus();
  } else if (!event.shiftKey && document.activeElement === last) {
    event.preventDefault();
    first.focus();
  }
});

document.addEventListener('mousedown', (event) => {
  if (active?.dismissible && event.target.matches?.('[data-overlay]')) closeModal();
});
