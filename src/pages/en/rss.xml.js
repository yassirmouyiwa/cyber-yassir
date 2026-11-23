import rss from '@astrojs/rss';
import { getLocalizedWriteups } from '../../lib/content.ts';
import { SITE } from '../../config/site.ts';

export async function GET(context) {
  const items = (await getLocalizedWriteups('en'))
    .filter((entry) => entry.data.status === 'Completed')
    .sort((a, b) => b.data.date.getTime() - a.data.date.getTime());
  return rss({
    title: `${SITE.name} — Writeups`,
    description: SITE.defaultOgDescription.en,
    site: context.site ?? SITE.url,
    items: items.map((entry) => ({
      title: entry.data.title,
      pubDate: entry.data.date,
      description: entry.data.summary,
      link: `/en/writeups/${entry.id}/`,
      categories: [...entry.data.category, ...entry.data.tags],
      author: SITE.email,
    })),
    customData: `<language>${SITE.htmlLang.en}</language>`,
    stylesheet: false,
  });
}
