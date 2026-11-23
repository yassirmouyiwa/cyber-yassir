import { getCollection, type CollectionEntry } from 'astro:content';
import type { Locale } from '../i18n/ui.ts';

export type WriteupEntry = CollectionEntry<'writeups'>;

/** Return one language only, with stable language-neutral slugs. */
export async function getLocalizedWriteups(locale: Locale): Promise<WriteupEntry[]> {
  const entries = await getCollection('writeups');
  return entries
    .filter((entry) => locale === 'en' ? entry.id.startsWith('en/') : !entry.id.startsWith('en/'))
    .map((entry) => locale === 'en' ? { ...entry, id: entry.id.slice(3) } : entry)
    .sort((a, b) => b.data.date.getTime() - a.data.date.getTime());
}
