/**
 * Menu — "inventory" (views/home/Menu.astro). Category buttons filter the slots (aria-pressed); without JS every
 * category is shown under its own heading and the buttons are not rendered. Reaching the menu unlocks a toast.
 */
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import type { Scene } from '../index';
import { unlock } from '../achievements';

const scene: Scene = (root, env) => {
  const tabs = [...root.querySelectorAll<HTMLButtonElement>('[data-filter]')];
  const groups = [...root.querySelectorAll<HTMLElement>('[data-category]')];
  root.classList.add('is-live');
  const show = (cat: string) => {
    tabs.forEach((t) => t.setAttribute('aria-pressed', String(t.dataset.filter === cat)));
    groups.forEach((g) => { g.hidden = cat !== 'all' && g.dataset.category !== cat; });
    ScrollTrigger.refresh();
  };
  tabs.forEach((t) => t.addEventListener('click', () => show(t.dataset.filter!)));
  ScrollTrigger.create({ trigger: root, start: 'top 60%', once: true, onEnter: () => unlock('menu', env.reduce) });
};
export default scene;
