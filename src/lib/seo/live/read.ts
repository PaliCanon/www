/** An `<a href>` of a page: the href as written (not resolved) and its cleaned text. */
export interface Anchor {
  href: string;
  text: string;
}

/** One robots.txt group: the user agents that share it, and its rules as `Allow: /`. */
export interface RobotsGroup {
  agents: string[];
  rules: string[];
}

const NAMED: Record<string, string> = { amp: '&', lt: '<', gt: '>', quot: '"' };

/** Decodes `&amp; &lt; &gt; &quot;` and the numeric `&#39; &#x27;`; leaves any other entity. */
export function unescapeHtml(text: string): string {
  return text.replace(/&(#x[0-9a-f]+|#\d+|amp|lt|gt|quot);/gi, (match, body: string) => {
    if (!body.startsWith('#')) return NAMED[body.toLowerCase()];
    const code = body[1] === 'x' || body[1] === 'X' ? parseInt(body.slice(2), 16) : +body.slice(1);
    return code <= 0x10ffff ? String.fromCodePoint(code) : match;
  });
}

const BLOCKS = {
  comment: '<!--[\\s\\S]*?-->',
  script: '<script(?=[\\s>/])[\\s\\S]*?</script\\s*>',
  style: '<style(?=[\\s>/])[\\s\\S]*?</style\\s*>',
  head: '<head(?=[\\s>/])[\\s\\S]*?</head\\s*>',
};

/** `html` without the named blocks, so a scan does not read inside them. */
function stripBlocks(html: string, names: Array<keyof typeof BLOCKS>): string {
  return html.replace(new RegExp(names.map((name) => BLOCKS[name]).join('|'), 'gi'), ' ');
}

/** The attributes of one tag's text: names lowercased, values unescaped, bare ones kept. */
function attributes(raw: string): Map<string, string> {
  const found = new Map<string, string>();
  for (const m of raw.matchAll(/([^\s=/>"']+)(?:\s*=\s*(?:"([^"]*)"|'([^']*)'|([^\s"'>]+)))?/g)) {
    found.set(m[1].toLowerCase(), unescapeHtml(m[2] ?? m[3] ?? m[4] ?? ''));
  }
  return found;
}

/** The attributes of every `<name ...>` tag outside scripts, styles and comments. */
function tags(html: string, name: string): Array<Map<string, string>> {
  const re = new RegExp(`<${name}(?=[\\s/>])([^>]*)>`, 'gi');
  return [...stripBlocks(html, ['script', 'style', 'comment']).matchAll(re)].map((m) =>
    attributes(m[1]),
  );
}

const collapse = (text: string) => text.replace(/\s+/g, ' ').trim();

/** Inline markup removed, entities decoded, spaces collapsed. */
const cleanInline = (inner: string) => collapse(unescapeHtml(inner.replace(/<[^>]*>/g, '')));

/** The inner HTML of every `<name>...</name>` outside scripts, styles and comments. */
function elements(html: string, name: string): string[] {
  const re = new RegExp(`<${name}(?=[\\s>])[^>]*>([\\s\\S]*?)</${name}\\s*>`, 'gi');
  return [...stripBlocks(html, ['script', 'style', 'comment']).matchAll(re)].map((m) => m[1]);
}

/** The text of every `<title>`, unescaped and trimmed. */
export function titles(html: string): string[] {
  return elements(html, 'title').map((inner) => unescapeHtml(inner).trim());
}

/** The href of every `<link rel="canonical">`, in any attribute order, as written. */
export function canonicals(html: string): string[] {
  return tags(html, 'link')
    .filter((attrs) => (attrs.get('rel') ?? '').toLowerCase().split(/\s+/).includes('canonical'))
    .map((attrs) => attrs.get('href'))
    .filter((href): href is string => href !== undefined);
}

/** The content of every `<meta>` whose `name` (or `property`) is `key`; empty when absent. */
export function metaContents(html: string, attr: 'name' | 'property', key: string): string[] {
  return tags(html, 'meta')
    .filter((attrs) => attrs.get(attr)?.toLowerCase() === key.toLowerCase())
    .map((attrs) => attrs.get('content') ?? '');
}

/** True when some `<meta name="robots">` lists the token `noindex` (comma list, any case). */
export function isNoindex(html: string): boolean {
  return metaContents(html, 'name', 'robots').some((content) =>
    content
      .toLowerCase()
      .split(',')
      .some((token) => token.trim() === 'noindex'),
  );
}

/** The text of every `<h1>`: tags removed, unescaped, spaces collapsed. */
export function h1s(html: string): string[] {
  return elements(html, 'h1').map(cleanInline);
}

/** Every `<a href>`: the href as written (not resolved) and the text as for `h1s`. */
export function anchors(html: string): Anchor[] {
  const re = /<a(?=[\s>])([^>]*)>([\s\S]*?)<\/a\s*>/gi;
  const found: Anchor[] = [];
  for (const m of stripBlocks(html, ['script', 'style', 'comment']).matchAll(re)) {
    const href = attributes(m[1]).get('href');
    if (href !== undefined) found.push({ href, text: cleanInline(m[2]) });
  }
  return found;
}

/** Pushes the `@type` of a JSON-LD node, looking through arrays and `@graph`. */
function collectTypes(node: unknown, into: string[]): void {
  if (Array.isArray(node)) {
    for (const item of node) collectTypes(item, into);
  } else if (node !== null && typeof node === 'object') {
    const { '@type': type, '@graph': graph } = node as Record<string, unknown>;
    if (typeof type === 'string') into.push(type);
    else if (Array.isArray(type)) into.push(...type.filter((t) => typeof t === 'string'));
    if (graph !== undefined) collectTypes(graph, into);
  }
}

/** The `@type` of every JSON-LD block; a block that does not parse gives `<invalid JSON-LD>`. */
export function jsonLdTypes(html: string): string[] {
  const types: string[] = [];
  const re = /<script(?=[\s>])([^>]*)>([\s\S]*?)<\/script\s*>/gi;
  for (const m of stripBlocks(html, ['comment']).matchAll(re)) {
    if (attributes(m[1]).get('type')?.toLowerCase() !== 'application/ld+json') continue;
    try {
      collectTypes(JSON.parse(m[2]), types);
    } catch {
      types.push('<invalid JSON-LD>');
    }
  }
  return types;
}

/** What a reader sees: no tags, script, style, head or comment; unescaped; spaces collapsed. */
export function visibleText(html: string): string {
  const body = stripBlocks(html, ['comment', 'script', 'style', 'head']);
  return collapse(unescapeHtml(body.replace(/<[^>]*>/g, ' ')));
}

/** The groups of a robots.txt: a run of `User-agent:` lines, then the rules up to the next run. */
export function robotsGroups(text: string): RobotsGroup[] {
  const groups: RobotsGroup[] = [];
  let collecting = false;
  for (const raw of text.split(/\r?\n/)) {
    const line = raw.trim();
    const m = /^([A-Za-z-]+)\s*:\s*(.*)$/.exec(line);
    if (!m || m[1].toLowerCase() === 'sitemap') continue;
    if (m[1].toLowerCase() === 'user-agent') {
      if (!collecting) groups.push({ agents: [], rules: [] });
      groups[groups.length - 1].agents.push(m[2].trim());
      collecting = true;
    } else {
      groups.at(-1)?.rules.push(`${m[1]}: ${m[2].trim()}`);
      collecting = false;
    }
  }
  return groups;
}

/** The agents of the groups holding `rule` (key in any case), `*` left out, in file order. */
export function agentsWith(text: string, rule: 'Allow: /' | 'Disallow: /'): string[] {
  return robotsGroups(text)
    .filter((group) => group.rules.some((r) => r.toLowerCase() === rule.toLowerCase()))
    .flatMap((group) => group.agents)
    .filter((agent) => agent !== '*');
}

/** The value of every `Sitemap:` line of a robots.txt (key in any case). */
export function robotsSitemaps(text: string): string[] {
  return text
    .split(/\r?\n/)
    .map((line) => /^\s*sitemap\s*:\s*(.+?)\s*$/i.exec(line)?.[1])
    .filter((value): value is string => value !== undefined);
}

/** True when the root is a `<urlset>` or `<sitemapindex>`, opened and closed; HTML is false. */
export function isSitemapXml(xml: string): boolean {
  const rest = xml.replace(/^\s*(<\?xml[\s\S]*?\?>)?\s*(<!--[\s\S]*?-->\s*)*/, '').trimEnd();
  return /^<(urlset|sitemapindex)(?=[\s>/])(?:[^>]*\/>|[^>]*>[\s\S]*<\/\1\s*>)$/.test(rest);
}

/** The text of every `<loc>` of a sitemap or an index, trimmed and unescaped, in order. */
export function sitemapAddresses(xml: string): string[] {
  const re = /<loc(?=[\s>])[^>]*>([\s\S]*?)<\/loc\s*>/gi;
  return [...stripBlocks(xml, ['comment']).matchAll(re)].map((m) => unescapeHtml(m[1]).trim());
}

/** Each value met more than once, once, in first-seen order. */
export function duplicates(items: readonly string[]): string[] {
  const counts = new Map<string, number>();
  for (const item of items) counts.set(item, (counts.get(item) ?? 0) + 1);
  return [...counts].filter(([, count]) => count > 1).map(([item]) => item);
}
