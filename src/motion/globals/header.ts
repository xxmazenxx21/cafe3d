import { ScrollTrigger } from 'gsap/ScrollTrigger';

/** Hide the header while scrolling down, show it on the way up; solid background after 80px. */
export function initHeader() {
  const header = document.querySelector<HTMLElement>('.site-header');
  if (!header) return;
  ScrollTrigger.create({
    start: 'top -80',
    end: 'max',
    onUpdate: (self) => {
      const menuOpen = header.dataset.open === 'true';
      // only past the start: on a page shorter than 80px of scroll the trigger still updates, and must not hide it
      header.classList.toggle('is-hidden', self.isActive && self.direction === 1 && !menuOpen);
    },
    onToggle: (self) => header.classList.toggle('is-solid', self.isActive),
  });
}
