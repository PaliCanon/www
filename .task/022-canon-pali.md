# 022 Canon pāli in French, the French share image, five nikāya guides (drafts)

status: merged on main, 2026-12-12 (one squash, b32988a); pushed, in prod since v0.2.9 (2026-12-12), rank: 2, difficulty 1 (14 phrases changed word for word, one image regenerated, ten new posts), impact 2 (the French pages name the Canon as French readers search it; the guides give the site pages on each nikāya, which it had none of)
level: light
request: the user, 2026-12-11, an SEO pass on the PaliCanon sites, its step 7 being www and its authority. On 2026-12-12 the user took this option, in their words as put to them: «replace "le Pali Canon" by "Canon pāli" on a branch, regenerate the French share image, and draft five nikāya guides; nothing is merged before their read».
repository: www
studio: project `4focg1ii7uzp`, conversation `www-022-canon-pali` (ids in the Log)

## Summary

The French copy says "Pali Canon" 14 times and "Canon pāli" never. Each of the 14 becomes "Canon pāli", the sentence kept and only its grammar touched (here every occurrence follows "le" or "du", so nothing else moves). The French home title changes with it, so the French default share card (`public/og/default-fr.png`) is made again by `scripts/make-og.mjs`. Five guides, one per nikāya, are drafted in English and French as blog posts dated 2026-12-12.

This is the only reason an agent touches `content/`: `CLAUDE.md` says the copy is the user's and never rewritten by an agent. The user chose this change on 2026-12-12. Nothing else under `content/` changes; the guides are new files.

## The 14 places

Line numbers are the same before and after. The length of each line does not change ("Pali Canon" and "Canon pāli" are both 10 characters), so every description stays at its length today, under 160.

| file:line | today | after |
|---|---|---|
| content/fr/index.md:2 | title: "PaliCanon : le Pali Canon pour tous" | title: "PaliCanon : le Canon pāli pour tous" |
| content/fr/index.md:3 | description: "Lire, chercher et apprendre le Pali Canon, les plus anciennes écritures bouddhistes. …" | description: "Lire, chercher et apprendre le Canon pāli, les plus anciennes écritures bouddhistes. …" |
| content/fr/index.md:9 | PaliCanon réunit des outils gratuits pour lire, chercher et apprendre le Pali Canon, le plus ancien recueil des enseignements du Bouddha. | … apprendre le Canon pāli, le plus ancien recueil des enseignements du Bouddha. |
| content/fr/search.md:2 | title: "Chercher dans le Pali Canon" | title: "Chercher dans le Canon pāli" |
| content/fr/search.md:3 | description: "Cherchez dans tout le Pali Canon par les mots dont vous vous souvenez …" | description: "Cherchez dans tout le Canon pāli par les mots dont vous vous souvenez …" |
| content/fr/search.md:6 | # Chercher dans le Pali Canon | # Chercher dans le Canon pāli |
| content/fr/viz.md:2 | title: "Une carte du Pali Canon" | title: "Une carte du Canon pāli" |
| content/fr/viz.md:3 | description: "Explorez le Pali Canon comme une carte en 3D : …" | description: "Explorez le Canon pāli comme une carte en 3D : …" |
| content/fr/viz.md:6 | # Une carte du Pali Canon | # Une carte du Canon pāli |
| content/fr/tipitaka.md:2 | title: "Tipiṭaka, le Pali Canon sur iPhone" | title: "Tipiṭaka, le Canon pāli sur iPhone" |
| content/fr/tipitaka.md:3 | description: "Tout le Pali Canon sur votre iPhone, hors ligne : …" | description: "Tout le Canon pāli sur votre iPhone, hors ligne : …" |
| content/fr/tipitaka.md:8 | Tout le Pali Canon sur votre iPhone, même sans connexion. | Tout le Canon pāli sur votre iPhone, même sans connexion. |
| content/fr/about.md:8 | … Il veut rendre le Pali Canon facile à lire, à chercher et à étudier, … | … Il veut rendre le Canon pāli facile à lire, à chercher et à étudier, … |
| content/fr/home/search.md:7 | Cherchez dans tout le Pali Canon pour l'étudier : … | Cherchez dans tout le Canon pāli pour l'étudier : … |

The brand "PaliCanon", in one word, is not touched. English and Vietnamese are not touched.

## Constraints

- Under `content/`, only the 14 phrases above change and only the ten guide files are added; every other line stays byte for byte.
- Only `public/og/default-fr.png` may change among the images; any other image `make-og` rewrites is restored.
- The guides: facts only, each one pointed to (a live page of a PaliCanon site, or SuttaCentral's menu for the arrangement); a text's id and titles as the PaliCanon audio site shows them; every link requested once and answering 200; no doctrine beyond a title, no quotation of a translation, no date or authorship claim; no em dash; one `#` heading; no raw HTML; description at most 160 characters.
- No Vietnamese guide: the site lets a post miss a language. This is a choice left to the user (a Vietnamese version can be drafted, or written by the user, later).
- No merge, no push. Commits staged by path, footer `Co-Authored-By: Claude <noreply@anthropic.com>`.

## Expected output

- One commit for the 14 places and the French card; one commit per language for the guides; this file in a commit of its own.
- The ten guides are **drafts by an agent, for the user's read and rewrite**: the user's copy rule holds for them as for every page.

## The guides (drafts by an agent)

| path | words | title | description (chars) |
|---|---|---|---|
| content/en/blog/digha-nikaya.md | 621 | A guide to the Dīgha Nikāya, the long discourses | 149 |
| content/en/blog/majjhima-nikaya.md | 621 | A guide to the Majjhima Nikāya, the middle discourses | 149 |
| content/en/blog/samyutta-nikaya.md | 715 | A guide to the Saṁyutta Nikāya, the linked discourses | 155 |
| content/en/blog/anguttara-nikaya.md | 751 | A guide to the Aṅguttara Nikāya, the numbered discourses | 150 |
| content/en/blog/khuddaka-nikaya.md | 700 | A guide to the Khuddaka Nikāya, the minor collection | 156 |
| content/fr/blog/digha-nikaya.md | 636 | Le Dīgha Nikāya, guide des longs discours | 152 |
| content/fr/blog/majjhima-nikaya.md | 639 | Le Majjhima Nikāya, guide des discours moyens | 148 |
| content/fr/blog/samyutta-nikaya.md | 752 | Le Saṁyutta Nikāya, guide des discours reliés | 150 |
| content/fr/blog/anguttara-nikaya.md | 783 | L'Aṅguttara Nikāya, guide des discours numérotés | 148 |
| content/fr/blog/khuddaka-nikaya.md | 740 | Le Khuddaka Nikāya, guide du petit recueil | 136 |

Choices left to the user: no Vietnamese guides; "Saṁyutta" written with ṁ as the PaliCanon and SuttaCentral sites write it (the brief wrote Saṃyutta); text titles given in Pāli and in Sujato's English, also in the French guides (the audio site has no French titles); ids as the audio text page writes them (SNP 1.8, UD 1.10, where the map writes Snp 1.8); Dhp 1-20 left out of the starting texts because the audio site titles it "Cakkhupālattheravatthu: 1. Pairs" (a commentary story's name), the Dhammapada linked by its book page instead.

How the texts are counted: as PaliCanon Audio's catalogue files them (SuttaCentral's files, a range such as SN 12.72-81 counted once): DN 34, MN 152, SN 1,819, AN 1,408, KN 755. Each guide names that way of counting and says where other counts differ.

Sources read (2026-12-12, one request at a time, user agent naming this task): `https://audio.palicanon.app/c/<dn|mn|sn|an|kn>` (name, count "N of N", the parts with their counts), `https://audio.palicanon.app/s/<uid>` (`og:title`: id, Pāli title, English title), `https://map.palicanon.app/<uid>` (200, canonical; an unknown uid answers 404), `https://suttacentral.net/api/menu/<dn|mn|kn>` (the three vaggas of DN, the three fifties of MN, the twenty books SuttaCentral files under KN).

### Links written, each requested once on 2026-12-12 (all 200)

- audio collections: /c/dn, /c/mn, /c/sn, /c/an, /c/kn, /c/kn/kn_dhp
- audio texts: /s/dn1, /s/dn2, /s/dn31, /s/mn10, /s/mn63, /s/mn118, /s/sn56.11, /s/sn22.59, /s/sn35.28, /s/an3.65, /s/an5.57, /s/an10.60, /s/kp5, /s/snp1.8, /s/ud1.10 (all under https://audio.palicanon.app)
- map: https://map.palicanon.app/dn2, /mn10, /sn56.11, /an3.65, /snp1.8 (200 each; canonical = the same URL; an unknown uid answers 404)
- https://search.palicanon.app, https://learn.palicanon.app

Texts named without a link, titles read from their audio page (200): dn16, dn22, mn22, mn26, sn12.2, sn45.2, an4.41, an8.54, iti1, thig1.1; also read for the counting examples: sn12.72-81, an1.1-10.

## The blog page shows the guides as a grid (2026-12-12)

Asked by the user, 2026-12-12, reading `/blog/` (six posts as a narrow column of cards, the five guides in an arbitrary order since they share a date): "je suis pas fan de la disposition". Shown four layouts, they chose a grid of tiles in canon order, under a heading "Guides des nikāyas", above the other posts under "Articles". Their pick, as mocked up: a tile holds the abbreviation (DN), the name, the label and the count line with an arrow ("34 textes →"); three tiles a row, then the articles, one row each with its date.

Built: an optional `guide` in the blog front matter (`order` 1 to 5, `abbr`, `name`, `label`, `count`), set on the ten guides (front matter only); `src/lib/blog.ts` (`splitPosts`: guides by `order`, articles newest first; `guideCount`: the number written for the language); the page's markup in `src/pages/[...slug].astro`; the grid's CSS in `page.css` and the showcase skin in `showcase.css` (full masthead width; 3 / 2 / 1 columns from 64rem / 40rem); the strings `guidesTitle`, `articlesTitle`, `guideCount` in the three languages (the Vietnamese ones are not read by a native speaker and not shown today: no Vietnamese guide; a language with no guide shows its posts as a list under the h1, no heading); README content rules. Tests: `src/lib/blog.test.ts`, the `guide` cases of `src/lib/schema.test.ts`, `test/dist/blog.test.ts`. No existing test pinned the old list, none changed. Commits: the code, then the ten front matters.

Checks (Node 26.8.1): prettier exit 0; eslint exit 0; astro check exit 0 (123 files, 0 errors); build exit 0; vitest coverage exit 0 (384 tests, 34 files, thresholds held); dist vitest exit 0 (1751 tests, 20 files). Not run: `test/e2e` (not in the brief's matrix), npm audit (red on main).

## The Tipiṭaka app's three articles on the blog (2026-12-12)

Asked by the user, 2026-12-12: "check tipitaka, il y a des articles, ca pourrait etre bien de les mettre dans le blogs non ?" The app ships three articles, each in English, French and Vietnamese (`tipitaka/pipeline/data/articles/<lang>/<name>.json`), the user's own copy. They are on the blog word for word; nothing is merged or pushed, the user reads a local preview first.

Built: nine files `content/<lang>/blog/<slug>.md`, the same slug in the three languages: `welcome` is `the-arrow-you-choose`, `emotions-pass` is `watching-feelings-pass`, `decompose-experience` is `where-your-reactions-come-from`. Date 2026-12-12 (the guides' date), title = the JSON's title, no `guide` key (they list under the guides' grid as articles). Description = the whole opening sentences of the first text block that fit in 160 characters, emphasis marks removed, word for word (lengths 51 to 148). The body: one `#` title, then the blocks in order (heading level n is n `#`, a text a paragraph, an inner newline a hard break, a divider `---`, a quote a blockquote with its attribution as the last paragraph). Of the 72 quotes, 57 link their attribution to `https://audio.palicanon.app/s/<suttaId>` (the id is a line of `audio_texts.txt`); 15 are plain text: the Dhammapada quotes (no sutta id, 3 per language) and `an2.18`, `an2.9` (ids with no recording in the list), in each language. The lines of the user's text that Markdown would read as syntax at their start (`1.` of the numbered quotes and texts) are escaped, nothing else. One CSS rule: the last paragraph of a blockquote (its attribution) is smaller, upright and muted (`--ps-subtle`), paragraphs of a quote spaced.

The Markdown was written by a one-off converter kept outside the repository (scratchpad `022/articles/convert.py`); the Markdown is the source from now on. After prettier, its check compares every block's text with the Markdown's text once the syntax is removed: `verbatim: 9 of 9`.

Tests: `test/dist/blog.test.ts`: the index lists the three articles then the welcome post (en, fr), four posts in vi; for each of the nine pages: built, one h1 equal to the title, the h2, h3, blockquote and hr counts of the source, attributions linked to the audio site; the attribution's CSS. Changed (they pinned the old list): "lists the articles after the guides, the welcome post among them" and "still lists its post, under the one h1" (now "lists its four posts, the welcome post last, under the one h1"). The alternates of the nine pages are covered by the generic tests of `test/dist/seo.test.ts` (reciprocity, sitemap), nothing added.

Checks (Node 26.8.1): prettier exit 0; eslint exit 0; astro check exit 0 (0 errors); build exit 0; vitest coverage exit 0 (384 tests, 34 files); dist vitest exit 0 (2004 tests, 20 files; before 1751). Not run: `test/e2e`, npm audit (red on main).

Open for the user: reading the nine articles on the preview; the Vietnamese and French copy is the app's own; the Dhammapada quotes carry no link; the descriptions are only the first one to three sentences.

## Retro

By the orchestrator alone (a light task; no voice asked, on the user's wish to finish fast).

- The pre-merge hook (`docs/tools/task-check`) wants the rank on the status line
  (`status: …, rank: N`): this file had it on its own line and the squash was refused once.
- A count typed in a brief is a count to compute: the articles' brief gave 14, 16 and 19
  headings as `h2`; they are `h2` and `h3` together. The lead followed the source and said so.
- The sitemap's `lastmod` comes from git history: the built-site tests are run after the content
  is committed, not before (nine false failures on the lead's first run).
- What worked: the user's own articles converted by a script with a word-for-word check
  (`verbatim: 9 of 9`), so nothing of their copy had to be reread for typos; the preview on a
  local address before any merge; `main` merged into the branch and the checks run on that
  tree before the squash.

Open for the user: the articles' quotes name the sutta, not the translator; the Dhammapada
quotes and AN 2.9, AN 2.18 have no link (no id in the app, or no recording); the copy
questions listed above (Saṁyutta or Saṃyutta, "SNP 1.8" or "Snp 1.8", Vietnamese guides);
the header's mobile menu overflows at 390 px (older than this task).

## Log

| Step | Result | Output |
|---|---|---|
| Define | done | worktree `wt/www-022-canon-pali/www` from origin/main b313509, branch `feat/www-canon-pali`; Studio conversation `nbd2rbkvc8tl`, brief `576773676291`, threads grounded `d258caabd2c9`, design `5d7c44cef56f`, planner `08f0f0c3b82a`, ast-target `07f825fe0be4`, impl `4fd98f6d0eae`, review `2e2edb439619`, process `a359425d3f01`, retro `d3f07a0ac379` |
| Canon pāli | done | ed7e93d; grep "Pali Canon" in content/fr: 14 before, 0 after; "Canon pāli": 0 before, 14 after |
| Share image | no change | `node scripts/make-og.mjs` exit 0; all four images regenerated byte for byte (default-fr.png already showed "Le Canon pāli pour tous"); nothing to commit or restore |
| Guides | drafts | d9e5cd5 (en), c46d31c (fr) |
| Verify | green | Node 26.8.1 locally (CI pins 24.21.0). prettier exit 0; eslint exit 0; astro check exit 0 (120 files, 0 errors); build exit 0 (53 pages; 16 "[content] Entry pages ... was not found" warnings, the same kind welcome.md already gives); vitest coverage exit 0 (369 tests); dist vitest exit 0 (1739 tests). npm audit not run (red on main, not this task) |
| Open | for the user | the user reads the 14 lines and the ten drafts, then decides merge and push |
| Blog grid | done | the guides as a grid on the blog page, at the user's request (2026-12-12): see the section above; checks green |
| App articles | done | the nine articles of the Tipiṭaka app on the blog, at the user's request (2026-12-12): see the section above; checks green |
| Verify, before the merge | done | 2026-12-12: the user read the preview (the grid, the guides, the three articles) and said "merge et go". `main` (the live SEO check, 021) merged into the branch (`7293c08`); on that tree prettier, eslint, astro check, build `exit 0`, unit 461 tests in 39 files, dist 2004 in 20; the built sitemap lists 61 addresses (the live suite's band for www is 30 to 80). No voice review: a light task, merged on the user's word after their read |
| Merge, delivery | done | 2026-12-12: squash `b32988a` on `main`, pushed; tag `v0.2.9` (image `h-b9ca1e407b38ceee`); in prod by lsh-tech `a9eb6bd` (plan: www's image and container only). After the apply: the blog pages answer 200, the sitemap lists 61 addresses, the live SEO suite passes 56 of 56. CI on main is red on `npm audit` only, as before |
