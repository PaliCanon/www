# 025 The 404 page looks like search's
status: merged on main on 2026-12-12 (the user: "go"), rank: 2, difficulty 2, impact 2
level: light
request: the user, 2026-12-12: "lance une lane pour que tout les 404 ressemble a celui du search"
repository: www

## Summary

`dist/404.html` (served by nginx with the 404 status for every unknown path) is now laid out like search's 404:
the lotus and "PaliCanon", the eyebrow `404`, the title `Anattā`, the body ("You looked for a page here and
found no self in it..."), and one link home ("Return to the home page"), in a centred column on the site's own
tokens (serif heading, mono eyebrow, gold underlined link). The words are search-front's `notfound_*`
catalogue, word for word, in `STRINGS` en/fr/vi (new `notFoundEyebrow`, `notFoundHome`; `notFoundTitle` and
`notFoundText` changed); the page itself stays English. The header, the footer, the `noindex` robots meta and
the 404 status stay. `Base.astro` gets a `plain` prop: the page lays out its own column, with no masthead card.
The old "the 404 wears the lotus" test (the masthead's line drawing) is replaced by `test/dist/not-found.test.ts`
(the lotus image beside the brand).

## Retro

One lead, four lanes (one per repository), screenshots before and after at 1280 and 390 px. What
it taught: lanes building Rust in parallel need a private `CARGO_TARGET_DIR` each (the shared
`~/.cache/cargo-target` gave lock waits and doc-tests failing to compile) and free ports checked
before a server starts; headless Chrome lays out a 390 px window at about 500 px, so a phone
screenshot looks cut on the right (search's live page too). The 404 column is now copied in four
places: a ui-lib component is the follow-up if it changes again.

## Log

| date | step | result |
|---|---|---|
| 2026-12-12 | red | src/lib/strings.test.ts: `AssertionError: expected undefined to be '404'`; test/dist/not-found.test.ts: 5 of 7 failed (`expected null not to be null` for the brand line, `expected '<div class="masthead">…' not to contain 'class="masthead"'`) |
| 2026-12-12 | checks | format-check: exit 0, lint: exit 0, astro-check: exit 0, build: exit 0, vitest-coverage: exit 0, test-dist: exit 0, test-e2e: exit 0; skipped: lychee (not installed), container-test (no Docker), npm audit (network) |
| 2026-12-12 | screenshots | scratchpad/404/shots/www-local-after-1280.png and -390.png (of /404.html: `astro preview` answers its own 404 page for an unknown path) |
