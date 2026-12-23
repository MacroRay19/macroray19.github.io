import rss from '@astrojs/rss';
import { getCollection } from 'astro:content';

// Drafts stay out of the feed; items link with the same trailing slash as
// the [id] page route so hosts that redirect slash forms stay consistent.
export async function GET(context) {
  const posts = (await getCollection('writing', ({ data }) => !data.draft)).sort(
    (a, b) => b.data.pubDate.valueOf() - a.data.pubDate.valueOf(),
  );
  return rss({
    title: 'Macro Ray',
    description: 'Macro Ray 的个人博客，记录软件、生活与仍在探索的方向。',
    site: context.site,
    items: posts.map((post) => ({
      title: post.data.title,
      description: post.data.description,
      pubDate: post.data.pubDate,
      link: `/writing/${post.id}/`,
    })),
    customData: '<language>zh-cn</language>',
  });
}
