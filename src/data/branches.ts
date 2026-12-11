/** Branches (one, for this showcase). Hours per weekday, 24 h clock; `close` past midnight = the next morning. */
import type { Text } from './menu';

export type Day = 'sat' | 'sun' | 'mon' | 'tue' | 'wed' | 'thu' | 'fri';
export type Branch = {
  id: string;
  name: Text;
  area: Text;
  hours: Record<Day, { open: string; close: string }>;
  map: string;   // a plain Google Maps link (no iframe)
};

const daily = { open: '09:00', close: '02:00' };

export const days: { id: Day; name: Text }[] = [
  { id: 'sat', name: { ar: 'السبت', en: 'Saturday' } },
  { id: 'sun', name: { ar: 'الحد', en: 'Sunday' } },
  { id: 'mon', name: { ar: 'الاتنين', en: 'Monday' } },
  { id: 'tue', name: { ar: 'التلات', en: 'Tuesday' } },
  { id: 'wed', name: { ar: 'الأربع', en: 'Wednesday' } },
  { id: 'thu', name: { ar: 'الخميس', en: 'Thursday' } },
  { id: 'fri', name: { ar: 'الجمعة', en: 'Friday' } },
];

export const branches: Branch[] = [
  {
    id: 'mansoura',
    name: { ar: 'المنصورة', en: 'Mansoura' },
    area: { ar: 'الدقهلية، مصر', en: 'Dakahlia, Egypt' },
    hours: { sat: daily, sun: daily, mon: daily, tue: daily, wed: daily, thu: daily, fri: daily },
    map: 'https://www.google.com/maps/search/?api=1&query=Mansoura%2C%20Egypt',
  },
];

/** '09:00' → '9:00 AM' (EN) / '9:00 ص' (AR) */
export function clock(t: string, lang: 'ar' | 'en') {
  const [h, m] = t.split(':').map(Number);
  const h12 = h % 12 || 12;
  const am = h < 12;
  return lang === 'ar' ? `${h12}:${String(m).padStart(2, '0')} ${am ? 'ص' : 'م'}` : `${h12}:${String(m).padStart(2, '0')} ${am ? 'AM' : 'PM'}`;
}
