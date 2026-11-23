import readingTimeLib from 'reading-time';
import type { Locale } from '../i18n/ui.ts';

/** Return a compact, localized reading-time label. */
export function readingTime(body: string, locale: Locale = 'fr'): string {
  const stats = readingTimeLib(body ?? '');
  const minutes = Math.max(1, Math.round(stats.minutes));
  return locale === 'en' ? `${minutes} min read` : `${minutes} min de lecture`;
}
