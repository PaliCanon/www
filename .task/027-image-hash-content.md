# 027 The image hash counts the site's Markdown content

status: ready to merge on 2026-12-12 (needed to deliver 026, which the user asked for), rank: 2, difficulty 1, impact 3
level: light
request: the user, 2026-12-12: "ok pour le texte, traduis le vi aussi et go" (026's delivery)
repository: www

## Summary

`deploy.yml` hashes the build's inputs to skip a build whose image exists. Its pathspec
`':(exclude)*.md'` matches Markdown at any depth (git's default pathspec lets `*` cross `/`), so
the 73 files of `content/` were never in the hash: tag v0.2.12 (026, copy only) reused v0.2.11's
image and nothing reached prod. `':(exclude,glob)*.md'` excludes only the top-level Markdown
(README and the like); the content counts again.

## Retro

By the orchestrator alone. Any copy-only change since the exclusion was added shipped only when
code changed with it: a check that the hash changes when `content/` changes would catch it.

## Log

| Step | Result | Output |
| --- | --- | --- |
| Verify | done | `git ls-files` with the old pathspec counts 0 content Markdown files, with the new one 73 |
