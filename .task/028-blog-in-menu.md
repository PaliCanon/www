# 028 The blog is in the menu

status: ready to merge on 2026-12-12 (the user: "je vois pas le blog non plus."), rank: 2, difficulty 1, impact 3
level: light
request: the user, 2026-12-12: "je vois pas le blog non plus."
repository: www

## Summary

The blog (`/blog/`, five nikāya guides and four posts per language) was reachable by URL only:
task 004 left it out of the header ("noted for the showcase's later navigation"). The header's
links (desktop bar and phone menu) now carry Blog between Audio and About, with the existing
`nav.blog` strings (Blog in en, fr, vi). `test/dist/header.test.ts` expects it in both menus.

## Retro

By the orchestrator alone. A page with no link to it is invisible: a built-site test that every
main page is linked from the header or footer would have caught it at 022.

## Log

| Step | Result | Output |
| --- | --- | --- |
| Build, verify | done | prettier, eslint, astro check, build exit 0; unit 461, dist 2007 passed |
| Bar width | done | headless Chrome at 1100 and 1280 px (the desktop bar shows from 68rem), /, /vi/, /fr/blog/: the seven links and the language pill fit on one line |
