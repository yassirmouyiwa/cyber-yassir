/**
 * Formatage date homogène partout — pas de `toLocaleDateString` éparpillé.
 * `long` : "17 mars 2025". `short` : "17.03.25". `iso` : yyyy-mm-dd (attr datetime).
 * Le paramètre `locale` accepte 'fr' / 'en' (raccourci) ou un BCP-47 complet.
 */
export function formatDate(
  d: Date | string,
  variant: 'long' | 'short' | 'iso' = 'long',
  locale: string = 'fr-FR',
): string {
  const date = typeof d === 'string' ? new Date(d) : d;

  if (variant === 'iso') {
    return date.toISOString().slice(0, 10);
  }

  const bcp47 = locale === 'fr' ? 'fr-FR' : locale === 'en' ? 'en-US' : locale;

  if (variant === 'short') {
    return new Intl.DateTimeFormat(bcp47, {
      day: '2-digit',
      month: '2-digit',
      year: '2-digit',
    }).format(date);
  }

  return new Intl.DateTimeFormat(bcp47, {
    day: 'numeric',
    month: 'long',
    year: 'numeric',
  }).format(date);
}
