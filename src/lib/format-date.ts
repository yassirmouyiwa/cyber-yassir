import { SITE } from '../config/site.ts';

/**
 * Formatage date homogène partout — pas de `toLocaleDateString` éparpillé.
 * `long` : "17 mars 2025". `short` : "17.03.25". `iso` : yyyy-mm-dd (attr datetime).
 */
export function formatDate(
  d: Date | string,
  variant: 'long' | 'short' | 'iso' = 'long',
): string {
  const date = typeof d === 'string' ? new Date(d) : d;

  if (variant === 'iso') {
    return date.toISOString().slice(0, 10);
  }

  if (variant === 'short') {
    return new Intl.DateTimeFormat(SITE.locale, {
      day: '2-digit',
      month: '2-digit',
      year: '2-digit',
    }).format(date);
  }

  return new Intl.DateTimeFormat(SITE.locale, {
    day: 'numeric',
    month: 'long',
    year: 'numeric',
  }).format(date);
}
