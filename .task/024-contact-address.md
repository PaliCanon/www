# 024 The sites' contact address is info@palicanon.app

status: merged on main, 2026-12-12 (6b2270f); pushed, in prod since v0.2.11 (2026-12-12), rank: 2, difficulty 1, impact 2
level: light
request: the user, 2026-12-12: "creer un info aussi et pour le site vitrine je crois quil y a un mail de contact, change le"
repository: www

## Summary

The legal notice, the privacy notice and the support page named a personal address in English,
French and Vietnamese (13 places in 9 files). They now name `info@palicanon.app`, which
Cloudflare Email Routing forwards to the owner (lsh-tech `fe5ab2f`, applied before this change).
Only the address changes, word for word elsewhere; `test/legal-facts.test.ts` pins the new one.


## Retro

By the orchestrator alone (a string change asked in chat). The address lived in 13 places and
one test pinned it: a site-wide fact like a contact address belongs in one place (`src/lib`),
read by the pages; a task for that is worth proposing if it changes again. The plan's first
two runs failed on SSH ("Session open refused by peer") while another session used the server:
`-parallelism=2` got through.

## Log

| Step | Result | Output |
| --- | --- | --- |
| Build, verify | done | prettier, eslint, astro check, build exit 0; unit 461, dist 2007 passed; the built site holds the old address 0 times |
| Merge, delivery | done | squash `6b2270f`, tag `v0.2.11`, lsh-tech `b8e1a58`; /fr/legal/ shows info@palicanon.app, the old address 0 times on legal, privacy, support |
