import { WHATSAPP } from './site';
import { useTranslations, type Lang } from '../i18n';
import type { MenuItem, Size } from '../data/menu';

/**
 * A wa.me link with a prefilled message. Never build one by hand.
 *   waLink({ lang })                                  the general "hello" line
 *   waLink({ intent: 'order', item, size, lang })     "I'd like to order: Latte (Large)"
 *   waLink({ intent: 'ask', lang })                   "I have a question"
 */
export function waLink({ intent = 'ask', item, size, lang }: { intent?: 'order' | 'ask'; item?: MenuItem; size?: Size; lang: Lang }) {
  const t = useTranslations(lang).whatsapp;
  let message = t.ask;
  if (intent === 'order') {
    const what = item ? `${item.name[lang]}${size?.label ? ` (${size.label[lang]})` : ''}` : '';
    message = what ? t.order.replace('{item}', what) : t.orderAny;
  }
  return `https://wa.me/${WHATSAPP}?text=${encodeURIComponent(message)}`;
}
