---
name: refresh-intelligence-index
description: Apply Artificial Analysis Intelligence Index updates to the dashboard — minor regrades, methodology revisions, whole-ledger retags, historical snapshots and migrations (ai.json plus ai-YYYY-MM-DD.json archives, Pareto snapshot constants, footer credits, acceptance fixtures). Use when AA publishes a new Intelligence Index version, when scores must be re-read under a regrade, when the ledger needs an archive migration, or when version-tagged tests and labels need updating. For individual model research and additions use research-ai-models; for the Decision Index use research-decision-index.
---

# Refresh Intelligence Index

Application of Intelligence Index version changes to the dashboard:
regrades, methodology revisions, historical snapshots, and migrations.
Individual model research (discovering candidates, verifying one model,
adding its row) belongs to `research-ai-models`; the Decision Index has
its own application skill, `research-decision-index`.

## Why the meticulous versioning and historical snapshots

The same rationale that makes open weights durable (see
[research-open-weight-models](../research-open-weight-models/SKILL.md)) applies to the scores themselves: **a
benchmark score is never a property of the model alone — it is a property
of model × evaluation suite × date.** Each AA index version is a
different ruler, so a number without its ruler and its date is not a
measurement, just a rumor.

When AA revises the index, two things are lost unless they are preserved
deliberately: the old ruler's measurements (who scored what under
v4.3.2), and the ability to tell **methodology change** apart from
**capability change**. A model moving 45 → 19 across a revision did not
get dumber; the exam changed. Without frozen per-version ledgers, that
distinction is unrecoverable and "progress" becomes whatever the latest
page says.

That is why the rules here are strict and deliberate:

- **Frozen, dated, append-only snapshots** (`ai-YYYY-MM-DD.json`,
  `decision-YYYY-MM-DD.json`) are the ledger's durable artifacts, the
  same role weight files play for open models: they let anyone go back
  and re-examine the past instead of trusting a rewritten present. Never
  scrub rows out of them — a snapshot documents what AA measured under
  that version, and deprecated models remain visible in their era. The
  ONE allowed edit to frozen rows is backfilling the maintainer's
  `unusable` annotation (never scores, costs, dates, or membership) —
  see `research-ai-models` for the flag's semantics.
- **Per-row `aa_version` + never copy a score across versions**: a 20 is
  only a 20 within one ruler. Copying it across versions fabricates a
  measurement that never happened.
- **"Historical" is the control group, not nostalgia.** The version
  toggle answers "what did we know, under which ruler, when?" — the
  precondition for any honest claim of progress. For the calibrated
  cross-ruler comparison itself, use AA's IRT-linked Progress Index
  (the hardware table's Progress column), never raw scores across
  snapshots.

In short: open weights keep the *models* re-testable; frozen versioned
ledgers keep the *measurements* re-readable. You need both to see
progress instead of just change.

## Version sources of truth

- AA's methodology **version history**
  (`https://artificialanalysis.ai/methodology/intelligence-benchmarking`)
  is the version authority; corroborate the new tag with the
  `benchmark_version` field of `aa-model --json` on a few model pages.
- Index version articles (e.g.
  `.../articles/artificial-analysis-intelligence-index-v4-1-1`) announce
  each score revision. When scores are refreshed for a new index version,
  update the footer credit (`sources[0]` in `App.tsx`): both the URL and
  the version number in its label (`Artificial Analysis Intelligence
  Index vX.Y`). Link the announcement article when one exists; a regrade
  without an article (e.g. v5.0.1, v5.0.2) links to the methodology page.
  The lead chart's source chip intentionally keeps linking to the AA
  homepage (`intelligenceSource`) — only the footer entry changes.

## Two refresh shapes

- **Composition-changing version** (new/removed evaluations or weights,
  e.g. v4.3.2 → v5.0): each superseded version moves into its own
  immutable `app/src/data/ai-YYYY-MM-DD.json` snapshot file, so
  `app/src/data/ai.json` holds only the new ledger. Follow the full
  procedure below.
- **Minor regrade of the same suite** (e.g. v5.0 → v5.0.1, CritPt v2
  robustness fixes, 2026-11-04; v5.0.1 → v5.0.2, 2026-11-27, where Neon
  61→62, Argon 50→51, Kimi K3.1 Pro 46→47, Inkling 12→13, DS V4.1 Flash
  33→32, Qwen3.8-Flash-Next 29→28): an in-place retag of the whole
  ledger — no archive file. AA regrades every measured model, so every
  kept row takes the new tag; never leave rows at the old tag (the
  version toggle would split one methodology into two blocks). Re-verify
  every row against its model page under the new version: scores usually
  hold at integer precision, but a regrade can move a total cost without
  moving the displayed score (v5.0.1 moved Gemini 4 Argon
  $3,051.42 → $7,620.22 and Claude Fable 5.1 $13,265.77 → $13,326.78
  with scores unchanged). Steps 1, 3, and 6 below still apply (step 3's
  insertion list is just the newly measured additions the maintainer
  selects via `research-ai-models` curation).

## Full-refresh procedure

1. Fetch the leaderboard (Status: All) and the version article; confirm
   the new tag from AA's methodology version history and from the
   `benchmark_version` field of `aa-model --json` on a few model pages.
2. Archive the superseded version's rows from `app/src/data/ai.json`
   into `app/src/data/ai-YYYY-MM-DD.json` (dated by that snapshot's last
   capture date) and wire the new backfill file into
   `app/src/data/intelligenceSnapshots.ts` (the shared current+archive
   list consumed by both `App.tsx` and the acceptance suite — add it
   there once; before this module existed, mirrored concatenations
   drifted and the acceptance suite silently lost the new snapshot), and
   add the version's capture date to `INTELLIGENCE_SNAPSHOT_DATES` in the
   same module (it drives the Pareto snapshot caption for that version),
   `app/src/models/__tests__/data.test.ts`, `architecture.md`, and
   `README.md`.
3. For every model with a published measured aggregate under the new
   version, insert its row into `app/src/data/ai.json`:
   `ai-add "<model>" <new-score> "<provider>" --aa-version=<vX.Y> [--cost=...]`.
   Refresh costs at the same time — a cost pairs with the score of the
   same version. A current page's version heading alone is not proof an
   older model has a new score: corroborate the exact variant in the
   current index's full public model data with non-null
   `intelligenceIndex` (the `intelligenceIndexIsEstimated` flag was
   dropped from the payload in the 2026-11-04 v5.0.1 revision — before
   it, also require `intelligenceIndexIsEstimated: false`).
   A 404 on a previously working model slug usually means AA RENAMED the
   page, not dropped the model: under v5.0.2 `qwen3-8-max-0902` →
   `qwen3-8-max`, `deepseek-v4-pro-0813` → `deepseek-v4-pro`,
   `nemotron-3-ultra` → `nvidia-nemotron-3-ultra-550b-a55b`.
   Corroborate the rename by release date and score before swapping
   slugs.
4. Models without that aggregate keep only their old rows in the dated
   snapshot file (no row in `ai.json`). Never copy an old score into the
   new version. A per-model old/new table documents a methodology
   change, not a change in the model's capability on a constant scale.
5. For leaderboard-missing models: check Status first, then ask the user
   keep-vs-remove for each — never silently delete rows that
   `hardware.json` or news still reference.
6. Bump `PARETO_SNAPSHOT_AA_VERSION`, `PARETO_SNAPSHOT_VERSION`, and
   `PARETO_SNAPSHOT_DATE` in `app/src/models/pareto.ts` (snapshot date =
   the pages' retrieval date), update the footer article URL and label
   in `App.tsx` (`sources[0]` only) to the new version, and the version
   mention in `architecture.md`.

## Test and fixture plumbing checklist

Version bumps touch hardcoded expectations beyond the data:

- `acceptance.test.tsx`: the expected version list
  (`['vX.Y.Z', 'v4.3.2', ...]`), the current Pareto snapshot caption
  (`Intelligence Index vX.Y.Z · Snapshot <date>`), the historical
  fallback-date assertions (versions without chart captures inherit the
  current snapshot date), and the footer-credit link name.
- Unusable-flag fixtures: when a flagged model has no aggregate under
  the new version, its struck-name/dashed-bar assertions must switch to
  the archive version's toggle view (done for GPT-6.2 Astra and Claude
  Opus 5 in the v5.1 migration, which selected v5.0.2 first).
- Negative fixtures: tests that assert "model X is absent from the
  current ledger" must use a model that genuinely has no current row —
  when X gets added, pick another unmeasured model (precedent: Claude
  Opus 5 → Claude Sonnet 5 during the v5.0.2 refresh).
- `ParetoChart.test.tsx`: the snapshot version regex.
- `Dashboard.test.tsx`: the `hardwareAaVersion` fixture (drives the
  hardware table's `Intelligence (vX.Y.Z)` header).
- Heavy full-App acceptance tests scale with ledger size and flake at
  the 5s default under parallel load: the suite carries a 20s budget,
  and the heaviest individual tests their own explicit budgets.

## Validation and PR body

- From `app/`, run `npm test` (typecheck + vitest) and `npm run build`.
  No refresh is complete with failing tests.
- The PR body includes: the version-change verdict (minor regrade vs
  composition change, with the evaluation list as evidence), an
  old → new table for every changed score AND cost, dropped rows with
  the no-current-aggregate reason, renamed AA slugs, any newly added
  models (selected through `research-ai-models` curation), and the
  snapshot date used.
- `architecture.md` documents data conventions (index version tracked);
  update it when conventions change — the kernel requires
  double-checking it. `/KERNEL/` itself is immutable.
