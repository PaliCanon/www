# 023 The header's menu fits a phone

status: merged on main, 2026-12-12 (one squash, 8e71a01); pushed, in prod since v0.2.10 (2026-12-12), rank: 3, difficulty 1, impact 2
level: light
request: the user, 2026-12-12: "lance une lane pour fix le tel !"
repository: www

## Summary

On a phone the bar (back link, lotus and name, language pill, menu button) was wider than the screen on every page but the home, so the page scrolled sideways. Measured on the preview with headless Chrome (390 px, Vietnamese the widest): 17 px over on /vi/blog/, /vi/about/, 7 px on /fr/blog/, 1 px on /blog/; 41 px over at 320.

Cause: the built CSS (lightningcss) turns the two selectors of the showcase bar rule into one `:is(.showcase .site-header .bar, .showcase .site-header:has(#langs:popover-open) .bar)`, which weighs the id `#langs`. Its `gap: 1.5rem` then beat the phone queries' `.showcase .site-header .bar { gap: .5rem }` (below 48rem) and `{ gap: .25rem }` (below 23rem), which never applied: the bar kept a 24 px gap between its four parts.

Fix (src/styles/showcase.css, 3 lines): the base rule reads `gap: var(--bar-gap, 1.5rem)` and the two phone queries set `--bar-gap` instead of `gap` (a custom property nothing outranks). No copy, no size, no token changed; 1280 px screenshots of /, /fr/, /vi/, /blog/ are identical byte for byte before and after.

Left as is, noted: the `gap: 1rem` in the 70rem query and the `height: 4.5rem` in the 48rem query are dead for the same reason; reviving them changes tablet and desktop widths, so not done here.

## Before and after

Document `scrollWidth - innerWidth`, the menu opened, Chrome 157 headless at 320, 360, 390 and 430 px, 12 pages (/, /fr/, /vi/, /blog/, /fr/blog/, /vi/blog/, /about/, /fr/about/, /vi/about/, /vi/search/, /vi/tipitaka/, /fr/audio/). Script: scratchpad 023/measure.mjs (not in the repository).

| Page | 320 before / after | 360 | 390 | 430 |
|---|---|---|---|---|
| /, /fr/, /vi/ (no back link) | 0 / 0 | 0 / 0 | 0 / 0 | 0 / 0 |
| /blog/, /about/ | 25 / 0 | 0 / 0 | 1 / 0 | 0 / 0 |
| /fr/blog/, /fr/about/, /fr/audio/ | 31 / 0 | 0 / 0 | 7 / 0 | 0 / 0 |
| /vi/blog/, /vi/about/, /vi/search/, /vi/tipitaka/ | 41 / 0 | 1 / 0 | 17 / 0 | 0 / 0 |

The home pages measure 0 here, before and after; the brief's figures (17, 7, 1) are the inner pages'.

## Test

test/dist/phone.test.ts, "the bar fits a phone (023)": 3 tests over the built CSS (the base gap reads `--bar-gap`; the 47.99rem and 23rem queries set it; no query but the 70rem one sets a plain `gap` on the bar). Red before the fix (3 failed on the built CSS), green after. The overflow itself needs a browser: measured with the script above.

## Retro

By the orchestrator alone (a light task, merged on the user's "aller !").

- The bug was not where it looked: the phone queries were right, a merged `:is()` selector
  carried the weight of `#langs` and beat them. The lead found it by reading the computed
  value, after a first fix (a new query) that changed nothing. Lesson: when a media query
  seems ignored, read the computed style and the built CSS before adding rules.
- The brief's figures (17, 7, 1 px) were the inner pages', measured on the live site earlier;
  the brief named the home pages. A measured number in a brief names the page it was measured on.
- Two rules in `showcase.css` are dead for the same reason (`gap: 1rem` at 70rem,
  `height: 4.5rem` at 48rem); left alone, since reviving them changes tablet and desktop.
- Not done: the overflow measured in a browser on production (the measure script runs on a
  local preview only); the served CSS was checked instead.

## Log

| Step | Result | Output |
|---|---|---|
| Measure | red | before: up to 41 px over (see table) |
| Test | red then green | phone.test.ts 3 failed before, 14 passed after |
| Fix | done | showcase.css, 3 lines; 0 px over everywhere after; desktop screenshots identical |
| Verify | green | prettier exit 0; eslint exit 0; astro check exit 0 (134 files, 0 errors); build exit 0 (62 pages); vitest coverage exit 0 (461 tests); dist vitest exit 0 (2007 tests). Node as installed locally; npm audit and test:live not run |

| Merge, delivery | done | 2026-12-12: squash `8e71a01`, tag `v0.2.10` (image `h-e7e8524934e05904`), in prod by lsh-tech; the served CSS carries `var(--bar-gap,1.5rem)`; live suite green |
