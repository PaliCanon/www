import { describe, expect, it } from 'vitest';
import { LANGS, MAIN_PAGES } from '../../src/lib/languages';
import { pagePath } from '../../src/lib/url';
import { exists, htmlFiles, read } from './helpers';

const fileOf = (path: string) => `${path.slice(1)}index.html`;

describe('every expected page exists, in en, fr and vi', () => {
  for (const lang of LANGS) {
    for (const page of MAIN_PAGES) {
      it(`${lang}/${page}`, () => {
        expect(exists(fileOf(pagePath(lang, page)))).toBe(true);
      });
    }
    it(`${lang} blog index`, () => {
      expect(exists(fileOf(pagePath(lang, 'blog')))).toBe(true);
    });
    it(`${lang} welcome post`, () => {
      expect(exists(fileOf(pagePath(lang, 'blog/welcome')))).toBe(true);
    });
  }

  it('has a 404.html, a sitemap and a robots.txt', () => {
    expect(exists('404.html')).toBe(true);
    expect(exists('sitemap.xml')).toBe(true);
    expect(exists('robots.txt')).toBe(true);
  });
});

describe('every page', () => {
  const files = htmlFiles();

  it('is found', () => {
    expect(files.length).toBeGreaterThanOrEqual(31);
  });

  for (const file of files) {
    it(`${file}: one h1 and a lang`, () => {
      const html = read(file);
      expect(html.match(/<h1[\s>]/g) ?? []).toHaveLength(1);
      const lang = /^<!DOCTYPE html><html lang="([a-z]+)"/.exec(html)?.[1];
      expect(lang).toBeDefined();
      const folder = file.split('/')[0];
      const expected = (LANGS as readonly string[]).includes(folder) ? folder : 'en';
      expect(lang).toBe(expected);
    });
  }
});

// A photographic or drawn visual accompanies each masthead. Not on these: a home opens with its own lotus and has
// no masthead, the 404 is a column with the lotus image (not-found.test.ts), and a legal page (legal, acknowledgements, terms, privacy) is
// plain by design (no drawing).
const DRAWING = /<svg\b[^>]*class="[^"]*\bmasthead__drawing\b/;
const PHOTOGRAPH = /<div class="botanical-art masthead__art" aria-hidden="true">/;
const NO_DRAWING = [
  '404.html',
  ...LANGS.map((lang) => fileOf(pagePath(lang, 'index'))),
  ...LANGS.flatMap((lang) =>
    ['legal', 'acknowledgements', 'terms', 'privacy'].map((key) => fileOf(pagePath(lang, key))),
  ),
];

describe('a visual beside every masthead but the legal pages', () => {
  it('the exceptions are pages of dist', () => {
    for (const file of NO_DRAWING) expect(exists(file), file).toBe(true);
  });

  for (const file of htmlFiles().filter((f) => !NO_DRAWING.includes(f))) {
    it(`${file}: has its masthead visual`, () => {
      const html = read(file);
      expect(DRAWING.test(html) || PHOTOGRAPH.test(html)).toBe(true);
    });
  }

  for (const lang of LANGS) {
    it(`${lang}: the legal page has none`, () => {
      expect(read(fileOf(pagePath(lang, 'legal')))).not.toMatch(DRAWING);
    });
  }
});
