/**
 * The menu — the ONE source for the menu grid, the signature-drink cards, the dessert select and every WhatsApp order
 * link. Prices in EGP (final for this showcase).
 */
export type Text = { ar: string; en: string };
export type Category = 'hot' | 'iced' | 'desserts';
export type Tag = 'hot' | 'iced' | 'signature' | 'new';
export type Size = { label?: Text; price: number };
export type MenuItem = {
  id: string;
  name: Text;
  desc: Text;
  category: Category;
  sizes: Size[];
  tags: Tag[];
  model?: 'cheesecake' | 'tiramisu';   // a 3D dessert on the turntable (stage/acts/bean-to-cup.ts)
  image?: string;
};

const S = { ar: 'سنجل', en: 'Single' }, D = { ar: 'دبل', en: 'Double' };
const M = { ar: 'وسط', en: 'Medium' }, L = { ar: 'كبير', en: 'Large' };

export const categories: { id: Category; name: Text }[] = [
  { id: 'hot', name: { ar: 'سخن', en: 'Hot' } },
  { id: 'iced', name: { ar: 'ساقع', en: 'Iced' } },
  { id: 'desserts', name: { ar: 'الحلو', en: 'Desserts' } },
];

export const menu: MenuItem[] = [
  {
    id: 'espresso', category: 'hot', tags: ['hot'],
    name: { ar: 'إسبريسو', en: 'Espresso' },
    desc: { ar: 'شوت مركّز بكريما دهبي.', en: 'A concentrated shot with a golden crema.' },
    sizes: [{ label: S, price: 45 }, { label: D, price: 60 }],
  },
  {
    id: 'americano', category: 'hot', tags: ['hot'],
    name: { ar: 'أمريكانو', en: 'Americano' },
    desc: { ar: 'إسبريسو ومية سخنة، طويل وخفيف.', en: 'Espresso and hot water, long and light.' },
    sizes: [{ price: 55 }],
  },
  {
    id: 'cappuccino', category: 'hot', tags: ['hot', 'signature'],
    name: { ar: 'كابتشينو', en: 'Cappuccino' },
    desc: { ar: 'إسبريسو ورغوة لبن تقيلة ورسمة.', en: 'Espresso under a thick milk foam, with latte art.' },
    sizes: [{ label: M, price: 75 }, { label: L, price: 90 }],
  },
  {
    id: 'latte', category: 'hot', tags: ['hot'],
    name: { ar: 'لاتيه', en: 'Latte' },
    desc: { ar: 'إسبريسو ولبن مبخّر ناعم.', en: 'Espresso and silky steamed milk.' },
    sizes: [{ label: M, price: 80 }, { label: L, price: 95 }],
  },
  {
    id: 'spanish-latte', category: 'hot', tags: ['hot', 'signature'],
    name: { ar: 'سبانش لاتيه', en: 'Spanish Latte' },
    desc: { ar: 'لاتيه بلبن مكثّف محلّى.', en: 'A latte sweetened with condensed milk.' },
    sizes: [{ price: 95 }],
  },
  {
    id: 'hot-chocolate', category: 'hot', tags: ['hot'],
    name: { ar: 'هوت شوكليت', en: 'Hot Chocolate' },
    desc: { ar: 'شوكولاتة سايحة في لبن سخن.', en: 'Melted chocolate in hot milk.' },
    sizes: [{ price: 80 }],
  },
  {
    id: 'iced-latte', category: 'iced', tags: ['iced', 'signature'],
    name: { ar: 'آيس لاتيه', en: 'Iced Latte' },
    desc: { ar: 'إسبريسو ولبن ساقع على تلج.', en: 'Espresso and cold milk over ice.' },
    sizes: [{ price: 90 }],
  },
  {
    id: 'caramel-frappe', category: 'iced', tags: ['iced', 'new'],
    name: { ar: 'كراميل فرابيه', en: 'Caramel Frappé' },
    desc: { ar: 'قهوة وتلج وكراميل في الخلاط.', en: 'Coffee, ice and caramel, blended.' },
    sizes: [{ price: 110 }],
  },
  {
    id: 'cheesecake', category: 'desserts', tags: [], model: 'cheesecake',
    name: { ar: 'تشيز كيك', en: 'Cheesecake' },
    desc: { ar: 'قاعدة بسكويت وكريمة جبنة وصوص على الوش.', en: 'A biscuit base, cream-cheese filling and a glossy sauce on top.' },
    sizes: [{ label: { ar: 'فراولة', en: 'Strawberry' }, price: 120 }, { label: { ar: 'لوتس', en: 'Lotus' }, price: 120 }],
  },
  {
    id: 'tiramisu', category: 'desserts', tags: ['signature'], model: 'tiramisu',
    name: { ar: 'تيراميسو', en: 'Tiramisu' },
    desc: { ar: 'بسكوت متغمّس في إسبريسو وكريمة ماسكاربوني وكاكاو.', en: 'Espresso-soaked ladyfingers, mascarpone cream and cocoa.' },
    sizes: [{ price: 110 }],
  },
  {
    id: 'brownie', category: 'desserts', tags: [],
    name: { ar: 'براوني', en: 'Brownie' },
    desc: { ar: 'مربع شوكولاتة طري من جوه.', en: 'A chocolate square, soft in the middle.' },
    sizes: [{ price: 70 }],
  },
];

/** The facts the dessert select shows as pixel bars: objective only (what the dessert is made of), never a rating. */
export const dessertStats: Record<'cheesecake' | 'tiramisu', { layers: number; coffee: boolean }> = {
  cheesecake: { layers: 3, coffee: false },
  tiramisu: { layers: 5, coffee: true },
};

export const byId = (id: string) => menu.find((m) => m.id === id)!;
