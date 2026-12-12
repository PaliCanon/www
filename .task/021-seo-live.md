# 021 A weekly check of the live sites' SEO

status: merged on main, 2026-12-12 (one squash, de09d06); not pushed
rank: 5 (difficulty 3: one test suite over HTTP, its pure readers, one scheduled workflow; impact 5: the pass's results are pinned in each repository's tests, but nothing reads what is deployed, so a regression of a canonical, a robots rule or a sitemap in production is seen by nobody)
level: standard
request: the user, 2026-12-11: "Jaimerai faire une passe SEO sur mes sites" (the plan's step 8: monitoring), then "aller ! finin le SEO"
repository: www · branch `feat/www-seo-live` · worktree `wt/www-021-seo-live/www`
studio: project `4focg1ii7uzp` · conversation `nktfomolraw2` (`www-021-seo-live`) · threads: grounded `641f6fe5b003`, design `094ea83d7af3`, planner `271ba09098d1`, ast-target `a97773be48fa`, impl `20fa056a367e`, review `91db52998986`, process `2717141aab3c`, retro `3690e91fe2fa` · design diagram `a00oqk0130wf` (#111)

## Summary

The SEO pass of December 2026 gave each site its head, its robots.txt, its sitemap and tests of
them (audio 005, search-front 039, learn-pali 088, vizualisation 028; www had its own since
task 005). Those tests read the commit. What a crawler reads is the deployed site: a tag not
deployed, a proxy rule, a stale image or a catalogue change can undo any of it, and today only
a person looking would know. www's `seo.yml` reads the built `dist`; `scripts/deploy-check.sh`
reads this host only, at a deploy.

This task adds one suite that reads the five live hosts as a crawler does and one workflow that
runs it every week and on demand. It lives in www: the robots rule every service copies is
www's (`src/lib/seo/robots.ts`), and www already has the Node tooling and the SEO workflow.

Out of scope: Search Console's data (impressions, positions: the user's export), Lighthouse or
axe on the services, any change to a service, any alert channel other than GitHub's own
notification of a failed scheduled run.

## Grounded context and impact

www on origin/main `b313509`, read on 2026-12-11 (an Explore agent's report, then the
orchestrator's reads).

| What | Where | As it is |
| --- | --- | --- |
| The robots rule | `src/lib/seo/robots.ts` | `ALLOWED_BOTS` (10), `DISALLOWED_BOTS` (11), `robotsTxt`, `SITEMAP_PATH`; audio, search, learn and the map each hold a copy with tests |
| The SEO workflow | `.github/workflows/seo.yml` | on push to main and on pull requests: `test/dist/seo.test.ts`, Lighthouse CI, axe, all on the built `dist` |
| The live check | `scripts/deploy-check.sh <origin> <noindex or index>` | run by `deploy.yml` on this host: the homes, the sitemap, a 404, an asset, the headers, the old pages |
| Test suites | `package.json:18-20`, `vitest.config.ts`, `vitest.dist.config.ts`, `vitest.e2e.config.ts` | unit (`src/**`), dist (`test/dist/**`), e2e (`test/e2e/**`), one config each |
| CI | `.github/workflows/ci.yml:27-40` | prettier, eslint, astro check, build, the unit and dist suites, npm audit |
| The services' own tests | audio `app/src/server.rs`, `app/src/seo/`; search-front `app/src/router/tests.rs`; learn-pali `app/tests/seo.rs`; vizualisation `app/src/app.rs`, `head.rs`, `router.rs`, `robots.rs` | each pins its head, robots.txt and sitemap on the commit, in its CI job `test` |
| Deployed-site checks in the services | search and map `scripts/rollout-check.sh`, the Dockerfile smokes | the title and the release metas only: no canonical, robots or sitemap |

Live on 2026-12-11: www's sitemap has 42 addresses and its robots.txt 22 groups; audio's
sitemap lists its 4,168 suttas and its collections; the map's holds 8,269 addresses (1 + 7,308
once task 028 is deployed); search and learn serve no sitemap of the pass yet (039 and 088 are
merged, not deployed).

## Constraints and decisions

- The suite states the target: what each site answers once the pass is deployed. Until a
  service's tag is deployed its rows fail, and the failures are the list of what production
  lacks. No row is skipped by a flag.
- It reads production, so it never runs on a push or a pull request: a commit of www must not
  turn red because another site is behind. Weekly, and on demand.
- Polite: one request at a time per host, a named user agent, a time limit and two retries per
  request, at most a few dozen requests per run. No secret, no write, `contents: read`.
- One source for the robots rule: the suite compares each host's robots.txt to www's lists,
  imported, never retyped.
- Facts another repository owns (a count, an address, a text the map lacks) sit in one table,
  each row naming the task that owns it.
- No new dependency: `fetch` and the HTML reading already used by `test/dist`.
- Commit or push only at the user's word; a workflow runs only once pushed.

## Expected output

1. `npm run test:live` (`vitest.live.config.ts`, `test/live/**`) reads the five hosts and
   asserts, for each: `/robots.txt` is text, its allowed and refused agents are www's two
   lists, and it names its own host's sitemap; `/sitemap.xml` is XML, every address on its own
   host, none twice, the count in its row's band; the home is 200 with one title, one canonical
   equal to its own address, a description, a share image that answers 200, and no `noindex`.
2. Per site, the rows of the pass:
   - audio: `/s/dn7` has one `h1`, a title starting with `DN 7`, its own canonical, an
     `AudioObject` in its JSON-LD, and (task 008) a link to `https://map.palicanon.app/dn7`;
     `/search?q=dukkha` is `noindex`.
   - search: `/?q=dukkha` is `noindex` with no canonical; the sitemap holds one address.
   - learn: the home's first HTML holds the About text; the sitemap holds one address.
   - the map: `/mn10` has one `h1` naming `MN 10`, its own canonical, a description that is
     not the home's, and at least one neighbour link to another text; `/an1.17` answers 200
     without `noindex` and is absent from the sitemap; `/zz999` is a 404 with `noindex`.
   - between the sites: the map answers 200 for `/dn7` and `/sn12.72-81` (the addresses audio
     links to) and 404 for each text audio's `NOT_ON_MAP` names (`an4.106`): when the map gains
     one, the row fails and names audio's constant.
3. `.github/workflows/seo-live.yml`: `schedule` (weekly) and `workflow_dispatch` only,
   `permissions: contents: read`, the repository's Node setup, `npm ci`, `npm run test:live`.
   A failed run is GitHub's usual notification.
4. The readers (title, canonical, metas, the `h1`s, robots groups, sitemap addresses) are pure
   functions with unit tests on fixtures, in the unit suite, so the live suite's assertions are
   shown red on a fixture before they are trusted on a live page.
5. The README says what the suite is, when it runs, and how to read a failure.
6. Unchanged: `seo.yml`, `ci.yml`, `deploy-check.sh`, the site, its content.

Checks: prettier, eslint, `astro check`, the build, the unit and dist suites, `npm audit`, as
CI; the workflow file read by the repository's workflow checks if any; `npm run test:live` run
once by the orchestrator, its failures listed against what is known not to be deployed.

## Workflow contract

Current step: none (merged, retro done)
Input: this file's Summary, Expected output and Design; `.task/021-seo-live.dot`
Artifact: one squash commit on local `main`; then the retro
Target thread: process, then retro
Next persona: none at the plan; `@sage:role-review` on the diff after the build
Validation gate: every check CI runs `exit 0` on the tip, the live suite run once and its failures listed against what is known not to be deployed, the review; then a local squash merge (the user's "aller ! finin le SEO"); no push and no production without their word

## Design

Diagram #111: v1 is what exists, v5 the TARGET, built by ops (v3 was read by sage, v5
carries the answers). Validated by the user on 2026-12-12 ("aller", in answer to the list that
named this design and its main choice: the suite stays red until production has the pass):
the pointer is on v5, frozen in `.task/021-seo-live.dot`.

- `test/live/seo.test.ts` (new), `npm run test:live`, its own vitest config: the five hosts read
  as a crawler does. Named checks per host: the robots rule (www's lists, imported), the
  sitemap is XML (content type and parse), the sitemap's addresses, the home's head, the share
  image answers; then the pass's rows per site and the links between sites.
- `test/live/sites.ts` (new): only what no live page says (each sitemap's band, the sample
  addresses, the texts the map lacks), each row naming the repository and the task that owns
  it. The map's address for a text audio links to is read from audio's page, not from the table.
  Bands are wide: a floor that catches an emptied sitemap, and for the map a ceiling that
  catches the unlisted texts coming back.
- `src/lib/seo/live/read.ts` (new, pure): the readers, unit-tested on fixtures in the unit suite.
- `src/lib/seo/live/answer.ts` (new, pure): the kind of an answer from its status, headers and
  body: a page, unreachable (429 or 5xx after two retries with a growing wait, Retry-After
  honoured), challenged by the proxy. A challenge or an unreachable host is a red run with a
  message saying the check could not read the site; never a silent skip.
- Every failure message starts with its kind and names the host, the address, what was expected
  and what was read.
- `.github/workflows/seo-live.yml` (new): weekly and on demand only; `contents: read`.
- `README.md` (changed): what the suite is, when it runs, how to run it by hand, how to read
  each kind of failure, GitHub's rule that a schedule stops after 60 days without activity.
- Unchanged: `seo.yml`, `ci.yml`'s steps, `deploy-check.sh`, the site.

Refused, with why: each service publishing its facts at a well-known address, or www reading
the services' repositories (four services changed, or a token, for one check); a keep-alive
commit (a write permission the workflow should not have).

Choices, each for the user at the validation: the suite states the target and fails until
production has it (no skip flag); it never runs on a push; it lives in www; bands for the
sitemaps that follow data; no alert channel but GitHub's; no keep-alive, a README line.

## Plan

Planned 2026-12-12 on tip `5cf5a6f` (reads only; no baseline taken, the orchestrator pastes the counts into the briefs). Five slices (the suggested four, with the fetch client cut out of the suite: it is testable offline and CI should see it). Briefs: `scratchpad/021/s1..s5/brief.md`. A lane writes the test first (red quoted), then the code, one commit per slice.

### Lanes

| Slice | Behaviour | Files | Depends on | Model |
| --- | --- | --- | --- | --- |
| S1 | the pure readers (head, h1s, anchors, JSON-LD, robots groups, sitemap addresses) | `src/lib/seo/live/read.ts`, `read.test.ts` | none | Sonnet |
| S2 | the kind of an answer (page, unreachable, challenged), the wait, the failure message | `src/lib/seo/live/answer.ts`, `answer.test.ts` | none | Sonnet |
| S3 | the polite fetch client and `page()`, tested with an injected fetch | `test/live/fetch.ts`, `test/live-fetch.test.ts` | S2 | Sonnet |
| S4 | the live suite, its table, its config, the script, the isolation tests | `test/live/sites.ts`, `test/live/seo.test.ts`, `vitest.live.config.ts`, `package.json` (one line), `test/live-suite.test.ts` | S1, S2, S3 | Sonnet |
| S5 | the weekly workflow, its test, the README | `.github/workflows/seo-live.yml`, `test/seo-live-workflow.test.ts`, `README.md` | S4 | Sonnet |

Order: S1 and S2 in parallel, then S3, then S4, then S5. No file is in two slices.

### Who sees each new file

| File | prettier | eslint | `astro check` | vitest config |
| --- | --- | --- | --- | --- |
| `src/lib/seo/live/*.ts` | yes | yes (50 lines per function in `read.ts`, `answer.ts`) | yes (`**/*`) | unit (`src/lib/**/*.test.ts`), with coverage thresholds 95/90/95/95 over `src/lib/**` |
| `test/live/fetch.ts`, `sites.ts` | yes | yes (50 lines per function) | yes | none alone; imported by the tests |
| `test/live/seo.test.ts` | yes | yes (no length limit in tests) | yes | live only (`test/live/**`): no existing config matches it (`test/*.test.ts` is one level) |
| `test/live-fetch.test.ts`, `test/live-suite.test.ts`, `test/seo-live-workflow.test.ts` | yes | yes | yes | unit (`test/*.test.ts`), no network |
| `vitest.live.config.ts` | yes | yes | yes | is the live config |
| `.github/workflows/seo-live.yml` | yes | no | no | pinned by `test/seo-live-workflow.test.ts` |
| `README.md` | ignored (`.prettierignore`) | no | no | none |

`npm test` (unit, coverage) and `npm run test:dist` never touch the network: the unit tests inject a fake fetch, and `test/live-suite.test.ts` pins that neither config includes `test/live/**` and that the readers do no I/O. Only `npm run test:live` and `seo-live.yml` reach production.

### Signatures

`src/lib/seo/live/read.ts` (pure): `unescapeHtml`, `titles`, `canonicals`, `metaContents(html, 'name' | 'property', key)`, `isNoindex`, `h1s`, `anchors(html): Anchor[]` (`{ href, text }`), `jsonLdTypes`, `visibleText`, `robotsGroups(text): RobotsGroup[]` (`{ agents, rules }`), `agentsWith(text, 'Allow: /' | 'Disallow: /')`, `robotsSitemaps`, `isSitemapXml`, `sitemapAddresses`, `duplicates`. Full list in `s1/brief.md`.

`src/lib/seo/live/answer.ts` (pure):

```ts
export const MAX_RETRIES = 2; // BASE_WAIT_MS = 2_000 (x 2 per retry), MAX_WAIT_MS = 60_000
export interface Raw { status: number; headers: Readonly<Record<string, string>>; body: string }
export interface NetworkError { error: string }
export type Outcome = Raw | NetworkError;
export type Answer =
  | { kind: 'page'; status: number; headers: Readonly<Record<string, string>>; body: string }
  | { kind: 'unreachable'; status: number | null; detail: string }
  | { kind: 'challenged'; status: number; detail: string };
export function isChallenge(raw: Raw): boolean;
export function isRetryable(outcome: Outcome): boolean;
export function retryWaitMs(retry: number, retryAfter: string | undefined, now?: number): number;
export function answerOf(outcome: Outcome, retries: number): Answer;
export type FailureKind = 'unreachable' | 'challenged' | 'mismatch';
export function failure(kind: FailureKind, host: string, address: string, expected: string, read: string): string;
// `${kind}: ${host}${address} expected ${expected}; read ${read}`, plus " (the check could not read the site: not a regression of the site)" for unreachable and challenged
```

`test/live/fetch.ts`: `USER_AGENT`, `TIMEOUT_MS` (20 s), `GAP_MS` (300), `createClient(deps?)`, `client`, `page(answer, host, address): Page` (throws the standard message for unreachable and challenged). One request at a time per host, memoised per address, redirects not followed unless asked.

`test/live/sites.ts`: `HOSTS`, `SITES`, `originOf`, `TEXT_ADDRESS`, and `FACTS: Fact[]`, one row per fact, each with `repository`, `task`, `why`:

| Fact | Value | Repository | Task |
| --- | --- | --- | --- |
| sitemap band, www | 30 to 80 | www | 005 |
| sitemap band, audio | 4000 to 6000 | audio | 005 |
| sitemap band, search | 1 to 1 | search-front | 039 |
| sitemap band, learn | 1 to 1 | learn-pali | 088 |
| sitemap band, map | 7000 to 7800 | vizualisation | 028 |
| audio text | `dn7` (title `DN 7`), `sn12.72-81` | audio | 008 |
| noindex page | audio `/search?q=dukkha`; search `/?q=dukkha` (no canonical) | audio; search-front | 005; 039 |
| first HTML text | learn: `Read the suttas in the Buddha` | learn-pali | 088 |
| map text, unlisted, 404 | `/mn10` (h1 `MN 10`), `/an1.17`, `/zz999` | vizualisation | 028 |
| not on the map | `an4.106` (audio's `NOT_ON_MAP`) | audio | 008 |

### Tests, by name, and how each is shown red first

Every slice: the test file is written first and run once with the code absent (red: module missing, quoted); then, after green, one mutation per behaviour, run, quoted (file:line, message), restored.

- S1 `read.test.ts` (fixtures; the diagram's four: two titles, a canonical on another host, a bot in the wrong group, an address twice): `titles` (one, unescaped; two), `canonicals` (attribute order; other rels and scripts ignored; another host kept), `metaContents`/`isNoindex` (name vs property; empty kept; `noindex, follow`, `NOINDEX` true, `nofollow` false), `h1s`, `anchors`, `visibleText` (script text absent), `jsonLdTypes` (`@graph`, arrays, invalid block), robots (`agentsWith` on www's own `robotsTxt` equals the two lists; GPTBot among the allowed is seen; groups, CRLF), `robotsSitemaps`, `isSitemapXml` (urlset, index; HTML and unclosed false), `sitemapAddresses` (unescaped, in order, `xhtml:link` ignored), `duplicates`. Mutations: first title only; canonical matched anywhere in the tag; `isNoindex` on a substring; group boundary ignored; no unescape; every occurrence of a duplicate.
- S2 `answer.test.ts`: constants; `isChallenge` (header at any status; 403/503 with the challenge page; origin's own 403 and a 200 mentioning the title are not); `isRetryable`; `retryWaitMs` (2000, 4000, `Retry-After` seconds and date, past date 0, cap 60000, fallback on garbage); `answerOf` (200, 404, 301 pages; 503 and 429 unreachable after 2 retries; network error; challenge on a 503); `failure` (starts with kind, names host, address, expected, read; the could-not-read suffix; clip and one line). Mutations: 3 retries; Retry-After ignored; no cap; challenge without the status condition; 403 retryable; retryable checked before the challenge; host before kind.
- S3 `test/live-fetch.test.ts` (injected fetch and sleep): user agent, language and signal; redirects `manual`/`follow`; headers lowercased; image body not read; memo; one in flight per host; `GAP_MS`; 503 twice then unreachable with waits `[2000, 4000]` and 3 calls; 503 then 200; `Retry-After: 7` gives 7000; network error retried and named; challenge not retried; 404 a page; `page()` message. Mutations: 1 retry; no user agent; no queue; no memo; Retry-After ignored; retry a challenge; always follow; no gap.
- S4 `test/live-suite.test.ts` (unit): the three configs' `include` (unit has no `test/live`), the scripts (`test`, `test:dist` do not run live; `test:live` is the config), the readers do no I/O, the suite imports www's rule and retypes no bot, no skip flag, every fact names repository and a 3-digit task, bands ordered and the map's ceiling in (7309, 8269). Mutations: `test/**` in the unit include; `test:live` in `test`; `GPTBot` in the suite; `it.skip`; a row without its task; map ceiling 9000. `test/live/seo.test.ts` itself runs only against production (the orchestrator runs it once); the lane lists it offline with `vitest list --config vitest.live.config.ts`, and its assertions rest on S1's red fixtures. Its tests per host: robots is text; allows exactly `ALLOWED_BOTS`; refuses exactly `DISALLOWED_BOTS`; names its own sitemap; sitemap is XML; its addresses are on the host, none twice; its count in the band; the home (200, one title, one canonical equal to its address, one description, no noindex); the share image answers 200 as an image; then the rows of the pass per site and the links between audio and the map.
- S5 `test/seo-live-workflow.test.ts`: triggers are `schedule` and `workflow_dispatch` only; weekly cron; `permissions` is `{ contents: read }`; steps checkout (no persisted credentials), setup-node from `.nvmrc`, `npm ci`, `npm run test:live`, in that order; no secret, token or Cloudflare name; no build or other suite; `seo.yml`, `ci.yml`, `deploy.yml` do not run `test:live`. Mutations: `push:` added; `write`; a `secrets.` reference; steps reordered; `test:live` added to `ci.yml`.

### Overlaps with other open branches

`origin/chore/drop-infra` (README Deploying section, `vitest.config.ts` line 4, `.prettierignore`), `origin/feat/legal-pages-www` (README, Deploying section), `origin/feat/www-editorial-redesign` (`package.json` dependencies, line 24): none in a hunk this task changes (README SEO section after line 130; `package.json` line 20; `vitest.config.ts` and `.prettierignore` untouched). A rebase should go clean.

### Unverified (ASSUMPTION)

The challenge markers (`cf-mitigated: challenge`, the title "Just a moment", `/cdn-cgi/challenge-platform`); audio's range page is `/s/sn12.72-81`; the map's neighbour links are anchors whose href matches `TEXT_ADDRESS`; the learn home is English without a language header and shows `about_lead` in its first HTML; the map's sitemap lists its texts under `https://map.palicanon.app/<uid>`; redirects are not followed (a 301 is a mismatch); the bands' numbers above.

## As built

Five slices, one commit each on the plan's `8f91165`, each by one lane (Sonnet) from its brief;
each first seen red on stubs (an assertion, not a missing module), each behaviour with a
mutation that a test caught.

| Slice | Commit | What |
| --- | --- | --- |
| S1 | `bb495d0` | `src/lib/seo/live/read.ts`: the pure readers (titles, canonicals, meta contents, noindex, h1s, anchors, JSON-LD types, visible text, robots groups, sitemap kind and addresses, duplicates), no import, no I/O; 29 tests |
| S2 | `8d9f68c` | `src/lib/seo/live/answer.ts`: the kind of an answer (`page`, `unreachable`, `challenged`), what is retried (429 and 5xx, twice, 2 s then 4 s, `Retry-After` honoured, 60 s at most; a challenge never), and the failure message (`<kind>: <host><address> expected …; read …`); 18 tests |
| S3 | `edcdf6a` | `test/live/fetch.ts`: the client (one request at a time per host, 300 ms between two, user agent `PaliCanon-SEO-Live/1 (+https://palicanon.app; weekly check of our own sites)`, 20 s limit, redirects not followed unless asked, one answer kept per address); `test/live-fetch.test.ts` with a fake fetch, in the unit suite; 14 tests |
| S4 | `8969429` | `test/live/sites.ts` (the hosts, the sitemap bands, the facts, each row with its repository and task), `test/live/seo.test.ts` (56 tests: 9 per host, 11 over named pages and between the sites), `vitest.live.config.ts`, the script `test:live`; `test/live-suite.test.ts` pins the wiring (the unit suite does not see `test/live/**`, `npm test` does not run it, no `.skip`, every row has its task, the bands hold today's counts); 9 tests |
| S5 | `87da0e8` | `.github/workflows/seo-live.yml` (Mondays 06:17 UTC and on demand, `contents: read`, no secret), `test/seo-live-workflow.test.ts` (7 tests), the README's "The live SEO check" |

Departures from the plan's text, each a lane's choice the briefs left open: `unescapeHtml` does
not decode `&apos;`; `agentsWith` compares a rule without case; a self-closed `<urlset/>`
counts as a sitemap; the 300 ms gap is slept between two addresses of a host, not before a
retry (whose wait is 2 s or more); a redirect is a `page` answer that carries its `location`.

## Verify

On `87da0e8`, 2026-12-12, local Node 26.8.1 (CI pins 24.21.0).

- The gate (the commands of `ci.yml`'s job, one script): prettier, eslint, astro check, build,
  unit, dist `exit 0`; unit 446 tests in 38 files (369 in 33 before the task), dist 1499 in 19.
  `audit: exit 1`, as on main before the task (14 advisories in the lockfile, one critical,
  `cross-spawn`): not this task's, a lockfile task is proposed to the user. Not run here:
  lychee (not installed), the container job.
- `npm run test:live`, run once by the orchestrator: 22 s, 56 tests, **37 passed, 19 failed,
  every failure a `mismatch`** (no host unreachable, no challenge). www and audio pass their
  nine checks each (audio's SEO task 005 is in production since its tag `v0.1.1`). Each
  failure is a task merged on its local main and not deployed:

| Host | Failures | Read | Waits for |
| --- | --- | --- | --- |
| search | robots (2), the home's canonical, its share image, `/?q=dukkha` not `noindex` | no group with `Allow: /` or `Disallow: /`; no canonical; no `og:image`; no noindex | search-front 039 |
| learn | robots (2), the home's canonical, its share image, the first HTML's About text | the same three; the first HTML is the settings and the menu | learn-pali 088 |
| map | robots (2), the sitemap's band, `/mn10`'s h1, `/an1.17` listed | no group; 8,269 addresses for 7,000 to 7,800; h1 "SuttaCentral"; the address is in the sitemap | vizualisation 028 |
| audio | the map link on `/s/dn7` and `/s/sn12.72-81` (2), and the two checks that follow that link | no link starting `https://map.palicanon.app/` | audio 008 |

So the weekly run is red from its first Monday until these four are in production: it says
what is not deployed, which is its purpose (the design refuses a skip flag).

## Review

One round, 2026-12-12. The code was pasted in the `review` thread in two parts (seq 26, 27)
with six questions. sage (role-review) answered `busy` twice (seq 28, 29); the review went
to gemini (role-review, seq 30), which answered (seq 31): "nothing to change" on the
requests' weight, the checks' stability, the workflow, the five departures and what the
design asked for, and one finding of low severity.

| Finding | Ruling |
| --- | --- |
| A sitemap cut short by a proxy could pass `isSitemapXml` and give a short list that falls in the band | Refused, by a read of the code: `isSitemapXml` (`read.ts:180-183`) is anchored on the root's closing tag, so a cut document is not a sitemap and the host's "sitemap" check fails; an empty or short list is also outside every band (the smallest is 1) |

The orchestrator's own read of what one voice may have missed, the checks that could pass
on an empty list (`seo.test.ts`): the "foreign addresses" filter passes on an empty sitemap,
but the same host's band then fails; the loops over the table declare no test for an empty
table, which `test/live-suite.test.ts` refuses. Nothing changed after the review.

## Log

| Step | Result | Output |
| --- | --- | --- |
| Retro | 2026-12-12. Eight points to the voice with their cost; sage answered the four parts. Lessons noted in Sippa; the proposals are in `## Retro` | Studio `retro` thread, seq 34 and 35 |
| Merged | 2026-12-12, under the user's "aller ! finin le SEO" (2026-12-11) as the orchestrator read it and told them (a local merge once checks and review are green; no push, no production without their word). One squash on main, de09d06, its tree equal to the branch's (b73de6a). Not pushed | this commit's parent |
| Review | 2026-12-12. One round: sage busy twice, gemini on role-review: nothing to change, one low finding refused by a read of the code | `## Review`, Studio `review` seq 26 to 31 |
| Verify | 2026-12-12. Gate green but `audit` (red on main); the live suite run once: 37 passed, 19 `mismatch`, each a task not deployed | `## Verify` |
| Build | 2026-12-12. Five lanes, five commits (`bb495d0`, `8d9f68c`, `edcdf6a`, `8969429`, `87da0e8`); unit 369 to 446 tests | `## As built`, Studio `impl` seq 23 and 24 |
| Plan | 2026-12-12. Five slices (readers, answer, fetch client, suite, workflow and README), one brief each; reads only, no baseline taken | `## Plan`, `scratchpad/021/s1..s5/brief.md` |
| Validation | 2026-12-12. The user: "aller". Pointer of diagram #111 moved to v5; `.task/021-seo-live.dot` frozen | this commit |
| Design, the reading | 2026-12-12. sage read v3: six points, five taken and one in part, two proposals refused (a well-known address per service, a keep-alive commit); TARGET now v5 | Studio `design` thread, seq 11 and 19 |
| Design | 2026-12-11. Diagram #111: v1 CURRENT, v3 TARGET; posted in `design` with five choices; sage summoned on role-design | Studio `design` thread, seq 10 |
| Define | 2026-12-11. Grounded on origin/main b313509; the next free number after a fetch (two files share 019, 020 is the highest) | this file |

## Retro

Eight points went to the voice (the `retro` thread has them with their cost; sage answered).
What is kept:

Lessons noted in Sippa, pending a person:

- A lane's brief names the cheap checks to run on its own files before the gate (format,
  lint, types): each of four lanes lost a run to one of them.
- A mutation asked of a lane touches a file the lane owns: two could not fail as written.
- Studio returns the earlier message for a reused draft id and discards the new body.

To tell the user before a push: the Monday run is red until search 039, learn 088, the map
028 and audio 008 are in production (19 of 56 checks, each a `mismatch`).

Proposed, none done; each is the user's to take or refuse:

- One script for the cheap checks (`format`, `lint`, `astro check`) named in every brief.
- A row in the live table for the map's link to audio (`/dn7` to `/s/dn7`), once the map's
  task 029 is merged.
- A lockfile task for `npm audit` (14 advisories, one critical), and Node 24 locally as CI pins.

Refused from the answer: a `deployed-tags.json` read by the suite (the suite reads what is
live and has no skip, by design); two voices required before any merge (one voice plus the
orchestrator's read is the fallback when a voice is busy, written in `## Review`).

