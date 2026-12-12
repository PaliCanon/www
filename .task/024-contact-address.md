# 024 The sites' contact address is info@palicanon.app

status: ready to merge on 2026-12-12 (the user asked for it in chat), rank: 2, difficulty 1, impact 2
level: light
request: the user, 2026-12-12: "creer un info aussi et pour le site vitrine je crois quil y a un mail de contact, change le"
repository: www

## Summary

The legal notice, the privacy notice and the support page named a personal address in English,
French and Vietnamese (13 places in 9 files). They now name `info@palicanon.app`, which
Cloudflare Email Routing forwards to the owner (lsh-tech `fe5ab2f`, applied before this change).
Only the address changes, word for word elsewhere; `test/legal-facts.test.ts` pins the new one.

## Log

| Step | Result | Output |
| --- | --- | --- |
| Build, verify | done | prettier, eslint, astro check, build exit 0; unit 461, dist 2007 passed; the built site holds the old address 0 times |
