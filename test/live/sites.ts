// What each of the five sites answers once the SEO pass (task 021) is deployed.
// Each fact names the repository that owns it and the task that made it true: a
// red row says whom to ask. The numbers are bands, not counts: a text added to a
// site must not turn the suite red.

export type SiteName = 'www' | 'audio' | 'search' | 'learn' | 'map';

export const HOSTS: Record<SiteName, string> = {
  www: 'palicanon.app',
  audio: 'audio.palicanon.app',
  search: 'search.palicanon.app',
  learn: 'learn.palicanon.app',
  map: 'map.palicanon.app',
};

export const SITES = Object.keys(HOSTS) as SiteName[];

export const originOf = (site: SiteName) => `https://${HOSTS[site]}`;

/** A text's path on the map: /mn10, /an1.17, /sn12.72-81. */
export const TEXT_ADDRESS = /^\/[a-z]+\d[\w.-]*$/i;

export interface Owner {
  repository: 'www' | 'audio' | 'search-front' | 'learn-pali' | 'vizualisation';
  task: string;
  why: string;
}

export type Fact = Owner &
  (
    | { fact: 'sitemap-band'; site: SiteName; min: number; max: number }
    // /s/<uid>: one h1, its own canonical, an AudioObject, a link to the map.
    | { fact: 'audio-text'; uid: string; titlePrefix?: string }
    | { fact: 'noindex-page'; site: SiteName; path: string; canonical: 'none' | 'any' }
    | { fact: 'first-html-text'; site: SiteName; text: string }
    | { fact: 'map-text'; path: string; h1: string }
    // Served, not noindex, and not in the map's sitemap.
    | { fact: 'map-unlisted'; path: string }
    // Answers 404 with noindex.
    | { fact: 'map-404'; path: string }
    // The map answers 404; audio's constant names the text.
    | { fact: 'not-on-map'; uid: string; constant: string }
  );

export const FACTS: Fact[] = [
  {
    fact: 'sitemap-band',
    site: 'www',
    min: 30,
    max: 80,
    repository: 'www',
    task: '005',
    why: 'The sitemap lists the pages of the site (42 on 2026-12-11).',
  },
  {
    fact: 'sitemap-band',
    site: 'audio',
    min: 4000,
    max: 6000,
    repository: 'audio',
    task: '005',
    why: 'The sitemap lists the 4,168 suttas and the collections.',
  },
  {
    fact: 'sitemap-band',
    site: 'search',
    min: 1,
    max: 1,
    repository: 'search-front',
    task: '039',
    why: 'The search page is the only address of the sitemap.',
  },
  {
    fact: 'sitemap-band',
    site: 'learn',
    min: 1,
    max: 1,
    repository: 'learn-pali',
    task: '088',
    why: 'The home is the only address of the sitemap.',
  },
  {
    fact: 'sitemap-band',
    site: 'map',
    min: 7000,
    max: 7800,
    repository: 'vizualisation',
    task: '028',
    why: 'Home and 7,308 texts once deployed (7,309); the unlisted texts bring it back to 8,269.',
  },
  {
    fact: 'audio-text',
    uid: 'dn7',
    titlePrefix: 'DN 7',
    repository: 'audio',
    task: '008',
    why: 'A text page has one h1, its own canonical, an AudioObject and a link to the map.',
  },
  {
    fact: 'audio-text',
    uid: 'sn12.72-81',
    repository: 'audio',
    task: '008',
    why: 'A text of a range answers like any other text page.',
  },
  {
    fact: 'noindex-page',
    site: 'audio',
    path: '/search?q=dukkha',
    canonical: 'any',
    repository: 'audio',
    task: '005',
    why: 'A search result page stays out of the index.',
  },
  {
    fact: 'noindex-page',
    site: 'search',
    path: '/?q=dukkha',
    canonical: 'none',
    repository: 'search-front',
    task: '039',
    why: 'A query page stays out of the index and has no canonical.',
  },
  {
    fact: 'first-html-text',
    site: 'learn',
    text: 'Read the suttas in the Buddha',
    repository: 'learn-pali',
    task: '088',
    why: 'The first HTML carries the start of about_lead in English, before any script runs.',
  },
  {
    fact: 'map-text',
    path: '/mn10',
    h1: 'MN 10',
    repository: 'vizualisation',
    task: '028',
    why: 'A text of the map has its own h1, canonical and description, and links to other texts.',
  },
  {
    fact: 'map-unlisted',
    path: '/an1.17',
    repository: 'vizualisation',
    task: '028',
    why: 'An unlisted text is served and indexable, but not in the sitemap.',
  },
  {
    fact: 'map-404',
    path: '/zz999',
    repository: 'vizualisation',
    task: '028',
    why: 'An address that is not a text answers 404 with noindex.',
  },
  {
    fact: 'not-on-map',
    uid: 'an4.106',
    constant: 'NOT_ON_MAP in app/src/seo/links.rs',
    repository: 'audio',
    task: '008',
    why: 'Audio does not link to a text the map does not have.',
  },
];
