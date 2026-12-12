import { describe, expect, it } from 'vitest';
import { guideCount, splitPosts } from './blog';
import type { Guide } from './schema';

const guide = (order: number): Guide => ({
  order,
  abbr: `G${order}`,
  name: `Name ${order}`,
  label: `Label ${order}`,
  count: 10 * order,
});
const post = (id: string, date: string, order?: number) => ({
  id,
  data: { date: new Date(date), ...(order === undefined ? {} : { guide: guide(order) }) },
});
const ids = (posts: { id: string }[]) => posts.map((p) => p.id);

describe('splitPosts', () => {
  it('puts the posts with a guide in the guides, by their order, whatever the input order', () => {
    const { guides } = splitPosts([
      post('kn', '2026-12-12', 5),
      post('dn', '2026-12-12', 1),
      post('an', '2026-12-12', 4),
      post('mn', '2026-12-12', 2),
      post('sn', '2026-12-12', 3),
    ]);
    expect(ids(guides)).toEqual(['dn', 'mn', 'sn', 'an', 'kn']);
  });

  it('keeps the other posts as the articles, the newest first', () => {
    const { articles, guides } = splitPosts([
      post('old', '2026-10-14'),
      post('dn', '2026-12-12', 1),
      post('new', '2026-11-17'),
    ]);
    expect(ids(articles)).toEqual(['new', 'old']);
    expect(ids(guides)).toEqual(['dn']);
  });

  it('a language with no guide has all its posts as articles and no guide', () => {
    const { articles, guides } = splitPosts([post('a', '2026-01-01'), post('b', '2026-02-01')]);
    expect(guides).toEqual([]);
    expect(ids(articles)).toEqual(['b', 'a']);
  });

  it('a language with no post has neither', () => {
    expect(splitPosts([])).toEqual({ guides: [], articles: [] });
  });

  it('does not change the list it is given', () => {
    const input = [post('a', '2026-01-01'), post('b', '2026-02-01')];
    splitPosts(input);
    expect(ids(input)).toEqual(['a', 'b']);
  });
});

describe('guideCount', () => {
  const digits = (text: string) => text.replace(/\D/g, '');
  const spaced = (text: string) => text.replace(/\s/g, ' ');

  it('writes the number for the language, in the template', () => {
    expect(guideCount('en', '{count} texts', 1819)).toBe('1,819 texts');
    expect(spaced(guideCount('fr', '{count} textes', 1819))).toBe('1 819 textes');
    expect(guideCount('fr', '{count} textes', 34)).toBe('34 textes');
  });

  it('keeps the grouping space of French from breaking the line', () => {
    expect(guideCount('fr', '{count} textes', 1819)).toMatch(/^1[\u00a0\u202f]819 textes$/);
  });

  it('reads the number back from the digits', () => {
    expect(digits(guideCount('vi', '{count} bài kinh', 1408))).toBe('1408');
  });
});
