# 030 The audio page links the Apple Podcasts shows

status: merged on main on 2026-12-13 (the user: "livre !"), rank: 2, difficulty 1, impact 2
level: light
request: the user, 2026-12-13: the five Apple Podcasts show links, after the shows were published
repository: www

## Summary

The Podcasts section of the audio page (en, fr, vi; task 029) gains an Apple Podcasts link per
nikāya, between Spotify and RSS. Links use the short form `https://podcasts.apple.com/podcast/id<N>`
(no storefront, no slug: Apple redirects to the listener's store).

## Log

- 2026-12-13: each id checked with the iTunes lookup API against its feed URL. The Aṅguttara
  link the user pasted ended `id684660950` (one digit short); the lookup and the redirect give
  `id6846609500`, whose feed is `podcast/en/an.xml`. Each short URL answers 200 after its redirect.
- `npm run build` exit 0 (5 "Apple Podcasts" links in `dist/fr/audio/index.html`); `npm test` exit 0.

## Retro

- A pasted store link can lose a digit: the iTunes lookup API (`itunes.apple.com/lookup?id=`)
  ties each id to its feed URL, a check worth running on every copied show link.
