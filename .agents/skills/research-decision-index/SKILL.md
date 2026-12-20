---
name: research-decision-index
description: Maintain the dashboard's Artificial Analysis Decision Index data (app/src/data/decision.json and dated snapshots) — default-selection row membership, rounded scores, provider colors, index versions, and refreshes. Use when asked to add or update decision models (SubQ Snap, d1.x, Bison, Solon, Jev, Clef, etc.), verify Decision Index scores or the current methodology version, handle AA unselecting a model, or refresh the Decision Index section. Not about applying decision models to app code.
---

# Research Decision Index

`app/src/data/decision.json` tracks AA's **Decision Index**, a separate
index from the Intelligence Index with its own contestants, conventions,
and version history. Decision models answer a fixed set of options with a
probability for each (document decisions/extraction, tool calling,
knowledge, reasoning, invariance) — cheap, fast, and measurable for
calibration. This skill maintains that section's **data**: which rows are
shown, their scores, their provider colors, and their index versions. It
is not about using decision models in the application itself.

Related skills: individual Intelligence models → `research-ai-models`;
Intelligence version refreshes → `refresh-intelligence-index`; news
coverage of decision models → `benchmark-news-lookup`; local GGUF sizes →
[research-open-weight-models](../research-open-weight-models/SKILL.md).

## Data source and extraction

- Source of truth is the evaluations page
  `https://artificialanalysis.ai/evaluations/artificial-analysis-decision-index`,
  **not** `/models/<slug>` pages — `benchtool aa-model` is Intelligence
  Index only and returns null scores on `/decision-models/<slug>` pages.
- When readable page text omits values, fetch the public HTML. Decode the
  JSON argument of each `self.__next_f.push(...)` script, join its string
  chunks, then parse the bounded `contestants` array. Do not use
  nearby-name regexes or global quote replacement to attribute nested
  objects.
- Each contestant carries `contestantSlug`, `kind`, `modelSlug`,
  `isDefault`, `name`, `hostName`, `creatorName`, `creatorColor`,
  `openSourceCategorization`, and `indexScore` (float). The page text
  also prints the default models in order with a concatenated digits
  string of rounded scores — useful as a cross-check, not as the primary
  parser.

## Selection: which models get rows

**The row set is the page's default decision-model chart selection**, not
the full payload:

- Include contestants with `kind: decisionModel` flagged `isDefault: true`
  (the payload's old `defaultSlugs` array was replaced by this
  per-contestant flag in early November 2026).
- Exclude language-model baselines (e.g. Claude Haiku 5.5 (Low),
  GPT-6 Luna (Low)): the default "Include language models" switch is off.
- The payload retains unselected models (Jev 1.13, Decider v1.1 27B,
  Drex 1.5, Clef-Flash, …) — they are not rows.
- The maintainer may additionally exclude AA-default variants that add
  noise: dominated cheap/fast variants in a class that is already cheap
  and fast (standing exclusions since v1.0: **Decider Flash v1.3** and
  **Drex 2.0**). List every exclusion in the file's `note` and the PR
  body. Sanity arithmetic for the note: AA default count = repo rows +
  maintainer exclusions (2026-12-12: 19 = 17 + 2).
- **Superseded models**: AA keeps predecessors in the payload unselected
  (Jev 1.13 stayed at 57.50 when Jev 1.14 shipped at 57.07). When AA
  unselects a predecessor, drop its row and record the swap in `note`
  and the PR body. Precedents: Mammoth 27B → Bison 31B (2026-11-21),
  d1.2-ultra → d1.3-ultra (2026-11-28), SubQ Snap 1.2 → 1.3 (2026-12-12).
- New default contestants join even from unknown providers (precedent:
  Solon 1.0 by Sciforium, 2026-12-12) — the Decision Index mirrors AA's
  default selection, so the Intelligence ledger's family vetoes do NOT
  automatically apply here; record any maintainer decision in `note`.

## Scores

- Store the rounded integer AA displays, computed from the payload's
  `indexScore` float with JavaScript `Math.round` semantics (not banker's
  rounding). "Jev 1.13 leads with 58" = indexScore 57.50.
- Keep the unrounded values for close calls in `note`/PR body
  (d1.3-ultra 76.43 vs Bison 31B 75.88; SubQ Snap 1.3 76.95; Solon 74.41).
- Cross-check current chart labels; launch prose may describe an older
  selection.
- Rows are sorted score-descending and validated by
  `parseDecisionEntries`; the acceptance suite expects one labeled bar
  per row.

## Colors

- Every row carries a color, decided at data-entry time — no runtime
  recoloring. One company shows one color across both charts.
- Provider already in `ai.json` → reuse that row's color (OpenAI
  `#1f1f1f`, Google `#34A853`).
- Otherwise store AA's `creatorColor`; when AA ships a shared placeholder
  (`#000000`), substitute the vendor's own brand color (or a clearly
  distinct assigned hex) and record the substitution in `note` and the PR
  body. Precedents: 2026-11-14 brand-color reseed of Liquid AI #7B3AED,
  Subquadratic #E04E1F, Nace.AI #1264A3, Fastino #FF7A4C; Sciforium
  assigned #0E7C66 (2026-12-12).
- Provider renames follow AA's `creatorName` (Baseten → Base Labs,
  color #A0D7FE).

## Versions and snapshots

- Verify `aa_version` against the explicit **Version History** at
  `https://artificialanalysis.ai/methodology/decision-index` (v2.1 as of
  2026-12-12). Score movement or a changed selection alone does not prove
  a methodology revision. The file's `methodology` metadata points there;
  the dashboard's Source link remains the evaluations page.
- Every row carries a per-row `aa_version` tag (shape-checked by
  `MODEL-AA-VERSION`).
- When the index version changes, archive the outgoing version's rows
  into `app/src/data/decision-YYYY-MM-DD.json` (dated by that version's
  `captured` date, per-row tags added at archival), refresh
  `decision.json` to hold only the new version, and wire the snapshot
  into `app/src/App.tsx`, `app/src/models/__tests__/data.test.ts`,
  `app/src/views/__tests__/acceptance.test.tsx`, and `architecture.md` —
  the Decision Models Details version selector then offers both versions
  (precedent: 2026-11-18 v1.0 → v2.1, archive `decision-2026-11-04.json`).
- Frozen snapshots are append-only; never scrub rows from them (the one
  allowed annotation exception for the Intelligence ledger's `unusable`
  flag has no Decision equivalent — decision rows carry no such flag).
- File metadata (`source`, `methodology`, `aa_version`, `captured`,
  `note`) rides at the top of the JSON; bump `captured` on every refresh
  and append a dated refresh summary to `note` (what joined, what was
  dropped, unrounded close calls, color assignments, methodology check).

## Costs and speed — not tracked

AA publishes cost per 1M decision tasks and median time per task. These
are not total Intelligence Index evaluation costs. The Decision chart
stays score-only, with `italicsForMissingCost={false}`; never copy task
prices into `cost_usd` or invent total costs.

## Refresh workflow

1. Fetch the evaluations page HTML and parse the contestants payload.
2. Diff the default decision-model selection against `decision.json`:
   additions, drops (AA unselected), score moves, provider renames.
3. Verify the methodology version history for a version bump.
4. Apply adds/drops/score changes with colors per the rules above; keep
   rows score-descending; update `captured` and append the `note` entry.
5. If AA published a launch analysis (e.g. SubQ Snap 1.3, 2026-12-07),
   route it through `benchmark-news-lookup` — data inclusion and news
   inclusion are separate decisions.
6. Run `npm test` and `npm run build`; open a PR listing every add, drop,
   exclusion, unrounded close call, and color assignment.
