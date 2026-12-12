# 026 The audio copy says every sutta is narrated

status: ready to merge on 2026-12-12 (the user approved the text in chat and said "go"), rank: 2, difficulty 1, impact 2
level: light
request: the user, 2026-12-12: "How it grows / About 1,000 suttas are narrated today, and more are added every week. / l'anglais est fini on devrait pas retoucher ça ?", then "ok pour le texte, traduis le vi aussi et go"
repository: www

## Summary

The audio page and the home's audio section said about 1,000 suttas were narrated and more came
every week. The live catalogue counts 4,168 suttas, every one narrated in English (DN 34, MN 152,
SN 1,819, AN 1,408, KN 755). The heading becomes "What is narrated" / "Ce qui est lu" /
"Những gì đã được đọc" and the sentence states the count, in the words the user approved (en,
fr); the Vietnamese is the orchestrator's translation, which the user asked for and which no one
has reviewed.

## Retro

By the orchestrator alone. A count written in the copy goes stale: a future change could read it
from the catalogue at build time, or the copy can avoid numbers that move.

## Log

| Step | Result | Output |
| --- | --- | --- |
| Build, verify | done | prettier, eslint, astro check, build exit 0; unit 461, dist 2007 passed; the built audio page carries the new heading |
