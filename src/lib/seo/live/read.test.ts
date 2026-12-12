import { describe, expect, it } from 'vitest';
import { ALLOWED_BOTS, DISALLOWED_BOTS, robotsTxt } from '../robots';
import {
  agentsWith,
  anchors,
  canonicals,
  duplicates,
  h1s,
  isNoindex,
  isSitemapXml,
  jsonLdTypes,
  metaContents,
  robotsGroups,
  robotsSitemaps,
  sitemapAddresses,
  titles,
  unescapeHtml,
  visibleText,
} from './read';

describe('unescapeHtml', () => {
  it('reads the named, decimal and hexadecimal entities, and leaves the rest', () => {
    expect(
      unescapeHtml('a &amp; b &lt;i&gt; &quot;q&quot; it&#39;s &#x41;&#66; &unknown; &#x110000;'),
    ).toBe('a & b <i> "q" it\'s AB &unknown; &#x110000;');
  });
});

describe('titles', () => {
  it('reads one title and unescapes it', () => {
    expect(titles('<head><title>DN 7 &amp; more</title></head>')).toEqual(['DN 7 & more']);
  });

  it('returns every title when there are two', () => {
    expect(titles('<title>One</title><body><title> Two </title></body>')).toEqual(['One', 'Two']);
    expect(titles('<title>One</title><title>Two</title>')).toHaveLength(2);
  });
});

describe('canonicals', () => {
  it('reads the href whatever the attribute order', () => {
    expect(canonicals('<link href="https://a.test/" rel="canonical">')).toEqual([
      'https://a.test/',
    ]);
    expect(canonicals("<link rel='canonical' href='https://b.test/x'>")).toEqual([
      'https://b.test/x',
    ]);
    expect(canonicals('<link rel=canonical href=https://c.test/>')).toEqual(['https://c.test/']);
  });

  it('ignores other rels and a canonical written in a script', () => {
    const html = `<link href="https://a.test/no-rel">
      <link rel="alternate" href="https://a.test/fr/">
      <script>const x = '<link rel="canonical" href="x">';</script>
      <!-- <link rel="canonical" href="y"> -->
      <link rel="canonical-not" href="z">`;
    expect(canonicals(html)).toEqual([]);
  });

  it('returns a canonical on another host as written', () => {
    expect(canonicals('<link rel="canonical" href="https://other.test/p">')).toEqual([
      'https://other.test/p',
    ]);
  });

  it('skips a canonical without href', () => {
    expect(canonicals('<link rel="canonical">')).toEqual([]);
  });
});

describe('metaContents', () => {
  it('separates name from property, returns each match, keeps an empty content', () => {
    const html = `<meta name="description" content="First">
      <meta content="Second &amp; last" name="description">
      <meta name="keywords" content="">
      <meta property="og:image" content="https://a.test/og.png">`;
    expect(metaContents(html, 'name', 'description')).toEqual(['First', 'Second & last']);
    expect(metaContents(html, 'name', 'keywords')).toEqual(['']);
    expect(metaContents(html, 'property', 'og:image')).toEqual(['https://a.test/og.png']);
    expect(metaContents(html, 'name', 'og:image')).toEqual([]);
    expect(metaContents(html, 'property', 'og:title')).toEqual([]);
  });

  it('reads a meta without content as an empty string', () => {
    expect(metaContents('<meta name="description">', 'name', 'description')).toEqual(['']);
  });
});

describe('isNoindex', () => {
  it('is true for "noindex, follow" and "NOINDEX"', () => {
    expect(isNoindex('<meta name="robots" content="noindex, follow">')).toBe(true);
    expect(isNoindex('<meta name="robots" content="NOINDEX">')).toBe(true);
    expect(isNoindex('<meta name="robots" content="follow,noindex">')).toBe(true);
  });

  it('is false for "index, follow", "nofollow" and no robots meta', () => {
    expect(isNoindex('<meta name="robots" content="index, follow">')).toBe(false);
    expect(isNoindex('<meta name="robots" content="nofollow">')).toBe(false);
    expect(isNoindex('<meta name="description" content="noindex">')).toBe(false);
    expect(isNoindex('<meta name="robots">')).toBe(false);
    expect(isNoindex('<p>none</p>')).toBe(false);
  });
});

describe('h1s', () => {
  it('strips inner tags, collapses spaces, counts two h1s, ignores h2', () => {
    const html = '<h1>MN <span>10</span>\n  · X</h1><h2>Not this</h2><h1 class="b">Two</h1>';
    expect(h1s(html)).toEqual(['MN 10 · X', 'Two']);
  });

  it('ignores an h1 written in a script', () => {
    expect(h1s('<script>x = "<h1>no</h1>"</script><h1>Yes</h1>')).toEqual(['Yes']);
  });
});

describe('anchors', () => {
  it('keeps the href as written, cleans the text, skips an <a> without href', () => {
    const html = `<a href="/en/dn/7">DN <b>7</b>\n &amp; more</a>
      <a name="top">no href</a>
      <a class="x" href='https://x.test/?a=1&amp;b=2'>  Ext </a>
      <a href>bare</a>`;
    expect(anchors(html)).toEqual([
      { href: '/en/dn/7', text: 'DN 7 & more' },
      { href: 'https://x.test/?a=1&b=2', text: 'Ext' },
      { href: '', text: 'bare' },
    ]);
  });
});

describe('visibleText', () => {
  it('drops script, style, head and comments; unescapes; collapses spaces', () => {
    const html = `<html><head><title>Hidden title</title></head><body>
      <!-- a comment -->
      <style>p { color: red }</style>
      <script>const s = 'only in a script';</script>
      <p>It&#39;s   a\n  <b>sentence</b></p><p>Next</p></body></html>`;
    const text = visibleText(html);
    expect(text).toBe("It's a sentence Next");
    expect(text).not.toContain('only in a script');
  });
});

describe('jsonLdTypes', () => {
  const block = (json: string) => `<script type="application/ld+json">${json}</script>`;

  it('reads @type, @graph and an array of types across two blocks', () => {
    const html =
      block('{"@context":"https://schema.org","@type":"WebSite"}') +
      block('{"@graph":[{"@type":"Article"},{"@type":["Person","Thing"]},{"name":"x"}]}') +
      block('[{"@type":"Book"},"text"]');
    expect(jsonLdTypes(html)).toEqual(['WebSite', 'Article', 'Person', 'Thing', 'Book']);
  });

  it('ignores a script of another type', () => {
    const html = '<script type="module">{"@type":"No"}</script><script>{"@type":"No"}</script>';
    expect(jsonLdTypes(html)).toEqual([]);
  });

  it('gives <invalid JSON-LD> for a block that does not parse', () => {
    expect(jsonLdTypes(block('{"@type": '))).toEqual(['<invalid JSON-LD>']);
  });
});

describe('robots groups', () => {
  it('agentsWith on www own robotsTxt gives exactly ALLOWED_BOTS and DISALLOWED_BOTS', () => {
    const text = robotsTxt('https://example.test');
    expect(agentsWith(text, 'Allow: /').sort()).toEqual([...ALLOWED_BOTS].sort());
    expect(agentsWith(text, 'Disallow: /').sort()).toEqual([...DISALLOWED_BOTS].sort());
    expect(agentsWith(text, 'Allow: /')).not.toContain('*');
  });

  it('agentsWith sees a bot in the wrong group', () => {
    const wrong = robotsTxt('https://example.test').replace(
      'User-agent: Googlebot',
      'User-agent: GPTBot\nUser-agent: Googlebot',
    );
    expect(agentsWith(wrong, 'Allow: /')).toContain('GPTBot');
    expect(agentsWith(wrong, 'Disallow: /')).toContain('GPTBot');
  });

  it('agentsWith does not count a rule line as part of the group before it', () => {
    const text = 'User-agent: A\nDisallow: /\nAllow: /x\nUser-agent: B\nAllow: /\n';
    expect(agentsWith(text, 'Allow: /')).toEqual(['B']);
    expect(agentsWith(text, 'Disallow: /')).toEqual(['A']);
  });

  it('groups: consecutive User-agent lines form one group, a later one opens another', () => {
    const text = [
      '# welcome',
      'User-agent: A',
      'user-agent:   B  ',
      'Allow: /',
      '',
      'Disallow: /private',
      'User-agent: C',
      '# a comment between',
      'disallow: /',
      'User-agent: *',
      'Allow: /',
      'Sitemap: https://a.test/sitemap.xml',
      '',
    ].join('\r\n');
    expect(agentsWith(text, 'Disallow: /')).toEqual(['C']);
    expect(robotsGroups(text)).toEqual([
      { agents: ['A', 'B'], rules: ['Allow: /', 'Disallow: /private'] },
      { agents: ['C'], rules: ['disallow: /'] },
      { agents: ['*'], rules: ['Allow: /'] },
    ]);
  });

  it('groups: a group with no rule and a rule before any agent are kept and dropped', () => {
    expect(robotsGroups('Allow: /\nUser-agent: A\n')).toEqual([{ agents: ['A'], rules: [] }]);
    expect(robotsGroups('just text\nUser-agent: A\n')).toEqual([{ agents: ['A'], rules: [] }]);
    expect(robotsGroups('')).toEqual([]);
  });

  it('robotsSitemaps: reads the line, key in any case; none gives []', () => {
    const text =
      'User-agent: *\nAllow: /\nSitemap: https://a.test/sitemap.xml\nsitemap:https://b.test/s.xml';
    expect(robotsSitemaps(text)).toEqual(['https://a.test/sitemap.xml', 'https://b.test/s.xml']);
    expect(robotsSitemaps('User-agent: *\nAllow: /\n')).toEqual([]);
  });
});

describe('sitemap', () => {
  const urlset = '<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9"><url></url></urlset>';

  it('isSitemapXml: true for urlset and for sitemapindex (with an xml declaration)', () => {
    expect(isSitemapXml(urlset)).toBe(true);
    expect(
      isSitemapXml(
        '<?xml version="1.0" encoding="UTF-8"?>\n<!-- made by x -->\n<sitemapindex><sitemap></sitemap></sitemapindex>\n',
      ),
    ).toBe(true);
    expect(isSitemapXml('<urlset/>')).toBe(true);
    expect(isSitemapXml('\uFEFF<?xml version="1.0"?><urlset></urlset>')).toBe(true);
  });

  it('isSitemapXml: false for an HTML page, for text and for an unclosed urlset', () => {
    expect(isSitemapXml('<!doctype html><html><body>Not found</body></html>')).toBe(false);
    expect(isSitemapXml('User-agent: *')).toBe(false);
    expect(isSitemapXml('<urlset><url></url>')).toBe(false);
    expect(isSitemapXml('<html><urlset></urlset></html>')).toBe(false);
  });

  it('sitemapAddresses: reads <loc> in order, trims, unescapes, ignores xhtml:link hrefs', () => {
    const xml = `<urlset>
      <url><loc> https://a.test/en/ </loc><xhtml:link rel="alternate" hreflang="fr" href="https://a.test/fr/"/></url>
      <url><loc>https://a.test/q?a=1&amp;b=2</loc></url>
    </urlset>`;
    expect(sitemapAddresses(xml)).toEqual(['https://a.test/en/', 'https://a.test/q?a=1&b=2']);
  });

  it("an index's <loc> are read too", () => {
    const xml = '<sitemapindex><sitemap><loc>https://a.test/s-0.xml</loc></sitemap></sitemapindex>';
    expect(sitemapAddresses(xml)).toEqual(['https://a.test/s-0.xml']);
  });
});

describe('duplicates', () => {
  it('returns each repeated value once, first-seen order; none gives []', () => {
    expect(duplicates(['b', 'a', 'b', 'c', 'a', 'b'])).toEqual(['b', 'a']);
    expect(duplicates(['a', 'b'])).toEqual([]);
    expect(duplicates([])).toEqual([]);
  });
});
