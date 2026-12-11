/**
 * Achievement toasts: small pixel toasts at milestones of the story. At most 4 per visit (sessionStorage), announced
 * politely (`aria-live` region in views/HomePage.astro), never under OS reduced motion (scenes pass env.reduce).
 * Markup: <div class="toasts" data-achievements data-label="…" data-espresso="…" data-milk="…" …></div>
 */
const KEY = 'site-achievements';
const MAX = 4;

function seen(): string[] {
  try { return JSON.parse(sessionStorage.getItem(KEY) || '[]'); } catch { return []; }
}

export function unlock(id: 'espresso' | 'milk' | 'dessert' | 'menu', reduce: boolean) {
  if (reduce) return;
  const box = document.querySelector<HTMLElement>('[data-achievements]');
  const text = box?.dataset[id];
  const done = seen();
  if (!box || !text || done.includes(id) || done.length >= MAX) return;
  try { sessionStorage.setItem(KEY, JSON.stringify([...done, id])); } catch { /* private mode: once per page view */ }
  const toast = document.createElement('p');
  toast.className = 'toast px-frame';
  const label = document.createElement('span');
  label.className = 'toast__label';
  label.textContent = `${box.dataset.label}: `;
  const icon = document.createElement('span');
  icon.className = 'toast__icon';
  icon.setAttribute('aria-hidden', 'true');
  toast.append(icon, label, text);
  box.append(toast);
  requestAnimationFrame(() => toast.classList.add('is-on'));
  window.setTimeout(() => {
    toast.classList.remove('is-on');
    window.setTimeout(() => toast.remove(), 600);
  }, 3600);
}
