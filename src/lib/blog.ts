import type { Lang } from './languages';
import type { Guide } from './schema';

/** The part of a blog post the split reads. */
interface Post {
  data: { date: Date; guide?: Guide };
}

/**
 * The posts of one language cut for the blog page: the nikāya guides (a post
 * with a `guide`) in canon order, and the articles (the others), newest first.
 */
export function splitPosts<T extends Post>(posts: readonly T[]): { guides: T[]; articles: T[] } {
  const guided = posts.flatMap((post) =>
    post.data.guide ? [{ post, order: post.data.guide.order }] : [],
  );
  return {
    guides: guided.sort((a, b) => a.order - b.order).map((g) => g.post),
    articles: posts
      .filter((p) => !p.data.guide)
      .sort((a, b) => b.data.date.getTime() - a.data.date.getTime()),
  };
}

/** A tile's count line: the language's `template` (`{count} texts`) with the number written for `lang` (`1,819`, `1 819`). */
export function guideCount(lang: Lang, template: string, count: number): string {
  return template.replace('{count}', new Intl.NumberFormat(lang).format(count));
}
