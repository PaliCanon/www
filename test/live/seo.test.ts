// The live SEO suite (task 021): reads the five production hosts as a crawler does and states what
// each answers once the SEO pass is deployed. It stays red until production has the pass: there is
// no skip flag. It runs by `npm run test:live` only (never on a push, never in npm test).
// Tests are declared at once, so `vitest list` names them; the network is touched in `it` bodies only.
import { describe, expect, it } from 'vitest';
import { ALLOWED_BOTS, DISALLOWED_BOTS, SITEMAP_PATH } from '../../src/lib/seo/robots';
import { failure, type FailureKind } from '../../src/lib/seo/live/answer';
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
  robotsSitemaps,
  sitemapAddresses,
  titles,
  visibleText,
} from '../../src/lib/seo/live/read';
import { client, page, type Page } from './fetch';
import { FACTS, HOSTS, SITES, originOf, TEXT_ADDRESS, type Fact, type SiteName } from './sites';

const sorted = (items: readonly string[]) => [...items].sort();
const list = (items: readonly string[]) => (items.length === 0 ? 'none' : items.join(' | '));

function factsOf<K extends Fact['fact']>(kind: K): Array<Extract<Fact, { fact: K }>> {
  return FACTS.filter((row): row is Extract<Fact, { fact: K }> => row.fact === kind);
}

/** The page at `path` of `site`, or a red test saying what could not be read. */
async function get(site: SiteName, path: string, follow = false): Promise<Page> {
  const answer = await client.get(originOf(site), path, { follow });
  return page(answer, HOSTS[site], path);
}

const noindexed = (p: Page) =>
  isNoindex(p.body) || /noindex/i.test(p.headers['x-robots-tag'] ?? '');

const fail = (kind: FailureKind, host: string, address: string, expected: string, read: string) =>
  failure(kind, host, address, expected, read);

/** Asserts `cond`; its message names host, address, expected and read. */
function must(cond: boolean, site: SiteName, path: string, expected: string, read: string): void {
  expect(cond, fail('mismatch', HOSTS[site], path, expected, read)).toBe(true);
}

function mustBeOk(p: Page, site: SiteName, path: string): void {
  must(p.status === 200, site, path, 'status 200', `status ${p.status}`);
}

/** The sitemap's addresses, read from the sitemap of `site`. */
async function sitemapOf(site: SiteName): Promise<string[]> {
  const p = await get(site, SITEMAP_PATH);
  mustBeOk(p, site, SITEMAP_PATH);
  return sitemapAddresses(p.body);
}

/** Resolves an href on `origin`; `undefined` when it is not a URL. */
function resolve(href: string, origin: string): URL | undefined {
  try {
    return new URL(href, origin);
  } catch {
    return undefined;
  }
}

/** The path and query of an address, as `client.get` takes it. */
const pathOf = (url: URL) => `${url.pathname}${url.search}`;

function declareRobots(site: SiteName): void {
  const origin = originOf(site);
  const path = '/robots.txt';
  it('robots.txt is plain text', async () => {
    const p = await get(site, path);
    const type = p.headers['content-type'] ?? '';
    mustBeOk(p, site, path);
    must(
      type.includes('text/plain'),
      site,
      path,
      'content-type text/plain',
      `content-type ${type}`,
    );
    must(!/<html/i.test(p.body), site, path, 'no <html in the body', p.body);
  });
  for (const [title, rule, bots] of [
    ["robots.txt allows exactly www's search and answer bots", 'Allow: /', ALLOWED_BOTS],
    ["robots.txt refuses exactly www's training bots", 'Disallow: /', DISALLOWED_BOTS],
  ] as const) {
    it(title, async () => {
      const p = await get(site, path);
      const read = sorted(agentsWith(p.body, rule));
      const expected = sorted(bots);
      must(
        JSON.stringify(read) === JSON.stringify(expected),
        site,
        path,
        `agents with "${rule}": ${list(expected)}`,
        `agents with "${rule}": ${list(read)}`,
      );
    });
  }
  it('robots.txt names its own sitemap', async () => {
    const p = await get(site, path);
    const read = robotsSitemaps(p.body);
    const expected = [origin + SITEMAP_PATH];
    must(
      JSON.stringify(read) === JSON.stringify(expected),
      site,
      path,
      `Sitemap: ${expected[0]}`,
      `Sitemap: ${list(read)}`,
    );
  });
}

function declareSitemap(site: SiteName): void {
  const path = SITEMAP_PATH;
  it('sitemap.xml is XML', async () => {
    const p = await get(site, path);
    const type = p.headers['content-type'] ?? '';
    mustBeOk(p, site, path);
    must(type.includes('xml'), site, path, 'content-type with xml', `content-type ${type}`);
    must(isSitemapXml(p.body), site, path, 'a <urlset> or <sitemapindex>', p.body);
  });
  it('sitemap addresses are on the host and none twice', async () => {
    const addresses = await sitemapOf(site);
    const prefix = `https://${HOSTS[site]}/`;
    const foreign = addresses.filter((address) => !address.startsWith(prefix));
    must(foreign.length === 0, site, path, `every address starts with ${prefix}`, list(foreign));
    const twice = duplicates(addresses);
    must(twice.length === 0, site, path, 'no address twice', list(twice));
  });
  for (const band of factsOf('sitemap-band').filter((row) => row.site === site)) {
    it(`sitemap has between ${band.min} and ${band.max} addresses`, async () => {
      const addresses = await sitemapOf(site);
      must(
        addresses.length >= band.min && addresses.length <= band.max,
        site,
        path,
        `between ${band.min} and ${band.max} addresses (${band.repository} task ${band.task}: ${band.why})`,
        `${addresses.length} addresses`,
      );
    });
  }
}

function declareHome(site: SiteName): void {
  const origin = originOf(site);
  it('home: 200, one title, one canonical equal to its address, one description, no noindex', async () => {
    const p = await get(site, '/');
    mustBeOk(p, site, '/');
    const found = titles(p.body);
    must(found.length === 1 && found[0] !== '', site, '/', 'one non-empty <title>', list(found));
    const own = canonicals(p.body);
    must(
      own.length === 1 && own[0] === `${origin}/`,
      site,
      '/',
      `one canonical ${origin}/`,
      list(own),
    );
    const described = metaContents(p.body, 'name', 'description');
    must(
      described.length === 1 && described[0] !== '',
      site,
      '/',
      'one non-empty description',
      list(described),
    );
    must(!noindexed(p), site, '/', 'no noindex', 'noindex in the page or in x-robots-tag');
  });
  it('home: the share image answers 200 as an image', async () => {
    const p = await get(site, '/');
    const images = metaContents(p.body, 'property', 'og:image');
    must(images.length === 1, site, '/', 'one og:image', list(images));
    const url = resolve(images[0] ?? '', origin);
    must(url !== undefined, site, '/', 'an og:image that is an address', images[0] ?? '');
    const target = url as URL;
    const answer = await client.get(target.origin, pathOf(target), { follow: true });
    const image = page(answer, target.host, pathOf(target));
    const type = image.headers['content-type'] ?? '';
    must(image.status === 200, site, pathOf(target), 'status 200', `status ${image.status}`);
    must(
      type.startsWith('image/'),
      site,
      pathOf(target),
      'content-type image/',
      `content-type ${type}`,
    );
  });
}

for (const site of SITES) {
  describe(HOSTS[site], () => {
    declareRobots(site);
    declareSitemap(site);
    declareHome(site);
  });
}

function declareAudioText(row: Extract<Fact, { fact: 'audio-text' }>): void {
  const path = `/s/${row.uid}`;
  const site: SiteName = 'audio';
  const mapOrigin = `${originOf('map')}/`;
  it(`${HOSTS[site]}${path}: one h1, its own canonical, an AudioObject, a link to the map`, async () => {
    const p = await get(site, path);
    mustBeOk(p, site, path);
    const headings = h1s(p.body);
    must(headings.length === 1, site, path, 'one h1', list(headings));
    if (row.titlePrefix !== undefined) {
      const found = titles(p.body);
      must(
        found[0]?.startsWith(row.titlePrefix) === true,
        site,
        path,
        `a title starting with "${row.titlePrefix}"`,
        list(found),
      );
    }
    const own = canonicals(p.body);
    const expected = `${originOf(site)}${path}`;
    must(
      own.length === 1 && own[0] === expected,
      site,
      path,
      `one canonical ${expected}`,
      list(own),
    );
    const types = jsonLdTypes(p.body);
    must(types.includes('AudioObject'), site, path, 'a JSON-LD AudioObject', list(types));
    const links = anchors(p.body)
      .map((a) => a.href)
      .filter((href) => href.startsWith(mapOrigin));
    must(links.length === 1, site, path, `one link starting ${mapOrigin}`, list(links));
    if (row.uid === 'dn7') {
      must(links[0] === `${mapOrigin}dn7`, site, path, `the link ${mapOrigin}dn7`, list(links));
    }
  });
}

function declareMapText(row: Extract<Fact, { fact: 'map-text' }>): void {
  const site: SiteName = 'map';
  const { path } = row;
  it(`${HOSTS[site]}${path}: h1 ${row.h1}, own canonical, own description, links to other texts`, async () => {
    const p = await get(site, path);
    mustBeOk(p, site, path);
    const headings = h1s(p.body);
    must(
      headings.length === 1 && headings[0].includes(row.h1),
      site,
      path,
      `one h1 containing "${row.h1}"`,
      list(headings),
    );
    const own = canonicals(p.body);
    const expected = `${originOf(site)}${path}`;
    must(
      own.length === 1 && own[0] === expected,
      site,
      path,
      `one canonical ${expected}`,
      list(own),
    );
    const described = metaContents(p.body, 'name', 'description');
    must(
      described.length === 1 && described[0] !== '',
      site,
      path,
      'one description',
      list(described),
    );
    const home = await get(site, '/');
    const homeDescribed = metaContents(home.body, 'name', 'description');
    must(
      described[0] !== homeDescribed[0],
      site,
      path,
      "a description different from the map home's",
      list(described),
    );
    const others = anchors(p.body)
      .map((a) => resolve(a.href, originOf(site)))
      .filter((url) => url !== undefined && url.host === HOSTS[site])
      .map((url) => (url as URL).pathname)
      .filter((to) => TEXT_ADDRESS.test(to) && to !== path);
    must(others.length >= 1, site, path, 'a link to another text', 'no link to another text');
  });
}

function declareMapOthers(): void {
  const site: SiteName = 'map';
  for (const row of factsOf('map-unlisted')) {
    it(`${HOSTS[site]}${row.path}: served, not noindex, not in the sitemap`, async () => {
      const p = await get(site, row.path);
      mustBeOk(p, site, row.path);
      must(!noindexed(p), site, row.path, 'no noindex', 'noindex in the page or in x-robots-tag');
      const address = `${originOf(site)}${row.path}`;
      const listed = (await sitemapOf(site)).includes(address);
      must(!listed, site, row.path, 'absent from the sitemap', `${address} is in the sitemap`);
    });
  }
  for (const row of factsOf('map-404')) {
    it(`${HOSTS[site]}${row.path}: 404 with noindex`, async () => {
      const p = await get(site, row.path);
      must(p.status === 404, site, row.path, 'status 404', `status ${p.status}`);
      must(noindexed(p), site, row.path, 'noindex', 'no noindex in the page or in x-robots-tag');
    });
  }
}

describe('the pass: pages of the sites', () => {
  for (const row of factsOf('audio-text')) declareAudioText(row);
  for (const row of factsOf('noindex-page')) {
    it(`${HOSTS[row.site]}${row.path}: 200 and noindex`, async () => {
      const p = await get(row.site, row.path);
      mustBeOk(p, row.site, row.path);
      must(
        noindexed(p),
        row.site,
        row.path,
        'noindex',
        'no noindex in the page or in x-robots-tag',
      );
      if (row.canonical === 'none') {
        const own = canonicals(p.body);
        must(own.length === 0, row.site, row.path, 'no canonical', list(own));
      }
    });
  }
  for (const row of factsOf('first-html-text')) {
    it(`${HOSTS[row.site]}: the first HTML says "${row.text}"`, async () => {
      const p = await get(row.site, '/');
      must(
        visibleText(p.body).includes(row.text),
        row.site,
        '/',
        `the first HTML (before any script runs) says "${row.text}"`,
        visibleText(p.body),
      );
    });
  }
  for (const row of factsOf('map-text')) declareMapText(row);
  declareMapOthers();
});

describe('between the sites', () => {
  for (const row of factsOf('audio-text')) {
    it(`the map link of audio.palicanon.app/s/${row.uid} answers 200 on the map`, async () => {
      const path = `/s/${row.uid}`;
      const p = await get('audio', path);
      const mapOrigin = `${originOf('map')}/`;
      const links = anchors(p.body)
        .map((a) => a.href)
        .filter((href) => href.startsWith(mapOrigin));
      must(links.length === 1, 'audio', path, `one link starting ${mapOrigin}`, list(links));
      const target = new URL(links[0]);
      const answered = await get('map', pathOf(target));
      mustBeOk(answered, 'map', pathOf(target));
    });
  }
  for (const row of factsOf('not-on-map')) {
    it(`map.palicanon.app/${row.uid} answers 404`, async () => {
      const path = `/${row.uid}`;
      const p = await get('map', path);
      must(
        p.status === 404,
        'map',
        path,
        `status 404 (otherwise the map gained this text: remove it from ${row.constant})`,
        `status ${p.status}`,
      );
    });
  }
});
