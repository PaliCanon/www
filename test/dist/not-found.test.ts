import { describe, expect, it } from 'vitest';
import { STRINGS } from '../../src/lib/strings';
import { read } from './helpers';

/** The markup of the page's `<main>`. */
const main = (html: string) => /<main\b[^>]*>([\s\S]*?)<\/main>/.exec(html)?.[1] ?? '';

// The 404 looks like search's: the lotus and the brand, the eyebrow, the
// title, the body, one link home, in a centred column, under the site's
// header and footer. nginx serves this file, with the 404 status, for every
// unknown path (scripts/container-test.sh).
describe('the 404 page, like search\'s', () => {
  const html = read('404.html');
  const t = STRINGS.en;

  it('is not indexed', () => {
    expect(html).toMatch(/<meta name="robots" content="noindex"\s*\/?>/);
  });

  it('shows the eyebrow, the title and the body', () => {
    expect(main(html)).toMatch(new RegExp(`<p[^>]*>\\s*${t.notFoundEyebrow}\\s*</p>`));
    expect(main(html)).toMatch(new RegExp(`<h1[^>]*>\\s*${t.notFoundTitle}\\s*</h1>`));
    expect(main(html)).toContain(t.notFoundText);
    expect(html).toContain(`<title>${t.notFoundTitle}`);
  });

  it('orders them: brand, eyebrow, title, body, link home', () => {
    const body = main(html);
    const at = [
      body.indexOf('PaliCanon'),
      body.indexOf(t.notFoundEyebrow),
      body.indexOf('<h1'),
      body.indexOf(t.notFoundText.slice(0, 20)),
      body.indexOf(t.notFoundHome),
    ];
    expect(at.every((i) => i !== -1), String(at)).toBe(true);
    expect([...at].sort((a, b) => a - b)).toEqual(at);
  });

  it('links home, to the English home page', () => {
    const link = /<a\b[^>]*href="\/"[^>]*>\s*(?:(?!<\/a>)[\s\S])*?<\/a>/g;
    const texts = [...main(html).matchAll(link)].map((m) => m[0].replace(/<[^>]*>/g, '').trim());
    expect(texts).toContain(t.notFoundHome);
  });

  it('wears the lotus beside the brand', () => {
    const brand = /<a\b[^>]*href="\/"[^>]*>\s*<picture\b[^>]*>[\s\S]*?<img\b[^>]*\/lotus[^>]*>\s*<\/picture>\s*PaliCanon\s*<\/a>/.exec(
      main(html),
    );
    expect(brand, 'the brand line: the lotus image, then PaliCanon').not.toBeNull();
  });

  it('has no masthead card: the column is the page', () => {
    expect(main(html)).not.toContain('class="masthead"');
  });

  it('keeps the header and the footer', () => {
    expect(html).toMatch(/<header\b/);
    expect(html).toMatch(/<footer\b/);
  });
});
