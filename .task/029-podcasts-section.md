# 029 The audio page lists the podcasts

status: merged on main on 2026-12-12 (the user: "livre"), rank: 2, difficulty 1, impact 3
level: light
request: the user, 2026-12-12: the five Spotify show links, then "livre" after seeing the page locally
repository: www

## Summary

The audio page (en, fr, vi) gains a Podcasts section before its closing link: one line per
nikāya with its Spotify show and its RSS feed (`audio.palicanon.app/podcast/en/<id>.xml`, audio
009). Each Spotify link was checked against the show's title. Apple Podcasts links come when
Apple validates the shows. The Vietnamese intro is the orchestrator's, unreviewed.

## Retro

By the orchestrator alone. The links live in three Markdown files; a fourth platform (Apple)
means editing three lists: a shared data file read by the page is the follow-up if it grows.

## Log

| Step | Result | Output |
| --- | --- | --- |
| Build, verify | done | prettier, eslint, astro check, build exit 0; unit 462, dist 2019 passed; /fr/audio/ seen locally (screenshot) |
