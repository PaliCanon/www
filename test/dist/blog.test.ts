import { describe, expect, it } from 'vitest';
import { builtRules, exists, of, plain, read, value } from './helpers';

/** The built blog index of a language, cut into its two sections by their h2. */
function blog(lang: string) {
  const html = read(`${lang ? `${lang}/` : ''}blog/index.html`);
  const main = /<main[\s\S]*<\/main>/.exec(html)?.[0] ?? '';
  const sections = [...main.matchAll(/<section[^>]*>([\s\S]*?)<\/section>/g)].map((m) => m[1]);
  const [guides, articles] = sections;
  return { main, sections, guides, articles };
}

const links = (html: string) =>
  [...html.matchAll(/<a [^>]*href="([^"]+)"[^>]*>([\s\S]*?)<\/a>/g)].map((m) => ({
    href: m[1],
    text: m[2].replace(/<[^>]+>/g, ' ').replace(/\s+/g, ' ').trim(),
  }));

/** The app's three articles, newest first as the index lists them (one date, so by id), with the counts of the source (its `heading` blocks: level 2 and level 3). */
const ARTICLES = [
  { slug: 'the-arrow-you-choose', h2: 8, h3: 6, quote: 14, hr: 7, linked: 'https://audio.palicanon.app/s/sn35.82' },
  { slug: 'watching-feelings-pass', h2: 10, h3: 6, quote: 6, hr: 9, linked: 'https://audio.palicanon.app/s/' },
  { slug: 'where-your-reactions-come-from', h2: 9, h3: 10, quote: 4, hr: 8, linked: 'https://audio.palicanon.app/s/' },
];
const TITLES: Record<string, string[]> = {
  '': ['On Suffering: The Arrow You Choose', 'Watching Feelings Pass', 'Where Your Reactions Come From'],
  fr: ['De la souffrance : la flèche que vous choisissez', 'Regarder passer les ressentis', "D'où viennent vos réactions"],
  vi: ['Về Khổ Đau: Mũi Tên Bạn Chọn', 'Nhìn cảm thọ trôi qua', 'Phản ứng của bạn đến từ đâu'],
};

const GUIDES = ['digha', 'majjhima', 'samyutta', 'anguttara', 'khuddaka'];
const ABBR = ['DN', 'MN', 'SN', 'AN', 'KN'];

describe.each([
  { lang: '', prefix: '/blog/', guides: 'Guides to the nikāyas', articles: 'Posts', count: '1,819 texts' },
  {
    lang: 'fr',
    prefix: '/fr/blog/',
    guides: 'Guides des nikāyas',
    articles: 'Articles',
    count: /1\s819 textes/,
  },
])('the blog index in $lang||en', ({ lang, prefix, guides, articles, count }) => {
  const page = blog(lang);

  it('has one h1, then a guides section and an articles section, each under its h2', () => {
    expect(page.main.match(/<h1[\s>]/g)).toHaveLength(1);
    expect(page.sections).toHaveLength(2);
    expect(page.guides).toMatch(new RegExp(`<h2[^>]*>${guides}</h2>`));
    expect(page.articles).toMatch(new RegExp(`<h2[^>]*>${articles}</h2>`));
  });

  it('lists the five guides in canon order, each tile one link to its guide', () => {
    const tiles = links(page.guides);
    expect(tiles.map((l) => l.href)).toEqual(GUIDES.map((g) => `${prefix}${g}-nikaya/`));
    expect(tiles.map((l) => l.text.split(' ')[0])).toEqual(ABBR);
    expect(page.guides.match(/<li[\s>]/g)).toHaveLength(5);
  });

  it('hides the tile arrow from assistive technology', () => {
    expect(page.guides.match(/<span[^>]*aria-hidden="true"[^>]*>→<\/span>/g)).toHaveLength(5);
  });

  it('writes the count for the language', () => {
    const sn = links(page.guides)[2].text;
    expect(sn).toMatch(count);
  });

  it('lists the articles after the guides, the welcome post among them', () => {
    expect(page.main.indexOf(page.articles)).toBeGreaterThan(page.main.indexOf(page.guides));
    expect(links(page.articles).map((l) => l.href)).toEqual([
      ...ARTICLES.map((a) => `${prefix}${a.slug}/`),
      `${prefix}welcome/`,
    ]);
    expect(page.articles.match(/<li[\s>]/g)).toHaveLength(4);
    expect(page.articles.match(/<time datetime="2026-12-12"/g)).toHaveLength(3);
    expect(page.articles).toMatch(/<time datetime="2026-10-14"/);
    expect(page.articles.lastIndexOf('2026-10-14')).toBeGreaterThan(
      page.articles.lastIndexOf('2026-12-12'),
    );
  });
});

describe('the blog index in vi, which has no guide', () => {
  const page = blog('vi');

  it('has no guides section, and no section heading at all', () => {
    expect(page.sections).toHaveLength(0);
    expect(page.main).not.toContain('Hướng dẫn về các nikāya');
    expect(page.main).not.toContain('Bài viết');
    expect(page.main).not.toMatch(/<h2[\s>]/);
  });

  it('lists its four posts, the welcome post last, under the one h1', () => {
    expect(page.main.match(/<h1[\s>]/g)).toHaveLength(1);
    expect(links(page.main).map((l) => l.href)).toEqual([
      ...ARTICLES.map((a) => `/vi/blog/${a.slug}/`),
      '/vi/blog/welcome/',
    ]);
    expect(page.main.match(/<li[\s>]/g)).toHaveLength(4);
    expect(page.main).toMatch(/<time datetime="2026-10-14"/);
  });
});

describe.each([
  { lang: '', prefix: '/blog/' },
  { lang: 'fr', prefix: '/fr/blog/' },
  { lang: 'vi', prefix: '/vi/blog/' },
])("the app's articles in $lang||en", ({ lang, prefix }) => {
  for (const [n, a] of ARTICLES.entries()) {
    describe(a.slug, () => {
      const file = `${prefix.slice(1)}${a.slug}/index.html`;
      const html = () => read(file);
      const main = () => /<main[\s\S]*<\/main>/.exec(html())?.[0] ?? '';

      it('is built', () => {
        expect(exists(file)).toBe(true);
      });

      it('has one h1, the title of the article', () => {
        expect(main().match(/<h1[\s>]/g)).toHaveLength(1);
        const h1 = /<h1[^>]*>([\s\S]*?)<\/h1>/.exec(main())?.[1].replace(/<[^>]+>/g, '');
        expect(h1).toBe(TITLES[lang][n]);
      });

      it('holds the headings, quotes and dividers of the source in its text', () => {
        const prose = /<div class="prose[^"]*">([\s\S]*)<\/div>\s*<\/main>/.exec(main())?.[1] ?? '';
        expect(prose.match(/<h2[\s>]/g)).toHaveLength(a.h2);
        expect(prose.match(/<h3[\s>]/g)).toHaveLength(a.h3);
        expect(prose.match(/<blockquote[\s>]/g)).toHaveLength(a.quote);
        expect(prose.match(/<hr[\s/>]/g)).toHaveLength(a.hr);
      });

      it("links a quote's attribution to its audio page, the last paragraph of the quote", () => {
        const quotes = [...main().matchAll(/<blockquote[^>]*>([\s\S]*?)<\/blockquote>/g)].map((m) => m[1]);
        const withLink = quotes.filter((q) => q.includes('href="https://audio.palicanon.app/s/'));
        expect(withLink.length).toBeGreaterThan(0);
        for (const q of withLink) {
          const last = [...q.matchAll(/<p>([\s\S]*?)<\/p>/g)].at(-1)?.[1] ?? '';
          expect(last).toMatch(/^<a href="https:\/\/audio\.palicanon\.app\/s\/[^"]+">[^<]+<\/a>$/);
        }
        if (n === 0) expect(main()).toContain(`href="${a.linked}"`);
      });
    });
  }
});

describe("a quote's attribution in the built CSS", () => {
  const rule = of('.prose blockquote>p:last-child', builtRules().filter(plain))[0];

  it('is smaller, upright and muted under the quote, from the site tokens', () => {
    expect(rule, 'no rule for the last paragraph of a blockquote').toBeDefined();
    expect(value(rule.body, 'font-size')).toBe('.875rem');
    expect(value(rule.body, 'font-style')).toBe('normal');
    expect(value(rule.body, 'color')).toBe('var(--ps-subtle)');
  });
});
