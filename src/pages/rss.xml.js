import rss from '@astrojs/rss';
import { getLocalizedWriteups } from '../lib/content.ts';
import { SITE } from '../config/site.ts';

/**
 * Flux RSS — inclut uniquement les writeups Completed (pas de WIP dans le feed).
 * Trié par date desc.
 */
export async function GET(context) {
  const items = (await getLocalizedWriteups('fr'))
    .filter((w) => w.data.status === 'Completed')
    .sort((a, b) => b.data.date.getTime() - a.data.date.getTime());

  return rss({
    title: `${SITE.name} — Writeups`,
    description: SITE.defaultOgDescription.fr,
    site: context.site ?? SITE.url,
    items: items.map((w) => ({
      title: w.data.title,
      pubDate: w.data.date,
      description: w.data.summary,
      link: `/writeups/${w.id}/`,
      categories: [...w.data.category, ...w.data.tags],
      author: SITE.email,
    })),
    customData: `<language>${SITE.htmlLang.fr}</language>`,
    stylesheet: false,
  });
}
