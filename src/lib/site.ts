/**
 * Site-wide facts, ONCE: the name, the URL, contact data, flags, the navigation and the {placeholders} of the copy.
 * Coffee Wizard is an invented café: this is a showcase site (see CLAUDE.md "Client & content"). Empty string = left out.
 */
import type ar from '../i18n/ar.json';

export const SITE_NAME = 'Coffee Wizard';
export const SITE_NAME_AR = 'كوفي ويزرد';
export const SITE_URL = 'https://example.com';   // the final domain is TBD — keep in sync with astro.config.mjs and public/robots.txt

/** The ONE WhatsApp number: digits only, with the country code (01005295904 → 20 1005295904). */
export const WHATSAPP = '201005295904';

export const contact = {
  whatsapp: WHATSAPP,
  instagram: '',
  tiktok: '',
} as const satisfies Record<string, string>;

export const features = {
  whatsappFloat: true,                 // the floating WhatsApp button
} as const;

/** Header + footer links. `key` = the label in src/i18n/*.json (nav.items) · `href` = the Arabic path (no /en prefix). */
type NavKey = keyof (typeof ar)['nav']['items'];
export const nav: { key: NavKey; href: string }[] = [
  { key: 'story', href: '/#story' },
  { key: 'drinks', href: '/#drinks' },
  { key: 'desserts', href: '/#desserts' },
  { key: 'menu', href: '/#menu' },
  { key: 'space', href: '/#space' },
  { key: 'branches', href: '/#branches' },
];

/** {placeholders} usable in any i18n string (filled by src/i18n/index.ts). */
export const facts: Record<string, string | number> = {
  nameAr: SITE_NAME_AR,
  nameEn: SITE_NAME,
};
